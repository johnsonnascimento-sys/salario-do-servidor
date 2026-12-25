import type { MilitaryVacationInput, MilitaryVacationMemory } from '../../../../types/militaryPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { ALIMONY_DEDUCTION, ALIMONY_EXTRA, alimonyShare, isAlimonyIncluded, solveAlimony } from './militaryAlimony';
import { composeExtraBase, contributionBase, manualExtraCents, manualExtraWarning } from './militaryExtraComposition';
import { FULL_VACATION_DAYS } from './militaryExtraInputs';
import { capToCeiling, excludedParcelWarnings, permanenceWarning, separateCeilingWarning, hazardReplacedWarning, formatCompetence, type MilitaryExtraPayContext } from './militaryExtraContext';
import { calculateMilitarySeparateIncomeTax } from './militaryIncomeTax';
import { PERMANENCE_KEY } from './militaryPermanence';
import { closeRubricCents } from './militaryRounding';
import { requireRule } from './militaryRules';
import { parseUtcDate } from './militaryServiceTime';

/** Distância, em meses, a partir da qual a data de início das férias parece engano. */
const MAX_MONTHS_FROM_PAYMENT = 2;

const monthsApart = (left: string, right: string) => {
    const index = (competence: string) => Number(competence.slice(0, 4)) * 12 + Number(competence.slice(5, 7));
    return Math.abs(index(left) - index(right));
};

