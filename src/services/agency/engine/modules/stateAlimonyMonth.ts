import type { StateAlimonyComposition } from '../../../../types/stateAlimony';
import { centsToCurrency, sumClosedCents } from '../decimalPrecision';
import { alimonyRows, alimonyRowsCents, alimonyShare, isAlimonyIncluded, solveAlimony, type StateAlimonyParcel, type StateAlimonyPlan } from './stateAlimony';

/** Chave do IRRF entre os abatimentos da base. */
export const ALIMONY_INCOME_TAX = 'irrf';

/** Pensão de um pagamento: valor fixo ou percentual sobre os créditos escolhidos menos os abatimentos. */
export function calculateStateAlimony<Tax extends { taxCents: number }>(input: {
    plan?: StateAlimonyPlan;
    credits: StateAlimonyParcel[];
    deductions: StateAlimonyParcel[];
    computeTax: (deductibleCents: number) => Tax;
}): { alimonyCents: number; tax: Tax; composition?: Omit<StateAlimonyComposition, 'extraPays'> } {
    const { plan, computeTax } = input;
    if (!plan) return { alimonyCents: 0, tax: computeTax(0) };
    if (plan.mode === 'fixo') {
        return { alimonyCents: plan.fixedCents, tax: computeTax(plan.hasTitle === true ? plan.fixedCents : 0) };
    }

    const credits = alimonyRows(plan, input.credits);
    const deductions = alimonyRows(plan, input.deductions);
    const creditCents = sumClosedCents([alimonyRowsCents(credits), plan.otherBaseCents]);
    const fixedDeductionCents = sumClosedCents([alimonyRowsCents(deductions), plan.otherDeductionsCents]);
    const deductTax = isAlimonyIncluded(plan, ALIMONY_INCOME_TAX, true);
    const baseFor = (taxCents: number) => Math.max(0, creditCents - fixedDeductionCents - (deductTax ? taxCents : 0));
    const { alimonyCents, tax } = solveAlimony(plan, computeTax, taxCents => alimonyShare(plan, baseFor(taxCents)));

    return {
        alimonyCents,
        tax,
        composition: {
            credits,
            deductions: [
                ...(tax.taxCents > 0 ? [{ key: ALIMONY_INCOME_TAX, label: 'IRRF', amount: centsToCurrency(tax.taxCents), included: deductTax }] : []),
                ...deductions,
            ],
            otherBase: centsToCurrency(plan.otherBaseCents),
            otherDeductions: centsToCurrency(plan.otherDeductionsCents),
            base: centsToCurrency(baseFor(tax.taxCents)),
        },
    };
}
