import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { CalculatorState } from '../../types';
import { buildMilitaryMemoryItems } from '../../utils/militaryPayslip';
import { militaryCeilingOf } from '../../utils/militaryCeilingMemory';
import { formatCurrency } from '../../utils/calculations';

interface Props {
    state: CalculatorState;
    ceiling?: { amount: number; subcapLabel?: string };
}

/** Memória de cálculo da folha militar, com as normas de cada parcela. */
export const MilitaryMemorySection: React.FC<Props> = (props: Props) => {
    const { state, ceiling } = props;
    const items = buildMilitaryMemoryItems(state);
    if (!items.length) return null;

    return (
        <details className="group overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-card dark:border-neutral-800 dark:bg-neutral-900">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-body font-semibold text-neutral-900 transition-colors hover:bg-neutral-50 dark:text-white dark:hover:bg-neutral-800/60">
                <span>Memória de cálculo e fontes</span>
                <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-neutral-500 transition-transform duration-200 group-open:rotate-180 dark:text-neutral-400" />
            </summary>
            <dl className="divide-y divide-neutral-100 border-t border-neutral-200 px-5 py-2 text-body-xs dark:divide-neutral-800 dark:border-neutral-800">
                {items.map(item => (
                    <div key={item.label} className="space-y-1 py-2.5">
                        <dt className="font-semibold text-neutral-800 dark:text-neutral-100">{item.label}</dt>
                        <dd className="text-neutral-600 dark:text-neutral-300">
                            {item.text}{' '}
                            {item.sources.map(source => (
                                <a key={source.url} className="mr-2 underline" href={source.url} target="_blank" rel="noreferrer">{source.label}</a>
                            ))}
                        </dd>
                    </div>
                ))}
                {ceiling && !militaryCeilingOf(state.militaryMemory) && (
                    <div className="space-y-1 py-2.5">
                        <dt className="font-semibold text-neutral-800 dark:text-neutral-100">Teto da competência</dt>
                        <dd className="text-neutral-600 dark:text-neutral-300">{formatCurrency(ceiling.amount)}{ceiling.subcapLabel ? `, ${ceiling.subcapLabel}` : ''}.</dd>
                    </div>
                )}
            </dl>
        </details>
    );
};
