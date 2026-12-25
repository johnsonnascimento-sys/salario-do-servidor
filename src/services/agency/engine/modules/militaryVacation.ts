import type { MilitaryVacationInput, MilitaryVacationMemory } from '../../../../types/militaryPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { ALIMONY_DEDUCTION, ALIMONY_EXTRA, alimonyShare, isAlimonyIncluded, solveAlimony } from './militaryAlimony';
import { FULL_VACATION_DAYS } from './militaryExtraInputs';
import { capToCeiling, excludedParcelWarnings, separateCeilingWarning, hazardReplacedWarning, formatCompetence, type MilitaryExtraPayContext } from './militaryExtraContext';
import { calculateMilitarySeparateIncomeTax } from './militaryIncomeTax';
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
    const components = ([
        ['Padrão', fixed.salaryCents],
        [fixed.gratification.model.gratificationLabel ?? 'RETP', fixed.gratificationCents],
        [fixed.proLabore?.memory.label ?? '', fixed.proLaboreCents],
        [rules.hazard_pay.label, fixed.hazard.cents],
        [fixed.serviceTime?.label ?? '', fixed.atsCents],
        [fixed.serviceTime?.sixthLabel ?? '', fixed.sixthCents],
        ['Representação incorporada', month.incorporatedCents],
        [rules.organic_compensation?.label ?? '', month.organicCompensationCents],
        ['Representação mantida nas férias', input.representationKept ? month.representationCents : 0],
    ] as [string, number][]).filter(([, cents]) => cents > 0);
    const uncappedCents = sumClosedCents(components.map(([, cents]) => cents));
    const baseCents = capToCeiling(context, uncappedCents);
    const grossCents = roundHalfUpToCents(
        mulDecimal(divDecimal(divDecimal(baseCents, 100), rule.divisor), divDecimal(days, fullDays)),
    );
    const taxWith = (alimonyDeductionCents: number) => calculateMilitarySeparateIncomeTax(
        params, 'ferias', grossCents, 0, context.dependentsCents,
        { zeroUpToExemptIncome: rule.zero_tax_up_to_exempt_income, alimonyDeductionCents });
    const plan = context.alimony && isAlimonyIncluded(context.alimony, ALIMONY_EXTRA.vacation, true) ? context.alimony : undefined;
    const solved = plan && solveAlimony(plan, taxWith, taxCents =>
        alimonyShare(plan, grossCents - (isAlimonyIncluded(plan, ALIMONY_DEDUCTION.incomeTax, true) ? taxCents : 0)));
    const tax = solved?.tax ?? taxWith(0);
    const alimonyCents = solved?.alimonyCents ?? 0;

    return {
        label: config.label,
        days,
        fullDays,
        referenceCompetence,
        base: centsToCurrency(baseCents),
        components: components.map(([label, cents]) => ({ label, amount: centsToCurrency(cents) })),
        gross: centsToCurrency(grossCents),
        lines: [
            { label: config.label, credit: centsToCurrency(grossCents) },
            ...(tax.taxCents > 0 ? [{ label: 'IRRF das férias', debit: centsToCurrency(tax.taxCents) }] : []),
            ...(alimonyCents > 0 ? [{ label: `${plan!.label} sobre as férias`, debit: centsToCurrency(alimonyCents) }] : []),
        ],
        ...(alimonyCents > 0 ? { alimonyAmount: centsToCurrency(alimonyCents) } : {}),
        notes: [
            'O imposto é calculado à parte. O terço não entra no 13º.',
            'Os dias são os informados: a simulação não confere o direito nem o fracionamento das férias.',
        ],
        pending: [
            `${config.label}: calculado sem previdência${context.medicalOn ? ' e sem CBPM' : ''}, porque o desconto não está confirmado (P-06). O líquido pode ser menor.`,
            ...(month.representationCents > 0 && input.representationKept === undefined
                ? [`${config.label}: a representação não incorporada ficou fora. Informe se ela continua sendo paga nas férias.`] : []),
            ...(context.classes ? [`${config.label}: as aulas ficaram fora, porque não há regra confirmada para incluí-las.`] : []),
            ...(monthsApart(referenceCompetence, current.competence) > MAX_MONTHS_FROM_PAYMENT
                ? [`${config.label}: as férias começam em ${formatCompetence(referenceCompetence)}, longe do mês desta folha. Confira a data.`] : []),
            ...hazardReplacedWarning(month, config.label),
            ...excludedParcelWarnings(context, config.label),
            ...separateCeilingWarning(context, uncappedCents, context.ceiling?.limitCents, config.label),
        ],
        source: rule.source,
        incomeTax: tax.memory,
    };
}
