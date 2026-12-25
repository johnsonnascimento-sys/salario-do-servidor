import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { formatCurrency } from '../../../utils/calculations';
import { styles } from '../styles';
import { checkboxList, hint, secondaryButton, sectionHeading } from './alimonyStyles';

export interface AlimonyRow {
    id: string;
    label: string;
    value: number;
    checked: boolean;
}

export interface AlimonyCompositionChanges {
    /** Só as linhas que a pessoa marcou ou desmarcou. */
    rows: Record<string, boolean>;
    otherBase?: number;
    otherDeductions?: number;
}

interface Props {
    credits: AlimonyRow[];
    extraPays: AlimonyRow[];
    deductions: AlimonyRow[];
    otherBase: number;
    otherDeductions: number;
    ready: boolean;
    deductionsHint: string;
    onCancel: () => void;
    onApply: (changes: AlimonyCompositionChanges) => void;
}

/** Composição da base da pensão: as mudanças só valem depois de aplicadas. */
export const AlimonyCompositionEditor: React.FC<Props> = ({
    credits, extraPays, deductions, otherBase, otherDeductions, ready, deductionsHint, onCancel, onApply,
}) => {
    const fieldId = useId();
    const [draft, setDraft] = useState<AlimonyCompositionChanges>({ rows: {} });
    const headingRef = useRef<HTMLHeadingElement>(null);

    useLayoutEffect(() => {
        headingRef.current?.focus({ preventScroll: true });
        headingRef.current?.scrollIntoView({ block: 'nearest' });
    }, []);

    const rows = (items: AlimonyRow[]) => items.map(row => (
        <label key={row.id} className={styles.checkboxLabel}>
            <input
                type="checkbox"
                className={styles.checkbox}
                checked={draft.rows[row.id] ?? row.checked}
                onChange={event => {
                    const { checked } = event.target;
                    setDraft(current => ({ ...current, rows: { ...current.rows, [row.id]: checked } }));
                }}
            />
            <span className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3 gap-y-1 text-body-xs">
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{row.label}</span>
                <span className="ml-auto shrink-0 text-right font-mono font-semibold text-neutral-600 dark:text-neutral-400">
                    {ready ? formatCurrency(row.value) : '—'}
                </span>
            </span>
        </label>
    ));

    const amountField = (field: 'otherBase' | 'otherDeductions', saved: number, label: string) => (
        <div className="pt-3">
            <label htmlFor={`${fieldId}-${field}`} className={styles.label}>{label}</label>
            <input
                id={`${fieldId}-${field}`}
                type="number"
                min="0"
                step="0.01"
                className={`${styles.input} max-w-xs`}
                value={(draft[field] ?? saved) || ''}
                onChange={event => {
                    const amount = Math.max(0, parseFloat(event.target.value) || 0);
                    setDraft(current => ({ ...current, [field]: amount }));
                }}
                placeholder="0,00"
            />
        </div>
    );

    return (
        <section className="space-y-4" aria-labelledby={`${fieldId}-composition-title`}>
            <h4
                ref={headingRef}
                tabIndex={-1}
                id={`${fieldId}-composition-title`}
                className="text-h5 text-neutral-900 focus-visible:outline focus-visible:outline-2 dark:text-neutral-100"
            >
                Composição da base da pensão
            </h4>

            <fieldset className="min-w-0">
                <legend className={sectionHeading}>Créditos</legend>
                <p className={hint}>Selecione as parcelas incluídas na base conforme a decisão ou o acordo.</p>
                <div className={checkboxList}>{rows(credits)}</div>
                {amountField('otherBase', otherBase, 'Outras parcelas da base (R$)')}
            </fieldset>

            {extraPays.length > 0 && (
                <fieldset className="min-w-0">
                    <legend className={sectionHeading}>Incidência nas folhas adicionais</legend>
                    <div className={checkboxList}>{rows(extraPays)}</div>
                </fieldset>
            )}

            <fieldset className="min-w-0">
                <legend className={sectionHeading}>Abatimentos</legend>
                <p className={hint}>{deductionsHint}</p>
                <div className={checkboxList}>{rows(deductions)}</div>
                {amountField('otherDeductions', otherDeductions, 'Outros abatimentos da base (R$)')}
            </fieldset>

            <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-700">
                <button type="button" className={secondaryButton} onClick={onCancel}>Cancelar</button>
                <button
                    type="button"
                    className="min-h-11 rounded-lg bg-neutral-800 px-4 py-2 font-semibold text-white dark:bg-neutral-200 dark:text-neutral-900"
                    onClick={() => onApply(draft)}
                >
                    Aplicar ajustes
                </button>
            </div>
        </section>
    );
};
