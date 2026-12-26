import React from 'react';
import type { ComparisonFigures } from '../../services/compare/careerComparison';
import { formatBRL, formatPercentRate } from '../Content/formatters';

export interface CompareResultColumn {
  id: number;
  title: string;
  orgName: string;
  subtitle: string;
  figures: ComparisonFigures | null;
  message?: string;
}

type FigureKey = Exclude<keyof ComparisonFigures, 'labels'>;

const ROWS: Array<{ key: FigureKey; label: string; strong?: boolean }> = [
  { key: 'vencimento', label: 'Vencimento básico' },
  { key: 'gratificacao', label: 'Gratificação da carreira' },
  { key: 'quinquenios', label: 'Quinquênios' },
  { key: 'sextaParte', label: 'Sexta-parte' },
  { key: 'insalubridade', label: 'Insalubridade' },
  { key: 'funcao', label: 'Função ou cargo em comissão' },
  { key: 'alimentacao', label: 'Auxílio-alimentação' },
  { key: 'outrosCreditos', label: 'Outros créditos' },
  { key: 'bruto', label: 'Total bruto', strong: true },
  { key: 'previdencia', label: 'Previdência' },
  { key: 'funpresp', label: 'Previdência complementar (Funpresp)' },
  { key: 'assistenciaMedica', label: 'Assistência médica' },
  { key: 'irrf', label: 'Imposto de Renda retido na fonte' },
  { key: 'abateTeto', label: 'Desconto pelo limite do teto constitucional' },
  { key: 'outrosDescontos', label: 'Outros descontos' },
  { key: 'descontos', label: 'Total de descontos', strong: true },
  { key: 'liquido', label: 'Líquido estimado', strong: true },
  { key: 'liquidoSemAlimentacao', label: 'Líquido sem auxílio-alimentação', strong: true },
];

/** No celular, o nome da parcela ocupa a linha inteira e os valores ficam lado a lado embaixo. */
const GRID: Record<number, string> = { 2: 'grid-cols-2', 3: 'grid-cols-3' };
const NUMBER_CELL = 'min-w-0 px-2 text-right sm:px-5 sm:py-3';

const signed = (value: number, text: string) => `${value > 0 ? '+' : '−'}${text}`;

/** Diferença para a primeira opção; nas linhas de total, também em percentual. */
function describeDifference(value: number | null | undefined, reference: number | null | undefined, withPercent?: boolean) {
  if (value === undefined || value === null || reference === undefined || reference === null) return undefined;
  const difference = Math.round((value - reference) * 100) / 100;
  if (difference === 0) return undefined;
  return {
    amount: signed(difference, formatBRL(Math.abs(difference))),
    percent: withPercent && reference > 0
      ? signed(difference, formatPercentRate(Math.abs(difference) / reference, 'ratio')) : undefined,
  };
}

export const CompareResultTable: React.FC<{ columns: CompareResultColumn[] }> = ({ columns }) => {
  const reference = columns[0]?.figures;
  const rows = ROWS.filter((row) => (row.key === 'liquidoSemAlimentacao'
    ? columns.some((column) => column.figures?.alimentacao)
    : columns.some((column) => column.figures?.[row.key])));
  const rowGrid = `grid ${GRID[columns.length] ?? 'grid-cols-3'} sm:table-row`;

  return (
    <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      {/* No celular as colunas são estreitas: o nome completo de cada opção vem antes da tabela. */}
      <ul className="space-y-3 border-b border-neutral-200 p-4 sm:hidden dark:border-neutral-800">
        {columns.map((column) => (
          <li key={column.id} className="text-body-sm">
            <span className="block font-extrabold text-brand-ink dark:text-white">{column.title}: {column.orgName}</span>
            <span className="block text-neutral-600 dark:text-neutral-400">{column.subtitle}</span>
            {column.message && (
              <span role="status" className="block text-caption font-semibold text-warning-700 dark:text-warning-300">{column.message}</span>
            )}
          </li>
        ))}
      </ul>
      {/* Os papéis explícitos preservam a tabela para leitores de tela quando a linha vira grade no celular. */}
      <table role="table" className="block w-full text-left text-body sm:table sm:table-fixed">
        <caption className="sr-only">Comparação de remuneração; as diferenças são em relação à primeira opção.</caption>
        <thead role="rowgroup" className="block border-b border-neutral-200 bg-neutral-50 sm:table-header-group dark:border-neutral-800 dark:bg-neutral-950">
          <tr role="row" className={rowGrid}>
            <th role="columnheader" scope="col" className="sr-only text-body-sm font-bold text-neutral-700 sm:not-sr-only sm:!px-5 sm:!py-3 dark:text-neutral-300">Parcela</th>
            {columns.map((column) => (
              <th role="columnheader" scope="col" key={column.id} className={`${NUMBER_CELL} break-words py-3 align-top`}>
                <span className="block text-body-sm font-extrabold text-brand-ink sm:text-body dark:text-white">{column.title}</span>
                <span className="hidden font-bold text-brand-ink sm:block dark:text-white">{column.orgName}</span>
                <span className="hidden text-caption font-semibold text-neutral-600 sm:block dark:text-neutral-400">{column.subtitle}</span>
                {column.message && (
                  <span role="status" className="hidden text-caption font-semibold text-warning-700 sm:block dark:text-warning-300">{column.message}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup" className="block divide-y divide-neutral-100 sm:table-row-group dark:divide-neutral-800">
          {rows.map((row) => (
            <tr role="row" key={row.key} className={`${rowGrid} ${row.strong ? 'bg-neutral-50/70 font-bold dark:bg-neutral-950/50' : ''}`}>
              <th role="rowheader" scope="row" className="col-span-full px-3 pt-3 text-body-sm font-semibold text-neutral-900 sm:px-5 sm:py-3 sm:text-body dark:text-neutral-100">{row.label}</th>
              {columns.map((column, index) => {
                const value = column.figures?.[row.key];
                const note = column.figures && value ? (column.figures.labels as Partial<Record<FigureKey, string>>)[row.key] : undefined;
                const difference = index > 0 ? describeDifference(value, reference?.[row.key], row.strong) : undefined;
                return (
                  <td role="cell" key={column.id} className={`${NUMBER_CELL} pb-3 pt-1 text-body-sm tabular-nums text-neutral-800 sm:font-mono sm:text-body dark:text-neutral-200`}>
                    {value === null ? <span className="font-sans text-caption text-neutral-600 dark:text-neutral-400">Não estimado</span> : formatBRL(value)}
                    {note && note.toLowerCase() !== row.label.toLowerCase() && (
                      <span className="block font-sans text-caption text-neutral-500 dark:text-neutral-400">{note}</span>
                    )}
                    {difference && (
                      <span className="block text-caption text-neutral-500 dark:text-neutral-400">
                        {difference.amount}
                        {difference.percent && <span className="block">{difference.percent}</span>}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};
