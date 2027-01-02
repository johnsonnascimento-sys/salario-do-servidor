import type { CalculatorState } from '../types';
import { temporaryMarginAlert } from '../services/agency/engine/modules/consignableMarginAlerts';
import { formatCurrency } from './calculations';
import { CONSIGNABLE_KIND_LABELS } from './consignableMarginState';

const formatPercent = (rate: number) =>
  `${(rate * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;

export const consignableMarginAuditRows = (state: CalculatorState): string[][] => {
  const memory = state.consignableMarginMemory;
  if (!memory || memory.status !== 'ready') return [];
  const rows: string[][] = [
    ['Base de cálculo selecionada', formatCurrency(memory.base)],
    [
      `Percentual facultativo aplicado${memory.isCustomRate ? ' (personalizado)' : ' (padrão)'}`,
      formatPercent(memory.facultativeRate),
    ],
    [`Teto facultativo (${formatPercent(memory.facultativeRate)})`, formatCurrency(memory.facultativeLimit)],
    [`Trava global (${formatPercent(memory.globalCapRate)})`, formatCurrency(memory.globalLimit)],
    ['Total de consignados lançados', formatCurrency(memory.loansTotal)],
    // Contracheques salvos antes das fatias não trazem estes campos.
    ...(memory.loansSlice ? [
      ['Empréstimos e demais facultativos', memory.loansSlice],
      ['Cartão de crédito consignado', memory.creditCardSlice],
      ['Cartão consignado de benefício', memory.benefitCardSlice],
    ] as const : []).map(([label, slice]) => [
      `${label} (${formatPercent(slice.rate)}): utilizado / limite`,
      `${formatCurrency(slice.used)} / ${formatCurrency(slice.limit)}`,
    ]),
    [`Outros facultativos nos ${formatPercent(memory.facultativeRate)}`, formatCurrency(memory.otherFacultative45)],
    ['Total utilizado no teto facultativo', formatCurrency(memory.facultativeUsed)],
    [`Descontos obrigatórios (apenas trava global)`, formatCurrency(memory.mandatoryTotal)],
    [`Outros facultativos (apenas trava global)`, formatCurrency(memory.otherFacultativeGlobalOnly)],
    ['Total comprometido na trava global', formatCurrency(memory.globalUsed)],
    ['Folga facultativa', formatCurrency(memory.facultativeAvailable)],
    ['Folga global', formatCurrency(memory.globalAvailable)],
    [memory.loansSlice ? 'Ainda cabe de parcela de empréstimo' : 'Margem disponível efetiva', formatCurrency(memory.effectiveAvailable)],
  ];
  memory.loans.forEach((loan, index) => {
    const label = loan.descricao.trim() || `${CONSIGNABLE_KIND_LABELS[loan.tipo ?? 'loan']} #${index + 1}`;
    rows.push([`Parcela — ${label}`, formatCurrency(loan.valor)]);
  });
  rows.push(['Fonte normativa', memory.ruleSource]);
  const temporary = temporaryMarginAlert(state, memory);
  [...memory.warnings, ...(temporary ? [`${temporary.title} ${temporary.detail}`] : [])].forEach(warning => {
    rows.push(['Aviso', warning]);
  });
  return rows;
};
