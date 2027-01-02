import type { CalculatorState } from '../types';
import { formatCurrency } from './calculations';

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
    ['Total de empréstimos consignados', formatCurrency(memory.loansTotal)],
    [`Outros facultativos nos ${formatPercent(memory.facultativeRate)}`, formatCurrency(memory.otherFacultative45)],
    ['Total utilizado no teto facultativo', formatCurrency(memory.facultativeUsed)],
    [`Descontos obrigatórios (apenas trava global)`, formatCurrency(memory.mandatoryTotal)],
    [`Outros facultativos (apenas trava global)`, formatCurrency(memory.otherFacultativeGlobalOnly)],
    ['Total comprometido na trava global', formatCurrency(memory.globalUsed)],
    ['Folga facultativa', formatCurrency(memory.facultativeAvailable)],
    ['Folga global', formatCurrency(memory.globalAvailable)],
    ['Margem disponível efetiva', formatCurrency(memory.effectiveAvailable)],
  ];
  memory.loans.forEach((loan, index) => {
    const label = loan.descricao.trim() || `Empréstimo #${index + 1}`;
    rows.push([`Parcela — ${label}`, formatCurrency(loan.valor)]);
  });
  rows.push(['Fonte normativa', memory.ruleSource]);
  memory.warnings.forEach(warning => {
    rows.push(['Aviso', warning]);
  });
  return rows;
};
