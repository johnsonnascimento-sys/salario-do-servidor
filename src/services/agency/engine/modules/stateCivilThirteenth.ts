import type { StateCivilAverageMemory, StateCivilThirteenthInput } from '../../../../types/stateCivilEvents';
import type { StateCivilParcel, StateCivilPayrollInput, StateCivilRubric } from '../../../../types/stateCivilPayroll';
import { addDecimal, centsToCurrency, dec, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { ALIMONY_ID } from './stateCivilAlimony';
import {
    closeStateCivilEvent, formatStateCompetence, missingTableMessage, referenceParcels, requireStateCivilEventRubric, resolveReference,
    stateCivilContributionParts, stateCivilEventBases, stateCivilEventCandidate, stateCivilEventIncidence, stateCivilEventNotice, stateCivilEventPendencies, type StateCivilEventContext, type StateCivilEventResult,
} from './stateCivilEvents';
import { closeStateCivilCents, percentOfCents } from './stateCivilParcels';
import { stateCivilPermanenceOn } from './stateCivilPermanence';
import { resolveStateCivilPeriods } from './stateCivilServiceTime';
import { SUBSTITUTION_IDS } from './stateCivilSubstitution';
import { composeExtraBase, informedExtraCents, isExtraIncluded, manualExtraCents } from './stateExtraComposition';
import { requireRule } from './stateRuleVersions';
import { countThirteenthTwelfths, type ThirteenthTwelfths } from './stateThirteenthTwelfths';

export const THIRTEENTH_ID = 'decimo_terceiro';
const TARGET = '13º';
/** O 13º é de um doze avos por mês (LC nº 644/1989, arts. 1º e 2º): a conta fecha em centavos uma vez, no fim. */
const MONTHS = 12;

const twelfthsToReais = (value: number) => divDecimal(value, MONTHS * 100);
const previousCompetence = (competence: string) => new Date(Date.UTC(Number(competence.slice(0, 4)), Number(competence.slice(5)) - 2, 1)).toISOString().slice(0, 7);
const lastDay = (competence: string) => new Date(Date.UTC(Number(competence.slice(0, 4)), Number(competence.slice(5)), 0)).toISOString().slice(0, 10);
const money = (cents: number) => centsToCurrency(cents).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }).replace(/\u00a0/g, ' ');

/** Dias de serviço do ano. Não supõe ano inteiro: a pessoa responde. */
function resolveService(thirteenth: StateCivilThirteenthInput, competence: string, minDays: number): ThirteenthTwelfths {
    const year = Number(competence.slice(0, 4));
    if (typeof thirteenth.fullYear !== 'boolean') throw new Error(`${TARGET}: diga se você trabalhou o ano inteiro de ${year}.`);
    const { startDate, endDate, unpaidPeriods = [] } = thirteenth;
    if (!thirteenth.fullYear && !startDate && !endDate && unpaidPeriods.length === 0) {
        throw new Error(`${TARGET}: informe o ingresso, o último dia de serviço ou o afastamento sem vencimentos.`);
    }
    const service = countThirteenthTwelfths(year, thirteenth.fullYear ? {} : { startDate, endDate, unpaidPeriods }, minDays);
    const leaving = !thirteenth.fullYear && endDate;
    if (leaving && endDate > lastDay(competence)) throw new Error(`${TARGET}: a saída é depois de ${formatStateCompetence(competence)}. Escolha o mês do acerto.`);
    if (!leaving && Number(competence.slice(5)) < MONTHS) throw new Error(`${TARGET}: o acerto sai em dezembro ou depois da saída. Informe o último dia de serviço ou troque o mês.`);
    if (service.lastServedMonth === 0) throw new Error(`${TARGET}: não há dias de serviço em ${year} com os dados informados.`);
    return service;
}

