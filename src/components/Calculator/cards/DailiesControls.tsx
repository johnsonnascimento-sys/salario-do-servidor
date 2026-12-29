import React from 'react';
import { ChevronDown } from 'lucide-react';
import { DecimalField, MoneyField } from '../NumericTextField';

export const hintClass = 'text-body-xs text-neutral-500 dark:text-neutral-400';
export const linkClass = 'inline-flex min-h-11 items-center text-body-xs font-semibold text-secondary-800 hover:underline focus-visible:outline focus-visible:outline-2 dark:text-secondary-300';
export const nonNegative = (value: string) => Math.max(0, Number(value) || 0);
export const formatPercent = (value: number) => `${(value * 100).toLocaleString('pt-BR')}%`;

const titleClass = 'text-body font-semibold';
const optionColumns: Record<number, string> = { 2: 'grid-cols-2', 4: 'grid-cols-2 sm:grid-cols-4' };

export const DailiesSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const id = React.useId();
    return <section aria-labelledby={id} className="space-y-3 border-b border-neutral-200 pb-5 dark:border-neutral-700">
        <h4 id={id} className={titleClass}>{title}</h4>
        {children}
    </section>;
};

/** Seção recolhida, com o resumo à direita, como em "Ajustar tributação". */
export const DailiesDisclosure: React.FC<{ title: string; summary: string; children: React.ReactNode }> = ({ title, summary, children }) =>
    <details className="group border-b border-neutral-200 pb-3 dark:border-neutral-700">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded py-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary-700 [&::-webkit-details-marker]:hidden">
            <h4 className={titleClass}>{title}</h4>
            <span className="ml-auto text-right text-body-xs text-neutral-500 dark:text-neutral-400">{summary}</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-neutral-400 group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="space-y-4 pt-2">{children}</div>
    </details>;

export function SegmentedChoice<T extends string>({ legend, value, options, onChange }: {
    legend: string; value: T | null; options: ReadonlyArray<{ value: T; label: string }>; onChange: (value: T) => void;
}) {
    const name = React.useId();
    return <fieldset className="min-w-0">
        <legend className="sr-only">{legend}</legend>
        <div className={`grid gap-2 ${optionColumns[options.length] ?? 'sm:grid-cols-3'}`}>
            {options.map(option => <label key={option.value}
                className="flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-body-xs text-neutral-700 has-[:checked]:border-secondary-600 has-[:checked]:bg-secondary-50 has-[:checked]:font-semibold dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:has-[:checked]:bg-secondary-950">
                <input type="radio" name={name} className="h-4 w-4 shrink-0 accent-secondary-800 dark:accent-secondary-400" checked={value === option.value}
                    onChange={() => { if (value !== option.value) onChange(option.value); }} />
                {option.label}
            </label>)}
        </div>
    </fieldset>;
}

export const NumberField: React.FC<{ label: string; value?: number; onChange: (value: string) => void; styles: any; step?: string; max?: number; hint?: string }> = ({ label, value, onChange, styles, step = '0.5', max, hint }) => {
    const id = React.useId();
    const shared = { id, className: styles.input, 'aria-describedby': hint ? `${id}-hint` : undefined };
    // Passo de um centavo é valor em reais; as demais frações (meia diária, cotação) são quantidades.
    const FractionField = step === '0.01' ? MoneyField : DecimalField;
    return <div>
        <label htmlFor={id} className={styles.label}>{label}</label>
        {step === '1' ? <input {...shared} type="number" min="0" max={max} step={step} inputMode="numeric" value={value || ''} placeholder="0"
            onChange={event => onChange(event.target.value)} data-calculator="true" />
            : <FractionField {...shared} value={value || undefined} placeholder={step === '0.01' ? '0,00' : '0'}
                onValue={next => onChange(next === undefined ? '' : String(next))} />}
        {hint && <p id={`${id}-hint`} className={`mt-1 ${hintClass}`}>{hint}</p>}
    </div>;
};

export const CheckField: React.FC<{ label: string; checked: boolean; onChange: (checked: boolean) => void; styles: any }> = ({ label, checked, onChange, styles }) =>
    <label className={styles.checkboxLabel}>
        <input type="checkbox" className={styles.checkbox} checked={checked} onChange={event => onChange(event.target.checked)} />
        <span>{label}</span>
    </label>;

/** Um número para os dois auxílios. Só separa quando a pessoa pede ou quando o lançamento salvo já é diferente. */
export const BusinessDaysField: React.FC<{
    label: string; food: number; transport: number; foodEnabled: boolean; transportEnabled: boolean; split: boolean;
    onChange: (food: number, transport: number) => void; styles: any; max?: number; hint?: string; step?: string;
}> = ({ label, food, transport, foodEnabled, transportEnabled, split, onChange, styles, max, hint, step }) => {
    if (!foodEnabled && !transportEnabled) return null;
    if (foodEnabled && transportEnabled && (split || food !== transport)) return <div className="grid gap-4 sm:grid-cols-2">
        <NumberField styles={styles} step={step} max={max} label={`${label}: auxílio-alimentação`} value={food} hint={hint} onChange={value => onChange(nonNegative(value), transport)} />
        <NumberField styles={styles} step={step} max={max} label={`${label}: auxílio-transporte`} value={transport} onChange={value => onChange(food, nonNegative(value))} />
    </div>;
    return <NumberField styles={styles} step={step} max={max} label={label} value={foodEnabled ? food : transport} hint={hint}
        onChange={value => onChange(nonNegative(value), nonNegative(value))} />;
};
