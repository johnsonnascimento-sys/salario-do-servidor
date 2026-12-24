import type { ICalculationResult } from '../../services/agency/types';
import type { MilitaryPayrollMemory, MilitaryPayrollRules } from '../../types/militaryPayroll';

export interface MilitaryPayslipRow {
    label: string;
    credit?: number;
    debit?: number;
}

/** Linhas do holerite a partir do resultado do motor; parcelas zeradas ficam de fora. */
export function buildMilitaryPayslipRows(
    result: ICalculationResult | undefined,
    rules: MilitaryPayrollRules,
    padrao: string,
    otherDiscounts: number,
): MilitaryPayslipRow[] {
    const breakdown = result?.breakdown;
    if (!breakdown) return [];
    const memory = breakdown.militaryPayrollMemory as MilitaryPayrollMemory | undefined;
    return [
        { label: `${breakdown.remunerationModel.baseLabel} (${padrao})`, credit: breakdown.vencimento },
        { label: breakdown.remunerationModel.gratificationLabel, credit: breakdown.gaj },
        { label: rules.pro_labore?.label ?? '', credit: breakdown.proLabore },
        { label: rules.hazard_pay.label, credit: breakdown.insalubridade },
        { label: rules.service_time?.label ?? '', credit: breakdown.quinquenios },
        { label: rules.service_time?.sixth_label ?? '', credit: breakdown.sextaParte },
        { label: memory?.ceiling?.label ?? '', debit: breakdown.abateTeto },
        { label: rules.pension.label, debit: breakdown.pss },
        { label: rules.medical_assistance.label, debit: breakdown.cbpm },
        { label: 'IRRF', debit: breakdown.irrf },
        { label: 'Outros descontos em folha', debit: otherDiscounts },
        ...(memory?.extra?.lines ?? []),
        ...(memory?.duty?.lines ?? []).map(line => ({ label: line.label, credit: line.credit })),
    ].filter((row: MilitaryPayslipRow) => (row.credit ?? row.debit ?? 0) > 0);
}
