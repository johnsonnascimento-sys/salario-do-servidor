import type { CreditCompositionRow, IncidenceStandards } from './CreditCompositionRows';
import { VacationCompositionFields } from './VacationCompositionFields';
import { SlidersHorizontal } from 'lucide-react';
import { useVacationComposition } from '../hooks/useVacationComposition';
import { useVacationPreview } from '../hooks/useVacationPreview';
import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { CalculatorState, CourtConfig } from '../../../types';
import { formatCurrency } from '../../../utils/calculations';
import { getRemunerationLabels } from '../../../utils/remunerationPresentation';
import { GAACTA_VACATION_NOTES } from '../../../utils/gaactaTexts';
import type { IncidenceCreditId } from '../../../types/creditIncidence';
import { resolveOrgCapabilities } from '../../../services/config/orgCapabilities';
import { getSpecificGratificationGroupLabel } from '../../../utils/gratificationSelection';
import { resolveCreditIncidence } from '../../../services/agency/engine/modules/creditIncidence';
import { isGaactaCommission, resolveGaactaRule } from '../../../services/agency/engine/modules/gaactaCalculations';

interface VacationCardProps {
    state: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    competenciaReferencia: string;
    styles: any;
    courtConfig?: CourtConfig;
    inputState?: CalculatorState;
    onEditingChange?: (editing: boolean) => void;
    calculationReady?: boolean;
    overview?: React.ReactNode;
}

const parseCurrencyInput = (value: string) => {
    const raw = value.replace(/\D/g, '');
    return Number(raw) / 100;
};

const editableFields = [
    'feriasIncideVencimento', 'feriasIncideGAJ', 'feriasIncideFuncao',
    'feriasIncideAQTitulo', 'feriasIncideAQTreino', 'feriasIncideVPNI',
    'feriasIncideATS', 'feriasIncideGrat', 'feriasIncideAbono',
    'feriasRubricasInclusas', 'feriasIncidencias', 'feriasOutrasParcelas', 'manualFerias',
    'ferias1_3', 'feriasAntecipadas', 'feriasDescManual', 'feriasDesc',
    'commissionProfile'
] as const satisfies readonly (keyof CalculatorState)[];
type VacationDraft = Pick<CalculatorState, typeof editableFields[number]>;
const pickInputs = (state: CalculatorState): VacationDraft =>
    Object.fromEntries(editableFields.map(field => [field, state[field]])) as VacationDraft;
const actionClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-neutral-300 px-4 py-2 text-body font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary-700 dark:border-neutral-600';

