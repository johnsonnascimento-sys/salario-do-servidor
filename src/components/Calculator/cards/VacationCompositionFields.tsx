import React from 'react';
import type { CalculatorState } from '../../../types';
import { formatCurrency } from '../../../utils/calculations';
import { CreditCompositionRows, type CreditCompositionRow, type IncidenceStandards } from './CreditCompositionRows';

interface VacationCompositionFieldsProps {
    state: CalculatorState;
    fieldId: string;
    styles: Record<string, string>;
    update: (field: keyof CalculatorState, value: unknown) => void;
    rows: CreditCompositionRow[];
    standards?: IncidenceStandards;
    /** O órgão tem cadastro de IR por verba nas férias. */
    hasIncidence: boolean;
    gaactaNote?: string;
    previewUnavailable: boolean;
    totalBaseApurada: number;
    tercoCalculado: number;
}

export function VacationCompositionFields({
    state, fieldId, styles, update, rows, standards, hasIncidence, gaactaNote,
    previewUnavailable, totalBaseApurada, tercoCalculado,
}: VacationCompositionFieldsProps) {
    return (
    <section aria-labelledby={`${fieldId}-composition`} className="space-y-3">
        <h5 id={`${fieldId}-composition`} className="text-body font-semibold">Composição da remuneração de referência</h5>
        <p className="text-body-xs text-neutral-500 dark:text-neutral-400">Selecione as parcelas que integram o cálculo de 1/3.</p>
        {gaactaNote && <p className="text-body-xs text-neutral-500 dark:text-neutral-400">{gaactaNote}</p>}
        {hasIncidence && state.manualFerias && <p className="text-body-xs text-neutral-500 dark:text-neutral-400">Com valor manual, o IR incide sobre o adicional inteiro. As escolhas de IR por verba voltam a valer no cálculo automático.</p>}
        <CreditCompositionRows rows={rows} styles={styles} standards={standards} choices={state.feriasIncidencias ?? {}}
            rubricNote="O terço desta verba é tributado pelo IR."
            helpText="O IR já vem no padrão do órgão. Altere só para simular ou reproduzir o contracheque."
            restoreLabel="Restaurar IR padrão"
            onChoicesChange={next => update('feriasIncidencias', next)} />

        {/* Outras parcelas / Ajustes na base */}
        <div className="pt-3 border-t border-neutral-200 dark:border-neutral-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label htmlFor={`${fieldId}-feriasOutrasParcelas`} className="text-body-xs text-neutral-600 dark:text-neutral-400">
                Outras parcelas / Ajustes na base de férias:
            </label>
            <div className="relative w-full sm:w-44">
                <span className="absolute left-3 top-2.5 text-body-xs font-mono text-neutral-400">R$</span>
                <input id={`${fieldId}-feriasOutrasParcelas`} aria-label="Outras parcelas da base de férias"
                    type="number"
                    step="0.01"
                    min="0"
                    className={`${styles.input} pl-9 py-1.5 text-right font-mono text-body-xs`}
                    value={state.feriasOutrasParcelas || ''}
                    onChange={e => update('feriasOutrasParcelas', Math.max(0, parseFloat(e.target.value) || 0))}
                    placeholder="0,00"
                />
            </div>
        </div>

        <div hidden={previewUnavailable} className="border-t border-neutral-200 pt-3 dark:border-neutral-700">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-body text-neutral-600 dark:text-neutral-300">Base de cálculo das férias</span>
                <span className={styles.internalTotalValue}>{formatCurrency(totalBaseApurada)}</span>
            </div>
            <div className={styles.internalTotalWrapper}>
                <span className={styles.internalTotalLabel}>Adicional de férias (1/3 constitucional)</span>
                <span className={styles.internalTotalValue}>{formatCurrency(tercoCalculado)}</span>
            </div>
        </div>
    </section>
    );
}
