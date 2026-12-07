import React from 'react';
import type { CalculatorState, Rubrica } from '../../../types';
import { formatCurrency } from '../../../utils/calculations';
import { getRemunerationLabels } from '../../../utils/remunerationPresentation';

interface VacationCompositionFieldsProps {
    state: CalculatorState;
    fieldId: string;
    styles: Record<string, string>;
    update: (field: keyof CalculatorState, value: unknown) => void;
    origemNasFerias: number;
    funcaoValorBruta: number;
    temAbonoAtivo: boolean;
    valorAbono: number;
    credits: Array<Pick<Rubrica, 'id' | 'descricao' | 'valor'>>;
    previewUnavailable: boolean;
    totalBaseApurada: number;
    tercoCalculado: number;
}

export function VacationCompositionFields({
    state, fieldId, styles, update, origemNasFerias, funcaoValorBruta, temAbonoAtivo,
    valorAbono, credits, previewUnavailable, totalBaseApurada, tercoCalculado,
}: VacationCompositionFieldsProps) {
    const labels = getRemunerationLabels(state.remunerationModel);
    return (
    <section aria-labelledby={`${fieldId}-composition`} className="space-y-3">
        <h5 id={`${fieldId}-composition`} className="text-body font-semibold">Composição da remuneração de referência</h5>
        <p className="text-body-xs text-neutral-500 dark:text-neutral-400">Selecione as parcelas que integram o cálculo de 1/3.</p>
        <div className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700 [&>label]:py-3">
            {/* Vencimento Básico */}
            <label className={styles.checkboxLabel}>
                <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={state.feriasIncideVencimento !== false}
                    onChange={e => update('feriasIncideVencimento', e.target.checked)}
                />
                <span className="flex-1 flex items-center justify-between gap-2">
                    <span className="text-body-xs text-neutral-700 dark:text-neutral-300">{state.commissionProfile ? 'Remuneração de origem' : labels.base}</span>
                    <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-400 font-semibold">{formatCurrency(state.commissionProfile ? origemNasFerias : state.vencimento)}</span>
                </span>
            </label>

            {!state.commissionProfile && labels.hasGratification && <label className={styles.checkboxLabel}>
                <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={state.feriasIncideGAJ !== false}
                    onChange={e => update('feriasIncideGAJ', e.target.checked)}
                />
                <span className="flex-1 flex items-center justify-between gap-2">
                    <span className="text-body-xs text-neutral-700 dark:text-neutral-300">{labels.gratification}</span>
                    <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-400 font-semibold">{formatCurrency(state.gaj)}</span>
                </span>
            </label>}

            {/* FC / CJ */}
            {funcaoValorBruta > 0 && (
                <label className={styles.checkboxLabel}>
                    <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={state.feriasIncideFuncao !== false}
                        onChange={e => update('feriasIncideFuncao', e.target.checked)}
                    />
                    <span className="flex-1 flex items-center justify-between gap-2">
                        <span className="text-body-xs text-neutral-700 dark:text-neutral-300">FC / CJ</span>
                        <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-400 font-semibold">{formatCurrency(funcaoValorBruta)}</span>
                    </span>
                </label>
            )}

            {/* AQ Títulos */}
            {!state.commissionProfile && (state.aqTituloValor || 0) > 0 && (
                <label className={styles.checkboxLabel}>
                    <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={state.feriasIncideAQTitulo !== false}
                        onChange={e => update('feriasIncideAQTitulo', e.target.checked)}
                    />
                    <span className="flex-1 flex items-center justify-between gap-2">
                        <span className="text-body-xs text-neutral-700 dark:text-neutral-300">AQ Títulos</span>
                        <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-400 font-semibold">{formatCurrency(state.aqTituloValor || 0)}</span>
                    </span>
                </label>
            )}

            {/* AQ Treinamento */}
            {!state.commissionProfile && (state.aqTreinoValor || 0) > 0 && (
                <label className={styles.checkboxLabel}>
                    <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={state.feriasIncideAQTreino !== false}
                        onChange={e => update('feriasIncideAQTreino', e.target.checked)}
                    />
                    <span className="flex-1 flex items-center justify-between gap-2">
                        <span className="text-body-xs text-neutral-700 dark:text-neutral-300">AQ Treinamento</span>
                        <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-400 font-semibold">{formatCurrency(state.aqTreinoValor || 0)}</span>
                    </span>
                </label>
            )}

            {/* VPNI (Lei e Decisão Judicial) */}
            {!state.commissionProfile && ((state.vpni_lei || 0) > 0 || (state.vpni_decisao || 0) > 0) && (
                <label className={styles.checkboxLabel}>
                    <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={state.feriasIncideVPNI !== false}
                        onChange={e => update('feriasIncideVPNI', e.target.checked)}
                    />
                    <span className="flex-1 flex items-center justify-between gap-2">
                        <span className="text-body-xs text-neutral-700 dark:text-neutral-300">VPNI (Quintos/Graduação)</span>
                        <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-400 font-semibold">{formatCurrency((state.vpni_lei || 0) + (state.vpni_decisao || 0))}</span>
                    </span>
                </label>
            )}

            {/* ATS (Anuênios) */}
            {!state.commissionProfile && (state.ats || 0) > 0 && (
                <label className={styles.checkboxLabel}>
                    <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={state.feriasIncideATS !== false}
                        onChange={e => update('feriasIncideATS', e.target.checked)}
                    />
                    <span className="flex-1 flex items-center justify-between gap-2">
                        <span className="text-body-xs text-neutral-700 dark:text-neutral-300">ATS (Anuênios)</span>
                        <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-400 font-semibold">{formatCurrency(state.ats)}</span>
                    </span>
                </label>
            )}

            {/* Gratificação Específica (GAE / GAS) */}
            {(state.gratEspecificaValor || 0) > 0 && (
                <label className={styles.checkboxLabel}>
                    <input
                        type="checkbox"
                        className={styles.checkbox}
                        checked={state.feriasIncideGrat !== false}
                        onChange={e => update('feriasIncideGrat', e.target.checked)}
                    />
                    <span className="flex-1 flex items-center justify-between gap-2">
                        <span className="text-body-xs text-neutral-700 dark:text-neutral-300">Gratificação Específica (GAE/GAS)</span>
                        <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-400 font-semibold">{formatCurrency(state.gratEspecificaValor)}</span>
                    </span>
                </label>
            )}

            {/* Abono de Permanência */}
            <label className={`${styles.checkboxLabel} ${!temAbonoAtivo ? 'opacity-50 cursor-not-allowed' : ''}`}>
                <input
                    type="checkbox"
                    className={styles.checkbox}
                    disabled={!temAbonoAtivo}
                    checked={state.feriasIncideAbono !== false}
                    onChange={e => update('feriasIncideAbono', e.target.checked)}
                />
                <span className="flex-1 flex flex-col">
                    <span className="flex items-center justify-between gap-2">
                        <span className="text-body-xs text-neutral-700 dark:text-neutral-300">Abono de Permanência</span>
                        <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-400 font-semibold">{formatCurrency(valorAbono)}</span>
                    </span>
                    {!temAbonoAtivo && (
                        <span className="text-body-xs text-neutral-400 dark:text-neutral-500 font-normal">
                            (Requer módulo de abono de permanência ativo)
                        </span>
                    )}
                </span>
            </label>

            {credits.map((rubrica, idx) => {
                const isChecked = Boolean(state.feriasRubricasInclusas?.[rubrica.id]);
                const label = rubrica.descricao.trim() || `Crédito Dinâmico #${idx + 1}`;
                return (
                    <label key={rubrica.id} className={styles.checkboxLabel}>
                        <input
                            type="checkbox"
                            className={styles.checkbox}
                            checked={isChecked}
                            onChange={e => {
                                const current = state.feriasRubricasInclusas || {};
                                update('feriasRubricasInclusas', {
                                    ...current,
                                    [rubrica.id]: e.target.checked
                                });
                            }}
                        />
                        <span className="flex-1 flex items-center justify-between gap-2 min-w-0">
                            <span className="text-body-xs text-neutral-700 dark:text-neutral-300 min-w-0 break-words" title={label}>
                                {label}
                            </span>
                            <span className="font-mono text-body-xs text-neutral-600 dark:text-neutral-400 font-semibold shrink-0">
                                {formatCurrency(rubrica.valor || 0)}
                            </span>
                        </span>
                    </label>
                );
            })}
        </div>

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
