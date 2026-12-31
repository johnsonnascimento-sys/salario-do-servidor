import React, { useMemo } from 'react';
import {
  ArrowDown,
  Building2,
  Calculator,
  Calendar,
  FileDown,
  FileSpreadsheet,
  Info,
  MinusCircle,
  PlusCircle,
  Save,
} from 'lucide-react';
import type { CalculatorState, CourtConfig } from '../../types';
import type { PayslipResultRow } from '../../types/user';
import { militaryRoleText } from '../../utils/militaryPayslip';
import { stateCivilRoleText } from '../../utils/stateCivilPayslip';
import { formatCurrency } from '../../utils/calculations';
import { RegimeNotice, type RegimeNoticeData } from './RegimeNotice';
import { LastChangeNotice } from './LastChangeNotice';
import type { LastChangeEffect } from './hooks/useLastChangeEffect';
import { getPayrollPresentation } from '../../utils/payrollPresentation';

interface ResultsOverviewProps {
  state: CalculatorState;
  courtConfig?: CourtConfig;
  agencyName?: string;
  resultRows: PayslipResultRow[];
  dailiesResultRows?: PayslipResultRow[];
  calculationReady?: boolean;
  resultMessage?: string;
  detailHref?: string;
  onExportPDF?: () => void;
  onExportExcel?: () => void;
  onSavePayslip?: () => void;
  canSaveOrExport?: boolean;
  savingPayslip?: boolean;
  regimeNotice?: RegimeNoticeData | null;
  lastChange?: LastChangeEffect | null;
}

const formatPercent = (value: number) => value.toFixed(1).replace('.', ',');

