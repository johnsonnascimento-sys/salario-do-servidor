import type { MilitaryAlimonyComposition, MilitaryEventParcel } from '../../../../types/militaryPayroll';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import {
    ALIMONY_DEDUCTION, alimonyRows, alimonyRowsCents, alimonyShare, isAlimonyIncluded, solveAlimony,
    type MilitaryAlimonyParcel, type MilitaryAlimonyPlan,
} from './militaryAlimony';

/** Pensão da folha mensal: valor fixo ou percentual sobre os créditos escolhidos menos os abatimentos. */
export function calculateMilitaryMonthlyAlimony<Tax extends { taxCents: number }>(input: {
    plan?: MilitaryAlimonyPlan;
    creditParcels: MilitaryEventParcel[];
    /** Créditos que começam fora da base. */
    optionalKeys: Set<string>;
    deductions: MilitaryAlimonyParcel[];
    computeTax: (deductibleCents: number) => Tax;
}): { alimonyCents: number; tax: Tax; composition?: Omit<MilitaryAlimonyComposition, 'extraPays'> } {
    const { plan, computeTax } = input;
    if (!plan) return { alimonyCents: 0, tax: computeTax(0) };
    if (plan.mode === 'fixo') {
        return { alimonyCents: plan.fixedCents, tax: computeTax(plan.hasTitle === true ? plan.fixedCents : 0) };
    }

    // Créditos com o mesmo nome (extras) são escolhidos pelo rótulo, que não muda quando a lista muda.
    const credits = alimonyRows(plan, input.creditParcels.map(parcel => ({
        key: parcel.code.startsWith('extra_') ? `extra:${parcel.label}` : parcel.code,
        label: parcel.label,
        cents: roundHalfUpToCents(parcel.amount),
        byDefault: !input.optionalKeys.has(parcel.code),
    })));
    const deductions = alimonyRows(plan, input.deductions);
    const creditCents = sumClosedCents([alimonyRowsCents(credits), plan.otherBaseCents]);
    const fixedDeductionCents = sumClosedCents([alimonyRowsCents(deductions), plan.otherDeductionsCents]);
    const deductTax = isAlimonyIncluded(plan, ALIMONY_DEDUCTION.incomeTax, true);
    const baseFor = (taxCents: number) => Math.max(0, creditCents - fixedDeductionCents - (deductTax ? taxCents : 0));
    const { alimonyCents, tax } = solveAlimony(plan, computeTax, taxCents => alimonyShare(plan, baseFor(taxCents)));

    return {
        alimonyCents,
        tax,
        composition: {
            credits,
            deductions: [
                ...(tax.taxCents > 0 ? [{ key: ALIMONY_DEDUCTION.incomeTax, label: 'IRRF', amount: centsToCurrency(tax.taxCents), included: deductTax }] : []),
                ...deductions,
            ],
            otherBase: centsToCurrency(plan.otherBaseCents),
            otherDeductions: centsToCurrency(plan.otherDeductionsCents),
            base: centsToCurrency(baseFor(tax.taxCents)),
        },
    };
}
