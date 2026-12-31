import type { MilitaryThirteenthInput, MilitaryThirteenthMemory } from '../../../../types/militaryPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { capToCeiling, excludedParcelWarnings, permanenceWarning, separateCeilingWarning, hazardReplacedWarning, formatCompetence, previousCompetence, type MilitaryExtraPayContext } from './militaryExtraContext';
import { composeExtraBase, contributionBase, informedExtraCents, manualExtraCents, manualExtraWarning } from './militaryExtraComposition';
import { ALIMONY_DEDUCTION, ALIMONY_EXTRA, alimonyShare, isAlimonyIncluded, solveAlimony } from './militaryAlimony';
import { calculateMilitarySeparateIncomeTax } from './militaryIncomeTax';
import type { MilitaryMonthComposition } from './militaryMonthComposition';
import { PERMANENCE_KEY } from './militaryPermanence';
import { closeRubricCents } from './militaryRounding';
import { requireLimit, requireRule } from './militaryRules';
import { countThirteenthTwelfths } from './militaryThirteenthTwelfths';
import { calculateThirteenthVariables } from './militaryThirteenthVariables';

const PENSION_LABEL = 'Previdência militar do 13º';

const percentOf = (cents: number, rate: number) => roundHalfUpToCents(mulDecimal(divDecimal(cents, 100), rate));

const pensionOfCents = (context: MilitaryExtraPayContext, cents: number) => percentOf(context.contributoryOf(cents), context.pensionRate);

const medicalOfCents = (context: MilitaryExtraPayContext, cents: number) =>
    closeRubricCents(context.rules, 'cbpm', mulDecimal(divDecimal(cents, 100), context.medicalRate));

const informedCents = (value: number | undefined, label: string) => informedExtraCents(value, `13º: ${label}`);

const MEDICAL_LABEL = 'CBPM do 13º';

/** Quem contribui para a CBPM a paga também no 13º (LC nº 644/1989, art. 10), salvo escolha da pessoa. */
const medicalApplies = (input: MilitaryThirteenthInput, context: MilitaryExtraPayContext) =>
    context.medicalOn && resolveThirteenthRule(context).rule.medical_withheld === true && input.medicalIncluded !== false;

const uncalculatedMedicalWarning = (input: MilitaryThirteenthInput, context: MilitaryExtraPayContext) => !context.medicalOn ? []
    : resolveThirteenthRule(context).rule.medical_withheld ? (input.medicalIncluded === false
        ? ['13º: a CBPM foi retirada em Personalizar cálculo. A LC nº 644/1989, art. 10, prevê o desconto. O líquido pode ser menor.'] : [])
    : ['13º: calculado sem CBPM. A LC nº 644/1989, art. 10, prevê o desconto, mas a base e o momento não estão confirmados (P-05). O líquido pode ser menor.'];

function resolveThirteenthRule(context: MilitaryExtraPayContext) {
    const config = context.rules.thirteenth;
    if (!config) throw new Error('13º salário não disponível para esta folha.');
    return { config, rule: requireRule(config.versions, context.current.competence, config.label) };
}

/** Metade da base, limitada ao teto quando o abate está aplicado. */
function cappedAdvance(uncappedCents: number, context: MilitaryExtraPayContext) {
    const { rule } = resolveThirteenthRule(context);
    const baseCents = capToCeiling(context, uncappedCents);
    return { baseCents, uncappedCents, advanceCents: percentOf(baseCents, rule.advance_rate) };
}

/** Plano da pensão quando ela incide sobre o 13º, e o que dele se abate da base. */
function thirteenthAlimony(context: MilitaryExtraPayContext) {
    const plan = context.alimony;
    if (!plan || !isAlimonyIncluded(plan, ALIMONY_EXTRA.thirteenth, true)) return undefined;
    const pensionOf = (cents: number) => isAlimonyIncluded(plan, ALIMONY_DEDUCTION.pension, true) ? cents : 0;
    const medicalOf = (cents: number) => isAlimonyIncluded(plan, ALIMONY_DEDUCTION.medical, false) ? cents : 0;
    return { plan, pensionOf, medicalOf, deductTax: isAlimonyIncluded(plan, ALIMONY_DEDUCTION.incomeTax, true) };
}

