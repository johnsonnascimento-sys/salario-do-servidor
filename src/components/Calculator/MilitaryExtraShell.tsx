import React, { useLayoutEffect, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { MilitaryExtraCustomization, MilitaryExtraRow } from '../../types/militaryPayroll';
import { formatCurrency } from '../../utils/calculations';
import { NumberField } from './MilitaryFields';
import { styles } from './styles';
import { unlessInvalidEntry } from './invalidEntry';

const actionClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-neutral-300 px-4 py-2 text-body font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary-700 dark:border-neutral-600';
const hint = 'text-body-xs text-neutral-600 dark:text-neutral-400';

export const ParcelCheck: React.FC<{ label: string; checked: boolean; disabled?: boolean; onChange: (checked: boolean) => void }> = ({
    label, checked, disabled, onChange,
}) => (
    <label className={styles.checkboxLabel}>
        <input type="checkbox" className={styles.checkbox} checked={checked} disabled={disabled} onChange={event => onChange(event.target.checked)} />
        <span>{label}</span>
    </label>
);

interface Props<T extends MilitaryExtraCustomization> {
    title: string;
    saved: T;
    onApply: (next: T) => void;
    onPersonalizingChange: (personalizing: boolean) => void;
    /** Parcelas apuradas pelo motor com as escolhas aplicadas. */
    composition?: MilitaryExtraRow[];
    compositionNote?: string;
    manualLabel: string;
    /** Totais por parcela; ausente enquanto o cálculo não está pronto. */
    rows?: Array<{ label: string; gross: number; net?: number }>;
    summary: React.ReactNode;
    children: (draft: T, set: (change: Partial<T>) => void) => React.ReactNode;
}

/** Visão geral e "Personalizar cálculo" do 13º e do terço, no padrão da folha federal: nada muda antes de aplicar. */
export function MilitaryExtraShell<T extends MilitaryExtraCustomization>({
    title, saved, onApply, onPersonalizingChange, composition, compositionNote, manualLabel, rows, summary, children,
}: Props<T>) {
    const fieldId = React.useId();
    const [draft, setDraft] = useState<T | null>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const wasEditing = useRef(false);
    const editing = draft !== null;
    useLayoutEffect(() => {
        if (editing !== wasEditing.current) {
            (editing ? headingRef.current : buttonRef.current)?.focus({ preventScroll: true });
            wasEditing.current = editing;
        }
    }, [editing]);
    const set = (change: Partial<T>) => setDraft(current => current && { ...current, ...change });
    const open = () => { setDraft(saved); onPersonalizingChange(true); };
    const close = (apply: boolean) => {
        if (apply && draft) onApply(draft);
        setDraft(null);
        onPersonalizingChange(false);
    };

    if (!draft) {
        return (
            <div className="space-y-4">
                {summary}
                {rows ? (
                    <div className="divide-y divide-neutral-200 dark:divide-neutral-700" aria-label="Totais por parcela">
                        {rows.map(row => (
                            <div key={row.label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                                <span className="text-body font-semibold">{row.label}</span>
                                <dl className="flex flex-wrap gap-x-6 gap-y-2 text-body-xs">
                                    {([['Bruto', row.gross], ['Líquido', row.net]] as const).map(([kind, value]) => value !== undefined && (
                                        <div key={kind} className="flex flex-wrap items-baseline gap-2">
                                            <dt className="text-neutral-500 dark:text-neutral-400">{kind}</dt>
                                            <dd className="font-mono font-semibold text-neutral-800 dark:text-neutral-100">{formatCurrency(value)}</dd>
                                        </div>
                                    ))}
                                </dl>
                            </div>
                        ))}
                    </div>
                ) : <p role="status" className={hint}>Aguardando cálculo. Os totais aparecem quando a simulação termina.</p>}
                <div className="flex justify-end border-t border-neutral-200 pt-4 dark:border-neutral-700">
                    <button ref={buttonRef} type="button" className={actionClass} onClick={open}>
                        <SlidersHorizontal size={16} aria-hidden="true" />Personalizar cálculo
                    </button>
                </div>
            </div>
        );
    }

    const isChecked = (row: MilitaryExtraRow) => draft.included?.[row.key] ?? row.included;
    const total = (composition ?? []).reduce((sum, row) => sum + (isChecked(row) ? Math.round(row.amount * 100) : 0), 0)
        + Math.round((draft.otherBase ?? 0) * 100);

    return (
        <section aria-labelledby={`${fieldId}-titulo`} className="space-y-6">
            <h4 ref={headingRef} tabIndex={-1} id={`${fieldId}-titulo`} className="text-h5 focus-visible:outline focus-visible:outline-2">{title}</h4>

            <section aria-labelledby={`${fieldId}-composicao`} className="space-y-3">
                <h5 id={`${fieldId}-composicao`} className="text-body font-semibold">Composição da remuneração de referência</h5>
                {compositionNote ? <p className={hint}>{compositionNote}</p> : <>
                    <div className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700 [&>label]:py-3">
                        {(composition ?? []).map(row => (
                            <label key={row.key} className={styles.checkboxLabel}>
                                <input type="checkbox" className={styles.checkbox} checked={isChecked(row)}
                                    onChange={event => set({ included: { ...draft.included, [row.key]: event.target.checked } } as Partial<T>)} />
                                <span className="flex min-w-0 flex-1 items-center justify-between gap-2">
                                    <span className="min-w-0 break-words text-body-xs">{row.label}</span>
                                    <span className="shrink-0 font-mono text-body-xs font-semibold">{formatCurrency(row.amount)}</span>
                                </span>
                            </label>
                        ))}
                    </div>
                    <NumberField label="Outras parcelas na base (R$)" kind="money" value={draft.otherBase}
                        onChange={otherBase => set({ otherBase } as Partial<T>)} />
                    <div className={styles.internalTotalWrapper}>
                        <span className={styles.internalTotalLabel}>Soma das parcelas marcadas</span>
                        <span className={styles.internalTotalValue}>{formatCurrency(total / 100)}</span>
                    </div>
                </>}
            </section>

            {children(draft, set)}

            <section className="space-y-2">
                <NumberField label={manualLabel} kind="money" value={draft.manualGross}
                    onChange={manualGross => set({ manualGross } as Partial<T>)} />
                <p className={hint}>Opcional. Em branco, vale o cálculo automático. Preenchido, substitui o bruto, e os descontos são apurados sobre ele.</p>
            </section>

            <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-700">
                <button type="button" className={actionClass} onClick={() => close(false)}>Cancelar</button>
                <button type="button" className={`${actionClass} bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900`} onClick={unlessInvalidEntry(() => close(true))}>Aplicar ajustes</button>
            </div>
        </section>
    );
}
