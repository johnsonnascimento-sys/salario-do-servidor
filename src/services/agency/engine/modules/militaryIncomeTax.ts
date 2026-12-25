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
 * deduz; pensão alimentícia só com título) com o desconto simplificado vigente em `global_config` (R$ 607,20 em
 * 2026), aplica o método mais vantajoso uma única vez e registra ambos na memória.
 */
export function calculateMilitaryMonthlyIncomeTax(
    params: IAgencyCalculationParams,
    grossCents: number,
    pensionDeductionCents: number,
    dependentsDeductionCents: number,
    options?: { compareSimplified?: boolean; tipo?: IncomeTaxCalculationMemory['tipo']; alimonyDeductionCents?: number },
): MilitaryMonthlyIncomeTaxResult {
    const safeGrossCents = Math.max(0, grossCents);
    const safePensionCents = Math.max(0, pensionDeductionCents);
    const safeDependentsCents = Math.max(0, dependentsDeductionCents);
    const alimonyCents = Math.max(0, options?.alimonyDeductionCents ?? 0);
    const legalDeductionsCents = sumClosedCents([safePensionCents, safeDependentsCents, alimonyCents]);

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
        options?.tipo ?? 'mensal',
        centsToCurrency(safeGrossCents),
        {
            pss: centsToCurrency(safePensionCents),
            dependentes: centsToCurrency(safeDependentsCents),
            ...(alimonyCents > 0 ? { pensaoAlimenticia: centsToCurrency(alimonyCents) } : {}),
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

/**
 * IRRF apurado à parte do mês (13º ou férias), com a mesma escolha entre deduções legais e
 * desconto simplificado. `zeroUpToExemptIncome` zera o imposto até a renda isenta da tabela.
 */
export function calculateMilitarySeparateIncomeTax(
    params: IAgencyCalculationParams,
    tipo: '13' | 'ferias',
    grossCents: number,
    pensionDeductionCents: number,
    dependentsDeductionCents: number,
    options?: { zeroUpToExemptIncome?: boolean; alimonyDeductionCents?: number },
): Pick<MilitaryMonthlyIncomeTaxResult, 'taxCents' | 'memory'> {
    const { tax, taxCents, memory } = calculateMilitaryMonthlyIncomeTax(
        params, grossCents, pensionDeductionCents, dependentsDeductionCents,
        { tipo, alimonyDeductionCents: options?.alimonyDeductionCents });
    const exemptIncome = params.agencyConfig?.historico_ir_metadata?.[params.tabelaIR]?.payroll?.reduction?.exemptIncome;
    const exempt = options?.zeroUpToExemptIncome && exemptIncome !== undefined && grossCents <= roundHalfUpToCents(exemptIncome);
    if (!exempt || taxCents === 0) return { taxCents, memory };
    return {
        taxCents: 0,
        memory: buildIncomeTaxCalculationMemory(tipo, centsToCurrency(grossCents), memory.deducoes, {
            ...tax, amount: 0, reductionApplicable: true, reduction: tax.beforeReduction,
        }),
    };
}
