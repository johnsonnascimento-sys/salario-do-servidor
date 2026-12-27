import React from 'react';
import { AlertCircle } from 'lucide-react';
import type { CalculatorState, CourtConfig } from '../../types';
import type { StateCivilInputs, StateCivilParcel, StateCivilPayrollMemory, StateCivilPendency } from '../../types/stateCivilPayroll';
import { formatCurrency } from '../../utils/calculations';
import { stateCivilParcelCalculation, stateCivilPendencyText } from '../../utils/stateCivilPayslip';
import { CalculatorCardHeading } from './CalculatorCardHeading';
import { HelpContentLinks, type GuideSlug } from './HelpContentLinks';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';
import { styles } from './styles';

export const stateCivilWarningClass = 'rounded-xl border border-warning-300 bg-warning-50 p-4 text-body-sm text-warning-800 dark:border-warning-800 dark:bg-warning-900/20 dark:text-warning-200';
export const stateCivilTextClass = 'text-body-sm text-neutral-600 dark:text-neutral-400';
export const stateCivilStepperClass = 'min-h-11 min-w-11 rounded-xl border border-neutral-300 bg-white text-h4 font-bold text-brand-ink transition-colors hover:border-brand-blue/50 hover:bg-brand-blue/5 hover:text-brand-blue disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky/50 dark:hover:text-brand-sky';

/** O que todo cartão da folha civil recebe. */
export interface StateCivilSectionProps {
    courtConfig: CourtConfig;
    state: CalculatorState;
    /** Só com o cálculo pronto. */
    memory?: StateCivilPayrollMemory;
    onChange: (patch: Partial<StateCivilInputs>) => void;
}

/** Número digitado; em branco ou inválido vira `null`, nunca zero. */
export const parseStateCivilNumber = (value: string) => value.trim() === '' || !Number.isFinite(Number(value)) ? null : Number(value);

interface CardProps {
    id: string;
    title: string;
    help?: React.ReactNode;
    /** Norma da competência, vinda da configuração. */
    source?: string;
    guides?: GuideSlug[];
    children: React.ReactNode;
}

/** Cartão de etapa da folha civil estadual, com título e ajuda no padrão da folha federal. */
export const StateCivilCard: React.FC<CardProps> = ({ id, title, help, source, guides, children }: CardProps) => (
    <section id={id} tabIndex={-1} aria-labelledby={`${id}-titulo`} className={`${styles.formSection} ${calculatorTargetClass} space-y-4`}>
        <CalculatorCardHeading help={help ? { label: `Explicação sobre ${title}`, content: (
            <>
                {help}
                {source && /^https:\/\//i.test(source) && <p><a className="underline" href={source} target="_blank" rel="noreferrer">Consultar a norma</a></p>}
                <HelpContentLinks guides={['remuneracao-servidor-tjsp', ...(guides ?? [])]} />
            </>
        ) } : undefined}>
            <h3 id={`${id}-titulo`} className="text-h5 font-bold tracking-tight text-brand-ink dark:text-white">{title}</h3>
        </CalculatorCardHeading>
        {children}
    </section>
);

export interface StateCivilAmountLine {
    label: string;
    detail?: string;
    value: React.ReactNode;
    emphasized?: boolean;
}

/** Valores devolvidos pelo motor, com a conta em segundo plano. */
export const StateCivilAmountList: React.FC<{ lines: StateCivilAmountLine[]; label: string }> = ({ lines, label }: { lines: StateCivilAmountLine[]; label: string }) => (
    <dl aria-label={label} className="divide-y divide-neutral-200 text-body-sm text-neutral-700 dark:divide-neutral-800 dark:text-neutral-200">
        {lines.map(line => (
            <div key={line.label} className={`flex items-baseline justify-between gap-3 py-2 ${line.emphasized ? 'font-bold text-brand-ink dark:text-white' : ''}`}>
                <dt className="min-w-0">
                    {line.label}
                    {line.detail && <span className="block text-body-xs font-normal text-neutral-600 dark:text-neutral-400">{line.detail}</span>}
                </dt>
                <dd className="shrink-0 font-mono font-semibold tabular-nums">{line.value}</dd>
            </div>
        ))}
    </dl>
);

/** Lista de avisos dentro de um cartão. */
export const StateCivilNoteList: React.FC<{ notes: StateCivilPendency[] }> = ({ notes }: { notes: StateCivilPendency[] }) => notes.length === 0 ? null : (
    <ul className="space-y-1 text-body-xs text-warning-800 dark:text-warning-200">
        {notes.map(note => (
            <li key={note.id} className="flex items-start gap-1.5">
                <AlertCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span><span className="font-semibold">Aviso:</span> {stateCivilPendencyText(note)}</span>
            </li>
        ))}
    </ul>
);

/** Avisos das regras sem confirmação que tocam o cartão. */
export const StateCivilPendencyNotes: React.FC<{ memory?: StateCivilPayrollMemory; subjects: string[] }> = ({ memory, subjects }: { memory?: StateCivilPayrollMemory; subjects: string[] }) => {
    // O aviso que vale para o cartão inteiro não repete os nomes; o que vale para parte diz qual.
    const notes = (memory?.pendencies ?? []).filter(item => item.subjects.some(subject => subjects.includes(subject)))
        .map(item => ({ ...item, subjects: subjects.every(subject => item.subjects.includes(subject)) ? [] : item.subjects.filter(subject => subjects.includes(subject)) }));
    return <StateCivilNoteList notes={notes} />;
};

/** Parcelas geradas pelo cartão, com a conta do motor e os avisos de cada uma. */
export const StateCivilParcelResult: React.FC<{ parcels: StateCivilParcel[]; memory?: StateCivilPayrollMemory; label: string }> = ({ parcels, memory, label }: { parcels: StateCivilParcel[]; memory?: StateCivilPayrollMemory; label: string }) => parcels.length === 0 ? null : (
    <div aria-live="polite" className="space-y-2">
        <StateCivilAmountList label={label} lines={parcels.map(parcel => ({
            label: parcel.label, detail: stateCivilParcelCalculation(parcel), value: formatCurrency(parcel.amount),
        }))} />
        <StateCivilPendencyNotes memory={memory} subjects={parcels.map(parcel => parcel.label)} />
    </div>
);

interface YesNoProps {
    name: string;
    legend: string;
    hint?: string;
    value: boolean | undefined;
    options: { yes: string; no: string };
    onChange: (value: boolean) => void;
}

/** Pergunta sem resposta marcada: a pessoa decide, a tela não supõe. */
export const StateCivilYesNo: React.FC<YesNoProps> = ({ name, legend, hint, value, options, onChange }: YesNoProps) => (
    <fieldset aria-describedby={hint ? `${name}-dica` : undefined}>
        <legend className="mb-1 text-body font-semibold text-neutral-800 dark:text-neutral-100">{legend}</legend>
        {hint && <p id={`${name}-dica`} className="mb-2 text-body-xs text-neutral-600 dark:text-neutral-400">{hint}</p>}
        {([[true, options.yes], [false, options.no]] as const).map(([answer, label]) => (
            <label key={label} className={styles.checkboxLabel}>
                <input type="radio" name={name} className="h-4 w-4 shrink-0 accent-brand-blue" checked={value === answer} onChange={() => onChange(answer)} />
                <span>{label}</span>
            </label>
        ))}
    </fieldset>
);