/** 1/3 de férias sobre a retribuição do início do gozo, proporcional aos dias (Decreto nº 29.439/1988). */
export function calculateMilitaryVacation(input: MilitaryVacationInput, context: MilitaryExtraPayContext): MilitaryVacationMemory {
    const { params, rules, current } = context;
    const config = rules.vacation;
    if (!config) throw new Error('1/3 de férias não disponível para esta folha.');
    if (input.startDate) parseUtcDate(input.startDate, 'o início das férias');
    const referenceCompetence = input.startDate ? input.startDate.slice(0, 7) : current.competence;
    const rule = requireRule(config.versions, referenceCompetence, config.label);
    const fullDays = rule.full_days ?? FULL_VACATION_DAYS;
    const days = Number(input.days);
    if (!Number.isInteger(days) || days < 1 || days > fullDays) {
        throw new Error(`${config.label}: informe de 1 a ${fullDays} dias de férias.`);
    }
    const month = referenceCompetence === current.competence ? current : context.composeMonth(referenceCompetence);
    if (!month) throw new Error(`${config.label}: não há tabela cadastrada para ${formatCompetence(referenceCompetence)}, mês de início das férias.`);

    const { fixed } = month;
    const parcel = (key: string, label: string, cents: number, byDefault = true, medicalCents = cents) => ({ key, label, cents, medicalCents, byDefault });
    const composed = composeExtraBase([
        parcel('padrao', 'Padrão', fixed.salaryCents),
        parcel('retp', fixed.gratification.model.gratificationLabel ?? 'RETP', fixed.gratificationCents),
        parcel('pro_labore', fixed.proLabore?.memory.label ?? '', fixed.proLaboreCents),
        parcel('insalubridade', rules.hazard_pay.label, fixed.hazard.cents),
        parcel('quinquenio', fixed.serviceTime?.label ?? '', fixed.atsCents),
        parcel('sexta_parte', fixed.serviceTime?.sixthLabel ?? '', fixed.sixthCents),
        parcel('representacao_incorporada', 'Representação incorporada', month.incorporatedCents, true, 0),
        parcel('compensacao_organica', rules.organic_compensation?.label ?? '', month.organicCompensationCents),
        parcel('representacao_mantida', 'Representação mantida nas férias', input.representationKept ? month.representationCents : 0, true, 0),
        parcel('aulas', 'Aulas em cursos da PM', context.classes?.amountCents ?? 0, false),
        parcel(PERMANENCE_KEY, rules.permanence_allowance?.label ?? '', context.permanenceCents, true, 0),
        ...context.manualCredits.map(item => parcel(`avulsa:${item.id}`, item.label, item.cents, false, item.inMedical ? item.cents : 0)),
    ], input, config.label);
    const uncappedCents = composed.totalCents;
    const baseCents = capToCeiling(context, uncappedCents);
    const manualCents = manualExtraCents(input, config.label);
    const grossCents = manualCents ?? roundHalfUpToCents(
        mulDecimal(divDecimal(divDecimal(baseCents, 100), rule.divisor), divDecimal(days, fullDays)),
    );
    // CBPM do terço (Decreto nº 29.439/1988, art. 8º, c/c Lei nº 452/1974, Título III). Não deduz do IRRF.
    const medicalRule = context.medicalOn && rule.medical_withheld === true;
    const withMedical = medicalRule && (input.medicalIncluded ?? rule.medical_default_included ?? true);
    const medicalBaseCents = withMedical ? contributionBase(grossCents, composed.totalCents, composed.medicalCents) : 0;
    const medicalCents = closeRubricCents(rules, 'cbpm', mulDecimal(divDecimal(medicalBaseCents, 100), context.medicalRate));
    const taxWith = (alimonyDeductionCents: number) => calculateMilitarySeparateIncomeTax(
        params, 'ferias', grossCents, 0, context.dependentsCents,
        { zeroUpToExemptIncome: rule.zero_tax_up_to_exempt_income, alimonyDeductionCents });
    const plan = context.alimony && isAlimonyIncluded(context.alimony, ALIMONY_EXTRA.vacation, true) ? context.alimony : undefined;
    const monthlyTax = plan?.vacationReducesMonthlyTax === true;
    const solved = plan && solveAlimony(plan, monthlyTax ? () => taxWith(0) : taxWith, taxCents =>
        alimonyShare(plan, grossCents - (isAlimonyIncluded(plan, ALIMONY_DEDUCTION.medical, false) ? medicalCents : 0) - (isAlimonyIncluded(plan, ALIMONY_DEDUCTION.incomeTax, true) ? taxCents : 0)));
    const tax = solved?.tax ?? taxWith(0);
    const alimonyCents = solved?.alimonyCents ?? 0;

    return {
        label: config.label,
        days,
        fullDays,
        referenceCompetence,
        base: centsToCurrency(baseCents),
        components: composed.selected.map(({ label, cents }) => ({ label, amount: centsToCurrency(cents) })),
        composition: composed.composition,
        ...(manualCents !== undefined ? { manual: true } : {}),
        gross: centsToCurrency(grossCents),
        lines: [
            { label: config.label, credit: centsToCurrency(grossCents) },
            ...(medicalCents > 0 ? [{ label: 'CBPM das férias', debit: centsToCurrency(medicalCents) }] : []),
            ...(tax.taxCents > 0 ? [{ label: 'IRRF das férias', debit: centsToCurrency(tax.taxCents) }] : []),
            ...(alimonyCents > 0 ? [{ label: `${plan!.label} sobre as férias`, debit: centsToCurrency(alimonyCents) }] : []),
        ],
        ...(alimonyCents > 0 ? { alimonyAmount: centsToCurrency(alimonyCents), ...(monthlyTax ? { alimonyReducesMonthlyTax: true } : {}) } : {}),
        notes: [
            'O imposto é calculado à parte. O terço não entra no 13º.',
            ...(rule.pension_checked ? ['Sem previdência: a LC nº 1.013/2007 só inclui o 13º (art. 9º) e exclui vantagem não incorporável (art. 7º, § 1º, item 8).'] : []),
            ...(monthlyTax && alimonyCents > 0 && plan!.hasTitle ? ['A pensão sobre o terço reduz o IRRF do mês, como no demonstrativo conferido.'] : []),
            'Os dias são os informados: a simulação não confere o direito nem o fracionamento das férias.',
        ],
        pending: [
            ...(rule.pension_checked ? [] : rule.pension_exclusion_source
                ? [`${config.label}: sem previdência, porque a LC nº 1.013/2007 só inclui o 13º (art. 9º) e exclui vantagem não incorporável (art. 7º, § 1º, item 8). Falta conferir em holerite (P-06).`]
                : [`${config.label}: calculado sem previdência${context.medicalOn ? ' e sem CBPM' : ''}, porque o desconto não está confirmado (P-06). O líquido pode ser menor.`]),
            ...(withMedical ? [`${config.label}: CBPM descontada pelo Decreto nº 29.439/1988, art. 8º. Falta conferir em holerite (P-06).`]
                : medicalRule && rule.medical_default_included === false
                    ? [`${config.label}: sem CBPM, como em um demonstrativo de 10/2026. O Decreto nº 29.439/1988, art. 8º, prevê o desconto, que pode vir em outra folha (P-06). Para descontar, use Personalizar cálculo.`]
                : medicalRule ? [`${config.label}: a CBPM foi retirada em Personalizar cálculo. O Decreto nº 29.439/1988, art. 8º, prevê o desconto. O líquido pode ser menor.`] : []),
            ...(month.representationCents > 0 && input.representationKept === undefined
                ? [`${config.label}: a representação não incorporada ficou fora. Informe se ela continua sendo paga nas férias.`] : []),
            ...(context.classes && !composed.selected.some(item => item.key === 'aulas')
                ? [`${config.label}: as aulas ficaram fora, porque não há regra confirmada para incluí-las.`] : []),
            ...(context.substitution?.cents ? [`${config.label}: a substituição ficou fora. Ela só continua nas férias depois de um ano de exercício (Decreto nº 39.169/1994, art. 5º, § 1º). Se for o caso, informe o bruto do holerite.`] : []),
            ...permanenceWarning(composed.selected, config.label),
            ...composed.pending,
            ...(manualCents !== undefined ? [manualExtraWarning(config.label)] : []),
            ...(monthsApart(referenceCompetence, current.competence) > MAX_MONTHS_FROM_PAYMENT
                ? [`${config.label}: as férias começam em ${formatCompetence(referenceCompetence)}, longe do mês desta folha. Confira a data.`] : []),
            ...hazardReplacedWarning(month, config.label),
            ...excludedParcelWarnings(context, config.label),
            ...(manualCents === undefined ? separateCeilingWarning(context, uncappedCents, context.ceiling?.limitCents, config.label) : []),
        ],
        source: rule.source,
        ...(rule.pension_exclusion_source ? { sources: [{ label: 'Férias fora da previdência', source: rule.pension_exclusion_source }] } : {}),
        ...(withMedical ? { medical: {
            base: centsToCurrency(medicalBaseCents), rate: context.medicalRate, amount: centsToCurrency(medicalCents), source: rule.source,
        } } : {}),
        incomeTax: tax.memory,
    };
}
