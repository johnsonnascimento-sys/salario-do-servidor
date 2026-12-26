/**
 * Core calculation logic for Taxes (IRRF) and Social Security (PSS/INSS).
 * Designed to be pure functions independent of React state.
 */

import { compareDecimal, mulDecimal, roundHalfUpCurrency, subDecimal } from '../../services/agency/engine/decimalPrecision';

// Define local interfaces to ensure this module is self-contained core logic.
// These match the structure of the data in the database/config.
export interface TaxBracket {
    min: number;
    max: number;
    rate: number;
}

export interface TaxTable {
    teto_rgps: number; // Optional in some contexts, but usually present for PSS
    faixas: TaxBracket[];
}

export interface PssBracketBreakdownItem {
    min: number;
    max: number;
    rate: number;
    parcela: number;
    valor: number;
}

export interface PssBreakdownResult {
    total: number;
    effectiveRate: number;
    brackets: PssBracketBreakdownItem[];
}

export interface IrrfBracket {
    min: number;
    max: number;
    rate: number;
    deduction: number;
}

// Older configuration records used this storage sentinel for an open upper bound.
export const LEGACY_OPEN_PSS_MAX = 999999999;

/**
 * Calculates PSS (Social Security Contribution) breakdown by progressive brackets.
 * This logic applies to the "New" PSS rules (EC 103/2019) where rates are progressive over chunks.
 */
export const calculatePssBreakdown = (base: number, table: TaxTable): PssBreakdownResult => {
    if (!table || !table.faixas || base <= 0) {
        return { total: 0, effectiveRate: 0, brackets: [] };
    }

    let total = 0;
    const brackets: PssBracketBreakdownItem[] = [];

    for (const [index, f] of table.faixas.entries()) {
        const previousMax = table.faixas[index - 1]?.max;
        // An inclusive lower bound starts one cent above the previous band.
        const min = previousMax !== undefined && Math.round(f.min * 100) - Math.round(previousMax * 100) === 1
            ? previousMax : f.min;
        const max = index === table.faixas.length - 1 && f.max === LEGACY_OPEN_PSS_MAX ? Infinity : f.max;
        if (base > min) {
            const teto = Math.min(base, max);
            if (teto > min) {
                const parcela = teto - min;
                const valor = parcela * f.rate;
                brackets.push({ min, max, rate: f.rate, parcela, valor });
                total += valor;
            }
        }
    }

    return {
        total,
        effectiveRate: base > 0 ? total / base : 0,
        brackets,
    };
};

/**
 * Calculates PSS (Social Security Contribution) based on progressive tables.
 * This logic applies to the "New" PSS rules (EC 103/2019) where rates are progressive over chunks.
 * 
 * @param base - The monetary base value to calculate tax on.
 * @param table - The tax table containing brackets (faixas).
 * @returns The total tax value.
 */
export const calculatePss = (base: number, table: TaxTable): number => {
    return calculatePssBreakdown(base, table).total;
};

/**
 * Calculates Standard IRRF (Income Tax).
 * Formula: (Base * Rate) - Deduction
 * 
 * @param base - The monetary base value (after PSS/dependents deductions).
 * @param rate - The tax rate (e.g., 0.275 for 27.5%).
 * @param deduction - The deductible amount (parcela a deduzir).
 * @returns The calculated tax value (floored at 0).
 */
export const calculateIrrf = (base: number, rate: number, deduction: number): number => {
    const val = (base * rate) - deduction;
    return val > 0 ? val : 0;
};

/**
 * Rounds the IRRF base to cents. Sums of currency values carry binary noise far below
 * a cent (5511.254999999999 for 5511.255), so it is dropped before the half cent is rounded up.
 */
export const roundIncomeTaxBase = (base: number): number => roundHalfUpCurrency(base.toFixed(6));

/**
 * Tax of a single bracket with the fractions of a cent kept, free of binary noise, so that
 * an exact half cent (3824.515) is still a half cent when the payroll line is closed.
 */
export const calculateUnroundedIrrf = (base: number, rate: number, deduction: number): number => {
    const { num, den } = subDecimal(mulDecimal(base.toFixed(6), rate), deduction);
    return Math.max(0, Number(num) / Number(den));
};

