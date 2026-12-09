import type { IrTableMetadata } from '../../../types/irEa';
import { calculateIrrf, calculateIrrfProgressive } from '../../../core/calculations/taxUtils';
import type { IAgencyCalculationParams } from './types';
import { getPayrollRules } from './modules/configRules';

export interface CareerIncomeTaxOptions {
    preserveUnroundedWhenTopBracketWithoutReduction?: boolean;
    baseOverride?: number;
}

export interface CareerIncomeTaxResult {
    amount: number;
    base: number;
    beforeReduction: number;
    reduction: number;
    appliedProgressive: boolean;
}

const roundCurrency = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/**
 * Checks whether an IR table metadata entry is active on a competence date (`YYYY-MM-DD`).
 */
export function isIrTableValidForCompetence(
    metadata: IrTableMetadata | undefined,
    competenceDate: string,
): boolean {
    if (!metadata) return false;
    return metadata.validFrom <= competenceDate && (!metadata.validTo || competenceDate < metadata.validTo);
}

/**
 * Calculates IRRF for career civil servants using the configured progressive table
 * and the 2026 tax reduction (Law 15.270/2025), falling back to the legacy top-rate
 * calculation when synthetic configs omit progressive brackets.
 */
export function calculateCareerIncomeTax(
    params: IAgencyCalculationParams,
    gross: number,
    legalDeductions: number,
    options?: CareerIncomeTaxOptions,
): CareerIncomeTaxResult {
    const config = params.agencyConfig;
    if (!config) {
        throw new Error('agencyConfig is required for career income tax calculations.');
    }

    const payrollRules = getPayrollRules(config);
    const safeGross = Math.max(0, Number.isFinite(gross) ? gross : 0);
    const safeDeductions = Math.max(0, Number.isFinite(legalDeductions) ? legalDeductions : 0);
    const base = options?.baseOverride !== undefined && Number.isFinite(options.baseOverride)
        ? Math.max(0, options.baseOverride)
        : Math.max(0, safeGross - safeDeductions);
    const brackets = config.historico_ir_brackets?.[params.tabelaIR];

    if (!Array.isArray(brackets) || brackets.length === 0) {
        const deductionVal = config.historico_ir?.[params.tabelaIR] || 0;
        const amount = calculateIrrf(base, payrollRules.irrfTopRate, deductionVal);
        return { amount, base, beforeReduction: amount, reduction: 0, appliedProgressive: false };
    }

    const sorted = [...brackets].sort((a, b) => a.min - b.min);
    const topBracket = sorted[sorted.length - 1];
    const metadata = config.historico_ir_metadata?.[params.tabelaIR];
    const payroll = metadata?.payroll;
    const rule = payroll?.reductionApplicable ? payroll.reduction : undefined;
    const hasVerifiedReduction = Boolean(
        rule &&
        rule.status === 'verified' &&
        Number.isFinite(rule.exemptIncome) &&
        Number.isFinite(rule.partialIncome) &&
        Number.isFinite(rule.maxReduction) &&
        Number.isFinite(rule.intercept) &&
        Number.isFinite(rule.slope) &&
        rule.partialIncome > rule.exemptIncome
    );

    if (
        options?.preserveUnroundedWhenTopBracketWithoutReduction &&
        base >= topBracket.min &&
        (!hasVerifiedReduction || safeGross > rule!.partialIncome)
    ) {
        const amount = calculateIrrf(base, topBracket.rate, topBracket.deduction);
        return { amount, base, beforeReduction: amount, reduction: 0, appliedProgressive: true };
    }

    const beforeReduction = calculateIrrfProgressive(base, sorted, 1);
    let reduction = 0;

    if (hasVerifiedReduction && rule && safeGross > 0) {
        const limit = safeGross <= rule.exemptIncome
            ? rule.maxReduction
            : safeGross <= rule.partialIncome
                ? Math.max(0, rule.intercept - rule.slope * safeGross)
                : 0;
        reduction = roundCurrency(Math.min(beforeReduction, limit));
    }

    const amount = roundCurrency(Math.max(0, beforeReduction - reduction));
    return { amount, base, beforeReduction, reduction, appliedProgressive: true };
}