/** Parcelas do mês que formam a base, com as escolhas de "Personalizar cálculo". */
function permanentBaseOf(input: MilitaryThirteenthInput, month: MilitaryMonthComposition, context: MilitaryExtraPayContext) {
    const { fixed } = month;
    const { rule } = resolveThirteenthRule(context);
    const settlement = input.part === 'acerto';
    const incorporatedPensionCents = month.permanentPensionCents
        - (month.permanentCents - month.incorporatedCents);
    const parcel = (key: string, label: string, cents: number, pensionCents = cents, medicalCents = cents, byDefault = true) =>
        ({ key, label, cents, pensionCents, medicalCents, byDefault });
    return composeExtraBase([
        parcel('padrao', fixed.informedLabel ?? 'Padrão', fixed.salaryCents),
        parcel('retp', fixed.gratification.model.gratificationLabel ?? 'RETP', fixed.gratificationCents),
        parcel('quinquenio', fixed.serviceTime?.label ?? '', fixed.atsCents),
        parcel('sexta_parte', fixed.serviceTime?.sixthLabel ?? '', fixed.sixthCents),
        parcel('representacao_incorporada', 'Representação incorporada', month.incorporatedCents, incorporatedPensionCents, 0),
        // No acerto, insalubridade e pro labore são variáveis e têm apuração própria.
        parcel('insalubridade', context.rules.hazard_pay.label, !context.inactive && (settlement || rule.advance_excludes_hazard) ? 0 : fixed.hazard.cents),
        parcel('pro_labore', fixed.proLabore?.memory.label ?? '', settlement || rule.advance_excludes_pro_labore ? 0 : fixed.proLaboreCents),
        parcel(PERMANENCE_KEY, context.rules.permanence_allowance?.label ?? '', context.permanenceCents, 0, 0),
        ...context.manualCredits.map(item =>
            parcel(`avulsa:${item.id}`, item.label, item.cents, item.inPension ? item.cents : 0, item.inMedical ? item.cents : 0, false)),
    ], input, '13º');
}

/** 1ª parte sobre a base permanente, com a parte que contribui para a CBPM. */
function advanceFor(input: MilitaryThirteenthInput, month: MilitaryMonthComposition, context: MilitaryExtraPayContext) {
    const composed = permanentBaseOf({ ...input, part: 'adiantamento' }, month, context);
    return { ...cappedAdvance(composed.totalCents, context), composed };
}

