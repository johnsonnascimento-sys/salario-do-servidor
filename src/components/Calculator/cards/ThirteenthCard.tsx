import { getRemunerationLabels } from '../../../utils/remunerationPresentation';
import { specificCreditAmountsFromState, specificCreditParts, specificCreditReferenceId } from '../../../utils/specificCredits';
import React, { useLayoutEffect, useRef, useState, useMemo } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { CalculatorState, CourtConfig } from '../../../types';
import { formatCurrency, getTablesForPeriod } from '../../../utils/calculations';
import { createThirteenthPayroll, thirteenthSelection, ParcelSelection } from '../../../utils/thirteenthPayroll';
import { useThirteenthPreview } from '../hooks/useThirteenthPreview';
import { CreditCompositionRows, type IncidenceStandards, type CreditCompositionRow } from './CreditCompositionRows';
import { mapStateToAgencyParams } from '../../../services/agency/adapters/stateToParams';
import { resolveThirteenthIncidence } from '../../../services/agency/engine/modules/creditIncidence';
import { ThirteenthPaymentsEditor } from './ThirteenthPaymentsEditor';
import { resolveOrgCapabilities } from '../../../services/config/orgCapabilities';
import { getSpecificGratificationGroupLabel } from '../../../utils/gratificationSelection';
import type { IncidenceCreditId } from '../../../types/creditIncidence';
import { getGaactaVersions, isGaactaEligible } from '../../../services/agency/engine/modules/gaactaCalculations';
import { MoneyField } from '../NumericTextField';
import { unlessInvalidEntry } from '../invalidEntry';

interface ThirteenthCardProps {
    state: CalculatorState;
    inputState?: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    competenciaReferencia: string;
    styles: any;
    courtConfig?: CourtConfig;
    onEditingChange?: (editing: boolean) => void;
    overview?: React.ReactNode;
    calculationReady?: boolean;
}
const editableFields = [
    'decimoIncideVencimento', 'decimoIncideGAJ', 'decimoIncideFuncao',
    'decimoIncideAQTitulo', 'decimoIncideAQTreino', 'decimoIncideVPNI',
    'decimoIncideATS', 'decimoIncideGrat', 'decimoIncideAbono',
    'decimoRubricasInclusas', 'decimoIncidencias', 'decimoOutrasParcelas', 'thirteenthPayroll'
] as const satisfies readonly (keyof CalculatorState)[];
type ThirteenthDraft = Pick<CalculatorState, typeof editableFields[number]>;
const pickInputs = (state: CalculatorState): ThirteenthDraft =>
    Object.fromEntries(editableFields.map(field => [field, state[field]])) as ThirteenthDraft;
const roundCurrency = (value: number) => Math.round(value * 100) / 100;
const actionClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-neutral-300 px-4 py-2 text-body font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary-700 dark:border-neutral-600';

const ParcelToggle: React.FC<{ value: ParcelSelection; disabled: boolean; label: string; styles: any; onChange: (checked: boolean) => void }> = ({ value, disabled, label, styles, onChange }) => {
    const ref = useRef<HTMLInputElement>(null);
    useLayoutEffect(() => { if (ref.current) ref.current.indeterminate = value === 'mixed'; }, [value]);
    return <label className={styles.checkboxLabel}>
        <input ref={ref} type="checkbox" className={styles.checkbox} checked={value === true}
            aria-checked={value === 'mixed' ? 'mixed' : value} disabled={disabled} onChange={event => onChange(event.target.checked)} />
        {label}
    </label>;
};

