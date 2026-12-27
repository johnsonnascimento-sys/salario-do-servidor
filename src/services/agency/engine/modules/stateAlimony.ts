import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents, truncateToCents } from '../decimalPrecision';

const MAX_ITERATIONS = 40;

/** Pensão já validada pela folha, com a regra do mês. */
export interface StateAlimonyPlan {
    label: string;
    source: string;
    mode: 'percentual' | 'fixo';
    percent: number;
    fixedCents: number;
    hasTitle?: boolean;
    /** Escolhas da pessoa; o que faltar segue `defaults`, da regra. */
    included: Record<string, boolean>;
    defaults: Record<string, boolean>;
    /** A parte sobre as férias reduz o IRRF do mês, e não o das férias. */
    vacationReducesMonthlyTax: boolean;
    truncate: boolean;
    otherBaseCents: number;
    otherDeductionsCents: number;
}

/** Linha da composição da base. */
export interface StateAlimonyRow {
    key: string;
    label: string;
    amount: number;
    included: boolean;
}

export const alimonyShare = (plan: StateAlimonyPlan, baseCents: number) =>
    (plan.truncate ? truncateToCents : roundHalfUpToCents)(mulDecimal(divDecimal(Math.max(0, baseCents), 100), divDecimal(plan.percent, 100)));

export const isAlimonyIncluded = (plan: StateAlimonyPlan, key: string, byDefault: boolean) =>
    plan.included[key] ?? plan.defaults[key] ?? byDefault;

/**
 * O IRRF depende da pensão dedutível, e a pensão por percentual depende do IRRF abatido da base.
 * Repete a apuração até o valor em centavos estabilizar.
 */
export function solveAlimony<Tax extends { taxCents: number }>(
    plan: StateAlimonyPlan,
    computeTax: (deductibleCents: number) => Tax,
    alimonyFor: (taxCents: number) => number,
): { alimonyCents: number; tax: Tax } {
    const deductible = plan.hasTitle === true;
    let alimonyCents = 0;
    let tax = computeTax(0);
    for (let step = 0; step < MAX_ITERATIONS; step += 1) {
        const next = alimonyFor(tax.taxCents);
        if (next === alimonyCents) break;
        alimonyCents = next;
        tax = computeTax(deductible ? alimonyCents : 0);
    }
    return { alimonyCents, tax };
}

export interface StateAlimonyParcel {
    key: string;
    label: string;
    cents: number;
    byDefault: boolean;
}

export const alimonyRows = (plan: StateAlimonyPlan, parcels: StateAlimonyParcel[]): StateAlimonyRow[] =>
    parcels.filter(item => item.cents > 0).map(item => ({
        key: item.key,
        label: item.label,
        amount: centsToCurrency(item.cents),
        included: isAlimonyIncluded(plan, item.key, item.byDefault),
    }));

export const alimonyRowsCents = (rows: StateAlimonyRow[]) =>
    sumClosedCents(rows.filter(row => row.included).map(row => roundHalfUpToCents(row.amount)));
