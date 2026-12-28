import type { CourtConfig, Rubrica, RubricaTaxDetail } from '../../../../types';
import type { IAgencyCalculationParams } from '../types';
import type { OccupationalPayMemory } from '../../../../types/occupationalPay';
import type { GeccMemory } from '../../../../types/gecc';
import type { IrEaMemory, CalculatedOvertimeEntry, CalculatedSubstitutionEntry } from '../../../../types/irEa';
import type { CalculatedNightShiftEntry } from '../../../../types/nightShift';
import type { PensionCalculationMemory, PensionRetroMemory } from '../../../../types/pension';
import type { IncomeTaxCalculationMemory } from '../../../../types/incomeTax';
import type { CommissionPayMemory, CommissionInssMemory, CommissionIncomeTaxMemory } from './commissionCalculations';
import { taxableAmount } from '../../../../utils/baseIncomeTax';
import { occupationalRraKey } from './occupationalPayCalculations';
import type { IrEaSource } from './irEaCalculations';
import type { calculateGecc } from './geccCalculations';
import type { calculateOvertime } from './overtimeCalculations';
import type { calculateNightShift } from './nightShiftCalculations';
import type { calculateSubstitution } from './substitutionCalculations';

export interface DeductionsResult {
    inss: number;
    vacationInss: number;
    commissionMemory?: CommissionPayMemory;
    rgpsMemory?: CommissionInssMemory;
    incomeTaxMemory?: CommissionIncomeTaxMemory;
    irMemory?: IncomeTaxCalculationMemory;
    pss: number;
    pssEA: number;
    funpresp: number;
    funprespEA: number;
    pensionMemory: PensionCalculationMemory;
    pensionRetroMemory: PensionRetroMemory[];
    irrf: number;
    irEA: number;
    irEaMemory?: IrEaMemory;
    irEaEntryTax: Record<string, number>;
    irEaCurrentYearKeys: string[];
    overtimeCalculatedEntries: CalculatedOvertimeEntry[];
    nightShiftCalculatedEntries: CalculatedNightShiftEntry[];
    substitutionCalculatedEntries: CalculatedSubstitutionEntry[];
    geccMemory: GeccMemory;
    occupationalPayMemory?: OccupationalPayMemory;
    occupationalPayMemories?: OccupationalPayMemory[];
    aqIr: number;
    aqPss: number;
    gratIr: number;
    gratPss: number;
    vantagensIr: number;
    vantagensPss: number;
    abonoIr: number;
    overtimeIr: number;
    overtimeIrMensal: number;
    overtimeIrEA: number;
    overtimePss: number;
    nightShiftIr: number;
    nightShiftIrMensal: number;
    nightShiftIrEA: number;
    substitutionIr: number;
    substitutionIrMensal: number;
    substitutionIrEA: number;
    substitutionPss: number;
    total: number;
    rubricasTax: Record<string, RubricaTaxDetail>;
}

export const requireAgencyConfig = (params: IAgencyCalculationParams): CourtConfig => {
    if (!params.agencyConfig) {
        throw new Error('agencyConfig is required for JMU calculations.');
    }
    return params.agencyConfig;
};

export const calculateRubricasBaseAdjustments = (rubricas: Rubrica[] = []) => {
    return rubricas.reduce(
        (acc, rubrica) => {
            const valor = Number(rubrica.valor);
            if (!Number.isFinite(valor) || valor <= 0) {
                return acc;
            }

            const signedValor = rubrica.tipo === 'D' ? -valor : valor;
            if (rubrica.pssCompetenciaSeparada) {
                acc.pssEA += signedValor;
            } else if (rubrica.incidePSS) {
                acc.pssMensal += signedValor;
            }
            if (rubrica.isEA) {
                acc.irEA += signedValor;
            } else if (rubrica.incideIR) {
                acc.irMensal += signedValor;
            }
            return acc;
        },
        { pssMensal: 0, pssEA: 0, irMensal: 0, irEA: 0 }
    );
};

export const getMarginalPssRate = (
    base: number,
    table: { faixas?: Array<{ min: number; max: number; rate: number }> }
) => {
    if (!table?.faixas || table.faixas.length === 0 || base <= 0) {
        return 0;
    }
    const sorted = [...table.faixas].sort((a, b) => a.min - b.min);
    const roundedBase = Math.round(base * 100) / 100;
    return (sorted.find(faixa => roundedBase <= faixa.max) ?? sorted[sorted.length - 1]).rate;
};

export const buildDeductionEaSources = (
    params: IAgencyCalculationParams,
    occupationalPays: Extract<OccupationalPayMemory, { status: 'ready' }>[],
    gecc: GeccMemory,
    overtime: Awaited<ReturnType<typeof calculateOvertime>>,
    nightShift: Awaited<ReturnType<typeof calculateNightShift>>,
    substitution: Awaited<ReturnType<typeof calculateSubstitution>>
): IrEaSource[] => {
    return [
        ...occupationalPays.filter(pay => pay.tax === 'rra').map(pay => ({
            key: occupationalRraKey(pay.entryId), value: taxableAmount(pay.amount, pay.valorSemIR), competencias: pay.competenciasEA,
        })),
        ...gecc.entries.filter(entry => entry.isEA).map(entry => ({
            key: `gecc:${entry.id}`, value: entry.amount, competencias: entry.competenciasEA
        })),
        ...overtime.entries.filter(entry => entry.isEA && !entry.excluirIR).map(entry => ({
            key: `he:${entry.id}`, value: taxableAmount(entry.heTotal, entry.valorSemIR),
            competencias: params.overtimeEntries?.find(input => input.id === entry.id)?.competenciasEA ?? params.heCompetenciasEA
        })),
        ...nightShift.entries.filter(entry => entry.isEA && !entry.excluirIR && entry.valorBruto > 0).map(entry => ({
            key: `noturno:${entry.id}`, value: taxableAmount(entry.valorBruto, entry.valorSemIR),
            competencias: params.nightShiftEntries?.find(input => input.id === entry.id)?.competenciasEA
        })),
        ...substitution.entries.filter(entry => entry.isEA && !entry.excluirIR).map(entry => ({
            key: `subst:${entry.id}`, value: entry.total,
            competencias: params.substitutionEntries?.find(input => input.id === entry.id)?.competenciasEA ?? params.substCompetenciasEA
        })),
        ...(params.rubricasExtras || []).filter(entry => entry.isEA).map(entry => ({
            key: `rubrica:${entry.id}`, value: (entry.tipo === 'D' ? -1 : 1) * Number(entry.valor || 0),
            competencias: entry.competenciasEA, deductionReference: entry.fundamentoDeducaoEA
        }))
    ];
};

// Results available when deductions are called as part of the whole payroll.
export interface ResolvedDeductionCredits {
    overtime: Awaited<ReturnType<typeof calculateOvertime>>;
    nightShift: Awaited<ReturnType<typeof calculateNightShift>>;
    substitution: Awaited<ReturnType<typeof calculateSubstitution>>;
    gecc: ReturnType<typeof calculateGecc>;
}
