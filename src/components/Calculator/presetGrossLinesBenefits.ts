import type { CalculatorState } from '../../types';
import { PresetGrossLine, roundCurrency } from './dynamicPayrollForm.helpers';

export function buildHealthPlanGrossLines(state: CalculatorState): PresetGrossLine[] {
  const memory = state.healthPlanMemory;
  if (!memory || memory.status !== 'ready') {
    return [{ label: 'Apuração pendente', value: 0, displayValue: '—' }];
  }
  const lines: PresetGrossLine[] = [];
  if (memory.titularAmount > 0) {
    lines.push({ label: 'Titular', value: memory.titularAmount });
  }
  if (memory.dependentsCount > 0) {
    lines.push({ label: `Dependentes (${memory.dependentsCount})`, value: memory.dependentsAmount });
  }
  if ((memory.indirectDependentsCount ?? 0) > 0) {
    lines.push({
      label: `Dependentes indiretos (${memory.indirectDependentsCount})`,
      value: memory.indirectDependentsAmount ?? 0,
    });
  }
  if (memory.specialCount > 0) {
    lines.push({ label: `Beneficiários especiais (${memory.specialCount})`, value: memory.specialAmount });
  }
  if (memory.guarantorFundAmount > 0) {
    const fundLabel = memory.guarantorFundLabel || 'Fundo Garantidor de Cobertura';
    lines.push({ label: fundLabel, value: memory.guarantorFundAmount });
  }
  if (memory.coparticipationAmount > 0) {
    lines.push({ label: 'Coparticipação antes da consignação', value: memory.coparticipationAmount });
  }
  if (memory.excessOverCap > 0) {
    lines.push({ label: 'Saldo de coparticipação para meses seguintes', value: memory.excessOverCap });
  }
  lines.push({
    label: `${memory.planName} (Desconto em folha)`,
    value: roundCurrency(memory.payrollDiscount),
    isDiscount: true,
    cardAmount: 'discount',
  });
  return lines;
}

export function buildHousingAllowanceGrossLines(state: CalculatorState): PresetGrossLine[] {
  const memory = state.housingAllowanceMemory;
  if (!memory || memory.status !== 'ready') {
    return [{ label: 'Apuração pendente', value: 0, displayValue: '—' }];
  }
  const lines: PresetGrossLine[] = [];
  if (memory.cargoEligible) {
    lines.push(
      { label: `Cargo ${memory.cargoCode.toUpperCase()} (integral 100%)`, value: memory.cargoIntegralAmount },
      { label: `Teto integral (${Math.round(memory.rateOnCommissionCargo * 100)}%)`, value: memory.fullMonthlyCap },
    );
    if (memory.modalidade === 'hibrido') {
      lines.push({
        label: `Teto proporcional (${memory.presencialDays}/${memory.businessDays} dias úteis)`,
        value: memory.effectiveMonthlyCap,
      });
    }
    lines.push({ label: 'Despesa comprovada', value: memory.confirmedExpense });
  }
  lines.push({ label: 'Valor a receber', value: roundCurrency(memory.amount), cardAmount: 'net' });
  return lines;
}
