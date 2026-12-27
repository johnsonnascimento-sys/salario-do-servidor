import type { MilitaryAlimonyInput, MilitaryAlimonyMemory, MilitaryPayrollRules } from '../../../../types/militaryPayroll';
import { centsToCurrency, roundHalfUpToCents } from '../decimalPrecision';
import { isTruncatedRubric } from './militaryRounding';
import { requireRule } from './militaryRules';
import type { StateAlimonyPlan as MilitaryAlimonyPlan } from './stateAlimony';

export {
    alimonyRows,
    alimonyRowsCents,
    alimonyShare,
    isAlimonyIncluded,
    solveAlimony,
    type StateAlimonyParcel as MilitaryAlimonyParcel,
    type StateAlimonyPlan as MilitaryAlimonyPlan,
} from './stateAlimony';

/** Abatimentos da base. O que começa marcado vem da regra (`included_default`) ou do padrão de quem chama. */
export const ALIMONY_DEDUCTION = {
    abate: 'abate_teto',
    pension: 'spprev',
    medical: 'cbpm',
    incomeTax: 'irrf',
    municipalTax: 'ir_municipal',
} as const;
export const ALIMONY_EXTRA = { thirteenth: 'decimo', vacation: 'ferias' } as const;

const cents = (value: number | undefined, label: string) => {
    const amount = value ?? 0;
    if (!Number.isFinite(amount) || amount < 0) throw new Error(`${label}: valor inválido.`);
    return roundHalfUpToCents(amount);
};

/** Escolhas validadas da pensão; `undefined` quando não há o que calcular. */
export function resolveMilitaryAlimony(
    input: MilitaryAlimonyInput | undefined,
    rules: MilitaryPayrollRules,
    competence: string,
): MilitaryAlimonyPlan | undefined {
    if (!input) return undefined;
    const label = rules.alimony?.label ?? 'Pensão alimentícia';
    const mode = input.mode ?? 'fixo';
    const fixedCents = mode === 'fixo' ? cents(input.amount, label) : 0;
    const percent = mode === 'percentual' ? input.percent ?? 0 : 0;
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) throw new Error(`${label}: percentual inválido.`);
    if (mode === 'fixo' && fixedCents === 0) return undefined;
    const rule = requireRule(rules.alimony?.versions, competence, label);
    return {
        label, source: rule.source, mode, percent, fixedCents, hasTitle: input.hasLegalTitle,
        included: input.included ?? {},
        defaults: rule.included_default ?? {},
        vacationReducesMonthlyTax: rule.vacation_reduces_monthly_tax === true,
        truncate: isTruncatedRubric(rules, 'pensao_alimenticia'),
        otherBaseCents: cents(input.otherBase, label),
        otherDeductionsCents: cents(input.otherDeductions, label),
    };
}

/** Ressalvas e memória da pensão. */
export function describeMilitaryAlimony(
    plan: MilitaryAlimonyPlan,
    amounts: { monthlyCents: number; thirteenthCents: number; vacationCents: number },
    context: { thirteenth: boolean; vacation: boolean; manualDiscounts?: string[] },
    composition?: MilitaryAlimonyMemory['composition'],
): MilitaryAlimonyMemory {
    const { label } = plan;
    const fixed = plan.mode === 'fixo';
    const pending = [
        ...(plan.hasTitle === undefined
            ? [`${label}: informe se ela deve ser deduzida do Imposto de Renda mensal. Sem a resposta, o valor não reduz o IRRF.`]
            : []),
        ...(fixed && context.thirteenth ? [`${label}: a parte sobre o 13º não foi calculada.`] : []),
        ...(fixed && context.vacation ? [`${label}: a parte sobre o terço de férias não foi calculada.`] : []),
        ...(context.manualDiscounts?.some(name => /pens[aã]o\s+aliment/i.test(name))
            ? [`${label}: há também um desconto avulso de pensão. Confira se o valor não está em dobro.`] : []),
    ];
    return {
        label,
        amount: centsToCurrency(amounts.monthlyCents),
        ...(amounts.thirteenthCents > 0 ? { thirteenthAmount: centsToCurrency(amounts.thirteenthCents) } : {}),
        ...(amounts.vacationCents > 0 ? { vacationAmount: centsToCurrency(amounts.vacationCents) } : {}),
        ...(fixed ? {} : { percent: plan.percent }),
        ...(composition ? { composition } : {}),
        deductible: plan.hasTitle === true,
        source: plan.source,
        ...(pending.length ? { pending } : {}),
    };
}
