import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { CalculatorState } from '../../types';
import type { StateCivilDiscount, StateCivilPayrollMemory } from '../../types/stateCivilPayroll';
import { buildStateCivilMemoryItems, stateCivilDiscountText } from '../../utils/stateCivilPayslip';
import { IncomeTaxCalculationMemoryBlock } from './taxBreakdownContent';

const isLink = (source?: string): source is string => Boolean(source && /^https:\/\//i.test(source));

/** Parcelas com código de folha, bases, descontos e deduções, com a norma de cada um. */
export const StateCivilMemorySection: React.FC<{ memory: StateCivilPayrollMemory }> = ({ memory }: { memory: StateCivilPayrollMemory }) => (
    <details className="group overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-card dark:border-neutral-800 dark:bg-neutral-900">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-body font-semibold text-neutral-900 transition-colors hover:bg-neutral-50 dark:text-white dark:hover:bg-neutral-800/60">
            <span>Memória de cálculo e fontes</span>
            <ChevronDown size={18} aria-hidden="true" className="shrink-0 text-neutral-500 transition-transform duration-200 group-open:rotate-180 dark:text-neutral-400" />
        </summary>
        <dl className="divide-y divide-neutral-100 border-t border-neutral-200 px-5 py-2 text-body-xs dark:divide-neutral-800 dark:border-neutral-800">
            {buildStateCivilMemoryItems(memory).map((item, index) => (
                <div key={`${item.label}-${index}`} className="space-y-1 py-2.5">
                    <dt className="font-semibold text-neutral-800 dark:text-neutral-100">{item.label}</dt>
                    <dd className="text-neutral-600 dark:text-neutral-300">
                        {item.text}{' '}
                        {isLink(item.source)
                            ? <a className="underline" href={item.source} target="_blank" rel="noreferrer">Consultar a norma</a>
                            : item.source && `Norma: ${item.source}.`}
                    </dd>
                </div>
            ))}
        </dl>
    </details>
);

const pensionLabel = (discounts: StateCivilDiscount[]) =>
    discounts.some(item => item.id === 'previdencia_complementar' && item.amount > 0) ? 'SPPREV e SP-PREVCOM' : 'SPPREV';

/** Conta de um desconto dentro do detalhamento do resultado. */
export function stateCivilRowMemory(label: string, state: Pick<CalculatorState, 'stateCivilMemory' | 'incomeTaxMemory'>): React.ReactNode {
    const memory = state.stateCivilMemory;
    if (!memory) return null;
    const event = memory.events?.find(item => item.discounts.some(discount => discount.label === label));
    const discount = (event?.discounts ?? memory.discounts).find(item => item.label === label);
    if (!discount) return null;
    const { thirteenth, vacation } = state.incomeTaxMemory ?? {};
    const tax = event?.id === 'decimo_terceiro' ? thirteenth : event?.id === 'terco_ferias' ? vacation : undefined;
    if (event && discount.id === 'irrf' && tax) {
        return <IncomeTaxCalculationMemoryBlock memory={tax} totalLabel={`Imposto retido (${event.label})`} showHeaderSummary pensionLabel={pensionLabel(event.discounts)} />;
    }
    if (!event && discount.id === 'irrf' && state.incomeTaxMemory?.mensal) {
        return (
            <IncomeTaxCalculationMemoryBlock memory={state.incomeTaxMemory.mensal} totalLabel="Imposto retido (mensal)" showHeaderSummary
                pensionLabel={pensionLabel(memory.discounts)} />
        );
    }
    return <p className="text-body-xs text-neutral-600 dark:text-neutral-300">{stateCivilDiscountText(discount)}</p>;
}