/** Valor da parcela variável no mês de referência. Da substituição, só os dias daquele mês. */
function referenceAmountCents(id: string, context: StateCivilEventContext, parcels: StateCivilParcel[], reference: string): number {
    if (!SUBSTITUTION_IDS.includes(id)) return sumClosedCents(parcels.filter(parcel => parcel.id === id).map(parcel => roundHalfUpToCents(parcel.amount)));
    const days = context.parcels.flatMap(parcel => parcel.id === id ? parcel.segments ?? [] : []).filter(item => item.competence === reference);
    return closeStateCivilCents(context.rules, id, days.reduce(
        (total, item) => addDecimal(total, divDecimal(mulDecimal(item.difference, item.paidDays), item.divisor)), dec(0)));
}

/**
 * Quinquênios e sexta-parte sobre a média da parcela que entra nos dois, como a designação em substituição. Usa o tempo do
 * mês de referência. O valor segue em doze avos de centavo, e o 13º fecha uma vez.
 */
function averageAddons(rubric: StateCivilRubric, twelfths: number, { rules, input }: StateCivilEventContext, reference: string): number {
    if (!input.serviceTime || rubric.bases.service_time !== 'yes') return 0;
    const rule = requireRule(rules.service_time.versions, reference, 'Tempo de serviço');
    const { periods, sixthPart } = resolveStateCivilPeriods(input.serviceTime, rule, reference);
    const quinquennia = divDecimal(mulDecimal(twelfths, mulDecimal(rule.quinquennium_percent, periods)), 100);
    const sixth = sixthPart && rubric.bases.sixth_part === 'yes' ? divDecimal(addDecimal(twelfths, quinquennia), rule.sixth_part_divisor) : dec(0);
    return roundHalfUpToCents(divDecimal(addDecimal(quinquennia, sixth), 100));
}

interface AverageResult {
    memory: StateCivilAverageMemory;
    /** Valor usado e partes, em doze avos de centavo. */
    twelfths: number;
    pensionTwelfths: number;
    medicalTwelfths: number;
}

/** Média do ano e, no ano completo, o maior entre ela e o mês de referência (LC nº 644/1989, art. 1º, §§ 2º e 3º). */
function averageOf(
    rubric: StateCivilRubric, thirteenth: StateCivilThirteenthInput, context: StateCivilEventContext, parcels: StateCivilParcel[], reference: string, complete: boolean,
): AverageResult[] {
    const { id, label } = rubric;
    const info = thirteenth.averages?.[id] ?? {};
    const byDay = SUBSTITUTION_IDS.includes(id);
    const referenceCents = referenceAmountCents(id, context, parcels, reference);
    const received = referenceCents > 0 || (byDay && context.parcels.some(parcel => parcel.id === id));
    const year = reference.slice(0, 4);
    let totalCents: number;
    let monthlyCents: number | undefined;
    if (byDay) {
        if (received && info.total === undefined) throw new Error(`${TARGET}: informe quanto você recebeu em ${year} de ${label}, com este mês.`);
        totalCents = informedExtraCents(info.total, `${TARGET}: total de ${label}`) ?? 0;
    } else {
        if (received && info.months === undefined) throw new Error(`${TARGET}: informe em quantos meses de ${year} você recebeu ${label}.`);
        const months = info.months ?? 0;
        if (!Number.isInteger(months) || months < 0 || months > MONTHS) throw new Error(`${TARGET}: meses de ${label} devem ir de 0 a ${MONTHS}.`);
        monthlyCents = referenceCents || (informedExtraCents(info.monthly, `${TARGET}: valor mensal de ${label}`) ?? 0);
        if (months > 0 && monthlyCents === 0) throw new Error(`${TARGET}: informe o valor mensal de ${label}.`);
        totalCents = months * monthlyCents;
    }
    const baseTwelfths = complete ? Math.max(totalCents, referenceCents * MONTHS) : totalCents;
    if (baseTwelfths === 0) return [];
    const addons = averageAddons(rubric, baseTwelfths, context, reference);
    const twelfths = baseTwelfths + addons;
    const included = isExtraIncluded(thirteenth, id, true);
    const parts = stateCivilContributionParts(rubric, twelfths, context.input);
    const closed = (value: number) => centsToCurrency(closeStateCivilCents(context.rules, THIRTEENTH_ID, twelfthsToReais(value)));
    return [{
        memory: {
            id, label, included, average: closed(totalCents), used: closed(twelfths),
            ...(byDay ? { total: centsToCurrency(totalCents) } : { months: info.months ?? 0, monthly: centsToCurrency(monthlyCents ?? 0) }),
            ...(complete && { reference: centsToCurrency(referenceCents) }),
            ...(addons > 0 && { addons: closed(addons) }),
        },
        twelfths: included ? twelfths : 0,
        pensionTwelfths: included ? parts.pensionCents : 0,
        medicalTwelfths: included ? parts.medicalCents : 0,
    }];
}

