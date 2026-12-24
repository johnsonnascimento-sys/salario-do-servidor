import React from 'react';
import { ArrowRight, RotateCcw } from 'lucide-react';
import type { ICalculationResult } from '../../services/agency/types';
import { formatCurrency } from '../../utils/calculations';
import type { MilitaryPayslipRow } from './militaryPayslipRows';

interface Props {
    competence: string;
    rankLabel: string;
    result?: ICalculationResult;
    rows: MilitaryPayslipRow[];
    pendingMessage: string;
    showSidebar: boolean;
    onViewResult: () => void;
    onClear: () => void;
}

/** Resumo em tempo real: coluna à direita em telas largas e barra fixa nas demais. */
export const MilitarySummary: React.FC<Props> = (props: Props) => {
    const { competence, rankLabel, result, rows, pendingMessage, showSidebar, onViewResult, onClear } = props;
    const net = result ? formatCurrency(result.netSalary) : pendingMessage;
    const [year, month] = competence.split('-');

    return (
        <>
            {showSidebar && (
                <aside aria-label="Resumo em tempo real do holerite" className="calculator-sidebar border-l border-neutral-200 bg-neutral-50/70 p-4 dark:border-neutral-800 dark:bg-neutral-950/40">
                    <div className="calculator-sidebar-sticky space-y-4">
                        <section className="overflow-hidden rounded-2xl border border-white/10 bg-brand-ink text-white shadow-card dark:border-neutral-800 dark:bg-neutral-900">
                            <div aria-hidden="true" className="h-1 w-full brand-gradient" />
                            <div className="space-y-3 p-4">
                                <p className="font-mono text-overline tabular-nums text-brand-sky">{month}/{year}</p>
                                <p className="text-body-xs text-neutral-300">{rankLabel}</p>
                                <div aria-live="polite" aria-atomic="true" className="border-t border-white/10 pt-3">
                                    <p className="text-overline text-brand-sky">Líquido do holerite</p>
                                    <p className={result ? 'mt-1 font-mono text-h2 font-extrabold tabular-nums text-white' : 'mt-1 text-body-sm font-semibold text-warning-300'}>{net}</p>
                                </div>
                                {result && (
                                    <dl className="grid grid-cols-2 gap-2.5 border-t border-white/10 pt-3">
                                        <div>
                                            <dt className="text-overline text-neutral-300">Créditos</dt>
                                            <dd className="font-mono text-body-sm font-bold tabular-nums text-brand-green">{formatCurrency(result.totalGross ?? 0)}</dd>
                                        </div>
                                        <div>
                                            <dt className="text-overline text-neutral-300">Descontos</dt>
                                            <dd className="font-mono text-body-sm font-bold tabular-nums text-error-300">{formatCurrency(result.totalDeductions)}</dd>
                                        </div>
                                    </dl>
                                )}
                            </div>
                        </section>

                        {rows.length > 0 && (
                            <section className="rounded-2xl border border-neutral-200 bg-white p-3.5 dark:border-neutral-800 dark:bg-neutral-900">
                                <h3 className="mb-2 text-overline text-neutral-500 dark:text-neutral-400">Prévia das rubricas</h3>
                                <ul className="divide-y divide-neutral-100 dark:divide-neutral-800">
                                    {rows.map(row => (
                                        <li key={row.label} className="flex items-start justify-between gap-2 py-2 text-body-xs">
                                            <span className="min-w-0 truncate" title={row.label}>{row.label}</span>
                                            <span className={`shrink-0 font-mono font-bold tabular-nums ${row.credit ? 'text-success-700 dark:text-success-400' : 'text-error-700 dark:text-error-400'}`}>
                                                {formatCurrency(row.credit ?? row.debit ?? 0)}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            </section>
                        )}

                        <button type="button" onClick={onViewResult} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-blue px-4 py-2.5 text-body-sm font-bold text-white hover:bg-brand-blue-dark">
                            <span>Ver demonstrativo completo</span>
                            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                        </button>
                        <button type="button" onClick={onClear} className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-body-xs font-semibold text-neutral-700 hover:bg-neutral-50 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800">
                            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Limpar</span>
                        </button>
                    </div>
                </aside>
            )}

            <div className="fixed bottom-0 left-0 right-0 z-50 flex min-h-[72px] items-center justify-between gap-3 bg-brand-ink px-4 py-3 text-white shadow-2xl dark:bg-neutral-950 xl:hidden"
                style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}>
                <div className="min-w-0" aria-live="polite" aria-atomic="true">
                    <p className="text-overline text-brand-sky">Líquido do holerite</p>
                    <p className={result ? 'font-mono text-h4 font-extrabold tabular-nums' : 'text-body font-semibold'}>{net}</p>
                </div>
                <button type="button" onClick={onClear} className="min-h-11 shrink-0 rounded-xl border border-white/15 bg-white/10 px-3 text-body-sm font-semibold text-white">
                    Limpar
                </button>
            </div>
        </>
    );
};
