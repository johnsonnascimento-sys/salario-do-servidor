import React from 'react';
import type { ComparisonFigures } from '../../services/compare/careerComparison';
import { formatBRL } from '../Content/formatters';

export interface CompareResultColumn {
  id: number;
  title: string;
  subtitle: string;
  figures: ComparisonFigures | null;
  message?: string;
}

type FigureKey = Exclude<keyof ComparisonFigures, 'gratificacaoLabel'>;

const ROWS: Array<{ key: FigureKey; label: string; strong?: boolean }> = [
  { key: 'vencimento', label: 'Vencimento básico' },
  { key: 'gratificacao', label: 'Gratificação da carreira' },
  { key: 'funcao', label: 'Função ou cargo em comissão' },
  { key: 'alimentacao', label: 'Auxílio-alimentação' },
  { key: 'bruto', label: 'Total bruto', strong: true },
  { key: 'pss', label: 'Previdência (PSS)' },
  { key: 'funpresp', label: 'Funpresp' },
  { key: 'irrf', label: 'IRRF' },
  { key: 'descontos', label: 'Total de descontos', strong: true },
  { key: 'liquido', label: 'Líquido estimado', strong: true },
];

const formatDifference = (value: number) => `${value > 0 ? '+' : '−'} ${formatBRL(Math.abs(value))}`;

export const CompareResultTable: React.FC<{ columns: CompareResultColumn[] }> = ({ columns }) => {
  const reference = columns[0]?.figures;
  return (
    <div className="overflow-x-auto rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <table className="w-full min-w-[560px] text-left text-body">
        <caption className="sr-only">Comparação de remuneração; as diferenças são em relação à primeira opção.</caption>
        <thead className="border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-950">
          <tr>
            <th scope="col" className="px-5 py-3 text-body-sm font-bold text-neutral-700 dark:text-neutral-300">Parcela</th>
            {columns.map((column) => (
              <th scope="col" key={column.id} className="px-5 py-3 text-right align-top">
                <span className="block font-extrabold text-brand-ink dark:text-white">{column.title}</span>
                <span className="block text-caption font-semibold text-neutral-600 dark:text-neutral-400">{column.subtitle}</span>
                {column.message && (
                  <span role="status" className="block text-caption font-semibold text-warning-700 dark:text-warning-300">{column.message}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
          {ROWS.filter((row) => columns.some((column) => column.figures?.[row.key])).map((row) => (
            <tr key={row.key} className={row.strong ? 'bg-neutral-50/70 font-bold dark:bg-neutral-950/50' : ''}>
              <th scope="row" className="px-5 py-3 font-semibold text-neutral-900 dark:text-neutral-100">{row.label}</th>
              {columns.map((column, index) => {
                const value = column.figures?.[row.key];
                const difference = index > 0 && value !== undefined && reference
                  ? Math.round((value - reference[row.key]) * 100) / 100
                  : 0;
                return (
                  <td key={column.id} className="px-5 py-3 text-right font-mono text-neutral-800 dark:text-neutral-200">
                    {value === undefined ? '—' : formatBRL(value)}
                    {row.key === 'gratificacao' && column.figures?.gratificacaoLabel && value ? (
                      <span className="block font-sans text-caption text-neutral-500 dark:text-neutral-400">{column.figures.gratificacaoLabel}</span>
                    ) : null}
                    {difference !== 0 && (
                      <span className="block text-caption text-neutral-500 dark:text-neutral-400">{formatDifference(difference)}</span>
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
