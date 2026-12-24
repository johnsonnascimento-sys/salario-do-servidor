import type { IncomeTaxCalculationMemory } from '../../../../types/incomeTax';
import { centsToCurrency, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import {
    buildIncomeTaxCalculationMemory,
    calculateCareerIncomeTax,
    type CareerIncomeTaxResult,
} from '../payrollIncomeTax';
import type { IAgencyCalculationParams } from '../types';

export interface MilitaryMonthlyIncomeTaxResult {
    tax: CareerIncomeTaxResult;
    taxCents: number;
    memory: IncomeTaxCalculationMemory;
}

/**
 * Apura o IRRF mensal militar na camada militar, SEM alterar o comportamento
 * padrão de `calculateCareerIncomeTax` (usado pelos órgãos federais).
 *
 * Compara as deduções legais (previdência militar + dependentes; CBPM nunca
 * deduz) com o desconto simplificado vigente em `global_config` (R$ 607,20 em
 * 2026), aplica o método mais vantajoso uma única vez e registra ambos na memória.
 */
export function calculateMilitaryMonthlyIncomeTax(
    params: IAgencyCalculationParams,
    grossCents: number,
    pensionDeductionCents: number,
    dependentsDeductionCents: number,
    options?: { compareSimplified?: boolean },
): MilitaryMonthlyIncomeTaxResult {
    const safeGrossCents = Math.max(0, grossCents);
    const safePensionCents = Math.max(0, pensionDeductionCents);
    const safeDependentsCents = Math.max(0, dependentsDeductionCents);
    const legalDeductionsCents = sumClosedCents([safePensionCents, safeDependentsCents]);

    const configuredSimplified = params.agencyConfig?.historico_ir_metadata?.[params.tabelaIR]?.payroll?.simplifiedDeduction;
    const compareSimplified = options?.compareSimplified !== false;
    const simplifiedCents = compareSimplified && typeof configuredSimplified === 'number' && Number.isFinite(configuredSimplified) && configuredSimplified > 0
        ? roundHalfUpToCents(configuredSimplified)
        : 0;

    const empateDeducoes = simplifiedCents > 0 && legalDeductionsCents === simplifiedCents;
    const useSimplified = simplifiedCents > legalDeductionsCents;
    const appliedDeductionCents = useSimplified ? simplifiedCents : legalDeductionsCents;
    const metodoAplicado: 'legal' | 'simplificado' = useSimplified ? 'simplificado' : 'legal';

    const tax = calculateCareerIncomeTax(
        params,
        centsToCurrency(safeGrossCents),
        centsToCurrency(appliedDeductionCents),
    );
    const taxCents = roundHalfUpToCents(tax.amount);

    const memory = buildIncomeTaxCalculationMemory(
        'mensal',
        centsToCurrency(safeGrossCents),
        {
            pss: centsToCurrency(safePensionCents),
            dependentes: centsToCurrency(safeDependentsCents),
            descontoSimplificado: useSimplified,
            deducoesLegais: centsToCurrency(legalDeductionsCents),
            ...(simplifiedCents > 0 ? { descontoSimplificadoValor: centsToCurrency(simplifiedCents) } : {}),
            metodoAplicado,
            ...(empateDeducoes ? { empateDeducoes: true } : {}),
            total: centsToCurrency(appliedDeductionCents),
        },
        tax,
    );

    return { tax, taxCents, memory };
}