/** 1ª parte: metade das parcelas permanentes do mês anterior ao pagamento. */
function calculateAdvance(input: MilitaryThirteenthInput, context: MilitaryExtraPayContext): MilitaryThirteenthMemory {
    const { config, rule } = resolveThirteenthRule(context);
    const { competence } = context.current;
    const exerciseYear = Number(competence.slice(0, 4));
    const alreadyPaidCents = informedCents(input.advanceReceived, 'valor da 1ª parte já recebida') ?? 0;
    const informedBaseCents = informedCents(input.previousMonthBase, 'remuneração do mês anterior') ?? 0;
    const previous = previousCompetence(competence);
    const month = informedBaseCents > 0 ? undefined : context.composeMonth(previous);
    const estimatedMonth = informedBaseCents === 0 && !month;
    const referenceCompetence = estimatedMonth ? competence : previous;
    // A base informada pelo holerite já é o total: a composição não se aplica a ela.
    const composed = informedBaseCents > 0 ? undefined : permanentBaseOf(input, month ?? context.current, context);
    const manualCents = manualExtraCents(input, '13º, 1ª parte');
    const computed = cappedAdvance(composed?.totalCents ?? informedBaseCents, context);
    const { baseCents, uncappedCents } = computed;
    const advanceCents = manualCents ?? computed.advanceCents;
    const common = {
        label: config.label,
        part: 'adiantamento' as const,
        exerciseYear,
        referenceCompetence,
        permanentBase: centsToCurrency(baseCents),
        variables: [],
        ...(composed ? { composition: composed.composition } : {}),
        ...(manualCents !== undefined ? { manual: true } : {}),
        source: rule.source,
    };
    if (alreadyPaidCents > 0) {
        return {
            ...common,
            permanentAmount: 0,
            gross: 0,
            advanceAmount: centsToCurrency(alreadyPaidCents),
            lines: [],
            notes: [`A 1ª parte de ${exerciseYear} já foi paga. Ela é única no ano, então esta folha não gera outra.`],
        };
    }
    const pensionCents = rule.advance_pension_withheld ? pensionOfCents(context, advanceCents) : 0;
    const withMedical = medicalApplies(input, context);
    const medicalBaseCents = withMedical && rule.advance_medical_withheld
        ? contributionBase(advanceCents, composed?.totalCents ?? advanceCents, composed?.medicalCents ?? advanceCents) : 0;
    const medicalCents = medicalOfCents(context, medicalBaseCents);
    const alimony = thirteenthAlimony(context);
    const alimonyCents = alimony
        ? alimonyShare(alimony.plan, advanceCents - alimony.pensionOf(pensionCents) - alimony.medicalOf(medicalCents)) : 0;
    return {
        ...common,
        permanentAmount: centsToCurrency(advanceCents),
        gross: centsToCurrency(advanceCents),
        lines: [
            { label: '13º, 1ª parte', credit: centsToCurrency(advanceCents) },
            ...(pensionCents > 0 ? [{ label: PENSION_LABEL, debit: centsToCurrency(pensionCents) }] : []),
            ...(medicalCents > 0 ? [{ label: MEDICAL_LABEL, debit: centsToCurrency(medicalCents) }] : []),
            ...(alimonyCents > 0 ? [{ label: `${alimony!.plan.label} sobre o 13º`, debit: centsToCurrency(alimonyCents) }] : []),
        ],
        notes: [
            context.inactive ? 'O Imposto de Renda sai só no acerto.' : 'Insalubridade, pro labore e outras variáveis entram só no acerto. O Imposto de Renda também.',
            'A 1ª parte não é proporcional aos meses trabalhados; a diferença sai no acerto.',
        ],
        pending: [
            ...(rule.advance_pending ? [`13º, 1ª parte: ${rule.advance_pending}`] : []),
            ...(estimatedMonth ? [`13º, 1ª parte: não há tabela cadastrada para ${formatCompetence(previous)}. A base é a do próprio mês, como estimativa.`] : []),
            ...uncalculatedMedicalWarning(input, context),
            ...(withMedical ? [medicalCents > 0
                ? '13º, 1ª parte: CBPM descontada também nesta parte (Decreto nº 42.564/1997, art. 3º). Falta conferir em contracheque (P-05).'
                : '13º, 1ª parte: a CBPM fica para o acerto, sobre o 13º inteiro. Falta conferir em contracheque (P-05).'] : []),
            ...permanenceWarning(composed?.selected ?? [], '13º, 1ª parte'),
            ...(composed?.pending ?? []),
            ...(manualCents !== undefined ? [manualExtraWarning('13º, 1ª parte')]
                : separateCeilingWarning(context, uncappedCents, context.ceiling?.limitCents, '13º, 1ª parte')),
        ],
        ...(alimonyCents > 0 ? { alimonyAmount: centsToCurrency(alimonyCents) } : {}),
        ...(pensionCents > 0 ? { pension: {
            base: centsToCurrency(context.contributoryOf(advanceCents)), rate: context.pensionRate, amount: centsToCurrency(pensionCents), source: context.pensionSource,
        } } : {}),
        ...(medicalCents > 0 ? { medical: {
            base: centsToCurrency(medicalBaseCents), rate: context.medicalRate, amount: centsToCurrency(medicalCents), source: rule.medical_source ?? rule.source,
        } } : {}),
    };
}