/** Opção de "Personalizar": abono de permanência sobre a SPPREV do próprio 13º. */
export const THIRTEENTH_PERMANENCE_ID = 'abono_sobre_13';

const permanentBase = (thirteenth: StateCivilThirteenthInput, input: StateCivilPayrollInput, parcels: StateCivilParcel[]) => composeExtraBase(
    parcels.flatMap(parcel => {
        const incidence = stateCivilEventIncidence(parcel, 'thirteenth', TARGET);
        return incidence === 'no' || incidence === 'average' ? [] : [stateCivilEventCandidate(parcel, input, incidence === 'yes')];
    }), thirteenth, TARGET);

/** Antecipação: percentual das parcelas permanentes do mês anterior, sem desconto (Decreto nº 70.310/2025, art. 1º, I). */
function calculateAdvance(context: StateCivilEventContext, thirteenth: StateCivilThirteenthInput, rubric: StateCivilRubric): StateCivilEventResult {
    const { rules, competence, input } = context;
    const rule = requireRule(rules.thirteenth.versions, competence, TARGET);
    const { reference, missing } = resolveReference(context, previousCompetence(competence));
    const parcels = referenceParcels(context, reference);
    const composed = permanentBase(thirteenth, input, parcels);
    // O AQ e os adicionais acompanham a parcela sobre a qual incidem: basta citar a parcela.
    const temporary = parcels.filter(parcel => parcel.nature === 'nao_incorporada' && parcel.origin !== 'qualificacao' && parcel.origin !== 'tempo_servico'
        && composed.composition.some(row => row.key === parcel.id && row.included)).map(parcel => parcel.label);
    const joinedThisYear = [thirteenth.startDate, input.serviceTime && 'admissionDate' in input.serviceTime ? input.serviceTime.admissionDate : undefined]
        .some(date => date?.slice(0, 4) === competence.slice(0, 4));
    const manualCents = manualExtraCents(thirteenth, `${TARGET}, antecipação`);
    const creditLabel = `Antecipação do ${rubric.label}`;
    const notice = stateCivilEventNotice(THIRTEENTH_ID, creditLabel);
    const closed = closeStateCivilEvent(context, THIRTEENTH_ID, {
        rubric, creditLabel, source: rule.source, composition: composed.composition,
        amounts: {
            computedCents: closeStateCivilCents(rules, THIRTEENTH_ID, percentOfCents(composed.totalCents, rule.advance_percent)),
            pensionCents: 0, medicalCents: 0, manualCents,
        },
        detail: { thirteenth: {
            part: 'antecipacao', year: Number(competence.slice(0, 4)), referenceCompetence: reference,
            permanentBase: centsToCurrency(composed.totalCents), advancePercent: rule.advance_percent, averages: [],
        } },
    });
    return {
        ...closed,
        pendencies: [...closed.pendencies, ...stateCivilEventPendencies(context, { ...rubric, pending: undefined }, 'thirteenth', thirteenth, composed.composition, [])],
        notices: [
            ...(missing ? [notice('tabela', missingTableMessage(missing, reference))] : []),
            ...(temporary.length > 0 && manualCents === undefined ? [notice('nao_incorporadas',
                `A antecipação inclui parcela não incorporada: ${temporary.join(', ')}. O decreto não deixa claro se ela entra agora ou só no acerto. Se o demonstrativo não trouxer, retire em Personalizar.`)] : []),
            ...(joinedThisYear && manualCents === undefined ? [notice('proporcao',
                `Você entrou neste ano. A conta paga ${rule.advance_percent}%, sem proporção pelos meses. O 13º de quem entrou no ano é proporcional, e o acerto compensa a diferença.`)] : []),
            ...(context.alimony?.mode === 'percentual' ? [notice('pensao', 'A antecipação sai sem pensão alimentícia, que é descontada no acerto, sobre o 13º inteiro. Confira a decisão.')] : []),
        ],
    };
}