export const VacationCard: React.FC<VacationCardProps> = ({ state: savedState, inputState, update: saveField, styles, courtConfig, onEditingChange, calculationReady = false, overview, competenciaReferencia }) => {
    const fieldId = React.useId();
    const inputs = inputState ?? savedState;
    const [draft, setDraft] = useState<VacationDraft | null>(null);
    const [hasExtraTaxableVacation, setHasExtraTaxableVacation] = useState(false);
    const initialDraft = useRef<VacationDraft | null>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const wasEditing = useRef(false);
    const previewInput = useMemo(() => {
        const merged = { ...inputs, ...draft };
        if (draft?.commissionProfile && draft.commissionProfile.vacationTaxableRemuneration === undefined) {
            merged.commissionProfile = { ...draft.commissionProfile, vacationTaxableRemuneration: 0 };
        }
        return merged;
    }, [inputs, draft]);
    const preview = useVacationPreview(previewInput, courtConfig, Boolean(draft));
    const state = { ...savedState, ...preview.values, ...draft };
    useLayoutEffect(() => {
        if (Boolean(draft) !== wasEditing.current) {
            (draft ? headingRef.current : buttonRef.current)?.focus({ preventScroll: true });
            wasEditing.current = Boolean(draft);
        }
    }, [Boolean(draft)]);
    const update = (field: keyof CalculatorState, value: any) => {
        setDraft(current => current ? { ...current, [field]: value } : current);
    };
    const openEditor = () => {
        const next = pickInputs(inputs);
        initialDraft.current = next;
        setHasExtraTaxableVacation((inputs.commissionProfile?.vacationTaxableRemuneration ?? 0) > 0);
        setDraft(next);
        onEditingChange?.(true);
    };
    const closeEditor = (apply: boolean) => {
        if (apply && draft && initialDraft.current) {
            editableFields.forEach(field => {
                if (draft[field] !== initialDraft.current![field]) saveField(field, draft[field]);
            });
        }
        setDraft(null);
        setHasExtraTaxableVacation(false);
        initialDraft.current = null;
        onEditingChange?.(false);
    };
    const { origemNasFerias, funcaoValorBruta, temAbonoAtivo, valorAbono,
        creditRubricas, specificCredits, totalBaseApurada, tercoCalculado } = useVacationComposition(state, courtConfig);
    const career = !state.commissionProfile;
    const labels = getRemunerationLabels(state.remunerationModel);
    const simpleRow = (credit: IncidenceCreditId, field: keyof CalculatorState, label: string, amount: number): CreditCompositionRow =>
        ({ key: field, label, amount, checked: state[field] !== false, onChange: value => update(field, value), credits: [{ id: credit, label }] });
    const vpniLei = state.vpni_lei || 0;
    const vpniDecisao = state.vpni_decisao || 0;
    const orgCaps = resolveOrgCapabilities(courtConfig);
    const rows: CreditCompositionRow[] = [
        career ? simpleRow('vencimento', 'feriasIncideVencimento', labels.base, state.vencimento)
            : simpleRow('origem', 'feriasIncideVencimento', 'Remuneração de origem', origemNasFerias),
        ...(career && labels.hasGratification ? [simpleRow('gaj', 'feriasIncideGAJ', labels.gratification, state.gaj)] : []),
        ...(funcaoValorBruta > 0 ? [simpleRow('funcao', 'feriasIncideFuncao', orgCaps.career.functionShortLabel, funcaoValorBruta)] : []),
        ...(career && (state.aqTituloValor || 0) > 0 ? [simpleRow('aqTitulo', 'feriasIncideAQTitulo', 'AQ Títulos', state.aqTituloValor || 0)] : []),
        ...(career && (state.aqTreinoValor || 0) > 0 ? [simpleRow('aqTreino', 'feriasIncideAQTreino', 'AQ Treinamento', state.aqTreinoValor || 0)] : []),
        ...(career && (vpniLei > 0 || vpniDecisao > 0) ? [{
            ...simpleRow('vpniLei', 'feriasIncideVPNI', 'VPNI (Quintos/Graduação)', vpniLei + vpniDecisao),
            credits: [
                ...(vpniLei > 0 ? [{ id: 'vpniLei' as const, label: 'VPNI (Lei)' }] : []),
                ...(vpniDecisao > 0 ? [{ id: 'vpniDecisao' as const, label: 'VPNI (Decisão)' }] : []),
            ],
        }] : []),
        ...(career && (state.ats || 0) > 0 ? [simpleRow('ats', 'feriasIncideATS', 'ATS (Anuênios)', state.ats)] : []),
        ...((state.gratEspecificaValor || 0) > 0
            ? [simpleRow('gratificacao', 'feriasIncideGrat', getSpecificGratificationGroupLabel(orgCaps), state.gratEspecificaValor)] : []),
        { ...simpleRow('abono', 'feriasIncideAbono', 'Abono de Permanência', valorAbono), disabled: !temAbonoAtivo,
            note: temAbonoAtivo ? undefined : '(Requer módulo de abono de permanência ativo)' },
        ...[...creditRubricas, ...specificCredits].map((credit, index): CreditCompositionRow => {
            const label = credit.descricao.trim() || `Crédito Dinâmico #${index + 1}`;
            return { key: credit.id, label, amount: credit.valor || 0, checked: Boolean(state.feriasRubricasInclusas?.[credit.id]),
                onChange: checked => update('feriasRubricasInclusas', { ...state.feriasRubricasInclusas, [credit.id]: checked }),
                credits: 'credit' in credit ? [{ id: credit.credit, label }] : [] };
        }),
    ];
    const [referenceMonth, referenceYear] = competenciaReferencia.split('/');
    const competence = `${referenceYear}-${referenceMonth}`;
    const gaactaNote = isGaactaCommission(state.funcao) && resolveGaactaRule(courtConfig, competence)
        ? GAACTA_VACATION_NOTES[orgCaps.specialCompensation.normativeProfile] : undefined;
    const hasIncidence = Boolean(courtConfig?.creditIncidenceRules?.vacation);
    // O valor manual não tem composição: as escolhas ficam guardadas, sem efeito.
    const incidenceApplies = hasIncidence && !state.manualFerias;
    const changedCredits = incidenceApplies && !state.feriasAntecipadas
        ? rows.filter(row => row.checked && !row.disabled && row.amount > 0).flatMap(row => row.credits)
            .filter(credit => state.feriasIncidencias?.[credit.id]) : [];
    const standards = useMemo<IncidenceStandards | undefined>(() => {
        if (!draft || !incidenceApplies) return undefined;
        try {
            return Object.fromEntries(rows.flatMap(row => row.credits)
                .map(({ id }) => [id, resolveCreditIncidence(courtConfig, 'vacation', id, competence)]));
        } catch {
            return undefined; // A prévia informa o erro de cadastro.
        }
    }, [Boolean(draft), incidenceApplies, courtConfig, competence, rows.flatMap(row => row.credits).map(credit => credit.id).join()]);

    const handleFeriasAntecipadasChange = (checked: boolean) => {
        update('feriasAntecipadas', checked);

        if (!checked) {
            update('feriasDescManual', false);
            update('feriasDesc', 0);
            return;
        }

        if (!state.feriasDescManual) {
            update('feriasDesc', Math.round((preview.result?.value ?? savedState.ferias1_3 ?? 0) * 100) / 100);
        }
    };

    const handleFeriasDescManualChange = (checked: boolean) => {
        update('feriasDescManual', checked);

        if (!checked) {
            update('feriasDesc', Math.round((preview.result?.value ?? savedState.ferias1_3 ?? 0) * 100) / 100);
        } else if ((state.feriasDesc || 0) <= 0) {
            update('feriasDesc', Math.round((preview.result?.value ?? savedState.ferias1_3 ?? 0) * 100) / 100);
        }
    };

    const feriasAtivo = inputs.ferias1_3 > 0 || (!inputs.manualFerias && inputs.tipoCalculo === 'jan');

    const handleClosedFeriasAntecipadasChange = (checked: boolean) => {
        saveField('feriasAntecipadas', checked);

        if (!checked) {
            saveField('feriasDescManual', false);
            saveField('feriasDesc', 0);
            return;
        }

        if (!inputs.feriasDescManual) {
            saveField('feriasDesc', Math.round((savedState.ferias1_3 ?? 0) * 100) / 100);
        }
    };

    const handleClosedFeriasDescManualChange = (checked: boolean) => {
        saveField('feriasDescManual', checked);

        if (!checked) {
            saveField('feriasDesc', Math.round((savedState.ferias1_3 ?? 0) * 100) / 100);
        } else if ((inputs.feriasDesc || 0) <= 0) {
            saveField('feriasDesc', Math.round((savedState.ferias1_3 ?? 0) * 100) / 100);
        }
    };

    return (
        <div className="space-y-4 text-neutral-700 dark:text-neutral-200">
            {!draft ? <>
                <label className={styles.checkboxLabel}>
                    <input type="checkbox" className={styles.checkbox}
                        checked={feriasAtivo}
                        disabled={!inputs.manualFerias && inputs.tipoCalculo === 'jan'}
                        onChange={e => {
                            if (e.target.checked && inputs.commissionProfile && inputs.commissionProfile.vacationTaxableRemuneration === undefined) {
                                saveField('commissionProfile', { ...inputs.commissionProfile, vacationTaxableRemuneration: 0 });
                            }
                            if (e.target.checked && inputs.manualFerias) openEditor();
                            else saveField('ferias1_3', e.target.checked ? 1 : 0);
                        }} />
                    Receber adicional no mês
                </label>
                <p className="text-body-xs text-neutral-500 dark:text-neutral-400">
                    {inputs.manualFerias ? 'Valor manual' : 'Cálculo automático'}
                </p>
                {feriasAtivo && (
                    <div className="space-y-1">
                        <label className={styles.checkboxLabel}>
                            <input
                                type="checkbox"
                                className={styles.checkbox}
                                checked={Boolean(inputs.feriasAntecipadas)}
                                onChange={e => handleClosedFeriasAntecipadasChange(e.target.checked)}
                            />
                            Já recebi o 1/3 de férias em mês anterior
                        </label>
                        <p className="ml-6 text-body-xs text-neutral-500 dark:text-neutral-400">
                            Marque se recebeu em contracheque anterior (ex.: pago em dezembro e descontado em janeiro, sem novo IR).
                        </p>
                        {inputs.feriasAntecipadas && (
                            <div className="mt-3 ml-6 space-y-2">
                                <label className={styles.checkboxLabel}>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(inputs.feriasDescManual)}
                                        onChange={e => handleClosedFeriasDescManualChange(e.target.checked)}
                                        className={styles.checkbox}
                                    />
                                    Alterar valor do desconto manualmente
                                </label>
                                <div className="flex items-center justify-between gap-3">
                                    <span className="text-body text-neutral-600 dark:text-neutral-300">
                                        Desconto aplicado
                                    </span>
                                    <span className={styles.valueDisplay}>
                                        {formatCurrency(inputs.feriasDescManual ? inputs.feriasDesc : (savedState.ferias1_3 ?? 0))}
                                    </span>
                                </div>
                                {inputs.feriasDescManual && (
                                    <input
                                        type="text"
                                        id={`${fieldId}-closed-desconto`}
                                        aria-label="Valor manual do desconto de férias antecipadas"
                                        className={styles.input}
                                        data-calculator="true"
                                        value={inputs.feriasDesc ? inputs.feriasDesc.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''}
                                        onChange={e => saveField('feriasDesc', parseCurrencyInput(e.target.value))}
                                        placeholder="0,00"
                                    />
                                )}
                            </div>
                        )}
                    </div>
                )}
                {inputs.commissionProfile && (inputs.commissionProfile.vacationTaxableRemuneration ?? 0) > 0 && (
                    <p className="text-body-xs text-neutral-500 dark:text-neutral-400">
                        Parcela tributável de férias informada para o IR: {formatCurrency(inputs.commissionProfile.vacationTaxableRemuneration || 0)}
                    </p>
                )}
                {feriasAtivo && changedCredits.length > 0 && <p role="status" className="text-body-xs text-warning-700 dark:text-warning-300">IR alterado por você nas férias: {changedCredits.map(credit => credit.label).join(', ')}.</p>}
                {overview}
                <div className="flex justify-end border-t border-neutral-200 pt-4 dark:border-neutral-700">
                    <button ref={buttonRef} type="button" className={actionClass} onClick={openEditor}><SlidersHorizontal size={16} aria-hidden="true" />Personalizar cálculo</button>
                </div>
            </> : <section aria-labelledby={`${fieldId}-title`} className="space-y-6">
                <h4 ref={headingRef} tabIndex={-1} id={`${fieldId}-title`} className="text-h5 focus-visible:outline focus-visible:outline-2">Personalizar férias</h4>
                <VacationCompositionFields
                    state={state} fieldId={fieldId} styles={styles} update={update}
                    rows={rows} standards={standards} hasIncidence={hasIncidence} gaactaNote={gaactaNote}
                    previewUnavailable={preview.loading || Boolean(preview.error)}
                    totalBaseApurada={totalBaseApurada} tercoCalculado={tercoCalculado}
                />
            <section className="space-y-3" aria-labelledby={`${fieldId}-manual-title`}>
                <h5 id={`${fieldId}-manual-title`} className="text-body font-semibold">Valor do adicional</h5>
                <label className={styles.checkboxLabel}>
                    <input type="checkbox" className={styles.checkbox} checked={state.manualFerias} disabled={!state.manualFerias && (preview.loading || Boolean(preview.error))}
                        onChange={e => setDraft(current => current ? { ...current, manualFerias: e.target.checked,
                            ferias1_3: e.target.checked ? (preview.result?.value ?? savedState.ferias1_3) : (current.ferias1_3 > 0 ? 1 : 0) } : current)} />
                    Informar valor manual do adicional
                </label>
                {state.manualFerias && <>
                    <label htmlFor={`${fieldId}-adicional`} className={styles.label}>Valor manual do adicional de férias</label>
                    <input type="text" id={`${fieldId}-adicional`} aria-label="Valor manual do adicional de férias" className={styles.input} data-calculator="true"
                        value={state.ferias1_3 ? state.ferias1_3.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''}
                        onChange={e => update('ferias1_3', parseCurrencyInput(e.target.value))} placeholder="0,00" />
                    <p className="text-body-xs text-neutral-500 dark:text-neutral-400">O valor manual prevalece sobre a composição, que será preservada para o cálculo automático.</p>
                </>}
            </section>
            {/* Seção de férias recebidas anteriormente */}
            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-700">
                <label className={styles.checkboxLabel}>
                    <input
                        type="checkbox"
                        checked={state.feriasAntecipadas}
                        onChange={e => handleFeriasAntecipadasChange(e.target.checked)}
                        className={styles.checkbox}
                    />
                    Recebido 1/3 de férias em um mês anterior
                </label>
                <p className="ml-6 mt-1 text-body-xs text-neutral-600 dark:text-neutral-300">
                    Marque se recebeu o pagamento no contracheque anterior.
                </p>

                {state.feriasAntecipadas && (
                    <div className="mt-3 ml-6 space-y-2">
                        <label className={styles.checkboxLabel}>
                            <input
                                type="checkbox"
                                checked={state.feriasDescManual}
                                onChange={e => handleFeriasDescManualChange(e.target.checked)}
                                className={styles.checkbox}
                            />
                            Alterar valor do desconto manualmente
                        </label>
                        <div className="flex items-center justify-between gap-3">
                            <span className="text-body text-neutral-600 dark:text-neutral-300">
                                Desconto aplicado
                            </span>
                            <span className={styles.valueDisplay}>
                                {state.feriasDescManual ? formatCurrency(state.feriasDesc) : preview.loading ? 'Calculando…' : preview.error ? 'Indisponível' : formatCurrency(preview.result?.value ?? 0)}
                            </span>
                        </div>
                        {state.feriasDescManual && (
                            <input
                                type="text"
                                id={`${fieldId}-desconto`}
                                aria-label="Valor manual do desconto de férias antecipadas"
                                className={styles.input}
                                data-calculator="true"
                                value={state.feriasDesc ? state.feriasDesc.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''}
                                onChange={e => update('feriasDesc', parseCurrencyInput(e.target.value))}
                                placeholder="0,00"
                            />
                        )}
                    </div>
                )}
            </div>

            {state.commissionProfile && (
                <section className="space-y-3 border-t border-neutral-100 pt-4 dark:border-neutral-700" aria-labelledby={`${fieldId}-commission-ir-title`}>
                    <h5 id={`${fieldId}-commission-ir-title`} className="text-body font-semibold">Imposto de Renda das férias (cargo em comissão)</h5>
                    <label className={styles.checkboxLabel}>
                        <input
                            type="checkbox"
                            className={styles.checkbox}
                            checked={hasExtraTaxableVacation}
                            onChange={e => {
                                const checked = e.target.checked;
                                setHasExtraTaxableVacation(checked);
                                if (!checked && state.commissionProfile) {
                                    update('commissionProfile', { ...state.commissionProfile, vacationTaxableRemuneration: 0 });
                                }
                            }}
                        />
                        A folha inclui outra parcela tributável de férias além do 1/3
                    </label>
                    {hasExtraTaxableVacation && (
                        <div className="ml-6 space-y-1.5">
                            <label htmlFor={`${fieldId}-taxable-vacation`} className={styles.label}>
                                Valor tributável das férias já incluído na folha (para cálculo do IR)
                            </label>
                            <div className="relative w-full sm:w-52">
                                <span className="absolute left-3 top-2.5 text-body-xs font-mono text-neutral-400">R$</span>
                                <input
                                    id={`${fieldId}-taxable-vacation`}
                                    className={`${styles.input} pl-9`}
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    inputMode="decimal"
                                    value={state.commissionProfile.vacationTaxableRemuneration || ''}
                                    onChange={event => {
                                        const parsed = event.target.value === '' ? 0 : Math.max(0, Number(event.target.value) || 0);
                                        update('commissionProfile', { ...state.commissionProfile, vacationTaxableRemuneration: parsed });
                                    }}
                                    placeholder="0,00"
                                />
                            </div>
                            <p className="text-body-xs text-neutral-500 dark:text-neutral-400">
                                Informe apenas o valor tributável pago além do 1/3. Não repita o salário normal do mês.
                            </p>
                        </div>
                    )}
                </section>
            )}

            <div role="status" className="text-body-xs text-neutral-600 dark:text-neutral-300">
                {preview.loading ? 'Calculando prévia…' : preview.error ? preview.error : preview.result && <>
                    <p>Adicional: {formatCurrency(preview.result.value)}</p>
                    <p>IR: {formatCurrency(preview.result.irFerias)}</p>
                    <p>Desconto por recebimento anterior: {formatCurrency(preview.result.descontoAntecipacao)}</p>
                </>}
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-700">
                <button type="button" className={actionClass} onClick={() => closeEditor(false)}>Cancelar</button>
                <button type="button" className={`${actionClass} bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900`} onClick={() => closeEditor(true)}>Aplicar ajustes</button>
            </div>
            </section>}
        </div>
    );
};
