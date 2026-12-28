import React from 'react';

export const hintClass = 'text-body-xs text-neutral-500 dark:text-neutral-400';
export const linkClass = 'inline-flex min-h-11 items-center text-body-xs font-semibold text-brand-blue underline underline-offset-2 focus-visible:outline focus-visible:outline-2 dark:text-brand-sky';
export const nonNegative = (value: string) => Math.max(0, Number(value) || 0);
export const formatPercent = (value: number) => `${(value * 100).toLocaleString('pt-BR')}%`;

export const DailiesSection: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
    const id = React.useId();
    return <section aria-labelledby={id} className="space-y-3 border-b border-neutral-200 pb-5 dark:border-neutral-700">
        <h4 id={id} className="text-body-lg font-bold">{title}</h4>
        {children}
    </section>;
};

export function SegmentedChoice<T extends string>({ legend, value, options, onChange }: {
    legend: string; value: T | null; options: ReadonlyArray<{ value: T; label: string }>; onChange: (value: T) => void;
}) {
    const name = React.useId();
    return <fieldset className="min-w-0">
        <legend className="sr-only">{legend}</legend>
        <div className={`flex divide-neutral-300 overflow-hidden rounded-xl border border-neutral-300 dark:divide-neutral-600 dark:border-neutral-600 ${options.length > 2 ? 'flex-col divide-y sm:flex-row sm:divide-x sm:divide-y-0' : 'divide-x'}`}>
            {options.map(option => <label key={option.value} className="relative flex min-w-0 flex-1 cursor-pointer">
                <input type="radio" name={name} className="peer sr-only" checked={value === option.value} onChange={() => { if (value !== option.value) onChange(option.value); }} />
                <span className="flex min-h-11 w-full items-center justify-center px-3 py-2 text-center text-body peer-checked:bg-brand-ink peer-checked:font-semibold peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-4 peer-focus-visible:outline-brand-sky dark:peer-checked:bg-neutral-200 dark:peer-checked:text-neutral-900">{option.label}</span>
            </label>)}
        </div>
    </fieldset>;
}

export const NumberField: React.FC<{ label: string; value?: number; onChange: (value: string) => void; styles: any; step?: string; max?: number; hint?: string }> = ({ label, value, onChange, styles, step = '0.5', max, hint }) => {
    const id = React.useId();
    return <div>
        <label htmlFor={id} className={styles.label}>{label}</label>
        <input id={id} type="number" min="0" max={max} step={step} inputMode="decimal" className={styles.input} value={value || ''} placeholder="0"
            aria-describedby={hint ? `${id}-hint` : undefined} onChange={event => onChange(event.target.value)} data-calculator="true" />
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