/** Acerto: 13º inteiro do exercício, menos a 1ª parte, com previdência e IRRF sobre o total. */
function calculateSettlement(input: MilitaryThirteenthInput, context: MilitaryExtraPayContext): MilitaryThirteenthMemory {
    const { config, rule } = resolveThirteenthRule(context);
    const { competence } = context.current;
    const exerciseYear = Number(competence.slice(0, 4));
    const service = countThirteenthTwelfths(exerciseYear, input, requireLimit(rule.full_month_min_days, config.label));
    const { countedMonths, lastServedMonth } = service;
    const twelfths = countedMonths.length;
    if (lastServedMonth === 0) throw new Error(`13º: não há dias de serviço em ${exerciseYear} com os dados informados.`);

    // Em ano sem saída nem afastamento final, a base é a do mês da folha; senão, a do último mês trabalhado,
    // mesmo quando a saída informada ainda vai acontecer.
    const lastServed = `${exerciseYear}-${String(lastServedMonth).padStart(2, '0')}`;
    const referenceCompetence = lastServedMonth === 12 && !input.endDate ? competence : lastServed;
    const month = referenceCompetence === competence ? context.current : context.composeMonth(referenceCompetence);
    if (!month) throw new Error(`13º: não há tabela cadastrada para ${formatCompetence(referenceCompetence)}, último mês trabalhado.`);

    const variables = calculateThirteenthVariables(input, context, month, service);
    const proportional = (cents: number) => roundHalfUpToCents(divDecimal(mulDecimal(divDecimal(cents, 100), twelfths), 12));
    const composed = permanentBaseOf(input, month, context);
    const permanentCents = proportional(composed.totalCents);
    const uncappedCents = sumClosedCents([permanentCents, variables.totalCents]);
    const limitCents = context.ceiling && proportional(context.ceiling.limitCents);
    const computedCents = capToCeiling(context, uncappedCents, limitCents);
    const manualCents = manualExtraCents(input, '13º');
    const grossCents = manualCents ?? computedCents;
    // Com o bruto informado, a previdência mantém a proporção da composição.
    const pensionBaseCents = contributionBase(
        grossCents, computedCents, sumClosedCents([proportional(composed.pensionCents), variables.pensionCents]));

    const receivedCents = informedCents(input.advanceReceived, 'valor da 1ª parte');
    const advanceEstimated = receivedCents === undefined;
    const estimatedAdvance = advanceFor(input, month, context);
    const advanceCents = receivedCents ?? Math.min(grossCents, estimatedAdvance.advanceCents);
    const deductedCents = Math.min(advanceCents, grossCents);
    const toCompensateCents = advanceCents - deductedCents;

    const pensionCents = pensionOfCents(context, pensionBaseCents);
    const informedWithheldCents = informedCents(input.advancePensionWithheld, 'previdência da 1ª parte');
    const withheldCents = informedWithheldCents
        ?? (rule.advance_pension_withheld ? pensionOfCents(context, advanceCents) : 0);
    const pensionDueCents = Math.max(0, pensionCents - withheldCents);
    const pensionToCompensateCents = Math.max(0, withheldCents - pensionCents);

    // CBPM sobre o 13º inteiro, menos a já descontada na 1ª parte. Não deduz do IRRF.
    const withMedical = medicalApplies(input, context);
    const medicalBaseCents = withMedical ? contributionBase(
        grossCents, computedCents, sumClosedCents([proportional(composed.medicalCents), variables.medicalCents])) : 0;
    const medicalCents = medicalOfCents(context, medicalBaseCents);
    const informedMedicalCents = informedCents(input.advanceMedicalWithheld, 'CBPM da 1ª parte');
    const medicalWithheldCents = !withMedical ? 0 : informedMedicalCents ?? (rule.advance_medical_withheld
        ? medicalOfCents(context, contributionBase(advanceCents, estimatedAdvance.composed.totalCents, estimatedAdvance.composed.medicalCents)) : 0);
    const medicalDueCents = Math.max(0, medicalCents - medicalWithheldCents);
    const medicalToCompensateCents = medicalWithheldCents - Math.min(medicalWithheldCents, medicalCents);

    const taxWith = (alimonyDeductionCents: number) => calculateMilitarySeparateIncomeTax(
        context.params, '13', grossCents - context.exemptOf(grossCents), pensionCents, context.dependentsCents, { alimonyDeductionCents });
    const alimony = thirteenthAlimony(context);
    // A pensão é apurada sobre o 13º inteiro; o que incidiu na 1ª parte já foi descontado quando ela foi paga.
    const solved = alimony && solveAlimony(alimony.plan, taxWith, taxCents =>
        alimonyShare(alimony.plan, grossCents - alimony.pensionOf(pensionCents) - alimony.medicalOf(medicalCents) - (alimony.deductTax ? taxCents : 0)));
    const tax = solved?.tax ?? taxWith(0);
    const advanceAlimonyCents = alimony
        ? alimonyShare(alimony.plan, deductedCents - alimony.pensionOf(Math.min(withheldCents, deductedCents))
            - alimony.medicalOf(Math.min(medicalWithheldCents, deductedCents))) : 0;
    const alimonyCents = Math.max(0, (solved?.alimonyCents ?? 0) - advanceAlimonyCents);
    const folhaMonth = Number(competence.slice(5, 7));
    const partialMonth = service.servedDays[folhaMonth - 1] < new Date(Date.UTC(exerciseYear, folhaMonth, 0)).getUTCDate();
    const money = (cents: number) => `R$ ${centsToCurrency(cents).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`;

    return {
        label: config.label,
        part: 'acerto',
        exerciseYear,
        referenceCompetence,
        twelfths,
        countedMonths,
        permanentBase: centsToCurrency(composed.totalCents),
        composition: [...composed.composition, ...variables.composition],
        ...(manualCents !== undefined ? { manual: true } : {}),
        permanentAmount: centsToCurrency(permanentCents),
        variables: variables.memory,
        gross: centsToCurrency(grossCents),
        advanceAmount: centsToCurrency(advanceCents),
        advanceEstimated,
        ...(toCompensateCents > 0 ? { toCompensate: centsToCurrency(toCompensateCents) } : {}),
        ...(pensionToCompensateCents > 0 ? { pensionToCompensate: centsToCurrency(pensionToCompensateCents) } : {}),
        lines: [
            { label: '13º salário', credit: centsToCurrency(grossCents) },
            ...(deductedCents > 0 ? [{ label: '1ª parte do 13º, já paga', debit: centsToCurrency(deductedCents) }] : []),
            ...(pensionDueCents > 0 ? [{ label: PENSION_LABEL, debit: centsToCurrency(pensionDueCents) }] : []),
            ...(medicalDueCents > 0 ? [{ label: MEDICAL_LABEL, debit: centsToCurrency(medicalDueCents) }] : []),
            ...(tax.taxCents > 0 ? [{ label: 'IRRF do 13º', debit: centsToCurrency(tax.taxCents) }] : []),
            ...(alimonyCents > 0 ? [{ label: `${alimony!.plan.label} sobre o 13º`, debit: centsToCurrency(alimonyCents) }] : []),
        ],
        notes: [
            'O imposto é calculado à parte, sobre o 13º inteiro.',
            ...(month.organicCompensationCents > 0 ? ['A compensação orgânica entra como parcela variável (LC nº 745/1993, art. 10).'] : []),
            ...(context.inactive ? ['A conta supõe a mesma situação o ano inteiro. Se ela mudou neste ano, informe o valor bruto do contracheque.'] : ['A licença por doença em família (LC nº 644/1989, art. 4º) não é calculada para militares.']),
        ],
        ...(alimonyCents > 0 ? { alimonyAmount: centsToCurrency(alimonyCents) } : {}),
        pending: [
            ...(advanceAlimonyCents > 0 ? [`13º: a simulação supõe ${money(advanceAlimonyCents)} de pensão já descontada na 1ª parte. Confira o contracheque.`] : []),
            ...variables.pending,
            ...permanenceWarning(composed.selected, '13º'),
            ...composed.pending,
            ...(manualCents !== undefined ? [manualExtraWarning('13º')] : []),
            ...(advanceEstimated ? ['13º: a 1ª parte foi estimada em metade das parcelas permanentes. Informe o valor recebido para fechar o acerto.'] : []),
            ...(informedWithheldCents === undefined && advanceCents > 0 ? [withheldCents > 0
                ? `13º: a simulação supõe ${money(withheldCents)} de previdência já descontada na 1ª parte. Informe o valor do contracheque.`
                : '13º: a simulação supõe que a 1ª parte não teve desconto de previdência. Se teve, informe o valor, e o líquido aumenta.'] : []),
            ...(toCompensateCents > 0 ? [`13º: a 1ª parte recebida passa do valor devido em ${money(toCompensateCents)}. A diferença fica para compensar à parte e não foi descontada nesta folha.`] : []),
            ...(pensionToCompensateCents > 0 ? [`13º: a previdência já descontada passa da devida em ${money(pensionToCompensateCents)}. A diferença fica para compensar à parte.`] : []),
            ...(!competence.endsWith('-12') && lastServedMonth === 12 && !input.endDate
                ? ['13º: acerto fora de dezembro sem data de saída. A simulação supõe serviço até o fim do ano.'] : []),
            ...(referenceCompetence !== competence
                ? [`13º: a base é a de ${formatCompetence(referenceCompetence)}, último mês trabalhado.`] : []),
            ...(partialMonth ? [`13º: a folha mensal desta simulação supõe ${formatCompetence(competence)} trabalhado por inteiro. O ingresso, a saída ou o afastamento reduz o valor do mês.`] : []),
            ...hazardReplacedWarning(month, '13º'),
            ...uncalculatedMedicalWarning(input, context),
            ...(withMedical ? ['13º: CBPM descontada pela LC nº 644/1989, art. 10. Falta conferir em contracheque a base e o momento do desconto (P-05).'] : []),
            ...(informedMedicalCents === undefined && medicalWithheldCents > 0
                ? [`13º: a simulação supõe ${money(medicalWithheldCents)} de CBPM já descontada na 1ª parte. Informe o valor do contracheque.`] : []),
            ...(medicalToCompensateCents > 0 ? [`13º: a CBPM já descontada passa da devida em ${money(medicalToCompensateCents)}. A diferença fica para compensar à parte.`] : []),
            ...excludedParcelWarnings(context, '13º'),
            ...(manualCents === undefined ? separateCeilingWarning(context, uncappedCents, limitCents, '13º') : []),
        ],
        source: rule.settlement_source ?? rule.source,
        sources: [
            ...(rule.settlement_source ? [{ label: '1ª parte e acerto', source: rule.source }] : []),
            ...(month.organicCompensationCents > 0 && rule.organic_compensation_source
                ? [{ label: 'Compensação orgânica no 13º', source: rule.organic_compensation_source }] : []),
        ],
        pension: {
            base: centsToCurrency(context.contributoryOf(pensionBaseCents)),
            rate: context.pensionRate,
            amount: centsToCurrency(pensionDueCents),
            advanceAmount: centsToCurrency(withheldCents),
            totalAmount: centsToCurrency(pensionCents),
            source: context.pensionSource,
        },
        ...(withMedical ? { medical: {
            base: centsToCurrency(medicalBaseCents),
            rate: context.medicalRate,
            amount: centsToCurrency(medicalDueCents),
            advanceAmount: centsToCurrency(medicalWithheldCents),
            totalAmount: centsToCurrency(medicalCents),
            source: rule.medical_source ?? rule.source,
        } } : {}),
        incomeTax: tax.memory,
    };
}

export const calculateMilitaryThirteenth = (input: MilitaryThirteenthInput, context: MilitaryExtraPayContext): MilitaryThirteenthMemory =>
    input.part === 'adiantamento' ? calculateAdvance(input, context) : calculateSettlement(input, context);
