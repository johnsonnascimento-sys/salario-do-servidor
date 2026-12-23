import { isDateWithinValidity } from '../../config/validity';
import type { IrTableMetadata } from '../../../types/irEa';
import type { IncomeTaxCalculationMemory, IncomeTaxDeductionBreakdown } from '../../../types/incomeTax';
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
    rate: number;
    bracketDeduction: number;
    reductionApplicable: boolean;
    reductionPartialIncome?: number;
}

export function buildIncomeTaxCalculationMemory(
    tipo: 'mensal' | '13' | 'ferias',
    rendimentosTributaveis: number,
    deducoes: IncomeTaxDeductionBreakdown,
    result: {
        amount: number;
        base: number;
        beforeReduction?: number;
        reduction: number;
        rate?: number;
        bracketDeduction?: number;
        reductionApplicable?: boolean;
        reductionPartialIncome?: number;
    },
): IncomeTaxCalculationMemory {
    const safeGross = Math.max(0, Number.isFinite(rendimentosTributaveis) ? rendimentosTributaveis : 0);
    const impostoTabela = result.beforeReduction ?? result.amount + result.reduction;
    return {
        tipo,
        rendimentosTributaveis: safeGross,
        deducoes,
        baseCalculo: result.base,
        aliquotaFaixa: result.rate ?? 0,
        parcelaDeduzir: result.bracketDeduction ?? 0,
        impostoTabela,
        redutorAplicavel: Boolean(result.reductionApplicable),
        redutorLimiteSuperior: result.reductionPartialIncome,
        redutorValor: result.reduction,
        impostoRetido: result.amount,
        aliquotaEfetiva: safeGross > 0 ? result.amount / safeGross : 0,
    };
}

const roundCurrency = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Attribute the shared monthly tax to the two families shown as separate deductions on the payslip. */
export function allocateItemizedMonthlyIncomeTax(
    totalTax: number,
    taxWithoutIncome: (income: number, deduction?: number) => number,
    geccIncome: number,
    occupationalIncome: number,
    occupationalDeduction: number,
) {
    const cents = (value: number) => Math.round((value + Number.EPSILON) * 100);
    const total = cents(totalTax);
    if (total === 0 || (geccIncome === 0 && occupationalIncome === 0)) return { gecc: 0, occupational: 0 };
    const baseline = cents(taxWithoutIncome(geccIncome + occupationalIncome, occupationalDeduction));
    const itemized = Math.max(0, total - baseline);
    if (geccIncome === 0) return { gecc: 0, occupational: itemized / 100 };
    if (occupationalIncome === 0 || itemized === 0) return { gecc: itemized / 100, occupational: 0 };

    // Average the GECC increment in the two possible inclusion orders, then assign
    // the remaining cents to occupational pay. An exact half cent goes to GECC.
    const withoutGecc = cents(taxWithoutIncome(geccIncome));
    const withoutOccupational = cents(taxWithoutIncome(occupationalIncome, occupationalDeduction));
    const gecc = Math.max(0, Math.min(itemized, Math.round((total - withoutGecc + withoutOccupational - baseline) / 2)));
    return { gecc: gecc / 100, occupational: (itemized - gecc) / 100 };
}

/**
 * Checks whether an IR table metadata entry is active on a competence date (`YYYY-MM-DD`).
 */
export function isIrTableValidForCompetence(
    metadata: IrTableMetadata | undefined,
    competenceDate: string,
): boolean {
    if (!metadata) return false;
    return isDateWithinValidity(competenceDate, metadata.validFrom, metadata.validTo);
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
        return {
            amount,
            base,
            beforeReduction: amount,
            reduction: 0,
            appliedProgressive: false,
            rate: payrollRules.irrfTopRate,
            bracketDeduction: deductionVal,
            reductionApplicable: false,
        };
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
        return {
            amount,
            base,
            beforeReduction: amount,
            reduction: 0,
            appliedProgressive: true,
            rate: topBracket.rate,
            bracketDeduction: topBracket.deduction,
            reductionApplicable: hasVerifiedReduction,
            reductionPartialIncome: hasVerifiedReduction ? rule?.partialIncome : undefined,
        };
    }

    const roundedBase = Math.round(base * 100) / 100;
    const faixa = base <= 0 ? sorted[0] : (sorted.find(item => roundedBase <= item.max) ?? topBracket);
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
    return {
        amount,
        base,
        beforeReduction,
        reduction,
        appliedProgressive: true,
        rate: faixa.rate,
        bracketDeduction: faixa.deduction,
        reductionApplicable: hasVerifiedReduction,
        reductionPartialIncome: hasVerifiedReduction ? rule?.partialIncome : undefined,
    };
}