export const ResultsOverview: React.FC<ResultsOverviewProps> = ({
  state,
  courtConfig,
  agencyName,
  resultRows,
  dailiesResultRows,
  calculationReady = true,
  resultMessage = 'Calculando os valores do contracheque...',
  detailHref = '#detalhamento',
  onExportPDF,
  onExportExcel,
  onSavePayslip,
  canSaveOrExport = true,
  savingPayslip = false,
  regimeNotice,
  lastChange,
}) => {
  const summary = getPayrollPresentation(state, resultRows, dailiesResultRows);

  const proportion = useMemo(() => {
    const netValue = Math.max(0, summary.payrollNet);
    const debitValue = Math.max(0, summary.payrollDebits);
    const totalBase = netValue + debitValue;
    if (totalBase <= 0) {
      return { netPercent: 100, discountPercent: 0 };
    }
    const netPercent = Math.min(100, Math.max(0, (netValue / totalBase) * 100));
    return { netPercent, discountPercent: Math.max(0, 100 - netPercent) };
  }, [summary.payrollNet, summary.payrollDebits]);

  const hasQuickActions = Boolean(onSavePayslip || onExportPDF || onExportExcel);
  const actionsDisabled = !canSaveOrExport;

  const roleSummary = useMemo(() => {
    if (courtConfig?.stateCivilPayroll || state.stateCivilMemory) return state.stateCivilMemory ? stateCivilRoleText(state.stateCivilMemory) : '';
    const noFunctionCode = courtConfig?.careerCatalog?.noFunctionCode ?? '';
    const cargoLabel = courtConfig?.careerCatalog?.cargoLabels?.[state.cargo] || state.cargo;
    const parts: string[] = [];
    if (state.commissionProfile) {
      parts.push('Comissionado / Cedido');
    } else if (state.militaryMemory?.inactive) {
      parts.push(militaryRoleText(state.militaryMemory.inactive, [cargoLabel, state.padrao]));
    } else if (cargoLabel) {
      parts.push(state.padrao ? `${cargoLabel} · ${state.padrao}` : cargoLabel);
    }
    if (state.funcao && state.funcao !== noFunctionCode) {
      parts.push(state.funcao.toUpperCase());
    } else if (state.militaryMemory?.proLabore?.functionLabel) {
      parts.push(state.militaryMemory.proLabore.functionLabel);
    }
    return parts.join(' · ');
  }, [courtConfig?.careerCatalog, state.cargo, state.padrao, state.funcao, state.commissionProfile, state.militaryMemory?.proLabore?.functionLabel, state.militaryMemory?.inactive, state.stateCivilMemory, courtConfig?.stateCivilPayroll]);

  return (
    <section
      aria-labelledby="resultado-estimado-title"
      aria-busy={!calculationReady}
      className="overflow-hidden rounded-2xl border border-white/10 bg-brand-ink text-white shadow-card dark:border-neutral-700 dark:bg-neutral-900"
    >
      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
      />

      <div className="space-y-5 p-5 sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-neutral-900/60 text-brand-sky dark:bg-neutral-800">
                <Calculator size={18} aria-hidden="true" />
              </span>
              <h2 id="resultado-estimado-title" className="text-body-lg font-bold text-white">
                Resultado estimado
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-neutral-900/70 px-2.5 py-1 font-mono text-body-xs font-medium tabular-nums text-neutral-100 dark:bg-neutral-800">
                <Calendar size={13} aria-hidden="true" className="shrink-0 text-brand-teal" />
                {state.mesRef}/{state.anoRef}
              </span>
            </div>

            {(agencyName || roleSummary) && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-body-sm">
                {agencyName && (
                  <p className="inline-flex items-center gap-1.5 font-semibold text-neutral-100">
                    <Building2 size={15} aria-hidden="true" className="shrink-0 text-brand-sky" />
                    <span>{agencyName}</span>
                  </p>
                )}
                {agencyName && roleSummary && (
                  <span aria-hidden="true" className="text-neutral-500">·</span>
                )}
                {roleSummary && (
                  <p className="text-neutral-300">{roleSummary}</p>
                )}
              </div>
            )}

            <div>
              <p className="text-overline text-brand-sky">Líquido do contracheque</p>
              <p
                className="mt-1 break-words font-mono text-h2 font-extrabold tabular-nums tracking-tight text-white sm:text-h1"
                role="status"
              >
                {calculationReady ? formatCurrency(summary.payrollNet) : resultMessage}
              </p>
            </div>
            {calculationReady && lastChange && (
              <div className="calculator-desktop-only">
                <LastChangeNotice effect={lastChange} variant="full" />
              </div>
            )}
            {calculationReady && <RegimeNotice notice={regimeNotice} tone="dark" showNets />}

            {calculationReady &&
              (state.abateTetoMemory?.substitutionEstimate ? (
                <div className="flex items-start gap-2 rounded-xl border border-warning-400/30 bg-warning-500/10 px-3.5 py-2.5 text-body-xs text-warning-200">
                  <Info size={15} aria-hidden="true" className="mt-0.5 shrink-0 text-warning-300" />
                  <span>
                    Estimativa com o excesso abatido da substituição. Salvar e exportar exigem uma
                    apuração definitiva.
                  </span>
                </div>
              ) : (
                <p className="text-body-xs text-neutral-300">
                  Os valores são atualizados automaticamente conforme o preenchimento.
                </p>
              ))}
          </div>

          {calculationReady && (
            <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:justify-end">
              {hasQuickActions && (
                <>
                  {onSavePayslip && (
                    <button
                      type="button"
                      onClick={onSavePayslip}
                      disabled={actionsDisabled || savingPayslip}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-blue via-brand-sky to-brand-teal px-4 py-2.5 text-body-xs font-bold text-white shadow-sm transition-opacity hover:opacity-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Save size={15} aria-hidden="true" />
                      {savingPayslip ? 'Salvando...' : 'Salvar'}
                    </button>
                  )}
                  {onExportPDF && (
                    <button
                      type="button"
                      onClick={onExportPDF}
                      disabled={actionsDisabled}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-neutral-900/75 px-3.5 py-2.5 text-body-xs font-semibold text-white transition-colors hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky disabled:cursor-not-allowed disabled:opacity-50 dark:bg-neutral-800 dark:hover:bg-neutral-700"
                    >
                      <FileDown size={15} aria-hidden="true" />
                      PDF
                    </button>
                  )}
                  {onExportExcel && (
                    <button
                      type="button"
                      onClick={onExportExcel}
                      disabled={actionsDisabled}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-neutral-900/75 px-3.5 py-2.5 text-body-xs font-semibold text-white transition-colors hover:bg-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky disabled:cursor-not-allowed disabled:opacity-50 dark:bg-neutral-800 dark:hover:bg-neutral-700"
                    >
                      <FileSpreadsheet size={15} aria-hidden="true" />
                      Excel
                    </button>
                  )}
                </>
              )}

              <a
                href={detailHref}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-body-xs font-bold text-brand-ink transition-colors hover:bg-neutral-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky dark:bg-neutral-200 dark:hover:bg-neutral-300"
              >
                Ver detalhamento
                <ArrowDown size={15} aria-hidden="true" />
              </a>
            </div>
          )}
        </div>

        {calculationReady && (
          <>
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-success-400/25 bg-neutral-900/50 px-4 py-3 dark:bg-neutral-800/70">
                <dt className="flex items-center gap-2 text-overline text-success-300">
                  <PlusCircle size={14} aria-hidden="true" className="shrink-0 text-brand-green" />
                  Créditos (Bruto)
                </dt>
                <dd className="mt-1 font-mono text-h4 font-bold tabular-nums text-white">
                  {formatCurrency(summary.payrollCredits)}
                </dd>
              </div>

              <div className="rounded-xl border border-error-400/30 bg-error-500/10 px-4 py-3">
                <dt className="flex items-center gap-2 text-overline text-error-300">
                  <MinusCircle size={14} aria-hidden="true" className="shrink-0 text-error-400" />
                  Descontos
                </dt>
                <dd className="mt-1 font-mono text-h4 font-bold tabular-nums text-error-200">
                  {formatCurrency(summary.payrollDebits)}
                </dd>
              </div>
            </dl>

            <div className="space-y-2 rounded-xl border border-white/10 bg-neutral-900/50 px-4 py-3 dark:bg-neutral-800/70">
              <div className="flex flex-wrap items-center justify-between gap-2 text-body-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-neutral-100">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand-sky" />
                  Líquido ({formatPercent(proportion.netPercent)}%)
                </span>
                <span className="inline-flex items-center gap-1.5 font-semibold text-error-300">
                  <span aria-hidden="true" className="h-2 w-2 rounded-full bg-error-400" />
                  Descontos ({formatPercent(proportion.discountPercent)}%)
                </span>
              </div>
              <div
                aria-hidden="true"
                className="flex h-2.5 w-full overflow-hidden rounded-full bg-neutral-800 dark:bg-neutral-700"
              >
                <div
                  className="h-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green transition-all duration-300 motion-reduce:transition-none"
                  style={{ width: `${proportion.netPercent}%` }}
                />
                {proportion.discountPercent > 0 && (
                  <div
                    className="h-full bg-error-500 transition-all duration-300 motion-reduce:transition-none"
                    style={{ width: `${proportion.discountPercent}%` }}
                  />
                )}
              </div>
            </div>

            {summary.hasDailies && (
              <dl className="grid grid-cols-1 gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-white/10 bg-neutral-900/50 px-4 py-3 dark:bg-neutral-800/70">
                  <dt className="text-body-xs font-medium text-neutral-200">Diárias líquidas</dt>
                  <dd className="font-mono text-body-lg font-bold tabular-nums text-white">
                    {formatCurrency(summary.dailiesNet)}
                  </dd>
                </div>
                <div className="flex flex-wrap items-baseline justify-between gap-2 rounded-xl border border-brand-green/30 bg-brand-green/10 px-4 py-3">
                  <dt className="text-body-xs font-semibold text-neutral-100">
                    Total estimado a receber
                  </dt>
                  <dd className="font-mono text-body-lg font-extrabold tabular-nums text-brand-green">
                    {formatCurrency(summary.totalNet)}
                  </dd>
                </div>
              </dl>
            )}
          </>
        )}
      </div>
    </section>
  );
};
