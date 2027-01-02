import type { CalculatorState } from '../../../../types';
import type { ConsignableMarginSummary, ConsignableSliceUsage } from '../../../../types/consignableMargin';
import { formatCurrency } from '../../../../utils/calculations';

const formatRate = (rate: number) => `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

export interface ConsignableMarginAlert { key: string; severity: 'error' | 'warning'; title: string; detail: string }

/** Avisos da margem, com o mesmo texto na tela e na memória exportada. */
export function consignableMarginAlerts(summary: ConsignableMarginSummary): ConsignableMarginAlert[] {
  const alerts: ConsignableMarginAlert[] = [];
  if (summary.loansSlice.available < 0) {
    alerts.push({ key: 'loans', severity: 'error',
      title: `Margem para empréstimos excedida em ${formatCurrency(Math.abs(summary.loansSlice.available))}.`,
      detail: `Empréstimos e demais descontos facultativos ultrapassam ${formatRate(summary.loansSlice.rate)} da base.` });
  }
  // A lei reserva a fatia ao cartão, mas não diz se o excesso pode usar o restante da margem.
  const overCard = (key: string, label: string, usage: ConsignableSliceUsage) => {
    if (usage.available >= 0) return;
    alerts.push({ key, severity: 'warning',
      title: `${label} passou ${formatCurrency(Math.abs(usage.available))} da reserva de ${formatRate(usage.rate)}.`,
      detail: 'A lei não diz se o excesso pode usar o restante da margem. Confirme com o setor de pagamento.' });
  };
  overCard('credit_card', 'O cartão de crédito consignado', summary.creditCardSlice);
  overCard('benefit_card', 'O cartão consignado de benefício', summary.benefitCardSlice);
  // Dispensado só quando o aviso de empréstimos já mostra um excesso igual ou maior.
  if (summary.exceedsFacultative && summary.facultativeAvailable < Math.min(0, summary.loansSlice.available)) {
    alerts.push({ key: 'facultative', severity: 'error',
      title: `Margem facultativa excedida em ${formatCurrency(Math.abs(summary.facultativeAvailable))}.`,
      detail: `Os descontos facultativos ultrapassam ${formatRate(summary.facultativeRate)} da base.` });
  }
  if (summary.exceedsGlobal) {
    alerts.push({ key: 'global', severity: 'error',
      title: `Trava global excedida em ${formatCurrency(Math.abs(summary.globalAvailable))}.`,
      detail: `A soma de obrigatórios e facultativos ultrapassa ${formatRate(summary.globalCapRate)} da base.` });
  } else if (summary.reachesGlobal) {
    alerts.push({ key: 'global', severity: 'error', title: 'Trava global atingida.',
      detail: `A soma dos descontos chegou a ${formatRate(summary.globalCapRate)} da base, e novas consignações ficam vedadas.` });
  }
  const taxed = summary.offBaseTaxedCredits ?? [];
  if (taxed.length > 0) {
    alerts.push({ key: 'off_base_tax', severity: 'warning',
      title: `O imposto sobre ${new Intl.ListFormat('pt-BR').format(taxed)} conta na trava de ${formatRate(summary.globalCapRate)}.`,
      detail: 'O crédito fica fora da base, mas o imposto é descontado neste mês. Por isso, a margem pode ficar menor que nos outros meses.' });
  }
  const { count, total } = summary.unclassifiedDebits;
  if (count > 0) {
    alerts.push({ key: 'unclassified', severity: 'warning',
      title: count === 1
        ? `1 desconto avulso (${formatCurrency(total)}) ficou fora desta conta.`
        : `${count} descontos avulsos (${formatCurrency(total)}) ficaram fora desta conta.`,
      detail: 'Em “Personalizar Cálculo”, informe se cada um é obrigatório, facultativo ou não deve contar.' });
  }
  return alerts;
}

/** MP nº 1.355/2026, vigente de 19/05 a 31/08/2026: o cálculo não muda, só avisa. */
const TEMPORARY_MARGIN = { year: 2026, months: ['MAIO', 'JUNHO', 'JULHO', 'AGOSTO'], rate: 0.4 };

export function temporaryMarginAlert(
  state: Pick<CalculatorState, 'anoRef' | 'mesRef'>,
  summary: Pick<ConsignableMarginSummary, 'facultativeRate'>,
): ConsignableMarginAlert | undefined {
  const { year, months, rate } = TEMPORARY_MARGIN;
  if (Number(state.anoRef) !== year || !months.includes(String(state.mesRef).toUpperCase())) return undefined;
  if (summary.facultativeRate <= rate + 1e-6) return undefined;
  return { key: 'temporary', severity: 'warning',
    title: `De 19/05 a 31/08/2026, a margem facultativa foi reduzida para ${formatRate(rate)}.`,
    detail: `Esta conta usa ${formatRate(summary.facultativeRate)}. Para simular a MP nº 1.355/2026, informe ${rate * 100} em “Margem facultativa total”.` };
}
