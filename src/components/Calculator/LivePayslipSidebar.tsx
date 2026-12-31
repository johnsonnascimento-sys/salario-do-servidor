import React, { useMemo } from 'react';
import {
    AlertCircle,
    ArrowRight,
    Building2,
    Calendar,
    FileSpreadsheet,
    FileText,
    RotateCcw,
    Save,
    Scale,
    User,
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
import type { PayslipDisplayRow } from '../../utils/payslipRows';

interface LivePayslipSidebarProps {
    state: CalculatorState;
    /** Ausente enquanto o órgão não foi escolhido (simulação rápida). */
    courtConfig?: CourtConfig;
    agencyName?: string;
    resultRows: PayslipResultRow[];
    dailiesResultRows: PayslipResultRow[];
    calculationReady: boolean;
    canSaveOrExport: boolean;
    resultLabel: string;
    resultMessage: string;
    errorDetail?: string | null;
    savingPayslip?: boolean;
    onViewFullResult: () => void;
    onSavePayslip: () => void;
    onExportPDF: () => void;
    onExportExcel: () => void;
    onOpenPayslips: () => void;
    onClearCalculator: () => void;
    compareTo?: string;
    regimeNotice?: RegimeNoticeData | null;
    lastChange?: LastChangeEffect | null;
}

const MAX_PREVIEW_ROWS = 6;

const selectPreviewRows = (rows: PayslipDisplayRow[]): { preview: PayslipDisplayRow[]; remaining: number } => {
    const credits = rows.filter((row) => row.type === 'C');
    const debits = rows.filter((row) => row.type === 'D');

    const creditCap = debits.length > 0 ? Math.min(credits.length, Math.max(3, MAX_PREVIEW_ROWS - Math.min(3, debits.length))) : Math.min(credits.length, MAX_PREVIEW_ROWS);
    const debitCap = Math.min(debits.length, MAX_PREVIEW_ROWS - creditCap);
    const preview = [...credits.slice(0, creditCap), ...debits.slice(0, debitCap)];
    return {
        preview,
        remaining: Math.max(0, rows.length - preview.length),
    };
};

export const LivePayslipSidebar: React.FC<LivePayslipSidebarProps> = ({
    state,
    courtConfig,
    agencyName,
    resultRows,
    dailiesResultRows,
    calculationReady,
    canSaveOrExport,
    resultLabel,
    resultMessage,
    errorDetail,
    savingPayslip = false,
    onViewFullResult,
    onSavePayslip,
    onExportPDF,
    onExportExcel,
    onOpenPayslips,
    onClearCalculator,
    compareTo,
    regimeNotice,
    lastChange,
}) => {
    const summary = useMemo(
        () => getPayrollPresentation(state, resultRows, dailiesResultRows),
        [state, resultRows, dailiesResultRows]
    );

    const { preview, remaining } = useMemo(
        () => selectPreviewRows(summary.payrollRows),
        [summary.payrollRows]
    );

    const proportion = useMemo(() => {
        const netValue = Math.max(0, summary.payrollNet);
        const discountValue = Math.max(0, summary.payrollDebits);
        const totalBase = netValue + discountValue;
        if (totalBase <= 0) return { netPercent: 100, discountPercent: 0 };
        const netPercent = Math.min(100, Math.max(0, (netValue / totalBase) * 100));
        return { netPercent, discountPercent: Math.max(0, 100 - netPercent) };
    }, [summary.payrollNet, summary.payrollDebits]);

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

    const secondaryActionClass =
        'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-neutral-200 bg-white px-2.5 py-2 text-body-xs font-semibold text-neutral-700 transition-colors hover:border-brand-blue/40 hover:bg-neutral-50 hover:text-brand-ink disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-brand-sky/50 dark:hover:bg-neutral-800 dark:hover:text-white';

    return (
        <aside
            aria-label="Resumo em tempo real do holerite"
            className="calculator-sidebar border-l border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-950/40"
        >
            <div className="calculator-sidebar-sticky space-y-4">
                <section className="overflow-hidden rounded-2xl border border-white/10 bg-brand-ink text-white shadow-card dark:border-neutral-800 dark:bg-neutral-900">
                    <div aria-hidden="true" className="h-1 w-full brand-gradient" />
                    <div className="space-y-4 p-4">
                        <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 font-mono text-overline tabular-nums text-brand-sky dark:bg-neutral-800">
                                    <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                                    {state.mesRef}/{state.anoRef}
                                </span>
                                <span className="text-overline text-neutral-400">Em tempo real</span>
                            </div>
                            {agencyName && (
                                <p className="flex items-center gap-1.5 truncate text-body-xs font-semibold text-neutral-200">
                                    <Building2 className="h-3.5 w-3.5 shrink-0 text-brand-sky" aria-hidden="true" />
                                    <span className="truncate">{agencyName}</span>
                                </p>
                            )}
                            {roleSummary && (
                                <p className="truncate text-body-xs text-neutral-300">{roleSummary}</p>
                            )}
                        </div>

                        <div aria-live="polite" aria-atomic="true" className="border-t border-white/10 pt-3">
                            <p className="text-overline text-brand-sky">{resultLabel}</p>
                            {calculationReady ? (
                                <p className="mt-1 font-mono text-h2 font-extrabold tracking-tight tabular-nums text-white">
                                    {formatCurrency(state.liquido)}
                                </p>
                            ) : (
                                <div className="mt-1.5 space-y-1">
                                    <p className="flex items-center gap-1.5 text-body-sm font-semibold text-warning-300">
                                        <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                                        <span>{resultMessage}</span>
                                    </p>
                                    {errorDetail && (
                                        <p className="text-body-xs text-neutral-300">{errorDetail}</p>
                                    )}
                                </div>
                            )}
                        </div>
                        {calculationReady && lastChange && <LastChangeNotice effect={lastChange} variant="full" />}
                        {calculationReady && <RegimeNotice notice={regimeNotice} tone="dark" showNets />}

                        {calculationReady && (
                            <>
                                <div className="grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3">
                                    <div className="rounded-xl border border-white/10 bg-white/5 p-2.5 dark:bg-neutral-800/80">
                                        <p className="text-overline text-neutral-300">Créditos</p>
                                        <p className="mt-0.5 font-mono text-body-sm font-bold tabular-nums text-brand-green">
                                            {formatCurrency(summary.payrollCredits)}
                                        </p>
                                    </div>
                                    <div className="rounded-xl border border-white/10 bg-white/5 p-2.5 dark:bg-neutral-800/80">
                                        <p className="text-overline text-neutral-300">Descontos</p>
                                        <p className="mt-0.5 font-mono text-body-sm font-bold tabular-nums text-error-300">
                                            {formatCurrency(summary.payrollDebits)}
                                        </p>
                                    </div>
                                </div>

                                {summary.hasDailies && (
                                    <div className="flex items-center justify-between gap-2 rounded-xl border border-brand-sky/25 bg-brand-blue/15 px-3 py-2 text-body-xs">
                                        <span className="text-neutral-200">Diárias líquidas</span>
                                        <span className="font-mono font-bold tabular-nums text-brand-sky">
                                            {formatCurrency(summary.dailiesNet)}
                                        </span>
                                    </div>
                                )}

                                <div className="space-y-1.5">
                                    <div className="flex items-center justify-between gap-2 text-body-xs">
                                        <span className="font-semibold text-neutral-200">
                                            Líquido {proportion.netPercent.toFixed(1).replace('.', ',')}%
                                        </span>
                                        <span className="font-semibold text-error-300">
                                            Descontos {proportion.discountPercent.toFixed(1).replace('.', ',')}%
                                        </span>
                                    </div>
                                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-white/10 dark:bg-neutral-800">
                                        <div
                                            className="h-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green transition-all duration-300"
                                            style={{ width: `${proportion.netPercent}%` }}
                                        />
                                        <div
                                            className="h-full bg-error-500 transition-all duration-300"
                                            style={{ width: `${proportion.discountPercent}%` }}
                                        />
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                </section>

                {calculationReady && preview.length > 0 && (
                    <section className="rounded-2xl border border-neutral-200 bg-white p-3.5 shadow-xs dark:border-neutral-800 dark:bg-neutral-900">
                        <div className="mb-2.5 flex items-center justify-between gap-2">
                            <h3 className="text-overline text-neutral-500 dark:text-neutral-400">
                                Prévia das rubricas
                            </h3>
                            <span className="text-overline tabular-nums text-neutral-400 dark:text-neutral-500">
                                {summary.payrollRows.length} itens
                            </span>
                        </div>
                        <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
                            {preview.map((row, idx) => (
                                <li
                                    key={`${row.type}-${row.label}-${idx}`}
                                    className="flex items-start justify-between gap-2 py-2 first:pt-0 last:pb-0"
                                >
                                    <span className="min-w-0 truncate text-body-xs text-neutral-700 dark:text-neutral-200" title={row.label}>
                                        {row.label}
                                    </span>
                                    <span
                                        className={`shrink-0 font-mono text-body-xs font-bold tabular-nums whitespace-nowrap ${
                                            row.type === 'C'
                                                ? 'text-success-700 dark:text-success-400'
                                                : 'text-error-700 dark:text-error-400'
                                        }`}
                                    >
                                        {formatCurrency(row.value)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                        {remaining > 0 && (
                            <button
                                type="button"
                                onClick={onViewFullResult}
                                className="mt-2.5 flex w-full items-center justify-center rounded-lg border border-dashed border-neutral-300 px-3 py-1.5 text-body-xs font-semibold text-brand-blue transition-colors hover:border-brand-blue hover:bg-brand-blue/5 dark:border-neutral-700 dark:text-brand-sky dark:hover:border-brand-sky dark:hover:bg-brand-sky/10"
                            >
                                +{remaining} {remaining === 1 ? 'rubrica' : 'rubricas'} no demonstrativo
                            </button>
                        )}
                    </section>
                )}

                <div className="space-y-2.5">
                    <button
                        type="button"
                        onClick={onViewFullResult}
                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-body-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-blue-dark"
                    >
                        <span>Ver demonstrativo completo</span>
                        <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </button>

                    <div className="grid grid-cols-3 gap-2">
                        <button
                            type="button"
                            title="Salvar na minha área"
                            onClick={onSavePayslip}
                            disabled={savingPayslip || !canSaveOrExport}
                            className={secondaryActionClass}
                        >
                            <Save className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{savingPayslip ? 'Salvando' : 'Salvar'}</span>
                        </button>
                        <button
                            type="button"
                            title="Exportar PDF/Holerite"
                            onClick={onExportPDF}
                            disabled={!canSaveOrExport}
                            className={secondaryActionClass}
                        >
                            <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>PDF</span>
                        </button>
                        <button
                            type="button"
                            title="Exportar Excel"
                            onClick={onExportExcel}
                            disabled={!canSaveOrExport}
                            className={secondaryActionClass}
                        >
                            <FileSpreadsheet className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Excel</span>
                        </button>
                    </div>

                    <div className={`grid gap-2 ${calculationReady && compareTo ? 'grid-cols-3' : 'grid-cols-2'}`}>
                        <button
                            type="button"
                            onClick={onOpenPayslips}
                            className={secondaryActionClass}
                        >
                            <User className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Holerites</span>
                        </button>
                        {calculationReady && compareTo && (
                            <a
                                href={compareTo}
                                title="Comparar cargos ou ver progressão"
                                className={secondaryActionClass}
                            >
                                <Scale className="h-4 w-4 shrink-0 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
                                <span>Comparar</span>
                            </a>
                        )}
                        <button
                            type="button"
                            onClick={onClearCalculator}
                            className={secondaryActionClass}
                        >
                            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Limpar</span>
                        </button>
                    </div>
                </div>
            </div>
        </aside>
    );
};