/** Acerto: 13º do ano, com descontos sobre o total, menos a antecipação, abatida uma única vez. */
function calculateSettlement(context: StateCivilEventContext, thirteenth: StateCivilThirteenthInput, rubric: StateCivilRubric): StateCivilEventResult {
    const { rules, competence, input, config } = context;
    const rule = requireRule(rules.thirteenth.versions, competence, TARGET);
    const service = resolveService(thirteenth, competence, rule.min_days_per_month);
    if (thirteenth.advanceReceived === undefined) throw new Error(`${TARGET}: informe quanto você já recebeu de antecipação. Se não recebeu, informe 0.`);
    const advanceCents = informedExtraCents(thirteenth.advanceReceived, `${TARGET}: antecipação recebida`) ?? 0;

    const year = competence.slice(0, 4);
    // O mês da folha é o último trabalhado, salvo saída ou afastamento anterior (art. 2º, § 1º, e art. 3º).
    const { reference, missing } = resolveReference(context, `${year}-${String(service.lastServedMonth).padStart(2, '0')}`);
    const parcels = referenceParcels(context, reference);
    const composed = permanentBase(thirteenth, input, parcels);
    const averages = rules.rubrics.filter(item => item.bases.thirteenth === 'average')
        .flatMap(item => averageOf(item, thirteenth, context, parcels, reference, service.complete));

    const twelfths = service.countedMonths.length;
    const close = (permanentCents: number, pick: (item: AverageResult) => number) => closeStateCivilCents(rules, THIRTEENTH_ID,
        twelfthsToReais(sumClosedCents([permanentCents * twelfths, ...averages.map(pick)])));
    const own = {
        computedCents: close(composed.totalCents, item => item.twelfths),
        pensionCents: close(composed.pensionCents, item => item.pensionTwelfths),
        medicalCents: close(composed.medicalCents, item => item.medicalTwelfths),
        manualCents: manualExtraCents(thirteenth, TARGET),
    };
    // O abono entra no IAMSPE e no imposto do 13º, e fica fora da SPPREV, como no mês.
    const permanenceCents = stateCivilPermanenceOn(input, rules, config, competence, stateCivilEventBases(rubric, own).spprev)?.cents ?? 0;
    const paysPermanence = permanenceCents > 0 && isExtraIncluded(thirteenth, THIRTEENTH_PERMANENCE_ID, false);
    const amounts = !paysPermanence ? own
        : { ...own, computedCents: own.computedCents + permanenceCents, medicalCents: own.medicalCents + permanenceCents };
    const grossCents = amounts.manualCents ?? amounts.computedCents;
    const deductedCents = Math.min(advanceCents, grossCents);
    const alimonyPaidCents = informedExtraCents(thirteenth.alimonyPaid, `${TARGET}: pensão já descontada`);

    const complementary = rules.thirteenth.complementary_pension;
    const paysComplementary = (input.pension?.complementaryPercent ?? 0) > 0;
    if (paysComplementary && !complementary) throw new Error(`${TARGET}: falta cadastrar se a SP-PREVCOM incide sobre ele.`);
    const withComplementary = thirteenth.complementaryPension ?? complementary?.default ?? false;
    const composition = [...composed.composition, ...averages.map(({ memory }) => ({ key: memory.id, label: `${memory.label}: média do ano`, amount: memory.used, included: memory.included })),
        ...(permanenceCents > 0 ? [{ key: THIRTEENTH_PERMANENCE_ID, label: 'Abono de permanência sobre a SPPREV do 13º', amount: centsToCurrency(permanenceCents), included: paysPermanence }] : [])];
    const closed = closeStateCivilEvent(context, THIRTEENTH_ID, {
        rubric, creditLabel: rubric.label, source: rule.source, amounts, composition,
        discount: {
            event: { tax: '13', suffix: TARGET }, bases: stateCivilEventBases(rubric, amounts),
            input: paysComplementary && !withComplementary ? { ...input, pension: { ...input.pension!, complementaryPercent: 0 } } : input,
        },
        alimonyPaidCents: advanceCents > 0 ? alimonyPaidCents : undefined,
        others: deductedCents === 0 ? [] : [{
            id: 'antecipacao_13', label: 'Antecipação do 13º já recebida', base: centsToCurrency(advanceCents), amount: centsToCurrency(deductedCents), source: rule.source,
        }],
        detail: { thirteenth: {
            part: 'acerto', year: Number(year), referenceCompetence: reference, permanentBase: centsToCurrency(composed.totalCents),
            advancePercent: rule.advance_percent, countedMonths: service.countedMonths, ...(!service.complete && { servedDays: service.servedDays }),
            averages: averages.map(item => item.memory), advanceReceived: centsToCurrency(advanceCents),
        } },
    });
    const notice = stateCivilEventNotice(THIRTEENTH_ID, rubric.label);
    const complementarySubjects = !withComplementary ? [rubric.label]
        : closed.event.discounts.filter(item => item.id === 'previdencia_complementar' && item.amount > 0).map(item => item.label);
    const netBases = [...(input.situation === 'so_comissao' ? [] : ['spprev' as const]), ...(input.health?.contributes ? ['iamspe' as const] : []), 'irrf' as const];
    return {
        ...closed,
        pendencies: [
            ...closed.pendencies,
            ...stateCivilEventPendencies(context, rubric, 'thirteenth', thirteenth, composition, netBases),
            ...(complementary && paysComplementary && withComplementary === complementary.default
                ? complementarySubjects.map(subject => ({ id: complementary.pending_id, subject, affectsNet: true })) : []),
        ],
        notices: [
            ...(missing ? [notice('tabela', missingTableMessage(missing, reference))] : []),
            ...(permanenceCents > 0 && !paysPermanence ? [notice('abono',
                'A conta não paga abono sobre a SPPREV do 13º. A lei não diz se ele cobre essa contribuição. Se o seu demonstrativo traz, marque em Personalizar.')] : []),
            ...(averages.length > 0 && !service.complete ? [notice('media', 'No ano incompleto, a parcela variável entra só pela média do ano.')] : []),
            ...(averages.some(item => SUBSTITUTION_IDS.includes(item.memory.id)) ? [notice('substituicao',
                'A média da substituição usa os valores recebidos no ano, sem atualizar para a tabela de dezembro.')] : []),
            ...(input.qualification && averages.some(item => item.memory.addons !== undefined) ? [notice('substituicao_aq',
                'O AQ não entra na média da designação. Os quinquênios e a sexta-parte entram.')] : []),
            ...(advanceCents > deductedCents ? [notice('devolucao', `A antecipação passa do 13º devido em ${money(advanceCents - deductedCents)}. A diferença é compensada com a folha.`)] : []),
            ...(advanceCents > 0 && alimonyPaidCents === undefined && closed.event.discounts.some(item => item.id === ALIMONY_ID && item.amount > 0) ? [notice('pensao',
                'A pensão incide sobre o 13º inteiro. Se parte já saiu na antecipação, informe quanto.')] : []),
            ...(closed.netCents < 0 ? [notice('saldo', 'Os descontos passam do saldo do 13º e reduzem o líquido da folha.')] : []),
        ],
    };
}

/** 13º salário, fora da folha do mês, com bases e Imposto de Renda próprios. */
export function calculateStateCivilThirteenth(context: StateCivilEventContext): StateCivilEventResult | undefined {
    const { thirteenth } = context.input;
    if (!thirteenth) return undefined;
    const rubric = requireStateCivilEventRubric(context.rules, THIRTEENTH_ID, TARGET);
    return thirteenth.part === 'antecipacao' ? calculateAdvance(context, thirteenth, rubric) : calculateSettlement(context, thirteenth, rubric);
}