export const ThirteenthCard: React.FC<ThirteenthCardProps> = ({
    state: savedState, inputState, update: saveField, styles, courtConfig, onEditingChange, overview, competenciaReferencia, calculationReady
}) => {
    const fieldId = React.useId();
    const [draft, setDraft] = useState<ThirteenthDraft | null>(null);
    const initialDraft = useRef<ThirteenthDraft | null>(null);
    const headingRef = useRef<HTMLHeadingElement>(null);
    const buttonRef = useRef<HTMLButtonElement>(null);
    const wasEditing = useRef(false);
    const inputs = inputState ?? savedState;
    const state = useMemo(() => draft ? { ...savedState, ...draft } : savedState, [savedState, draft]);
    const previewState = useMemo(() => ({ ...inputs, ...draft }), [inputs, draft]);
    const preview = useThirteenthPreview(previewState, courtConfig, Boolean(draft));
    useLayoutEffect(() => {
        if (Boolean(draft) !== wasEditing.current) {
            const target = draft ? headingRef.current : buttonRef.current;
            target?.focus({ preventScroll: true });
            target?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
            wasEditing.current = Boolean(draft);
        }
    }, [Boolean(draft)]);
    const update = (field: keyof CalculatorState, value: any) => {
        setDraft(current => current ? { ...current, [field]: value } : current);
    };
    const noFunctionCode = courtConfig?.careerCatalog?.noFunctionCode;
    const funcaoValorBruta = state.commissionProfile ? (state.funcaoValor || 0) : !state.funcao || state.funcao === noFunctionCode || !courtConfig
        ? 0 : (getTablesForPeriod(state.periodo, courtConfig).funcoes[state.funcao] || 0);
    const origemNoDecimo = state.commissionProfile?.kind === 'external' && state.commissionProfile.thirteenthPaysOriginRemuneration
        ? state.originRemuneration || 0 : 0;
    const temAbonoAtivo = !state.commissionProfile && Boolean(state.recebeAbono);
    const valorAbono = temAbonoAtivo ? (Number(state.abonoPermanencia) || Number(state.pssMensal) || 0) : 0;
    const creditRubricas = (state.rubricasExtras || []).filter(r => r.tipo === 'C');
    const [referenceMonth, referenceYear] = competenciaReferencia.split('/');
    const canRecordGaacta = isGaactaEligible(courtConfig, state.funcao) &&
        getGaactaVersions(courtConfig, `${referenceYear}-${referenceMonth}`).length > 0;
    const orgCaps = resolveOrgCapabilities(courtConfig);
    const gaactaNotes = canRecordGaacta ? orgCaps.specialCompensation.gaactaThirteenthNotes : undefined;
    const gaactaNote = gaactaNotes &&
        <div className="space-y-1 text-body-xs text-neutral-500 dark:text-neutral-400">{gaactaNotes.map(note => <p key={note}>{note}</p>)}</div>;
    const hasAnnualGaacta = canRecordGaacta && (state.thirteenthPayroll?.gaactaIndemnity ?? 0) > 0;
    const specificCredits = specificCreditParts(specificCreditAmountsFromState(state), courtConfig)
        .filter(part => part.key !== 'gaacta' || !hasAnnualGaacta)
        .map(part => ({ id: specificCreditReferenceId(part.key), credit: part.key, descricao: part.label, valor: part.valor }));
    const labels = getRemunerationLabels(state.remunerationModel);
    const incideVenc = state.decimoIncideVencimento !== false;
    const incideGAJ = state.decimoIncideGAJ !== false;
    const incideFuncao = state.decimoIncideFuncao !== false;
    const incideAQTitulo = state.decimoIncideAQTitulo !== false;
    const incideAQTreino = state.decimoIncideAQTreino !== false;
    const incideVPNI = state.decimoIncideVPNI !== false;
    const incideATS = state.decimoIncideATS !== false;
    const incideGrat = state.decimoIncideGrat !== false;
    const incideAbono = state.decimoIncideAbono !== false;
    const funcaoValor = incideFuncao ? funcaoValorBruta : 0;
    const career = !state.commissionProfile;
    const simpleRow = (credit: IncidenceCreditId, field: keyof CalculatorState, label: string, amount: number, checked: boolean): CreditCompositionRow =>
        ({ key: field, label, amount, checked, onChange: value => update(field, value), credits: [{ id: credit, label }] });
    const compositionRows: CreditCompositionRow[] = [
        career ? simpleRow('vencimento', 'decimoIncideVencimento', labels.base, state.vencimento, incideVenc)
            : simpleRow('origem', 'decimoIncideVencimento', 'Remuneração de origem', origemNoDecimo, incideVenc),
        ...(career && labels.hasGratification ? [simpleRow('gaj', 'decimoIncideGAJ', labels.gratification, state.gaj, incideGAJ)] : []),
        ...(funcaoValorBruta > 0 ? [simpleRow('funcao', 'decimoIncideFuncao', orgCaps.career.functionShortLabel, funcaoValorBruta, incideFuncao)] : []),
        ...(career && (state.aqTituloValor || 0) > 0 ? [simpleRow('aqTitulo', 'decimoIncideAQTitulo', 'AQ Títulos', state.aqTituloValor || 0, incideAQTitulo)] : []),
        ...(career && (state.aqTreinoValor || 0) > 0 ? [simpleRow('aqTreino', 'decimoIncideAQTreino', 'AQ Treinamento', state.aqTreinoValor || 0, incideAQTreino)] : []),
        ...(career && ((state.vpni_lei || 0) > 0 || (state.vpni_decisao || 0) > 0) ? [{
            ...simpleRow('vpniLei', 'decimoIncideVPNI', 'VPNI (Quintos/Graduação)', (state.vpni_lei || 0) + (state.vpni_decisao || 0), incideVPNI),
            credits: [
                ...((state.vpni_lei || 0) > 0 ? [{ id: 'vpniLei' as const, label: 'VPNI (Lei)' }] : []),
                ...((state.vpni_decisao || 0) > 0 ? [{ id: 'vpniDecisao' as const, label: 'VPNI (Decisão)' }] : []),
            ],
        }] : []),
        ...(career && (state.ats || 0) > 0 ? [simpleRow('ats', 'decimoIncideATS', 'ATS (Anuênios)', state.ats, incideATS)] : []),
        ...((state.gratEspecificaValor || 0) > 0
            ? [simpleRow('gratificacao', 'decimoIncideGrat', getSpecificGratificationGroupLabel(orgCaps), state.gratEspecificaValor, incideGrat)] : []),
        { ...simpleRow('abono', 'decimoIncideAbono', 'Abono de Permanência', valorAbono, incideAbono), disabled: !temAbonoAtivo,
            note: temAbonoAtivo ? undefined : '(Requer módulo de abono de permanência ativo)' },
        ...[...creditRubricas, ...specificCredits].map((credit, index): CreditCompositionRow => {
            const label = credit.descricao.trim() || `Crédito Dinâmico #${index + 1}`;
            return { key: credit.id, label, amount: credit.valor || 0, checked: Boolean(state.decimoRubricasInclusas?.[credit.id]),
                onChange: checked => update('decimoRubricasInclusas', { ...state.decimoRubricasInclusas, [credit.id]: checked }),
                credits: 'credit' in credit ? [{ id: credit.credit, label }] : [] };
        }),
    ];
    const choices = state.decimoIncidencias ?? {};
    const changedCredits = compositionRows.filter(row => row.checked && !row.disabled && row.amount > 0)
        .flatMap(row => row.credits).filter(credit => choices[credit.id]);
    const standards = useMemo<IncidenceStandards | undefined>(() => {
        if (!draft || !courtConfig?.creditIncidenceRules?.thirteenth) return undefined;
        try {
            const params = mapStateToAgencyParams(previewState, courtConfig.orgSlug || '', courtConfig);
            return Object.fromEntries(compositionRows.flatMap(row => row.credits).map(({ id }) => [id, resolveThirteenthIncidence(params, id)]));
        } catch {
            return undefined; // A prévia informa o erro de cadastro.
        }
    }, [previewState, savedState, courtConfig, Boolean(draft)]);
    // Preview of the editable composition, never a substitute for engine totals/taxes.
    const baseSemFC = roundCurrency(
        (incideVenc ? state.commissionProfile ? origemNoDecimo : state.vencimento || 0 : 0) +
        (!state.commissionProfile && incideGAJ ? state.gaj || 0 : 0) +
        (!state.commissionProfile && incideAQTitulo ? state.aqTituloValor || 0 : 0) +
        (!state.commissionProfile && incideAQTreino ? state.aqTreinoValor || 0 : 0) +
        (!state.commissionProfile && incideGrat ? state.gratEspecificaValor || 0 : 0) +
        (!state.commissionProfile && incideVPNI ? (state.vpni_lei || 0) + (state.vpni_decisao || 0) : 0) +
        (!state.commissionProfile && incideATS ? state.ats || 0 : 0) + (incideAbono ? valorAbono : 0) +
        [...creditRubricas, ...specificCredits].filter(r => state.decimoRubricasInclusas?.[r.id]).reduce((sum, r) => sum + (r.valor || 0), 0) +
        (state.decimoOutrasParcelas || 0)
    );
    const totalBaseApurada = preview.reference?.referenceTotal ?? roundCurrency(baseSemFC + funcaoValor);
    const hasFunction = (state.commissionProfile ? /^(fc|cj|cc|cne)/i.test(state.funcao) : funcaoValorBruta > 0) && incideFuncao;
    const selection = thirteenthSelection(inputs, hasFunction);
    const partial = selection.first === 'mixed' || selection.second === 'mixed';
    const openEditor = () => {
        const next = pickInputs(inputs);
        initialDraft.current = next;
        setDraft({ ...next, thirteenthPayroll: createThirteenthPayroll(inputs, savedState, hasFunction) });
        onEditingChange?.(true);
    };
    const closeEditor = (apply: boolean) => {
        if (apply && draft && initialDraft.current) {
            editableFields.forEach(field => {
                if (draft[field] !== initialDraft.current![field]) saveField(field, draft[field]);
            });
        }
        setDraft(null);
        initialDraft.current = null;
        onEditingChange?.(false);
    };
    const toggleParcel = (second: boolean, enabled: boolean) => {
        const next = createThirteenthPayroll(inputs, savedState, hasFunction);
        if (second) { next.secondSelected = enabled; if (enabled) next.firstSelected = true; }
        else { next.firstSelected = enabled; if (!enabled) next.secondSelected = false; }
        saveField('thirteenthPayroll', next);
    };
    return <div className="space-y-4 text-neutral-700 dark:text-neutral-200">
        {!draft ? <>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <ParcelToggle value={selection.first} disabled={['jan', 'jun', 'nov'].includes(inputs.tipoCalculo)} label={selection.second === false ? "Receber 1ª parcela neste mês" : "Considerar 1ª parcela já recebida"} styles={styles} onChange={checked => toggleParcel(false, checked)} />
                <ParcelToggle value={selection.second} disabled={inputs.tipoCalculo === 'nov'} label="Receber 2ª parcela neste mês" styles={styles} onChange={checked => toggleParcel(true, checked)} />
            </div>
            {selection.second !== false && <p className="text-body-xs text-neutral-500 dark:text-neutral-400">A segunda parcela usa a primeira como adiantamento e abate o valor no fechamento. Para informar quanto você já recebeu, abra Personalizar cálculo.</p>}
            {selection.first === false && selection.second === false &&
                <p className="text-body-xs text-neutral-500 dark:text-neutral-400">O 13º está zerado porque nenhuma parcela foi marcada para este mês.</p>}
            {calculationReady && selection.first !== false && !savedState.adiant13Venc && !savedState.adiant13FC && !savedState.segunda13Venc && !savedState.segunda13FC &&
                <p className="text-body-xs text-neutral-500 dark:text-neutral-400">A parcela ficou zerada. Em Personalizar cálculo, confira a base e os valores informados.</p>}
            {partial && <p role="status" className="text-body-xs text-warning-700 dark:text-warning-300">Seleção parcial de uma simulação anterior. Revise em Personalizar cálculo antes de confirmar o recebimento unificado.</p>}
            {inputs.thirteenthPayroll && <p className="text-body-xs text-neutral-500 dark:text-neutral-400">Adiantamento: {inputs.thirteenthPayroll.firstMode === 'automatico' ? 'automático' : 'valores informados'}. Fechamento: {inputs.thirteenthPayroll.secondMode === 'automatico' ? 'automático' : 'valores manuais'}.</p>}
            {changedCredits.length > 0 && <p role="status" className="text-body-xs text-warning-700 dark:text-warning-300">IR ou previdência alterados por você no 13º: {changedCredits.map(credit => credit.label).join(', ')}.</p>}
            {gaactaNote}
            {overview}
            <div className="flex justify-end border-t border-neutral-200 pt-4 dark:border-neutral-700">
                <button ref={buttonRef} type="button" className={actionClass} onClick={openEditor}><SlidersHorizontal size={16} aria-hidden="true" />Personalizar cálculo</button>
            </div>
        </> : <section aria-labelledby={`${fieldId}-title`} className="space-y-6">
            <h4 ref={headingRef} tabIndex={-1} id={`${fieldId}-title`} className="text-h5 focus-visible:outline focus-visible:outline-2">Personalizar 13º salário</h4>
            {partial && <p className="text-body-xs text-warning-700 dark:text-warning-300">A configuração anterior seleciona componentes diferentes. Aplicar ajustes confirma o recebimento unificado das parcelas selecionadas, preservando os valores recuperados nas listas.</p>}
            <section aria-labelledby={`${fieldId}-composition`} className="space-y-3">
                <h5 id={`${fieldId}-composition`} className="text-body font-semibold">Composição da remuneração de referência</h5>
                <p className="text-body-xs text-neutral-500 dark:text-neutral-400">Selecione as parcelas que integram o cálculo. O abono mensal desta composição é distinto do abono próprio do 13º apurado pelo motor.</p>
                {gaactaNote}
                <CreditCompositionRows rows={compositionRows} styles={styles} standards={standards} choices={choices}
                    pensionLabel={state.commissionProfile?.kind === 'exclusive_cj' ? 'INSS' : 'Previdência'}
                    pensionInformed={state.commissionProfile?.kind === 'external'}
                    rubricNote="IR e previdência seguem o que foi marcado em Créditos."
                    helpText="IR e previdência já vêm no padrão do órgão. Altere só para simular ou reproduzir o contracheque. A previdência complementar mantém as próprias regras."
                    restoreLabel="Restaurar IR e previdência padrão"
                    onChoicesChange={next => update('decimoIncidencias', next)} />

                {/* Outras parcelas / Ajustes na base */}
                <div className="pt-3 border-t border-neutral-200 dark:border-neutral-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <label htmlFor={`${fieldId}-decimoOutrasParcelas`} className="text-body-xs text-neutral-600 dark:text-neutral-400">
                        Outras parcelas / Ajustes na base do 13º:
                    </label>
                    <div className="relative w-full sm:w-44">
                        <span className="absolute left-3 top-2.5 text-body-xs font-mono text-neutral-400">R$</span>
                        <MoneyField id={`${fieldId}-decimoOutrasParcelas`} aria-label="Outras parcelas da base do 13º salário"
                            className={`${styles.input} pl-9 py-1.5 text-right font-mono text-body-xs`}
                            value={state.decimoOutrasParcelas || undefined}
                            onValue={value => update('decimoOutrasParcelas', value ?? 0)}
                        />
                    </div>
                </div>

                {(state.decimoOutrasParcelas || 0) > 0 && <p className="text-body-xs text-warning-700 dark:text-warning-300">Para identificar as incidências deste ajuste, cadastre a verba em Créditos como rubrica avulsa, selecione-a na composição e substitua explicitamente este valor. O cálculo permanece pendente até a identificação.</p>}

                {/* Subtotal da Base Apurada */}
                <div className={styles.internalTotalWrapper}>
                    <span className={styles.internalTotalLabel}>Base de cálculo do 13º salário</span>
                    <span className={styles.internalTotalValue}>{formatCurrency(totalBaseApurada)}</span>
                </div>
            </section>
            {draft.thirteenthPayroll && <ThirteenthPaymentsEditor value={draft.thirteenthPayroll} onChange={next => update('thirteenthPayroll', next)} reference={preview.reference} memory={preview.memory} loading={preview.loading} error={preview.error} styles={styles} canRecordGaacta={canRecordGaacta} />}
            <div className="flex flex-wrap justify-end gap-2 border-t border-neutral-200 pt-4 dark:border-neutral-700">
                <button type="button" className={actionClass} onClick={() => closeEditor(false)}>Cancelar</button>
                <button type="button" className={`${actionClass} bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900`} onClick={unlessInvalidEntry(() => closeEditor(true))}>Aplicar ajustes</button>
            </div>
        </section>}
    </div>;
};