/**
 * Bracket of a base in cents, by the inclusive upper bound times the number of months.
 * The product is exact: 2826.65 * 16.2 falls just below 45791.73 in binary.
 */
export const findIrrfBracket = <T extends { max: number }>(base: number, sorted: T[], months: number = 1): T | undefined =>
    sorted.find(item => item.max === Infinity || compareDecimal(base, mulDecimal(item.max, months)) <= 0);

/**
 * Calculates IRRF based on progressive bracket rules loaded from configuration.
 * Supports RRA (Rendimentos Recebidos Acumuladamente - Art. 12-A da Lei 7.713/1988)
 * by scaling brackets and deductions by the number of months (mesesRra).
 * 
 * @param baseCalculo - The monetary base value.
 * @param brackets - Progressive IR bracket list.
 * @param mesesRra - Number of months for RRA (defaults to 1).
 * @returns The calculated tax value.
 */
export const calculateIrrfProgressive = (
    baseCalculo: number,
    brackets: IrrfBracket[],
    mesesRra: number = 1
): number => {
    if (!Number.isFinite(baseCalculo) || !Number.isFinite(mesesRra) || mesesRra <= 0) {
        throw new Error('IR-EA: base e número de meses devem ser válidos.');
    }
    if (!Array.isArray(brackets) || brackets.length === 0) {
        throw new Error('IR-EA: tabela progressiva ausente.');
    }
    const nm = mesesRra;
    const sorted = [...brackets].sort((a, b) => a.min - b.min);
    sorted.forEach((item, index) => {
        const previous = sorted[index - 1];
        if (!Number.isFinite(item.min) || item.min < 0 ||
            !(Number.isFinite(item.max) || item.max === Infinity) || item.max < item.min ||
            !Number.isFinite(item.rate) || item.rate < 0 || item.rate > 1 ||
            !Number.isFinite(item.deduction) || item.deduction < 0 ||
            (index === 0 && item.min !== 0) ||
            (previous && (item.min < previous.max || item.min - previous.max > 0.010001)) ||
            (item.max === Infinity && index !== sorted.length - 1)) {
            throw new Error('IR-EA: tabela progressiva inválida ou com lacunas.');
        }
    });
    if (sorted[sorted.length - 1].max !== Infinity) throw new Error('IR-EA: tabela progressiva sem faixa final.');
    if (baseCalculo <= 0) return 0;
    const base = roundIncomeTaxBase(baseCalculo);
    // Select by the inclusive upper bound: cent-based lower bounds otherwise leave
    // gaps (and multiplying those gaps by NM makes them larger).
    const faixa = findIrrfBracket(base, sorted, nm)!;

    // Exact decimals: a binary product such as 138.465 would otherwise lose its half cent.
    return Math.max(0, roundHalfUpCurrency(subDecimal(mulDecimal(base, faixa.rate), mulDecimal(faixa.deduction, nm))));
};

export interface IrrfReductionRule {
    exemptIncome: number;
    partialIncome: number;
    maxReduction: number;
    intercept: number;
    slope: number;
}

/**
 * IRRF reduction (Law 15.270/2025) in cents, exact half cents rounded up.
 * Never exceeds the tax due.
 */
export const calculateIrrfReduction = (grossIncome: number, taxDue: number, rule: IrrfReductionRule): number => {
    // Drop binary noise before comparing with the limits (5000.000000000001 is 5000).
    const income = Number(grossIncome.toFixed(6));
    if (income > rule.partialIncome) return 0;
    if (income <= rule.exemptIncome) return roundHalfUpCurrency(Math.min(taxDue, rule.maxReduction));
    const limit = roundHalfUpCurrency(subDecimal(rule.intercept, mulDecimal(rule.slope, income)));
    return Math.max(0, Math.min(taxDue, limit));
};

/**
 * Helper to determine the IRRF rate/deduction based on a table lookup if provided.
 * (This mimics global calcIR logic but decoupled).
 */
export const calculateIrrfFromTable = (base: number, rate: number, deductionValue: number): number => {
    const val = (base * rate) - deductionValue;
    return val > 0 ? val : 0;
};
