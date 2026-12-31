import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowDown, ArrowUp, ArrowUpDown,
  Building2,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Eye,
  FileDown,
  FileSpreadsheet,
  FileText,
  Filter,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { useUserPayslips } from '../hooks/user/useUserPayslips';
import { PayslipCards, type PayslipAction } from '../components/Payslips/PayslipCards';
import { PensionRegimeText } from '../components/PensionRegimeText';
import { formatCurrency } from '../utils/calculations';
import { exportToExcel, exportToPDF } from '../services/exportService';
import type { CalculatorState } from '../types';
import type { PayslipListFilters, PayslipSortDirection, PayslipSortField, PayslipSummary, UserPayslip } from '../types/user';

const ROW_ACTION_BTN_CLASS =
  'shrink-0 p-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white hover:bg-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500';

const ROW_DELETE_BTN_CLASS =
  'shrink-0 p-2 rounded-lg border border-error-200 dark:border-error-800 bg-white dark:bg-neutral-800 text-error-600 dark:text-error-400 hover:bg-error-50 dark:hover:bg-error-900/30 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error-500';

export default function UserPayslipsPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');

  const { filters, result, yearOptions, loading, error, reload, create, remove, getById } = useUserPayslips({ page: 1, pageSize: 10 });

  const reloadList = async (nextFilters: PayslipListFilters) => {
    try {
      await reload(nextFilters);
    } catch {
      // The hook exposes the error in the existing message area.
    }
  };

  const [actionError, setActionError] = useState<string | null>(null);
  const [snapshotLoading, setSnapshotLoading] = useState(false);
  const snapshotPending = useRef(false);
  const withSnapshot = async (id: string, action: (snapshot: UserPayslip) => void | Promise<void>) => {
    if (snapshotPending.current) return;
    snapshotPending.current = true;
    setSnapshotLoading(true);
    setActionError(null);
    try {
      const snapshot = await getById(id);
      if (!snapshot) throw new Error('Contracheque não encontrado.');
      await action(snapshot);
    } catch (err) {
      setActionError((err as Error).message);
    } finally {
      snapshotPending.current = false;
      setSnapshotLoading(false);
    }
  };

  const hasActiveFilterInputs = Boolean(query.trim() || year || month.trim());
  const totalPages = Math.max(1, Math.ceil(result.count / result.pageSize));

  const handleFilter = async (event?: React.FormEvent) => {
    event?.preventDefault();
    await reloadList({
      page: 1,
      pageSize: result.pageSize,
      query,
      year: year ? Number(year) : undefined,
      month: month || undefined,
    });
  };

  const handleClearFilters = async () => {
    setQuery('');
    setYear('');
    setMonth('');
    await reloadList({
      page: 1,
      pageSize: result.pageSize,
      query: '',
      year: undefined,
      month: undefined,
    });
  };

  const handlePageChange = async (page: number) => {
    await reloadList({ page: Math.max(1, page) });
  };

  const sortList = (sortBy: PayslipSortField, sortDirection: PayslipSortDirection) => reloadList({ page: 1, sortBy, sortDirection });

  const handleSort = (sortBy: PayslipSortField) =>
    sortList(sortBy, filters.sortBy === sortBy && filters.sortDirection === 'asc' ? 'desc' : 'asc');

  const renderSortHeader = (label: string, field: PayslipSortField, right = false) => {
    const active = filters.sortBy === field;
    const ascending = filters.sortDirection === 'asc';
    const Icon = active ? (ascending ? ArrowUp : ArrowDown) : ArrowUpDown;
    return (
      <th
        scope="col"
        aria-sort={active ? (ascending ? 'ascending' : 'descending') : 'none'}
        className={`px-3 xl:px-4 py-3.5 text-overline text-neutral-500 dark:text-neutral-400 ${right ? 'text-right' : 'text-left'}`}
      >
        <button
          type="button"
          onClick={() => handleSort(field)}
          disabled={loading}
          aria-label={`Ordenar por ${label}, ${active && ascending ? 'decrescente' : 'crescente'}`}
          className={`inline-flex items-center gap-1.5 rounded-lg px-1 py-0.5 uppercase tracking-widest transition-colors hover:text-neutral-900 dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 disabled:opacity-50 ${right ? 'justify-end' : ''} ${active ? 'text-secondary-600 dark:text-secondary-400' : ''}`}
        >
          {label}<Icon size={14} aria-hidden="true" className="shrink-0" />
        </button>
      </th>
    );
  };

  const handleExport = (id: string, type: 'pdf' | 'excel') => withSnapshot(id, item => {
    const safeTitle = item.title.replace(/[^a-zA-Z0-9-_ ]/g, '').trim().replace(/\s+/g, '_');
    const filename = `${safeTitle || 'Contracheque'}_${item.month_ref}_${item.year_ref}`;
    const exportState = {
      ...item.calculator_state,
      liquido: item.liquido,
      totalBruto: item.total_bruto,
      totalDescontos: item.total_descontos,
    } as CalculatorState;

    if (type === 'pdf') {
      exportToPDF(exportState, item.result_rows, null, { filename, orgName: item.agency_name });
    } else {
      exportToExcel(exportState, item.result_rows, null, { filename, orgName: item.agency_name });
    }
  });

  const handleDelete = async (id: string) => {
    const ok = window.confirm('Deseja excluir este contracheque? Essa ação não pode ser desfeita.');
    if (!ok) return;
    try {
      await remove(id);
    } catch {
      // The hook exposes mutation and reload errors.
    }
  };

  const handleDuplicate = (id: string) => withSnapshot(id, async item => {
    await create({
      title: `${item.title} - Cópia`,
      agency_slug: item.agency_slug,
      agency_name: item.agency_name,
      month_ref: item.month_ref,
      year_ref: item.year_ref,
      tags: item.tags,
      notes: item.notes,
      calculator_state: item.calculator_state,
      result_rows: item.result_rows,
      liquido: item.liquido,
      total_bruto: item.total_bruto,
      total_descontos: item.total_descontos,
    });
  });

  const actionsFor = ({ id, title, agency_slug }: PayslipSummary): PayslipAction[] => [
    { label: `Ver detalhes de ${title}`, title: 'Detalhes', Icon: Eye, onClick: () => navigate(`/minha-area/contracheques/${id}`) },
    { label: `Exportar ${title} em PDF`, title: 'PDF', Icon: FileDown, onClick: () => handleExport(id, 'pdf') },
    { label: `Exportar ${title} em Excel`, title: 'Excel', Icon: FileSpreadsheet, onClick: () => handleExport(id, 'excel') },
    { label: `Duplicar ${title}`, title: 'Duplicar', Icon: Copy, onClick: () => handleDuplicate(id) },
    {
      label: `Editar ${title} na calculadora`,
      title: 'Editar',
      Icon: Edit3,
      onClick: () => navigate(`/simulador/${agency_slug}?editPayslipId=${id}`, { state: { editPayslipId: id } }),
    },
    { label: `Excluir ${title}`, title: 'Excluir', Icon: Trash2, onClick: () => handleDelete(id), danger: true },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 pb-16">
      <header className="relative bg-brand-ink text-white dark:bg-neutral-950">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-body-xs text-neutral-300 mb-4">
            <Link
              to="/minha-area"
              className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-sky rounded"
            >
              Minha Área
            </Link>
            <ChevronRight size={14} aria-hidden="true" className="text-neutral-500" />
            <span className="text-white font-semibold">Meus Contracheques</span>
          </nav>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-h2 sm:text-h1 font-extrabold tracking-tight text-white">
                  Meus Contracheques
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-sky/40 bg-brand-blue/20 px-3 py-1 text-body-xs font-semibold text-white">
                  <FileText size={13} aria-hidden="true" className="text-brand-sky" />
                  <span className="font-mono tabular-nums">{result.count}</span>
                  <span>{result.count === 1 ? 'registro' : 'registros'}</span>
                </span>
              </div>
              <p className="text-body sm:text-body-lg text-neutral-300">
                Gerencie seus contracheques salvos, filtre por competência e exporte demonstrativos em PDF ou Excel a qualquer momento.
              </p>
            </div>

            <Link
              to="/#simulators"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-blue via-brand-sky to-brand-teal px-5 py-3 text-body font-bold text-white shadow-lg shadow-brand-blue/25 transition-all hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-sky shrink-0"
            >
              <Plus size={16} aria-hidden="true" />
              Nova simulação
            </Link>
          </div>
        </div>
        <div className="h-1 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green" />
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <form
          onSubmit={handleFilter}
          className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-card space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-label uppercase tracking-wider text-neutral-700 dark:text-neutral-200">
              <Filter size={15} aria-hidden="true" className="text-secondary-600 dark:text-secondary-400" />
              <span>Filtrar contracheques</span>
            </div>
            {hasActiveFilterInputs && (
              <button
                type="button"
                onClick={handleClearFilters}
                disabled={loading}
                className="inline-flex items-center gap-1.5 rounded-lg bg-transparent hover:bg-neutral-100 dark:bg-transparent dark:hover:bg-neutral-800 px-2.5 py-1 text-body-xs font-semibold text-neutral-600 dark:text-neutral-300 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 disabled:opacity-50"
              >
                <RotateCcw size={13} aria-hidden="true" />
                Limpar
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-6">
              <label htmlFor="payslips-search" className="block text-body-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
                Buscar
              </label>
              <div className="relative">
                <Search size={16} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  id="payslips-search"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Título, órgão ou observações..."
                  className="w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder-neutral-400 pl-10 pr-3.5 py-2.5 text-body focus:outline-none focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="payslips-year" className="block text-body-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
                Ano
              </label>
              <select
                id="payslips-year"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white px-3.5 py-2.5 text-body focus:outline-none focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
              >
                <option value="">Todos</option>
                {yearOptions.map((y) => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>

            <div className="md:col-span-2">
              <label htmlFor="payslips-month" className="block text-body-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">
                Mês
              </label>
              <input
                id="payslips-month"
                type="text"
                value={month}
                onChange={(e) => setMonth(e.target.value.toUpperCase())}
                placeholder="MARÇO"
                className="w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder-neutral-400 px-3.5 py-2.5 text-body focus:outline-none focus:ring-2 focus:ring-secondary-500 focus:border-transparent"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-secondary-600 hover:bg-secondary-700 text-white px-4 py-2.5 text-body font-semibold shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 disabled:opacity-50"
              >
                Aplicar filtros
              </button>
            </div>
          </div>
        </form>

        {snapshotLoading && <p role="status">Carregando contracheque salvo...</p>}
        {(actionError || error) && (
          <div
            role="alert"
            className="rounded-xl border border-error-300 dark:border-error-700 bg-error-50 dark:bg-error-900/20 px-4 py-3 text-body text-error-700 dark:text-error-300"
          >
            {actionError || error}
          </div>
        )}

        <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-card overflow-hidden">
          <div className="lg:hidden">
            <PayslipCards items={result.data} filters={filters} loading={loading} busy={snapshotLoading} actionsFor={actionsFor} onSort={sortList} />
          </div>
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full border-collapse">
              <thead className="bg-neutral-50 dark:bg-neutral-800 border-b border-neutral-200 dark:border-neutral-800">
                <tr>
                  {renderSortHeader('Título', 'title')}
                  {renderSortHeader('Referência', 'reference')}
                  {renderSortHeader('Órgão', 'agency_name')}
                  {renderSortHeader('Líquido', 'liquido', true)}
                  <th scope="col" className="px-3 xl:px-4 py-3.5 text-right text-overline text-neutral-500 dark:text-neutral-400 whitespace-nowrap">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center text-body text-neutral-500 dark:text-neutral-400">
                      Carregando contracheques...
                    </td>
                  </tr>
                ) : result.data.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center">
                      <div className="flex flex-col items-center gap-2 text-neutral-500 dark:text-neutral-400">
                        <FileText size={28} aria-hidden="true" className="text-neutral-400 dark:text-neutral-500" />
                        <p className="text-body font-semibold text-neutral-700 dark:text-neutral-200">
                          Nenhum contracheque salvo.
                        </p>
                        <p className="text-body-xs text-neutral-500 dark:text-neutral-400">
                          Ajuste os filtros ou inicie uma nova simulação para salvar seu primeiro contracheque.
                        </p>
                      </div>
                    </td>
                  </tr>
                ) : result.data.map((item) => (
                    <tr
                      key={item.id}
                      className="bg-white hover:bg-neutral-50 dark:bg-neutral-900 dark:hover:bg-neutral-800/60 transition-colors"
                    >
                      <td className="px-3 xl:px-4 py-3.5 align-middle min-w-0 max-w-[15rem] xl:max-w-xs">
                        <Link
                          to={`/minha-area/contracheques/${item.id}`}
                          className="font-semibold text-body text-neutral-900 dark:text-white hover:text-secondary-600 dark:hover:text-secondary-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 rounded break-words"
                        >
                          {item.title}
                        </Link>
                        {item.notes && (
                          <p className="text-body-xs text-neutral-500 dark:text-neutral-400 truncate mt-0.5">
                            {item.notes}
                          </p>
                        )}
                      </td>
                      <td className="px-3 xl:px-4 py-3.5 align-middle whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 px-2.5 py-1 text-body-xs font-semibold text-neutral-700 dark:text-neutral-200 font-mono tabular-nums">
                          <Calendar size={12} aria-hidden="true" className="text-neutral-500 dark:text-neutral-400" />
                          {item.month_ref}/{item.year_ref}
                        </span>
                      </td>
                      <td className="px-3 xl:px-4 py-3.5 align-middle">
                        <span className="inline-flex items-center gap-1.5 text-body text-neutral-700 dark:text-neutral-300">
                          <Building2 size={14} aria-hidden="true" className="text-neutral-400 shrink-0" />
                          {item.agency_name}
                        </span>
                      </td>
                      <td className="px-3 xl:px-4 py-3.5 align-middle text-right">
                        <span className="whitespace-nowrap font-mono tabular-nums text-body font-bold text-neutral-900 dark:text-white">
                          {formatCurrency(item.liquido)}
                        </span>
                        <PensionRegimeText source={item} short className="mt-0.5 text-body-xs text-neutral-600 dark:text-neutral-400" />
                      </td>
                      <td className="px-3 xl:px-4 py-3.5 align-middle whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1 xl:gap-1.5">
                          {actionsFor(item).map(({ label, title: actionTitle, Icon, onClick, danger }) => (
                            <button key={actionTitle} type="button" onClick={onClick} disabled={snapshotLoading} aria-label={label} title={actionTitle} className={danger ? ROW_DELETE_BTN_CLASS : ROW_ACTION_BTN_CLASS}>
                              <Icon size={14} aria-hidden="true" />
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 px-4 py-3.5">
            <p className="text-body-xs text-neutral-600 dark:text-neutral-300">
              Página <span className="font-mono tabular-nums font-semibold">{result.page}</span> de{' '}
              <span className="font-mono tabular-nums font-semibold">{totalPages}</span>{' '}
              (<span className="font-mono tabular-nums">{result.count}</span> {result.count === 1 ? 'registro' : 'registros'})
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handlePageChange(result.page - 1)}
                disabled={loading || result.page <= 1}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white hover:bg-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 px-3 py-1.5 text-body-xs font-semibold text-neutral-700 dark:text-neutral-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 disabled:opacity-50"
              >
                <ChevronLeft size={14} aria-hidden="true" />
                Anterior
              </button>
              <button
                type="button"
                onClick={() => handlePageChange(result.page + 1)}
                disabled={loading || result.page >= totalPages}
                className="inline-flex items-center gap-1 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white hover:bg-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 px-3 py-1.5 text-body-xs font-semibold text-neutral-700 dark:text-neutral-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 disabled:opacity-50"
              >
                Próxima
                <ChevronRight size={14} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
