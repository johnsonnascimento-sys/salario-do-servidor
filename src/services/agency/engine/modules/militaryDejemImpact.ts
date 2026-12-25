import type { IncomeTaxCalculationMemory } from '../../../../types/incomeTax';
import type { MilitaryExtraDuty } from '../../../../types/militaryPayroll';
import { centsToCurrency, roundHalfUpToCents } from '../decimalPrecision';
import type { MilitaryMonthlyIncomeTaxResult } from './militaryIncomeTax';

/** Registra, na memória da jornada extra e na do IRRF, quanto a DEJEM acrescenta ao imposto do mês. */
export function applyDejemTaxImpact({ duty, dejemGrossCents, dejemTaxableCents, taxCents, monthlyTax, taxWithoutDejem }: {
    duty?: MilitaryExtraDuty;
    dejemGrossCents: number;
    dejemTaxableCents: number;
    taxCents: number;
    monthlyTax: IncomeTaxCalculationMemory;
    taxWithoutDejem: () => MilitaryMonthlyIncomeTaxResult;
}): void {
    if (!duty || dejemGrossCents <= 0) return;
    if (dejemTaxableCents > 0) {
        const withoutDejem = taxWithoutDejem();
        const deltaIrrfCents = taxCents - withoutDejem.taxCents;
        const redutorWithoutCents = roundHalfUpToCents(withoutDejem.memory.redutorValor);
        const redutorWithCents = roundHalfUpToCents(monthlyTax.redutorValor);
        const deltaNetCents = dejemGrossCents - deltaIrrfCents;

        duty.dejemTaxImpact = {
            dejemGross: centsToCurrency(dejemGrossCents),
            irrfWithoutDejem: centsToCurrency(withoutDejem.taxCents),
            irrfWithDejem: centsToCurrency(taxCents),
            deltaIrrf: centsToCurrency(deltaIrrfCents),
            redutorWithoutDejem: centsToCurrency(redutorWithoutCents),
            redutorWithDejem: centsToCurrency(redutorWithCents),
            deltaRedutor: centsToCurrency(redutorWithCents - redutorWithoutCents),
            deltaNet: centsToCurrency(deltaNetCents),
            judicialExemption: false,
        };
        monthlyTax.dejemImpact = {
            dejemGross: centsToCurrency(dejemGrossCents),
            irrfSemDejem: centsToCurrency(withoutDejem.taxCents),
            irrfComDejem: centsToCurrency(taxCents),
            acrescimoIrrf: centsToCurrency(deltaIrrfCents),
            redutorSemDejem: centsToCurrency(redutorWithoutCents),
            redutorComDejem: centsToCurrency(redutorWithCents),
            ganhoLiquidoIncremental: centsToCurrency(deltaNetCents),
        };
    } else {
        duty.dejemTaxImpact = {
            dejemGross: centsToCurrency(dejemGrossCents),
            irrfWithoutDejem: centsToCurrency(taxCents),
            irrfWithDejem: centsToCurrency(taxCents),
            deltaIrrf: 0,
            redutorWithoutDejem: monthlyTax.redutorValor,
            redutorWithDejem: monthlyTax.redutorValor,
            deltaRedutor: 0,
            deltaNet: centsToCurrency(dejemGrossCents),
            judicialExemption: true,
        };
        monthlyTax.dejemImpact = {
            dejemGross: centsToCurrency(dejemGrossCents),
            irrfSemDejem: centsToCurrency(taxCents),
            irrfComDejem: centsToCurrency(taxCents),
            acrescimoIrrf: 0,
            redutorSemDejem: monthlyTax.redutorValor,
            redutorComDejem: monthlyTax.redutorValor,
            ganhoLiquidoIncremental: centsToCurrency(dejemGrossCents),
            excecaoJudicial: true,
        };
    }
}
