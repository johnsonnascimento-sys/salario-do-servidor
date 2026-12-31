import React from 'react';
import { Link } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import type { PayslipListFilters, PayslipSortDirection, PayslipSortField, PayslipSummary } from '../../types/user';
import { formatCurrency } from '../../utils/calculations';
import { PensionRegimeText } from '../PensionRegimeText';

export interface PayslipAction {
  /** Nome completo, para leitor de tela. */
  label: string;
  title: string;
  Icon: LucideIcon;
  onClick: () => void;
  danger?: boolean;
}

const SORT_OPTIONS: Array<{ field: PayslipSortField; direction: PayslipSortDirection; label: string }> = [
  { field: 'updated_at', direction: 'desc', label: 'Alterados por último' },
  { field: 'reference', direction: 'desc', label: 'Referência mais recente' },
  { field: 'reference', direction: 'asc', label: 'Referência mais antiga' },
  { field: 'liquido', direction: 'desc', label: 'Maior líquido' },
  { field: 'liquido', direction: 'asc', label: 'Menor líquido' },
  { field: 'title', direction: 'asc', label: 'Título, de A a Z' },
  { field: 'title', direction: 'desc', label: 'Título, de Z a A' },
  { field: 'agency_name', direction: 'asc', label: 'Órgão, de A a Z' },
  { field: 'agency_name', direction: 'desc', label: 'Órgão, de Z a A' },
];

interface PayslipCardsProps {
  items: PayslipSummary[];
  filters: PayslipListFilters;
  loading: boolean;
  busy: boolean;
  actionsFor: (item: PayslipSummary) => PayslipAction[];
  onSort: (field: PayslipSortField, direction: PayslipSortDirection) => void;
}

/** Holerites salvos em telas estreitas: um cartão por holerite, sem rolagem lateral e com todos os botões à vista. */
export const PayslipCards: React.FC<PayslipCardsProps> = ({ items, filters, loading, busy, actionsFor, onSort }) => (
  <div data-payslip-cards>
    <div className="border-b border-neutral-200 p-4 dark:border-neutral-800">
      <label htmlFor="payslips-sort" className="mb-1.5 block text-body-xs font-semibold text-neutral-600 dark:text-neutral-300">
        Ordenar por
      </label>
      <select
        id="payslips-sort"
        value={`${filters.sortBy ?? 'updated_at'}:${filters.sortDirection ?? 'desc'}`}
        disabled={loading}
        onChange={(event) => {
          const [field, direction] = event.target.value.split(':');
          onSort(field as PayslipSortField, direction as PayslipSortDirection);
        }}
        className="min-h-11 w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-body text-neutral-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-secondary-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-white"
      >
        {SORT_OPTIONS.map(({ field, direction, label }) => (
          <option key={`${field}:${direction}`} value={`${field}:${direction}`}>{label}</option>
        ))}
      </select>
    </div>
    {loading ? (
      <p className="px-4 py-12 text-center text-body text-neutral-500 dark:text-neutral-400">Carregando contracheques...</p>
    ) : items.length === 0 ? (
      <div className="px-4 py-12 text-center">
        <p className="text-body font-semibold text-neutral-700 dark:text-neutral-200">Nenhum contracheque salvo.</p>
        <p className="mt-1 text-body-xs text-neutral-500 dark:text-neutral-400">
          Ajuste os filtros ou inicie uma nova simulação para salvar seu primeiro contracheque.
        </p>
      </div>
    ) : (
      <ul className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {items.map((item) => (
          <li key={item.id} className="p-4">
            <Link
              to={`/minha-area/contracheques/${item.id}`}
              className="inline-flex min-h-11 items-center break-words rounded text-body-lg font-semibold text-neutral-900 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 dark:text-white"
            >
              {item.title}
            </Link>
            <p className="text-body text-neutral-600 dark:text-neutral-300">{item.month_ref}/{item.year_ref} · {item.agency_name}</p>
            {item.notes && <p className="mt-0.5 truncate text-body-xs text-neutral-500 dark:text-neutral-400">{item.notes}</p>}
            <p className="mt-2 font-mono text-h4 font-bold tabular-nums text-neutral-900 dark:text-white">
              <span className="sr-only">Líquido: </span>{formatCurrency(item.liquido)}
            </p>
            <PensionRegimeText source={item} short className="text-body-xs text-neutral-600 dark:text-neutral-400" />
            <div className="mt-3 grid grid-cols-2 gap-2 min-[360px]:grid-cols-3">
              {actionsFor(item).map(({ label, title, Icon, onClick, danger }) => (
                <button
                  key={title} type="button" onClick={onClick} disabled={busy} aria-label={label}
                  className={`flex min-h-11 min-w-0 items-center justify-center gap-1.5 rounded-lg border bg-white px-1.5 text-body-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50 dark:bg-neutral-800 ${danger
                    ? 'border-error-200 text-error-600 hover:bg-error-50 focus-visible:ring-error-500 dark:border-error-800 dark:text-error-400 dark:hover:bg-error-900/30'
                    : 'border-neutral-200 text-neutral-700 hover:bg-neutral-100 focus-visible:ring-secondary-500 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-700'}`}
                >
                  <Icon size={15} aria-hidden="true" className="shrink-0" />
                  <span>{title}</span>
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    )}
  </div>
);
