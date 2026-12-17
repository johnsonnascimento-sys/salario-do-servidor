import { CalculatorState } from '../types';
import type { PayslipResultRow } from '../types/user';
import { normalizeLabel } from './payslipTaxAllocation';
import { toCurrencyCents } from './calculations';

export function restoreLegacyBenefits(snapshot: Partial<CalculatorState>, rows: PayslipResultRow[]) {
  // A saved payslip contains all credit rows. The absence of a benefit in
  // that breakdown means zero; with no breakdown, old zero still means auto.
  if (rows.length === 0 || (snapshot.auxAlimentacaoModo !== undefined && snapshot.cotaPreEscolarModo !== undefined)) return;
  const credits = rows.filter(row => row.type === 'C' && !row.paymentGroup && Number.isFinite(row.value) && row.value >= 0);
  // The row builder appends manual credits after the payroll credits.
  const manual = Array.isArray(snapshot.rubricasExtras)
    ? snapshot.rubricasExtras.filter(row => row?.tipo === 'C' && toCurrencyCents(row.valor) > 0) : [];
  const payrollCount = credits.length - manual.length;
  const hasManualTail = payrollCount >= 0 && manual.every((rubric, index) => {
    const row = credits[payrollCount + index];
    const label = rubric.descricao?.trim().toUpperCase() ?? '';
    return toCurrencyCents(row.value) === toCurrencyCents(rubric.valor) &&
      (label === '' || row.label.toUpperCase() === label || row.label.toUpperCase().startsWith(label + ' ('));
  });
  const payrollCredits = hasManualTail ? credits.slice(0, payrollCount) : credits;
  const credit = (matches: (label: string) => boolean) => payrollCredits.find(row => matches(normalizeLabel(row.label)));
  if (snapshot.auxAlimentacaoModo === undefined && (!snapshot.commissionProfile || snapshot.commissionProfile.receivesFoodAllowance)) {
    const row = credit(label => label === 'AUXILIOALIMENTACAO' || label.startsWith('AUXILIOALIMENTACAOPROPORCIONAL'));
    snapshot.auxAlimentacao = row?.value ?? 0;
    snapshot.auxAlimentacaoModo = 'manual';
    snapshot.auxAlimentacaoProporcional = !!row && normalizeLabel(row.label).startsWith('AUXILIOALIMENTACAOPROPORCIONAL');
    snapshot.auxAlimentacaoDetalhe = snapshot.auxAlimentacaoProporcional ? row?.label ?? '' : '';
  }
  if (snapshot.cotaPreEscolarModo === undefined) {
    const row = credit(label => label === 'AUXILIOPREESCOLAR');
    const quantity = snapshot.auxPreEscolarQtd ?? 0;
    if (!row && quantity === 0) return;
    const total = row?.value ?? 0;
    snapshot.cotaPreEscolar = quantity > 0 ? Math.round((total / quantity) * 100) / 100 : 0;
    snapshot.cotaPreEscolarModo = 'manual';
    snapshot.auxPreEscolarTotalSalvo = toCurrencyCents(snapshot.cotaPreEscolar * quantity) === toCurrencyCents(total)
      ? undefined : total;
  }
}
