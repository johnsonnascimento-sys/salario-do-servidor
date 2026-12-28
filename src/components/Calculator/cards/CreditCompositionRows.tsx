import React from 'react';
import type { CreditIncidenceChoices, IncidenceCreditId } from '../../../types/creditIncidence';
import { formatCurrency } from '../../../utils/calculations';
import { setIncidenceChoice } from '../../../utils/creditIncidenceChoices';

export interface CreditCompositionRow {
    key: string;
    label: string;
    amount: number;
    checked: boolean;
    disabled?: boolean;
    note?: string;
    onChange: (checked: boolean) => void;
    /** Verbas com incidência própria nesta linha; vazio para créditos avulsos. */
    credits: Array<{ id: IncidenceCreditId; label: string }>;
}
export type IncidenceStandards = Partial<Record<IncidenceCreditId, { ir: boolean; pss: boolean }>>;

interface Props {
    rows: CreditCompositionRow[];
    styles: Record<string, string>;
    /** Ausente quando o órgão não tem o cadastro de incidência. */
    standards?: IncidenceStandards;
    choices: CreditIncidenceChoices;
    /** Ausente quando a previdência não se aplica à verba, como no terço de férias. */
    pensionLabel?: string;
    /** Previdência digitada pela pessoa no vínculo de origem. */
    pensionInformed?: boolean;
    /** Explica a incidência dos créditos avulsos. */
    rubricNote: string;
    helpText: string;
    restoreLabel: string;
    onChoicesChange: (choices: CreditIncidenceChoices) => void;
}

export function CreditCompositionRows({ rows, styles, standards, choices, pensionLabel, pensionInformed = false,
    rubricNote, helpText, restoreLabel, onChoicesChange }: Props) {
    const toggle = (credit: { id: IncidenceCreditId; label: string }, tax: 'ir' | 'pss', text: string) => {
        const standard = standards![credit.id]![tax];
        const blocked = tax === 'pss' && pensionInformed;
        return <label className={`${styles.checkboxLabel} ${blocked ? 'cursor-not-allowed opacity-50' : ''}`}>
            <input type="checkbox" className={styles.checkbox} aria-label={`${text}: ${credit.label}`} disabled={blocked}
                checked={blocked ? false : choices[credit.id]?.[tax] ?? standard}
                onChange={event => onChoicesChange(setIncidenceChoice(choices, credit.id, tax, event.target.checked, standard))} />
            <span className="text-body-xs text-neutral-700 dark:text-neutral-300">{text}</span>
        </label>;
    };
    return <>
        <div className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700">
            {rows.map(row => <div key={row.key} className="py-3">
                <label className={`${styles.checkboxLabel} ${row.disabled ? 'opacity-50 cursor-not-allowed' : ''}`}>
                    <input type="checkbox" className={styles.checkbox} disabled={row.disabled} checked={row.checked}
                        onChange={event => row.onChange(event.target.checked)} />
                    <span className="flex-1 flex flex-col min-w-0">
                        <span className="flex items-center justify-between gap-2 min-w-0">
                            <span className="text-body-xs text-neutral-700 dark:text-neutral-300 min-w-0 break-words" title={row.label}>{row.label}</span>
                            <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-400 font-semibold shrink-0">{formatCurrency(row.amount)}</span>
                        </span>
                        {row.note && <span className="text-body-xs text-neutral-400 dark:text-neutral-500 font-normal">{row.note}</span>}
                    </span>
                </label>
                {standards && row.checked && !row.disabled && row.amount > 0 && (row.credits.length === 0
                    ? <p className="pl-7 text-body-xs text-neutral-500 dark:text-neutral-400">{rubricNote}</p>
                    : row.credits.filter(credit => standards[credit.id]).map(credit =>
                        <div key={credit.id} role="group" aria-label={`Descontos sobre ${credit.label}`} className="flex flex-wrap items-center gap-x-5 pl-7">
                            {row.credits.length > 1 && <span className="text-body-xs text-neutral-500 dark:text-neutral-400">{credit.label}</span>}
                            {toggle(credit, 'ir', 'IR')}
                            {pensionLabel && toggle(credit, 'pss', pensionLabel)}
                            {choices[credit.id] && <span className="text-body-xs font-semibold text-warning-700 dark:text-warning-300">alterado</span>}
                        </div>))}
            </div>)}
        </div>
        {standards && <div className="space-y-2">
            {pensionInformed && <p className="text-body-xs text-neutral-500 dark:text-neutral-400">A previdência do 13º é o valor informado no vínculo de origem e não muda por verba.</p>}
            <p className="text-body-xs text-neutral-500 dark:text-neutral-400">{helpText}</p>
            <button type="button" disabled={Object.keys(choices).length === 0} onClick={() => onChoicesChange({})}
                className="inline-flex min-h-11 items-center rounded-lg border border-neutral-300 px-4 py-2 text-body-xs font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary-700 disabled:cursor-not-allowed disabled:opacity-50 dark:border-neutral-600">{restoreLabel}</button>
        </div>}
    </>;
}
