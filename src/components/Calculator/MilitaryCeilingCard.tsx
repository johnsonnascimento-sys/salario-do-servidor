import React from 'react';
import { AlertCircle } from 'lucide-react';
import type { MilitaryCeiling } from '../../types/militaryCeiling';
import { formatCurrency } from '../../utils/calculations';
import { CEILING_GROUPS, ceilingBaseRows, isCeilingApplied } from '../../utils/militaryCeilingMemory';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';

interface Props {
    /** Apuração do mês; ausente em holerites salvos antes da Entrega 5. */
    memory?: MilitaryCeiling;
    ceiling?: { amount: number; subcapLabel?: string };
}

/** Teto da folha mensal: resultado, composição por parcela e bases antes e depois do abate. */
export const MilitaryCeilingCard: React.FC<Props> = (props: Props) => {
    const { memory, ceiling } = props;
    const applied = Boolean(memory && isCeilingApplied(memory));
    const bases = memory ? ceilingBaseRows(memory) : [];

    return (
        <section id="abate-teto-card" tabIndex={-1} role="status" className={`${calculatorTargetClass} rounded-2xl border border-warning-300 bg-warning-50 p-4 text-body-sm text-warning-900 dark:border-warning-700/70 dark:bg-warning-900/20 dark:text-warning-200`}>
            <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning-700 dark:text-warning-300" aria-hidden="true" />
                <div className="min-w-0 flex-1 space-y-3">
                    <h4 className="font-bold">Abate-teto constitucional</h4>
                    {memory ? (
                        <>
                            <p>
                                Parcelas mensais de <strong>{formatCurrency(memory.base)}</strong>, teto de <strong>{formatCurrency(memory.limit)}</strong>{memory.limitLabel ? `, ${memory.limitLabel}` : ''}.{' '}
                                {memory.amount > 0
                                    ? <>{applied ? 'Abate aplicado' : 'Excesso estimado, não descontado'}: <strong>{formatCurrency(memory.amount)}</strong>.</>
                                    : 'Sem excesso nas parcelas confirmadas.'}
                            </p>
                            {memory.amountWithPending !== undefined && (
                                <p>Com as parcelas não confirmadas, o excesso seria de <strong>{formatCurrency(memory.amountWithPending)}</strong>.</p>
                            )}
                            {CEILING_GROUPS.map(({ kind, label }) => {
                                const items = (memory.components ?? []).filter(item => item.kind === kind);
                                return items.length > 0 && (
                                    <div key={kind}>
                                        <h5 className="font-semibold">{label}</h5>
                                        <dl className="mt-1 divide-y divide-warning-200 dark:divide-warning-800/60">
                                            {items.map((item, index) => (
                                                <div key={`${item.code}-${index}`} className="flex items-start justify-between gap-3 py-1.5">
                                                    <dt className="min-w-0">
                                                        {item.label}
                                                        {kind !== 'monthly' && <span className="block text-body-xs">{item.provision}</span>}
                                                    </dt>
                                                    <dd className="shrink-0 font-semibold tabular-nums">{formatCurrency(item.amount)}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                    </div>
                                );
                            })}
                            {bases.length > 0 && (
                                <div>
                                    <h5 className="font-semibold">{applied ? 'Bases antes e depois do abate' : 'Bases, se o abate fosse aplicado'}</h5>
                                    <dl className="mt-1 divide-y divide-warning-200 dark:divide-warning-800/60">
                                        {bases.map(row => (
                                            <div key={row.label} className="flex flex-wrap items-start justify-between gap-x-3 py-1.5">
                                                <dt>{row.label}</dt>
                                                <dd className="font-semibold tabular-nums">{formatCurrency(row.before)} → {formatCurrency(row.after)}</dd>
                                            </div>
                                        ))}
                                    </dl>
                                </div>
                            )}
                        </>
                    ) : (
                        <p>A remuneração do mês passa do subteto de <strong>{formatCurrency(ceiling?.amount ?? 0)}</strong>{ceiling?.subcapLabel ? ` (${ceiling.subcapLabel})` : ''}. O abate-teto da PM ainda não está ativado.</p>
                    )}
                </div>
            </div>
        </section>
    );
};
