import React, { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, FileText, RotateCcw, Save, Scale, Table as TableIcon, User } from 'lucide-react';
import { VersionBadge } from '../ui/VersionBadge';
import { formatCurrency } from '../../utils/calculations';
import { RegimeNotice, type RegimeNoticeData } from './RegimeNotice';
import { LastChangeNotice } from './LastChangeNotice';
import type { LastChangeEffect } from './hooks/useLastChangeEffect';

interface MobileResultsBarProps {
    liquido: number;
    totalBruto?: number;
    totalDescontos?: number;
    onExportPDF: () => void;
    onExportExcel: () => void;
    onSavePayslip?: () => void;
    onOpenPayslips?: () => void;
    onClearCalculator?: () => void;
    compareTo?: string;
    calculationReady?: boolean;
    canSaveOrExport?: boolean;
    resultMessage?: string;
    resultLabel?: string;
    savingPayslip?: boolean;
    regimeNotice?: RegimeNoticeData | null;
    lastChange?: LastChangeEffect | null;
}

export const MobileResultsBar: React.FC<MobileResultsBarProps> = ({
    liquido,
    totalBruto,
    totalDescontos,
    onExportPDF,
    onExportExcel,
    onSavePayslip,
    onOpenPayslips,
    onClearCalculator,
    compareTo,
    calculationReady = true,
    canSaveOrExport = calculationReady,
    resultMessage = 'Calculando...',
    resultLabel = 'Líquido do holerite',
    savingPayslip = false,
    regimeNotice,
    lastChange,
}) => {
    const [isAccordionOpen, setIsAccordionOpen] = useState(false);
    const panelId = useId();
    const actionClass =
        'flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-3 py-2.5 text-body-sm font-semibold text-white transition-colors hover:bg-white/15 disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky';

    return (
        <div
            data-calculator-results-bar
            className="calculator-mobile-only fixed bottom-0 left-0 right-0 z-50 overflow-x-hidden bg-brand-ink text-white shadow-2xl dark:bg-neutral-950"
            style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
            <div aria-hidden="true" className="h-0.5 w-full brand-gradient" />
            <div className="px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0" aria-live="polite" aria-atomic="true">
                        <p className="truncate text-overline text-brand-sky">{resultLabel}</p>
                        <p className={calculationReady ? 'font-mono text-h4 font-extrabold tabular-nums break-words text-white' : 'text-body font-semibold break-words text-neutral-100'}>
                            {calculationReady ? formatCurrency(liquido) : resultMessage}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setIsAccordionOpen(previous => !previous)}
                        aria-expanded={isAccordionOpen}
                        aria-controls={panelId}
                        className={`flex min-h-11 shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-body-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky ${
                            calculationReady
                                ? 'border-white bg-white text-brand-ink hover:bg-neutral-100 dark:border-brand-sky dark:bg-brand-blue dark:text-white dark:hover:bg-brand-blue-dark'
                                : 'border-white/25 bg-white/10 text-neutral-100 hover:bg-white/15'
                        }`}
                    >
                        Exportar
                        {isAccordionOpen ? <ChevronUp size={16} aria-hidden="true" /> : <ChevronDown size={16} aria-hidden="true" />}
                    </button>
                </div>
                {calculationReady && lastChange && <LastChangeNotice effect={lastChange} variant="compact" className="mt-1" />}
                {calculationReady && <RegimeNotice notice={regimeNotice} tone="dark" compact className="mt-1" />}

                <div
                    id={panelId}
                    hidden={!isAccordionOpen}
                    className="mt-3 max-h-[45dvh] space-y-3 overflow-y-auto border-t border-white/10 pt-3"
                >
                    {calculationReady && lastChange && <LastChangeNotice effect={lastChange} variant="detail" />}
                    {calculationReady && totalBruto !== undefined && totalDescontos !== undefined && (
                        <div className="grid grid-cols-2 gap-2">
                            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 dark:bg-neutral-900">
                                <p className="text-overline text-neutral-300">Bruto</p>
                                <p className="font-mono text-body-sm font-bold tabular-nums text-brand-green">
                                    {formatCurrency(totalBruto)}
                                </p>
                            </div>
                            <div className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 dark:bg-neutral-900">
                                <p className="text-overline text-neutral-300">Descontos</p>
                                <p className="font-mono text-body-sm font-bold tabular-nums text-error-300">
                                    {formatCurrency(totalDescontos)}
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                        <button type="button" onClick={onClearCalculator} className={actionClass}>
                            <RotateCcw size={17} aria-hidden="true" />
                            <span>Limpar</span>
                        </button>
                        <button type="button" onClick={onOpenPayslips} className={actionClass}>
                            <User size={17} aria-hidden="true" />
                            <span>Holerites</span>
                        </button>
                        <button
                            type="button"
                            onClick={onSavePayslip}
                            disabled={!canSaveOrExport || savingPayslip}
                            className={actionClass}
                        >
                            <Save size={17} aria-hidden="true" />
                            <span>{savingPayslip ? 'Salvando...' : 'Salvar'}</span>
                        </button>
                        <button
                            type="button"
                            onClick={onExportPDF}
                            disabled={!canSaveOrExport}
                            className={actionClass}
                        >
                            <FileText size={17} aria-hidden="true" />
                            <span>PDF</span>
                        </button>
                        <button
                            type="button"
                            onClick={onExportExcel}
                            disabled={!canSaveOrExport}
                            className={`col-span-2 ${actionClass}`}
                        >
                            <TableIcon size={17} aria-hidden="true" />
                            <span>Excel</span>
                        </button>
                        {calculationReady && compareTo && (
                            <Link to={compareTo} className={`col-span-2 ${actionClass}`}>
                                <Scale size={17} aria-hidden="true" />
                                <span>Comparar cargos / progressão</span>
                            </Link>
                        )}
                    </div>
                    <div className="flex justify-center border-t border-white/10 pt-2">
                        <VersionBadge />
                    </div>
                </div>
            </div>
        </div>
    );
};
