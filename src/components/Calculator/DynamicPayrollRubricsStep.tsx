import React, { DragEvent } from 'react';
import { GripVertical } from 'lucide-react';
import { CalculatorState, CourtConfig, NightShiftEntry, OvertimeEntry, Rubrica, SubstitutionEntry } from '../../types';
import { isDangerPayEnabled, isHardshipPayEnabled } from '../../services/agency/engine/modules/occupationalPayCalculations';
import { AbateTetoCard } from './cards/AbateTetoCard';
import { ManualRubricasSection } from './ManualRubricasSection';
import { PresetControlsSection } from './PresetControlsSection';
import { PresetInstanceCard } from './PresetInstanceCard';
import { CALCULATOR_STEP } from './calculatorSections';
import type { PresetSearchDestination } from './calculatorSearchIndex';
import {
    isDiscountPreset,
    PREDEFINED_OPTIONS,
    PRESET_CATALOG,
    PredefinedRubricId,
    PresetGrossLine,
    PresetInstance
} from './dynamicPayrollForm.helpers';
import { resolveOrgCapabilities } from '../../services/config/orgCapabilities';
import { calculatorTargetClass } from './hooks/useCalculatorTargetFocus';

interface DynamicPayrollRubricsStepProps {
    step: number;
    rubricMode: 'C' | 'D' | null;
    state: CalculatorState;
    inputState?: CalculatorState;
    courtConfig: CourtConfig;
    allowTransportIndemnityAdHoc: boolean;
    isNovoAQ: boolean;
    competenciaReferencia: string;
    functionKeys: string[];
    baseVencimento: number;
    calculationReady: boolean;
    transportIndemnityEnabled: boolean;
    birthAllowanceEnabled?: boolean;
    healthPlanEnabled?: boolean;
    housingAllowanceEnabled?: boolean;
    dailiesEnabled?: boolean;
    enabledPresets: PresetInstance[];
    visiblePresets: PresetInstance[];
    otherRubrics: Rubrica[];
    activeRubricId: string | null;
    reorderMode: boolean;
    setReorderMode: React.Dispatch<React.SetStateAction<boolean>>;
    reorderAnnouncement: string;
    draggingPreset: string | null;
    presetSearchDestination?: PresetSearchDestination | null;
    onSearchFallback?: () => void;
    onIncludePreset: (presetId?: PredefinedRubricId) => string | undefined;
    movePreset: (key: string, direction: -1 | 1) => void;
    removePresetCard: (instance: PresetInstance) => void;
    handlePresetDragStart: (presetKey: string) => void;
    handlePresetDragOver: (e: DragEvent<HTMLDivElement>) => void;
    handlePresetDrop: (targetPresetKey: string) => void;
    handlePresetDragEnd: () => void;
    openRubricEditor: (cardId: string) => void;
    closeRubricEditor: () => void;
    addRubrica: (payload?: Rubrica['tipo'] | Partial<Rubrica>) => string | void;
    updateRubrica: (id: string, field: keyof Rubrica, value: any, fallback?: Rubrica) => void;
    update: (field: keyof CalculatorState, value: any) => void;
    updateOvertimeEntry: (id: string, patch: Partial<OvertimeEntry>) => void;
    updateNightShiftEntry: (id: string, patch: Partial<NightShiftEntry>) => void;
    updateSubstitutionEntry: (id: string, patch: Partial<SubstitutionEntry>) => void;
    getPresetGrossLines: (instance: PresetInstance) => PresetGrossLine[];
    manualRubricProps: Omit<
        React.ComponentProps<typeof ManualRubricasSection>,
        'mode' | 'rubricas' | 'updateRubrica' | 'editor'
    >;
    styles: any;
}

