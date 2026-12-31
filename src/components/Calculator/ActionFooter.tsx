import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Download, FileText, RotateCcw, Save, Scale, Table as TableIcon, User } from 'lucide-react';
import { CalculatorState } from '../../types';
import { formatCurrency } from '../../utils/calculations';
import { RegimeNotice, type RegimeNoticeData } from './RegimeNotice';

interface ActionFooterProps {
    state: CalculatorState;
    onExportPDF: () => void;
    onExportExcel: () => void;
    onSavePayslip?: () => void;
    onOpenPayslips?: () => void;
    savingPayslip?: boolean;
    onClearCalculator?: () => void;
    compareTo?: string;
    calculationReady?: boolean;
    canSaveOrExport?: boolean;
    resultMessage?: string;
    resultLabel?: string;
    errorDetail?: string | null;
    totalBruto?: number;
    totalDescontos?: number;
    alwaysShowOnXl?: boolean;
    regimeNotice?: RegimeNoticeData | null;
}

export const ActionFooter: React.FC<ActionFooterProps> = ({
    state,
    onExportPDF,
    onExportExcel,
    onSavePayslip,
    onOpenPayslips,
    savingPayslip,
    onClearCalculator,
    compareTo,
    calculationReady = true,
    canSaveOrExport = calculationReady,
    resultMessage = 'Calculando...',
    resultLabel = 'Líquido do holerite',
    errorDetail,
    totalBruto,
    totalDescontos,
    alwaysShowOnXl = false,
    regimeNotice,
}) => {
    const exportMenu = useRef<HTMLDetailsElement>(null);
    const exportFile = (action: () => void) => {
        if (exportMenu.current) {
            exportMenu.current.open = false;
            exportMenu.current.querySelector('summary')?.focus();
        }
        action();
    };

    const grossDisplay = totalBruto ?? state.totalBruto;
    const discountsDisplay = totalDescontos ?? state.totalDescontos;

    const buttonClass =
        'inline-flex min-h-11 items-center gap-2 rounded-xl border border-transparent px-3 py-2 text-body-sm font-semibold text-neutral-700 transition-colors hover:border-neutral-200 hover:bg-neutral-100 hover:text-brand-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue disabled:opacity-50 dark:text-neutral-200 dark:hover:border-neutral-700 dark:hover:bg-neutral-800 dark:hover:text-white dark:focus-visible:outline-brand-sky';

    return (
        <div
            data-calculator-results-bar
            className={`calculator-result-dock calculator-dock sticky bottom-0 z-50 shrink-0 rounded-b-2xl border-t border-neutral-200 bg-white/95 px-5 py-3 text-neutral-900 backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-900/95 dark:text-neutral-100 ${alwaysShowOnXl ? 'calculator-dock-xl' : ''}`}
        >
            <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-1" aria-live="polite" aria-atomic="true">
                    {calculationReady ? (
                        <>
                            <div className="min-w-0">
                                <p className="text-overline text-neutral-500 dark:text-neutral-400">{resultLabel}</p>
                                <p className="font-mono text-h3 font-extrabold tracking-tight tabular-nums text-brand-ink dark:text-white">
                                    {formatCurrency(state.liquido)}
                                </p>
                            </div>
                            <div className="hidden items-center gap-5 border-l border-neutral-200 pl-5 dark:border-neutral-700 sm:flex">
                                <div>
                                    <p className="text-overline text-neutral-500 dark:text-neutral-400">Bruto</p>
                                    <p className="font-mono text-body font-bold tabular-nums text-success-700 dark:text-success-400">
                                        {formatCurrency(grossDisplay)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-overline text-neutral-500 dark:text-neutral-400">Descontos</p>
                                    <p className="font-mono text-body font-bold tabular-nums text-error-600 dark:text-error-400">
                                        {formatCurrency(discountsDisplay)}
                                    </p>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="min-w-0">
                            <p className="text-overline text-neutral-500 dark:text-neutral-400">{resultLabel}</p>
                            <p className="text-body font-semibold text-neutral-800 dark:text-neutral-100">{resultMessage}</p>
                            {errorDetail && (
                                <p role="alert" className="mt-0.5 max-w-md break-words text-body-xs text-neutral-600 dark:text-neutral-300">
                                    {errorDetail}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                    {calculationReady && compareTo && (
                        <Link to={compareTo} className={buttonClass} title="Comparar com outros órgãos ou ver progressão">
                            <Scale size={17} aria-hidden="true" />
                            <span>Comparar</span>
                        </Link>
                    )}
                    <button type="button" onClick={onClearCalculator} className={buttonClass}>
                        <RotateCcw size={17} aria-hidden="true" />
                        <span>Limpar</span>
                    </button>
                    <button type="button" onClick={onOpenPayslips} className={buttonClass}>
                        <User size={17} aria-hidden="true" />
                        <span>Holerites</span>
                    </button>
                    <button
                        type="button"
                        title="Salvar na minha área"
                        onClick={onSavePayslip}
                        disabled={savingPayslip || !canSaveOrExport}
                        className={buttonClass}
                    >
                        <Save size={17} aria-hidden="true" />
                        <span>{savingPayslip ? 'Salvando...' : 'Salvar'}</span>
                    </button>
                    <details
                        ref={exportMenu}
                        className="relative"
                        onKeyDown={event => {
                            if (event.key === 'Escape' && exportMenu.current) {
                                exportMenu.current.open = false;
                                exportMenu.current.querySelector('summary')?.focus();
                            }
                        }}
                    >
                        <summary
                            className={`flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-xl border px-4 py-2 text-body-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:focus-visible:outline-brand-sky ${
                                calculationReady
                                    ? 'border-brand-ink bg-brand-ink text-white hover:bg-brand-blue dark:border-brand-blue dark:bg-brand-blue dark:hover:bg-brand-blue-dark'
                                    : 'border-neutral-300 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
                            }`}
                        >
                            <Download size={17} aria-hidden="true" />
                            <span>Exportar</span>
                            <ChevronDown size={15} aria-hidden="true" />
                        </summary>
                        <div className="absolute bottom-full right-0 mb-3 w-52 space-y-1 rounded-xl border border-neutral-200 bg-white p-2 text-neutral-800 shadow-xl dark:border-neutral-700 dark:bg-neutral-900 dark:text-white">
                            <button
                                type="button"
                                title="Exportar PDF/Holerite"
                                onClick={() => exportFile(onExportPDF)}
                                disabled={!canSaveOrExport}
                                className="flex min-h-11 w-full items-center gap-3 rounded-lg bg-transparent px-3 text-body font-semibold transition-colors hover:bg-neutral-100 disabled:opacity-50 dark:bg-transparent dark:hover:bg-neutral-800"
                            >
                                <FileText size={17} className="text-brand-blue dark:text-brand-sky" aria-hidden="true" />
                                <span>PDF / Holerite</span>
                            </button>
                            <button
                                type="button"
                                title="Exportar Excel"
                                onClick={() => exportFile(onExportExcel)}
                                disabled={!canSaveOrExport}
                                className="flex min-h-11 w-full items-center gap-3 rounded-lg bg-transparent px-3 text-body font-semibold transition-colors hover:bg-neutral-100 disabled:opacity-50 dark:bg-transparent dark:hover:bg-neutral-800"
                            >
                                <TableIcon size={17} className="text-success-600 dark:text-success-400" aria-hidden="true" />
                                <span>Excel</span>
                            </button>
                        </div>
                    </details>
                </div>
            </div>
            {calculationReady && <RegimeNotice notice={regimeNotice} tone="light" />}
        </div>
    );
};
