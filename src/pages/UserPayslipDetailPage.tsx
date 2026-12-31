import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calculator,
  Calendar,
  CheckCircle2,
  FileDown,
  FileSpreadsheet,
  Info,
  Save,
  Tag,
  Trash2,
} from 'lucide-react';
import { getPayslipById, deletePayslip, updatePayslip } from '../services/user/payslipService';
import { UpdatePayslipDTO, UserPayslip } from '../types/user';
import { exportToExcel, exportToPDF } from '../services/exportService';
import { CalculatorState } from '../types';
import { PensionRegimeText } from '../components/PensionRegimeText';
import { formatCurrency } from '../utils/calculations';
import { getPayrollTotals } from '../utils/payrollPresentation';
import { groupPayslipRowsForDisplay, PayslipDisplayRow } from '../utils/payslipRows';

const parseTags = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const INPUT_CLASS =
  'w-full rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white placeholder-neutral-400 px-3.5 py-2.5 text-body focus:outline-none focus:ring-2 focus:ring-secondary-500 focus:border-transparent';

export default function UserPayslipDetailPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [item, setItem] = useState<UserPayslip | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsText, setTagsText] = useState('');

  useEffect(() => {
    if (!id) return;

    setLoading(true);
    getPayslipById(id)
      .then((data) => {
        setItem(data);
        if (data) {
          setTitle(data.title);
          setNotes(data.notes || '');
          setTagsText((data.tags || []).join(', '));
        }
      })
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [id]);

  const filename = useMemo(() => {
    if (!item) return 'Contracheque';
    const safeTitle = item.title.replace(/[^a-zA-Z0-9-_ ]/g, '').trim().replace(/\s+/g, '_');
    return `${safeTitle || 'Contracheque'}_${item.month_ref}_${item.year_ref}`;
  }, [item]);

  const detailedRows = useMemo(() => {
    const savedRows = Array.isArray(item?.result_rows) ? item.result_rows : [];
    const payments = getPayrollTotals(item?.calculator_state ?? {}, savedRows);
    const rows = groupPayslipRowsForDisplay(payments.payrollRows, item?.calculator_state);

    const credits = rows.filter((row) => row.type === 'C');
    const debits = rows.filter((row) => row.type === 'D');
    const totalCredits = credits.reduce((sum, row) => sum + Number(row.value || 0), 0);
    const totalDebits = debits.reduce((sum, row) => sum + Number(row.value || 0), 0);

    return {
      credits,
      debits,
      totalCredits: payments.hasDailies ? payments.payrollCredits : totalCredits,
      totalDebits: payments.hasDailies ? payments.payrollDebits : totalDebits,
      payments,
    };
  }, [item]);

  const proportion = useMemo(() => {
    const netValue = Math.max(0, Number(item?.liquido || 0));
    const discountValue = Math.max(0, Number(item?.total_descontos || 0));
    const totalBase = netValue + discountValue;
    if (totalBase <= 0) return { netPercent: 100, discountPercent: 0 };
    const netPercent = Math.min(100, Math.max(0, (netValue / totalBase) * 100));
    return { netPercent, discountPercent: Math.max(0, 100 - netPercent) };
  }, [item?.liquido, item?.total_descontos]);

  const renderDetailRow = (row: PayslipDisplayRow, tone: 'credit' | 'debit', key: string) => {
    const valueClass = tone === 'credit'
      ? 'font-mono tabular-nums text-body-xs font-bold text-success-700 dark:text-success-400 whitespace-nowrap'
      : 'font-mono tabular-nums text-body-xs font-bold text-error-700 dark:text-error-400 whitespace-nowrap';

    if (!row.details || row.details.length === 0) {
      return (
        <div key={key} className="flex items-start justify-between gap-3 px-4 py-2.5 border-b border-neutral-100 dark:border-neutral-800 last:border-b-0">
          <p className="text-body-xs text-neutral-700 dark:text-neutral-200">{row.label}</p>
          <p className={valueClass}>{formatCurrency(row.value)}</p>
        </div>
      );
    }

    return (
      <div key={key} className="px-4 py-2.5 border-b border-neutral-100 dark:border-neutral-800 last:border-b-0">
        <div className="flex items-start justify-between gap-3">
          <p className="text-body-xs text-neutral-700 dark:text-neutral-200">{row.label}</p>
          <p className={valueClass}>{formatCurrency(row.value)}</p>
        </div>
        <details className="mt-2 rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800">
          <summary className="cursor-pointer text-body-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
            Ver detalhamento
          </summary>
          <div className="mt-3 space-y-2">
            {row.details.map((detail, index) => (
              <div key={`${key}-detail-${index}`} className="flex items-start justify-between gap-3">
                <p className="text-body-xs text-neutral-600 dark:text-neutral-300">{detail.label}</p>
                <p className="font-mono tabular-nums text-body-xs font-semibold text-neutral-700 dark:text-neutral-200 whitespace-nowrap">
                  {formatCurrency(detail.value)}
                </p>
              </div>
            ))}
          </div>
        </details>
      </div>
    );
  };

  const onExport = (type: 'pdf' | 'excel') => {
    if (!item) return;
    const exportState = {
      ...item.calculator_state,
      liquido: item.liquido,
      totalBruto: item.total_bruto,
      totalDescontos: item.total_descontos,
    } as CalculatorState;

    if (type === 'pdf') exportToPDF(exportState, item.result_rows, null, { filename, orgName: item.agency_name });
    else exportToExcel(exportState, item.result_rows, null, { filename, orgName: item.agency_name });
  };

  const onSave = async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!item) return;
    setSaving(true);
    setSaveFeedback(null);

    try {
      const payload: UpdatePayslipDTO = { title, notes, tags: parseTags(tagsText) };
      const updated = await updatePayslip(item.id, payload);
      setItem(updated);
      setSaveFeedback({ type: 'success', message: 'Contracheque atualizado com sucesso.' });
    } catch (err) {
      setSaveFeedback({ type: 'error', message: (err as Error).message });
    } finally {
      setSaving(false);
    }
  };

  const onDelete = async () => {
    if (!item) return;
    const ok = window.confirm('Deseja realmente excluir este contracheque?');
    if (!ok) return;
    await deletePayslip(item.id);
    navigate('/minha-area/contracheques');
  };

  const onReopen = () => {
    if (!item) return;
    navigate(`/simulador/${item.agency_slug}?editPayslipId=${item.id}`, {
      state: { editPayslipId: item.id },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex items-center justify-center px-4 py-16">
        <p className="text-body text-neutral-600 dark:text-neutral-300">Carregando...</p>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 px-4 py-16">
        <div className="max-w-2xl mx-auto rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-8 text-center space-y-4 shadow-card">
          <p className="text-h4 font-bold text-neutral-900 dark:text-white">Contracheque não encontrado.</p>
          {error && <p className="text-body text-error-600 dark:text-error-400">{error}</p>}
          <Link
            to="/minha-area/contracheques"
            className="inline-flex items-center gap-2 rounded-xl bg-secondary-600 text-white px-4 py-2 text-body font-semibold hover:bg-secondary-700 transition-colors"
          >
            <ArrowLeft size={16} aria-hidden="true" /> Voltar para Meus Contracheques
          </Link>
        </div>
      </div>
    );
  }

  const grossDisplay = detailedRows.payments.hasDailies ? detailedRows.totalCredits : item.total_bruto;

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 pb-16">
      <header className="bg-brand-ink text-white dark:bg-neutral-950">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
          <Link to="/minha-area/contracheques" className="inline-flex items-center gap-2 text-body-xs font-semibold text-neutral-300 hover:text-white transition-colors mb-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-sky rounded">
            <ArrowLeft size={15} aria-hidden="true" /> Voltar para Meus Contracheques
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-3">
              <h1 className="text-h2 sm:text-h1 font-extrabold tracking-tight text-white">{item.title}</h1>
              <div className="flex flex-wrap items-center gap-2.5 text-body-xs text-neutral-200">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900/70 px-3 py-1">
                  <Building2 size={14} aria-hidden="true" className="text-brand-sky" />
                  {item.agency_name}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-700 bg-neutral-900/70 px-3 py-1 font-mono tabular-nums">
                  <Calendar size={14} aria-hidden="true" className="text-brand-teal" />
                  {item.month_ref}/{item.year_ref}
                </span>
                {(item.tags || []).map((tag) => (
                  <span key={tag} className="inline-flex items-center gap-1 rounded-full border border-brand-sky/30 bg-brand-blue/20 px-2.5 py-0.5 text-body-xs font-medium text-neutral-100">
                    <Tag size={11} aria-hidden="true" /> {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={onReopen} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-blue via-brand-sky to-brand-teal px-4 py-2.5 text-body-xs font-bold text-white shadow-sm transition-opacity hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-sky">
                <Calculator size={15} aria-hidden="true" /> Reabrir na calculadora
              </button>
              <button type="button" onClick={() => onExport('pdf')} className="inline-flex items-center gap-2 rounded-xl border border-neutral-700 bg-neutral-900/80 px-3.5 py-2.5 text-body-xs font-semibold text-white hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-sky">
                <FileDown size={15} aria-hidden="true" /> Exportar PDF
              </button>
              <button type="button" onClick={() => onExport('excel')} className="inline-flex items-center gap-2 rounded-xl border border-neutral-700 bg-neutral-900/80 px-3.5 py-2.5 text-body-xs font-semibold text-white hover:bg-neutral-800 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-sky">
                <FileSpreadsheet size={15} aria-hidden="true" /> Exportar Excel
              </button>
            </div>
          </div>
        </div>
        <div className="h-1 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green" />
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="rounded-xl border border-warning-300/60 bg-warning-50 dark:border-warning-700/50 dark:bg-warning-900/20 px-4 py-3 flex items-start gap-3">
          <Info size={16} aria-hidden="true" className="text-warning-700 dark:text-warning-300 shrink-0 mt-0.5" />
          <p className="text-body-xs text-warning-900 dark:text-warning-200">
            O snapshot deste contracheque só pode ser atualizado reabrindo-o na calculadora e salvando novamente.
          </p>
        </div>

        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-card space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 p-4">
              <p className="text-overline text-neutral-500 dark:text-neutral-400">
                {detailedRows.payments.hasDailies ? 'Total Bruto (Contracheque)' : 'Total Bruto'}
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-h4 font-bold text-neutral-900 dark:text-white">
                {formatCurrency(grossDisplay)}
              </p>
            </div>

            <div className="rounded-xl border border-error-200 dark:border-error-800/60 bg-error-50/70 dark:bg-error-900/20 p-4">
              <p className="text-overline text-error-700 dark:text-error-300">Total Descontos</p>
              <p className="mt-1.5 font-mono tabular-nums text-h4 font-bold text-error-600 dark:text-error-400">
                {formatCurrency(item.total_descontos)}
              </p>
            </div>

            <div className="rounded-xl border border-brand-blue/40 bg-brand-ink dark:bg-neutral-800 p-4 text-white">
              <p className="text-overline text-brand-sky">
                {detailedRows.payments.hasDailies ? 'Total a receber' : 'Líquido'}
              </p>
              <p className="mt-1.5 font-mono tabular-nums text-h3 font-extrabold text-white">
                {formatCurrency(item.liquido)}
              </p>
              <PensionRegimeText source={item.calculator_state} className="mt-1.5 text-body-xs text-neutral-200" />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-body-xs">
              <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                Líquido ({proportion.netPercent.toFixed(1).replace('.', ',')}%)
              </span>
              <span className="font-semibold text-error-600 dark:text-error-400">
                Descontos ({proportion.discountPercent.toFixed(1).replace('.', ',')}%)
              </span>
            </div>
            <div className="flex h-3 w-full overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
              <div className="h-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green transition-all" style={{ width: `${proportion.netPercent}%` }} />
              <div className="h-full bg-error-500 transition-all" style={{ width: `${proportion.discountPercent}%` }} />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-card space-y-4">
          <h2 className="text-h5 font-bold text-neutral-900 dark:text-white">Detalhamento de Créditos e Débitos</h2>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[
              {
                title: `Créditos (${detailedRows.credits.length})`,
                total: detailedRows.totalCredits,
                rows: detailedRows.credits,
                tone: 'credit' as const,
                emptyText: 'Nenhum crédito encontrado neste contracheque.',
                boxClass: 'border-success-300/60 dark:border-success-800/60',
                headClass: 'border-success-200 dark:border-success-800/60 bg-success-50 dark:bg-success-900/20',
                textClass: 'text-success-700 dark:text-success-400',
              },
              {
                title: `Débitos (${detailedRows.debits.length})`,
                total: detailedRows.totalDebits,
                rows: detailedRows.debits,
                tone: 'debit' as const,
                emptyText: 'Nenhum débito encontrado neste contracheque.',
                boxClass: 'border-error-300/60 dark:border-error-800/60',
                headClass: 'border-error-200 dark:border-error-800/60 bg-error-50 dark:bg-error-900/20',
                textClass: 'text-error-700 dark:text-error-400',
              },
            ].map((panel) => (
              <div key={panel.tone} className={`rounded-xl border overflow-hidden ${panel.boxClass}`}>
                <div className={`px-4 py-3 border-b flex items-center justify-between gap-3 ${panel.headClass}`}>
                  <p className={`text-overline ${panel.textClass}`}>{panel.title}</p>
                  <p className={`font-mono tabular-nums text-body font-bold ${panel.textClass}`}>{formatCurrency(panel.total)}</p>
                </div>
                <div className="max-h-80 overflow-auto">
                  {panel.rows.length === 0 ? (
                    <p className="p-4 text-body-xs text-neutral-500 dark:text-neutral-400">{panel.emptyText}</p>
                  ) : (
                    panel.rows.map((row, index) => renderDetailRow(row, panel.tone, `${panel.tone}-${index}-${row.label}`))
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {detailedRows.payments.hasDailies && (
          <section className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-card space-y-4">
            <h2 className="text-h5 font-bold text-neutral-900 dark:text-white">Diárias (pagamento separado)</h2>
            <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden">
              {detailedRows.payments.dailiesRows.map((row, index) =>
                renderDetailRow(row, row.type === 'C' ? 'credit' : 'debit', `dailies-${index}`)
              )}
            </div>
            <dl className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 p-3.5">
                <dt className="text-body-xs text-neutral-600 dark:text-neutral-300">Líquido do contracheque</dt>
                <dd className="font-mono tabular-nums text-body-lg font-bold text-neutral-900 dark:text-white mt-0.5">
                  {formatCurrency(detailedRows.payments.payrollNet)}
                </dd>
              </div>
              <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 p-3.5">
                <dt className="text-body-xs text-neutral-600 dark:text-neutral-300">Diárias líquidas</dt>
                <dd className="font-mono tabular-nums text-body-lg font-bold text-neutral-900 dark:text-white mt-0.5">
                  {formatCurrency(detailedRows.payments.dailiesNet)}
                </dd>
              </div>
            </dl>
          </section>
        )}

        <form onSubmit={onSave} className="rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-6 shadow-card space-y-5">
          <h2 className="text-h5 font-bold text-neutral-900 dark:text-white">Informações e Anotações</h2>

          {saveFeedback && (
            <div
              role="status"
              className={`rounded-xl border px-4 py-3 flex items-center gap-2.5 text-body-xs font-semibold ${
                saveFeedback.type === 'success'
                  ? 'border-success-300 dark:border-success-700 bg-success-50 dark:bg-success-900/20 text-success-800 dark:text-success-200'
                  : 'border-error-300 dark:border-error-700 bg-error-50 dark:bg-error-900/20 text-error-800 dark:text-error-200'
              }`}
            >
              {saveFeedback.type === 'success' ? <CheckCircle2 size={16} aria-hidden="true" className="shrink-0" /> : <AlertCircle size={16} aria-hidden="true" className="shrink-0" />}
              <span>{saveFeedback.message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="detail-title" className="block text-body-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">Título</label>
              <input id="detail-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={INPUT_CLASS} />
            </div>

            <div>
              <label htmlFor="detail-tags" className="block text-body-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">Tags (separadas por vírgula)</label>
              <input id="detail-tags" type="text" value={tagsText} onChange={(e) => setTagsText(e.target.value)} placeholder="ex.: férias, 13º, conferido" className={INPUT_CLASS} />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="detail-notes" className="block text-body-xs font-semibold text-neutral-600 dark:text-neutral-300 mb-1.5">Notas</label>
              <textarea id="detail-notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} placeholder="Registre observações sobre este contracheque..." className={INPUT_CLASS} />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <p className="text-body-xs text-neutral-500 dark:text-neutral-400">
              {notes?.trim() ? 'Anotação registrada neste contracheque.' : 'Sem notas registradas para este contracheque.'}
            </p>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-secondary-600 hover:bg-secondary-700 text-white px-5 py-2.5 text-body font-semibold shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary-500 disabled:opacity-60"
            >
              <Save size={15} aria-hidden="true" /> {saving ? 'Salvando...' : 'Salvar alterações'}
            </button>
          </div>
        </form>

        <section className="rounded-2xl border border-error-200 dark:border-error-800/60 bg-white dark:bg-neutral-900 p-5 shadow-card flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-body font-bold text-error-700 dark:text-error-400">Excluir contracheque</h2>
            <p className="text-body-xs text-neutral-600 dark:text-neutral-300">
              Remove permanentemente este snapshot da sua área de contracheques salvos.
            </p>
          </div>
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-2 rounded-xl border border-error-300 dark:border-error-700 bg-error-50 dark:bg-error-900/20 text-error-700 dark:text-error-300 hover:bg-error-100 dark:hover:bg-error-900/40 px-4 py-2 text-body-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error-500"
          >
            <Trash2 size={14} aria-hidden="true" /> Excluir
          </button>
        </section>

        {error && (
          <div role="alert" className="rounded-xl border border-error-300 dark:border-error-700 bg-error-50 dark:bg-error-900/20 px-4 py-3 text-body text-error-700 dark:text-error-300">
            {error}
          </div>
        )}
      </main>
    </div>
  );
}