export const DynamicPayrollRubricsStep: React.FC<DynamicPayrollRubricsStepProps> = ({
    step,
    rubricMode,
    state,
    inputState,
    courtConfig,
    allowTransportIndemnityAdHoc,
    isNovoAQ,
    competenciaReferencia,
    functionKeys,
    baseVencimento,
    calculationReady,
    transportIndemnityEnabled,
    birthAllowanceEnabled = false,
    healthPlanEnabled = false,
    housingAllowanceEnabled = false,
    dailiesEnabled = true,
    enabledPresets,
    visiblePresets,
    otherRubrics,
    activeRubricId,
    reorderMode,
    setReorderMode,
    reorderAnnouncement,
    draggingPreset,
    presetSearchDestination,
    onSearchFallback,
    onIncludePreset,
    movePreset,
    removePresetCard,
    handlePresetDragStart,
    handlePresetDragOver,
    handlePresetDrop,
    handlePresetDragEnd,
    openRubricEditor,
    closeRubricEditor,
    addRubrica,
    updateRubrica,
    update,
    updateOvertimeEntry,
    updateNightShiftEntry,
    updateSubstitutionEntry,
    getPresetGrossLines,
    manualRubricProps,
    styles
}) => (
    <div
        id={rubricMode === 'C' ? 'creditos-eventuais' : rubricMode === 'D' ? 'descontos' : undefined}
        hidden={rubricMode === null}
        className="space-y-5"
        tabIndex={-1}
    >
        {rubricMode === 'C' && state.commissionProfile && allowTransportIndemnityAdHoc && courtConfig.transportIndemnity?.enabled && (
            <label className={`${styles.checkboxLabel} ${styles.formSection}`}>
                <input
                    type="checkbox"
                    className={styles.checkbox}
                    checked={state.commissionProfile.transportIndemnityAdHoc === true}
                    onChange={event => update('commissionProfile', { ...state.commissionProfile, transportIndemnityAdHoc: event.target.checked })}
                />
                <span>Fui designado para diligências externas como oficial de justiça ad hoc</span>
            </label>
        )}
        <PresetControlsSection
            mode={rubricMode}
            instanceCount={visiblePresets.length + otherRubrics.filter(rubrica => rubrica.tipo === rubricMode).length}
            enabledPresets={visiblePresets}
            searchDestination={presetSearchDestination}
            onSearchFallback={onSearchFallback}
            includePreset={onIncludePreset}
            transportIndemnityEnabled={transportIndemnityEnabled}
            birthAllowanceEnabled={birthAllowanceEnabled}
            healthPlanEnabled={healthPlanEnabled}
            housingAllowanceEnabled={housingAllowanceEnabled}
            healthPlanLabel={resolveOrgCapabilities(courtConfig).healthPlan.planName}
            dailiesEnabled={dailiesEnabled}
            occupationalPayEnabled={Boolean(courtConfig.federalOccupationalPay?.versions?.length)}
            dangerPayEnabled={!state.commissionProfile && isDangerPayEnabled(courtConfig)}
            hardshipPayEnabled={isHardshipPayEnabled(courtConfig)}
            nightShiftEnabled={Boolean(courtConfig.nightShift?.enabled)}
            geccEnabled={Boolean(courtConfig.gecc?.enabled)}
            addRubrica={addRubrica}
            onEditCard={openRubricEditor}
        >
            {(visiblePresets.length >= 2 || reorderMode) && (
                <div className="mb-3 flex flex-col items-start gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <button
                        type="button"
                        onClick={() => setReorderMode(previous => !previous)}
                        disabled={visiblePresets.length < 2 && !reorderMode}
                        className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-body font-semibold transition-colors disabled:opacity-40 ${reorderMode ? 'border-secondary bg-secondary text-white' : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800'}`}
                        title="Reordenar a ordem de exibição dos cards no formulário"
                    >
                        <GripVertical className="h-4 w-4" />
                        {reorderMode ? 'Concluir ordem' : `Reordenar cards (${visiblePresets.length})`}
                    </button>
                    {reorderMode && (
                        <p className="text-body-xs text-neutral-600 dark:text-neutral-300">
                            Use os botões de mover ou arraste os cards para reorganizar a ordem.
                        </p>
                    )}
                </div>
            )}

            <p role="status" aria-live="polite" className="sr-only">{reorderAnnouncement}</p>
            <div className={visiblePresets.length || otherRubrics.some(rubrica => rubrica.tipo === rubricMode) || (step === CALCULATOR_STEP.discounts && state.abateTetoVersion === 1 && state.abateTetoMemory)
                ? 'border-t border-neutral-200 dark:border-neutral-700' : undefined}>
                {step === CALCULATOR_STEP.discounts && state.abateTetoVersion === 1 && (
                    <AbateTetoCard
                        memory={state.abateTetoMemory}
                        composicao={(inputState ?? state).abateTetoComposicao}
                        onChangeComposicao={next => update('abateTetoComposicao', next)}
                        onChangeSubstitutionEstimate={enabled => update('abateTetoSubstitutionEstimate', enabled)}
                        styles={styles}
                        calculationReady={calculationReady}
                    />
                )}
                {enabledPresets.map((instance, index) => {
                    if (instance.presetId === 'gratificacao' || instance.presetId === 'abono') return null;
                    const preset = PREDEFINED_OPTIONS.find(option => option.id === instance.presetId);
                    if (!preset) return null;
                    const visibleIndex = visiblePresets.findIndex(item => item.key === instance.key);
                    const cardId = `preset-card-${instance.key}`;

                    return (
                        <div
                            id={cardId}
                            data-preset-id={instance.presetId}
                            tabIndex={-1}
                            key={instance.key}
                            className={calculatorTargetClass}
                            hidden={isDiscountPreset(instance.presetId) !== (step === CALCULATOR_STEP.discounts)}
                        >
                            <PresetInstanceCard
                                instance={instance}
                                position={index}
                                instanceNumber={enabledPresets.filter(item => item.presetId === instance.presetId).findIndex(item => item.key === instance.key) + 1}
                                canMoveUp={visibleIndex > 0}
                                canMoveDown={visibleIndex >= 0 && visibleIndex < visiblePresets.length - 1}
                                movePreset={movePreset}
                                presetLabel={instance.presetId === 'plano_saude'
                                    ? resolveOrgCapabilities(courtConfig).healthPlan.planName
                                    : (PRESET_CATALOG.find(item => item.id === instance.presetId)?.label ?? preset.label)}
                                editor={{
                                    open: activeRubricId === cardId,
                                    onOpen: () => openRubricEditor(cardId),
                                    onClose: closeRubricEditor
                                }}
                                reorderMode={reorderMode}
                                draggingPreset={draggingPreset}
                                handlePresetDragStart={handlePresetDragStart}
                                handlePresetDragOver={handlePresetDragOver}
                                handlePresetDrop={handlePresetDrop}
                                handlePresetDragEnd={handlePresetDragEnd}
                                removePreset={removePresetCard}
                                state={state}
                                inputState={inputState}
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
                                lines={getPresetGrossLines(instance)}
                                calculationPending={state.abateTetoMemory?.status === 'pending'}
                                calculationReady={calculationReady}
                            />
                        </div>
                    );
                })}

                <div id="manual-rubricas-section" className="scroll-mt-20 transition-all duration-300">
                    <ManualRubricasSection
                        {...manualRubricProps}
                        mode={rubricMode ?? 'C'}
                        rubricas={otherRubrics}
                        updateRubrica={updateRubrica}
                        editor={{ activeId: activeRubricId, open: openRubricEditor, close: closeRubricEditor }}
                    />
                </div>
            </div>
        </PresetControlsSection>
    </div>
);
