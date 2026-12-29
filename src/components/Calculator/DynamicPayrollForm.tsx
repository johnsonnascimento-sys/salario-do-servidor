import React, { useEffect, useMemo, useState } from 'react';
import { getSpecificGratificationRate, isGratificationOutsideBases } from '../../utils/gratificationSelection';
import { resolveRemunerationModel } from '../../services/agency/engine/remunerationModel';
import { resolveSecondaryGratificationForParams } from '../../services/agency/engine/modules/baseCalculations';
import { mapStateToAgencyParams } from '../../services/agency/adapters/stateToParams';
import { getAtsCalculationContext } from '../../services/agency/engine/modules/atsCalculations';
import { isDangerPayEnabled, isHardshipPayEnabled } from '../../services/agency/engine/modules/occupationalPayCalculations';
import { isDailiesEnabled, isVrAqPeriod, resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import type { PensionSelectionContexts } from '../../services/agency/engine/modules/pensionSelectionContext';
import { usePensionSelection } from './hooks/usePensionSelection';
import type { RegimeNet } from '../../hooks/calculator/useRegimeNets';
import { CalculatorState, CourtConfig, NightShiftEntry, OvertimeEntry, Rubrica, SubstitutionEntry } from '../../types';
import { getTablesForPeriod } from '../../utils/calculations';
import { ManualRubricasSection } from './ManualRubricasSection';
import { GaactaCompensatoryLeaveCard } from './cards/GaactaCompensatoryLeaveCard';
import { PresetCardContent } from './PresetCardContent';
import { CALCULATOR_STEP } from './calculatorSections';
import { useFunprespForm } from './hooks/useFunprespForm';
import { useDynamicPresetInstances } from './hooks/useDynamicPresetInstances';
import { usePayrollFormNormalization } from './hooks/usePayrollFormNormalization';
import { useRemovedCardUndo } from './hooks/useRemovedCardUndo';
import { buildPresetGrossLines } from './presetGrossLines';
import type { PresetSearchDestination } from './calculatorSearchIndex';
import type { PayslipResultRow } from '../../types/user';
import {
    isDiscountPreset,
    PresetGrossLine,
    PresetInstance,
    formatReferenciaMesAno
} from './dynamicPayrollForm.helpers';
import {
    buildPersonalAdvantageRubrics,
    calculateSpecificGratificationPreview
} from './dynamicPayrollPersonalHelpers';
import { RemovedCardToast } from './RemovedCardToast';
import { DynamicPayrollRemunerationSection } from './DynamicPayrollRemunerationSection';
import { DynamicPayrollBenefitsSection } from './DynamicPayrollBenefitsSection';
import { DynamicPayrollRubricsStep } from './DynamicPayrollRubricsStep';

interface DynamicPayrollFormProps {
    step: number;
    presetSearchDestination?: PresetSearchDestination | null;
    onSearchFallback?: () => void;
    state: CalculatorState;
    resultRows: PayslipResultRow[];
    inputState?: CalculatorState;
    updateMany: (patch: Partial<CalculatorState>) => void;
    pensionContexts?: PensionSelectionContexts | null;
    regimeNets?: RegimeNet[] | null;
    preserveRestoredGlobals?: boolean;
    calculationError?: string | null;
    calculationReady?: boolean;
    pensionPending?: boolean;
    update: (field: keyof CalculatorState, value: any) => void;
    updateSubstDays: (key: string, days: number) => void;
    courtConfig: CourtConfig;
    addRubrica: (payload?: Rubrica['tipo'] | Partial<Rubrica>) => string | void;
    removeRubrica: (id: string) => void;
    updateRubrica: (id: string, field: keyof Rubrica, value: any, fallback?: Rubrica) => void;
    styles: any;
}

export const DynamicPayrollForm: React.FC<DynamicPayrollFormProps> = ({
    step,
    presetSearchDestination,
    onSearchFallback,
    state: calculatedState,
    resultRows,
    inputState,
    updateMany,
    pensionContexts,
    regimeNets,
    preserveRestoredGlobals = false,
    calculationError,
    calculationReady = false,
    pensionPending = false,
    update,
    updateSubstDays,
    courtConfig,
    addRubrica,
    removeRubrica,
    updateRubrica,
    styles
}) => {
    const model = resolveRemunerationModel(courtConfig);
    const state = calculatedState.remunerationModel || !courtConfig.remunerationModel
        ? calculatedState : { ...calculatedState, remunerationModel: model };
    const currentTables = useMemo(() => getTablesForPeriod(state.periodo, courtConfig), [state.periodo, courtConfig]);
    const careerCatalog = courtConfig.careerCatalog;
    const noFunctionCode = careerCatalog?.noFunctionCode ?? '';
    const noFunctionLabel = careerCatalog?.noFunctionLabel ?? 'Sem função';
    const cargoOptions = Object.keys(currentTables.salario || {});
    const salaryByCargo = currentTables.salario[state.cargo] || {};
    const padroes = Object.keys(salaryByCargo);
    const baseVencimento = state.commissionProfile ? 0 : salaryByCargo[state.padrao] || 0;
    const pensionInput = inputState ?? calculatedState;
    const pensionParams = useMemo(
        () => mapStateToAgencyParams(pensionInput, courtConfig.orgSlug, courtConfig),
        [pensionInput, courtConfig],
    );
    const gaj = state.commissionProfile ? 0 : resolveSecondaryGratificationForParams(
        pensionParams, baseVencimento, courtConfig,
    ).amount;
    const isNovoAQ = isVrAqPeriod(state.periodo, courtConfig);
    const functionKeys = Object.keys(currentTables.funcoes || {});
    const pssOptions = Object.keys(courtConfig.historico_pss || {});
    const irOptions = Object.keys(courtConfig.historico_ir || {});
    const previdenciaComplementar = courtConfig.previdenciaComplementar;
    const competenciaReferencia = formatReferenciaMesAno(state.mesRef, state.anoRef);

    const {
        showFunprespSection,
        funprespNormalOptions,
        funprespValidationError,
        funprespAdditionalValidationError
    } = useFunprespForm({ state, update, previdenciaComplementar });

    const pensionSelection = usePensionSelection({
        params: pensionParams,
        context: pensionContexts?.monthly ?? null,
        onApply: patch => updateMany(patch as Partial<CalculatorState>),
        normalize: !pensionPending && !state.commissionProfile
    });

    const orgCaps = resolveOrgCapabilities(courtConfig);
    const allowTransportIndemnityAdHoc = orgCaps.transportIndemnity.allowCommissionedAdHoc;
    const transportIndemnityEnabled = Boolean(courtConfig.transportIndemnity?.enabled) &&
        (!state.commissionProfile || (allowTransportIndemnityAdHoc && state.commissionProfile.transportIndemnityAdHoc === true));

    const birthAllowanceEnabled = Boolean(courtConfig.birthAllowance?.enabled);
    const healthPlanEnabled = Boolean(courtConfig.healthPlan?.enabled);
    const housingAllowanceEnabled = Boolean(courtConfig.housingAllowance?.enabled);
    const dailiesEnabled = isDailiesEnabled(courtConfig);
    const geccEnabled = Boolean(courtConfig.gecc?.enabled);

    const {
        enabledPresets,
        movePreset,
        reorderAnnouncement,
        reorderMode,
        setReorderMode,
        draggingPreset,
        includePreset,
        removePreset,
        handlePresetDragStart,
        handlePresetDragOver,
        handlePresetDrop,
        handlePresetDragEnd
    } = useDynamicPresetInstances({
        state,
        initialState: inputState,
        update,
        updateSubstDays,
        functionKeys,
        transportIndemnityEnabled,
        birthAllowanceEnabled,
        healthPlanEnabled,
        housingAllowanceEnabled,
        dailiesEnabled,
        geccEnabled,
        dangerPayEnabled: !state.commissionProfile && isDangerPayEnabled(courtConfig),
        hardshipPayEnabled: isHardshipPayEnabled(courtConfig),
        nightShiftEnabled: Boolean(courtConfig.nightShift?.enabled),
        gratificationOutsideBases: isGratificationOutsideBases(state.gratEspecificaTipo, courtConfig),
    });

    const currentInputs = inputState ?? state;
    const {
        removedCard,
        undoButton,
        removeManualCard,
        removePresetCard,
        undoRemoval,
        dismissRemovedCard,
        clearRemovedCardIfPreset
    } = useRemovedCardUndo({
        currentInputs,
        enabledPresets,
        updateMany,
        removeRubrica,
        removePreset
    });

    const visiblePresets = enabledPresets.filter(instance =>
        instance.presetId !== 'gratificacao' && instance.presetId !== 'abono' &&
        isDiscountPreset(instance.presetId) === (step === CALCULATOR_STEP.discounts)
    );
    const rubricMode = step === CALCULATOR_STEP.credits ? 'C' : step === CALCULATOR_STEP.discounts ? 'D' : null;
    const [rubricEditor, setRubricEditor] = useState<{ mode: Rubrica['tipo']; cardId: string } | null>(null);
    const openRubricEditor = (cardId: string) => {
        if (rubricMode) setRubricEditor({ mode: rubricMode, cardId });
    };
    const closeRubricEditor = () => setRubricEditor(null);

    const funcaoAtualValor = state.commissionProfile
        ? (calculationReady ? state.funcaoValor || 0 : 0)
        : state.funcao && state.funcao !== noFunctionCode
            ? (currentTables.funcoes[state.funcao] || 0)
            : 0;

    const specificGratificationRate = getSpecificGratificationRate(state.gratEspecificaTipo, courtConfig);
    const gratificacaoEspecificaCalculada = useMemo(() => calculateSpecificGratificationPreview({
        state,
        baseVencimento,
        funcaoAtualValor,
        specificGratificationRate
    }), [state, baseVencimento, funcaoAtualValor, specificGratificationRate]);

    const { handleCargoChange } = usePayrollFormNormalization({
        state,
        update,
        cargoOptions,
        padroes,
        functionKeys,
        noFunctionCode,
        pssOptions,
        irOptions,
        irConfig: courtConfig,
        salaryTable: currentTables.salario || {},
        aqTitleOptions: orgCaps.aq.titleOptions,
        specificGratNormativeProfile: orgCaps.specificGratification.normativeProfile,
        preserveRestoredGlobals
    });

    const updateOvertimeEntry = (id: string, patch: Partial<OvertimeEntry>) => {
        update('overtimeEntries', state.overtimeEntries.map(entry => (entry.id === id ? { ...entry, ...patch } : entry)));
    };
    const updateNightShiftEntry = (id: string, patch: Partial<NightShiftEntry>) => {
        update('nightShiftEntries', (state.nightShiftEntries || []).map(entry => (entry.id === id ? { ...entry, ...patch } : entry)));
    };
    const updateSubstitutionEntry = (id: string, patch: Partial<SubstitutionEntry>) => {
        update('substitutionEntries', state.substitutionEntries.map(entry => (entry.id === id ? { ...entry, ...patch } : entry)));
    };

    const getPresetGrossLines = (instance: PresetInstance): PresetGrossLine[] => buildPresetGrossLines({
        instance,
        state,
        courtConfig,
        currentTables,
        isNovoAQ,
        noFunctionCode,
        currentFunctionValue: funcaoAtualValor,
        gratificacaoEspecificaCalculada
    });

    const renderPreset = (instance: PresetInstance) => (
        <PresetCardContent
            instance={instance}
            calculationReady={calculationReady}
            state={state}
            update={update}
            styles={styles}
            isNovoAQ={isNovoAQ}
            competenciaReferencia={competenciaReferencia}
            functionKeys={functionKeys}
            updateOvertimeEntry={updateOvertimeEntry}
            updateNightShiftEntry={updateNightShiftEntry}
            updateSubstitutionEntry={updateSubstitutionEntry}
            courtConfig={courtConfig}
            careerBasicSalary={state.commissionProfile ? undefined : baseVencimento}
        />
    );

    const { personalRubrics, fixedTitles, otherRubrics } = buildPersonalAdvantageRubrics(state.rubricasExtras);
    const activeRubricId = rubricEditor && rubricEditor.mode === rubricMode && (
        visiblePresets.some(instance => `preset-card-${instance.key}` === rubricEditor.cardId) ||
        otherRubrics.some(rubrica => rubrica.tipo === rubricMode && `manual-rubrica-${rubrica.id}` === rubricEditor.cardId)
    ) ? rubricEditor.cardId : null;
    useEffect(() => {
        if (rubricEditor && !activeRubricId) setRubricEditor(null);
    }, [rubricEditor, activeRubricId]);

    const addVpni = () => {
        const first = personalRubrics.find(rubrica => rubrica.vantagemPessoal === 'VPNI');
        if (first && !state.rubricasExtras.some(saved => saved.id === first.id)) {
            updateRubrica(first.id, 'valor', first.valor, first);
        }
        addRubrica({
            vantagemPessoal: 'VPNI',
            descricao: 'VPNI',
            valor: 0,
            tipo: 'C',
            incideIR: true,
            incidePSS: true,
            isEA: false,
            pssCompetenciaSeparada: false
        });
    };

    const manualRubricProps = {
        pensionMode: state.commissionProfile?.kind === 'exclusive_cj' ? 'rgps' as const
            : state.commissionProfile ? 'external' as const : 'rpps' as const,
        rubricasTax: state.rubricasTax,
        summaryRubrics: state.rubricasExtras,
        calculationReady: calculationReady && Boolean(state.pensionMemory),
        funprespParticipacao: state.funprespParticipacao,
        pensionRetroEntries: currentInputs.pensionRetroEntries,
        pensionConfig: courtConfig.previdenciaComplementar,
        pensionMemory: calculationReady ? state.pensionMemory : undefined,
        competencia: pensionParams.competencia,
        irEaEntryTax: state.irEaEntryTax,
        irEaCurrentYearKeys: state.irEaCurrentYearKeys,
        competenciaReferencia,
        styles,
        removeRubrica: removeManualCard
    };

    return (
        <>
            <RemovedCardToast
                removedCard={removedCard}
                undoButtonRef={undoButton}
                onUndo={undoRemoval}
                onDismiss={dismissRemovedCard}
            />
            <DynamicPayrollRemunerationSection
                step={step}
                state={state}
                currentInputs={currentInputs}
                resultRows={resultRows}
                courtConfig={courtConfig}
                cargoOptions={cargoOptions}
                padroes={padroes}
                salaryByCargo={salaryByCargo}
                functionKeys={functionKeys}
                functionValues={currentTables.funcoes}
                noFunctionCode={noFunctionCode}
                noFunctionLabel={noFunctionLabel}
                baseVencimento={baseVencimento}
                gaj={gaj}
                pssOptions={pssOptions}
                previdenciaComplementar={previdenciaComplementar}
                showFunprespSection={showFunprespSection}
                funprespNormalOptions={funprespNormalOptions}
                funprespValidationError={funprespValidationError}
                funprespAdditionalValidationError={funprespAdditionalValidationError}
                calculationError={calculationError}
                calculationReady={calculationReady}
                pensionParams={pensionParams}
                pensionContexts={pensionContexts}
                pensionSelectionIncompatible={pensionSelection.incompatible}
                handleRegimePrevChange={pensionSelection.handleRegimeChange}
                handleRegimeAnswer={pensionSelection.handleRegimeAnswer}
                regimeNets={regimeNets}
                handleFunprespParticipacaoChange={pensionSelection.handleParticipationChange}
                handleCargoChange={handleCargoChange}
                update={update}
                updateMany={updateMany}
                renderPreset={renderPreset}
                getPresetGrossLines={getPresetGrossLines}
                styles={styles}
            />

            <section id="vantagens-pessoais" tabIndex={-1} className="scroll-mt-24" hidden={step !== CALCULATOR_STEP.personalAdvantages}>
                <ManualRubricasSection
                    {...manualRubricProps}
                    rubricas={personalRubrics}
                    fixedTitles={fixedTitles}
                    addVpni={addVpni}
                    atsContext={getAtsCalculationContext(pensionParams)}
                    atsHelpVariant={orgCaps.personalAdvantages.atsHelpVariant}
                    updateRubrica={(id, field, value) => updateRubrica(
                        id, field, value, personalRubrics.find(rubrica => rubrica.id === id)
                    )}
                />
            </section>

            <DynamicPayrollBenefitsSection
                hidden={step !== CALCULATOR_STEP.benefits}
                state={state}
                currentInputs={currentInputs}
                courtConfig={courtConfig}
                calculationReady={calculationReady}
                update={update}
                updateMany={updateMany}
                renderPreset={renderPreset}
                getPresetGrossLines={getPresetGrossLines}
                styles={styles}
            />

            <section id="gaacta-licenca" tabIndex={-1} aria-label="GAACTA e licenças compensatórias independentes" className="scroll-mt-24" hidden={step !== CALCULATOR_STEP.specialCompensation}>
                <GaactaCompensatoryLeaveCard
                    state={state}
                    updateMany={updateMany}
                    courtConfig={courtConfig}
                    calculationReady={calculationReady}
                    functionValues={state.commissionProfile
                        ? { ...currentTables.funcoes, [state.funcao]: calculationReady ? state.funcaoValor || 0 : 0 }
                        : currentTables.funcoes ?? {}}
                    styles={styles}
                />
            </section>

            <DynamicPayrollRubricsStep
                step={step}
                rubricMode={rubricMode}
                state={state}
                inputState={inputState}
                courtConfig={courtConfig}
                allowTransportIndemnityAdHoc={allowTransportIndemnityAdHoc}
                isNovoAQ={isNovoAQ}
                competenciaReferencia={competenciaReferencia}
                functionKeys={functionKeys}
                baseVencimento={baseVencimento}
                calculationReady={calculationReady}
                transportIndemnityEnabled={transportIndemnityEnabled}
                birthAllowanceEnabled={birthAllowanceEnabled}
                healthPlanEnabled={healthPlanEnabled}
                housingAllowanceEnabled={housingAllowanceEnabled}
                dailiesEnabled={dailiesEnabled}
                enabledPresets={enabledPresets}
                visiblePresets={visiblePresets}
                otherRubrics={otherRubrics}
                activeRubricId={activeRubricId}
                reorderMode={reorderMode}
                setReorderMode={setReorderMode}
                reorderAnnouncement={reorderAnnouncement}
                draggingPreset={draggingPreset}
                presetSearchDestination={presetSearchDestination}
                onSearchFallback={onSearchFallback}
                onIncludePreset={presetId => {
                    const key = includePreset(presetId);
                    if (key && presetId) clearRemovedCardIfPreset(presetId);
                    return key;
                }}
                movePreset={movePreset}
                removePresetCard={removePresetCard}
                handlePresetDragStart={handlePresetDragStart}
                handlePresetDragOver={handlePresetDragOver}
                handlePresetDrop={handlePresetDrop}
                handlePresetDragEnd={handlePresetDragEnd}
                openRubricEditor={openRubricEditor}
                closeRubricEditor={closeRubricEditor}
                addRubrica={addRubrica}
                updateRubrica={updateRubrica}
                update={update}
                updateOvertimeEntry={updateOvertimeEntry}
                updateNightShiftEntry={updateNightShiftEntry}
                updateSubstitutionEntry={updateSubstitutionEntry}
                getPresetGrossLines={getPresetGrossLines}
                manualRubricProps={manualRubricProps}
                styles={styles}
            />
        </>
    );
};
