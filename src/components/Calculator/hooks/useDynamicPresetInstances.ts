import { useEffect, useMemo, useState } from 'react';
import { CalculatorState } from '../../../types';
import type { OccupationalPayEntry } from '../../../types/occupationalPay';
import { DEFAULT_HEALTH_PLAN_INPUT, DEFAULT_HOUSING_ALLOWANCE_INPUT } from '../../../utils/healthAndHousingState';
import { createConsignableLoanEntry } from '../../../utils/consignableMarginState';
import {
    MULTI_INSTANCE_PRESETS,
    PREDEFINED_OPTIONS,
    PredefinedRubricId,
    PresetInstance,
    createUniqueId
} from '../dynamicPayrollForm.helpers';
import {
    buildInitialPresetInstances,
    clearPresetFields,
    createNightShiftEntry,
    createOccupationalPayEntry,
    createOvertimeEntry,
    createSubstitutionEntry,
    getOccupationalEntries,
    isCatalogPreset
} from './dynamicPresetHelpers';
import { usePresetEntrySync } from './usePresetEntrySync';
import { usePresetReorder } from './usePresetReorder';

interface UseDynamicPresetInstancesParams {
    state: CalculatorState;
    initialState?: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    updateSubstDays: (key: string, days: number) => void;
    functionKeys: string[];
    transportIndemnityEnabled: boolean;
    birthAllowanceEnabled?: boolean;
    healthPlanEnabled?: boolean;
    housingAllowanceEnabled?: boolean;
    dailiesEnabled?: boolean;
    geccEnabled?: boolean;
    dangerPayEnabled?: boolean;
    hardshipPayEnabled?: boolean;
    nightShiftEnabled?: boolean;
    gratificationOutsideBases?: boolean;
}

export const useDynamicPresetInstances = ({
    state,
    initialState = state,
    update,
    updateSubstDays,
    functionKeys,
    transportIndemnityEnabled,
    birthAllowanceEnabled = false,
    healthPlanEnabled = false,
    housingAllowanceEnabled = false,
    dailiesEnabled = true,
    geccEnabled = true,
    dangerPayEnabled = false,
    hardshipPayEnabled = false,
    nightShiftEnabled = false,
    gratificationOutsideBases = false,
}: UseDynamicPresetInstancesParams) => {
    const initialPresetInstances = useMemo<PresetInstance[]>(
        () => buildInitialPresetInstances(state, initialState),
        [state, initialState]
    );

    const [enabledPresets, setEnabledPresets] = useState<PresetInstance[]>(initialPresetInstances);
    const enabledPresetIds = useMemo(
        () => new Set(enabledPresets.map(instance => instance.presetId)),
        [enabledPresets]
    );
    const availablePresets = PREDEFINED_OPTIONS.filter(
        option => (option.id !== 'indenizacao_transporte' || transportIndemnityEnabled) &&
            (option.id !== 'auxilio_natalidade' || birthAllowanceEnabled) &&
            (option.id !== 'plano_saude' || healthPlanEnabled) &&
            (option.id !== 'auxilio_moradia' || housingAllowanceEnabled) &&
            (option.id !== 'diarias' || dailiesEnabled) &&
            (option.id !== 'gecc' || geccEnabled) &&
            (option.id !== 'periculosidade' || dangerPayEnabled) &&
            (option.id !== 'penosidade' || hardshipPayEnabled) &&
            (option.id !== 'adicional_noturno' || nightShiftEnabled) &&
            isCatalogPreset(option.id) &&
            (MULTI_INSTANCE_PRESETS.has(option.id) || !enabledPresetIds.has(option.id))
    );
    const [selectedPreset, setSelectedPreset] = useState<PredefinedRubricId | ''>(PREDEFINED_OPTIONS[0]?.id || '');
    useEffect(() => {
        if (!availablePresets.some(option => option.id === selectedPreset)) {
            setSelectedPreset(availablePresets[0]?.id || '');
        }
    }, [enabledPresets, transportIndemnityEnabled, birthAllowanceEnabled, healthPlanEnabled, housingAllowanceEnabled, dailiesEnabled, geccEnabled, dangerPayEnabled, hardshipPayEnabled, nightShiftEnabled, selectedPreset]);

    useEffect(() => {
        setEnabledPresets(prev => {
            const filtered = prev.filter(item =>
                (item.presetId !== 'diarias' || dailiesEnabled) &&
                (item.presetId !== 'gecc' || geccEnabled) &&
                (item.presetId !== 'indenizacao_transporte' || transportIndemnityEnabled) &&
                (item.presetId !== 'auxilio_natalidade' || birthAllowanceEnabled) &&
                (item.presetId !== 'plano_saude' || healthPlanEnabled) &&
                (item.presetId !== 'auxilio_moradia' || housingAllowanceEnabled) &&
                (item.presetId !== 'periculosidade' || dangerPayEnabled) &&
                (item.presetId !== 'penosidade' || hardshipPayEnabled) &&
                (item.presetId !== 'adicional_noturno' || nightShiftEnabled)
            );
            return filtered.length === prev.length ? prev : filtered;
        });
    }, [dailiesEnabled, geccEnabled, transportIndemnityEnabled, birthAllowanceEnabled, healthPlanEnabled, housingAllowanceEnabled, dangerPayEnabled, hardshipPayEnabled, nightShiftEnabled]);

    usePresetEntrySync({ state, enabledPresets, setEnabledPresets, update });

    const {
        reorderMode,
        setReorderMode,
        draggingPreset,
        reorderAnnouncement,
        handlePresetDragStart,
        handlePresetDragOver,
        handlePresetDrop,
        handlePresetDragEnd,
        movePreset
    } = usePresetReorder({ enabledPresets, setEnabledPresets });

    const includePreset = (targetPreset?: PredefinedRubricId) => {
        const preset = targetPreset || selectedPreset;
        if (!preset || !isCatalogPreset(preset)) return;
        if (preset === 'indenizacao_transporte' && !transportIndemnityEnabled) return;
        if (preset === 'auxilio_natalidade' && !birthAllowanceEnabled) return;
        if (preset === 'plano_saude' && !healthPlanEnabled) return;
        if (preset === 'auxilio_moradia' && !housingAllowanceEnabled) return;
        if (preset === 'diarias' && !dailiesEnabled) return;
        if (preset === 'gecc' && !geccEnabled) return;
        if (preset === 'periculosidade' && !dangerPayEnabled) return;
        if (preset === 'penosidade' && !hardshipPayEnabled) return;
        if (preset === 'adicional_noturno' && !nightShiftEnabled) return;

        if (preset === 'adicional_noturno') {
            const newEntry = createNightShiftEntry();
            const key = createUniqueId('preset-adicional_noturno');
            const currentEntries = state.nightShiftEntries || [];
            const hasActive = enabledPresets.some(item => item.presetId === 'adicional_noturno');
            update('nightShiftEntries', hasActive ? [newEntry, ...currentEntries] : [newEntry]);
            setEnabledPresets(prev => [
                { key, presetId: 'adicional_noturno', nightShiftEntryId: newEntry.id },
                ...prev
            ]);
            return key;
        }

        if (preset === 'hora_extra') {
            const newEntry = createOvertimeEntry();
            const key = createUniqueId('preset-hora_extra');
            const hasActiveOvertimePreset = enabledPresets.some(item => item.presetId === 'hora_extra');
            update('overtimeEntries', hasActiveOvertimePreset ? [newEntry, ...state.overtimeEntries] : [newEntry]);
            setEnabledPresets(prev => [
                { key, presetId: 'hora_extra', overtimeEntryId: newEntry.id },
                ...prev
            ]);
            return key;
        }

        if (preset === 'substituicao') {
            const newEntry = createSubstitutionEntry();
            const key = createUniqueId('preset-substituicao');
            const hasActiveSubstitutionPreset = enabledPresets.some(item => item.presetId === 'substituicao');
            update('substitutionEntries', hasActiveSubstitutionPreset ? [newEntry, ...state.substitutionEntries] : [newEntry]);
            setEnabledPresets(prev => [
                { key, presetId: 'substituicao', substitutionEntryId: newEntry.id },
                ...prev
            ]);
            return key;
        }

        if (preset === 'insalubridade' || preset === 'periculosidade' || preset === 'penosidade') {
            if ((preset === 'periculosidade' || preset === 'penosidade') && enabledPresetIds.has(preset)) return;
            const baseEntry = createOccupationalPayEntry();
            const entry: OccupationalPayEntry = preset === 'periculosidade'
                ? { ...baseEntry, modality: 'danger', dangerNoPssOption: true }
                : preset === 'penosidade'
                    ? { ...baseEntry, modality: 'hardship', tax: 'mensal', hardshipNoPssOption: true }
                    : baseEntry;
            const key = createUniqueId(`preset-${preset}`);
            const existing = getOccupationalEntries(state);
            update('occupationalPayEntries', [entry, ...existing]);
            update('occupationalPay', undefined);
            setEnabledPresets(prev => [{ key, presetId: preset, occupationalPayEntryId: entry.id }, ...prev]);
            return key;
        }

        if (preset === 'gecc' && !enabledPresetIds.has(preset)) {
            update('geccEntries', [{ id: createUniqueId('gecc'), activityId: '', educationLevelId: '', hours: 0, planningPercent: 0 }]);
        }
        if (preset === 'abono') {
            update('recebeAbono', true);
            update('gaactaIncideAbono', true);
            update('decimoIncideAbono', true);
            update('feriasIncideAbono', true);
        }
        if (preset === 'indenizacao_transporte') {
            update('transporteIndenizacaoAtivo', true);
        }
        if (preset === 'auxilio_natalidade') {
            update('auxilioNatalidadeAtivo', true);
            update('auxilioNatalidadeQtd', Math.max(1, Math.floor(Number(state.auxilioNatalidadeQtd) || 1)));
        }
        if (preset === 'plano_saude') {
            update('planoSaudeAtivo', true);
            if (!state.planoSaudeInput) update('planoSaudeInput', { ...DEFAULT_HEALTH_PLAN_INPUT, dependentesPorFaixa: {}, especiaisPorFaixa: {} });
        }
        if (preset === 'auxilio_moradia') {
            update('auxilioMoradiaAtivo', true);
            if (!state.auxilioMoradiaInput) update('auxilioMoradiaInput', { ...DEFAULT_HOUSING_ALLOWANCE_INPUT });
        }
        if (preset === 'emprestimos') {
            update('emprestimosConsignadosAtivo', true);
            if (!state.emprestimosConsignadosLista?.length) {
                const legacyAmount = Number(state.emprestimos) > 0 ? Number(state.emprestimos) : 0;
                update('emprestimosConsignadosLista', [
                    createConsignableLoanEntry(legacyAmount > 0 ? 'Empréstimo consignado' : '', legacyAmount),
                ]);
            }
        }
        if (preset === 'pensao') {
            update('pensaoAlimenticiaAtiva', true);
            if (!state.pensaoTipo) update('pensaoTipo', 'percentual');
            if (!state.pensaoPercentual) update('pensaoPercentual', 30);
        }
        if (enabledPresetIds.has(preset)) return;
        if (preset === 'ferias' && !initialState.manualFerias && !initialState.ferias1_3 && !initialState.feriasAntecipadas) {
            if (initialState.commissionProfile && initialState.commissionProfile.vacationTaxableRemuneration === undefined) {
                update('commissionProfile', { ...initialState.commissionProfile, vacationTaxableRemuneration: 0 });
            }
            update('ferias1_3', 1);
        }
        const key = createUniqueId(`preset-${preset}`);
        setEnabledPresets(prev => [{ key, presetId: preset }, ...prev]);
        return key;
    };

    const removePreset = (instance: PresetInstance) => {
        const index = enabledPresets.findIndex(item => item.key === instance.key);
        if (index < 0) return;
        const remainingInstances = enabledPresets.filter(item => item.key !== instance.key);
        setEnabledPresets(remainingInstances);

        const overtime = initialState.overtimeEntries.find(entry => entry.id === instance.overtimeEntryId);
        const nightShift = (initialState.nightShiftEntries || []).find(entry => entry.id === instance.nightShiftEntryId);
        const substitution = initialState.substitutionEntries.find(entry => entry.id === instance.substitutionEntryId);
        const occupational = getOccupationalEntries(state).find(entry => entry.id === instance.occupationalPayEntryId);
        const occupationalIndex = occupational ? getOccupationalEntries(state).findIndex(entry => entry.id === occupational.id) : -1;
        if (overtime) update('overtimeEntries', initialState.overtimeEntries.filter(entry => entry.id !== overtime.id));
        if (nightShift) update('nightShiftEntries', (initialState.nightShiftEntries || []).filter(entry => entry.id !== nightShift.id));
        if (substitution) update('substitutionEntries', initialState.substitutionEntries.filter(entry => entry.id !== substitution.id));
        if (occupational) update('occupationalPayEntries', getOccupationalEntries(state).filter(entry => entry.id !== occupational.id));

        const previousFields = new Map<keyof CalculatorState, CalculatorState[keyof CalculatorState]>();
        if (!remainingInstances.some(item => item.presetId === instance.presetId)) {
            clearPresetFields(instance.presetId, (field, value) => {
                if (field !== 'overtimeEntries' && field !== 'nightShiftEntries' && field !== 'substitutionEntries' && field !== 'occupationalPayEntries' && field !== 'occupationalPay') {
                    previousFields.set(field, initialState[field]);
                }
                update(field, value);
            }, gratificationOutsideBases);
            if (instance.presetId === 'substituicao') {
                previousFields.set('substDias', initialState.substDias);
                functionKeys.forEach(key => updateSubstDays(key, 0));
            }
        }

        if (!selectedPreset) setSelectedPreset(instance.presetId);

        return (current: CalculatorState, currentInstances: PresetInstance[]) => {
            const samePresetExists = currentInstances.some(item => item.presetId === instance.presetId);
            if (samePresetExists && !MULTI_INSTANCE_PRESETS.has(instance.presetId)) return;
            if (!samePresetExists) previousFields.forEach((value, field) => update(field, value));
            if (overtime) update('overtimeEntries', [...current.overtimeEntries, overtime]);
            if (nightShift) update('nightShiftEntries', [...(current.nightShiftEntries || []), nightShift]);
            if (substitution) update('substitutionEntries', [...current.substitutionEntries, substitution]);
            if (occupational) {
                const entries = [...getOccupationalEntries(current)];
                entries.splice(Math.min(Math.max(occupationalIndex, 0), entries.length), 0, occupational);
                update('occupationalPayEntries', entries);
            }
            setEnabledPresets(previous => [
                ...previous.slice(0, index), instance, ...previous.slice(index)
            ]);
        };
    };

    return {
        enabledPresets,
        movePreset,
        reorderAnnouncement,
        availablePresets,
        selectedPreset,
        setSelectedPreset,
        reorderMode,
        setReorderMode,
        draggingPreset,
        includePreset,
        removePreset,
        handlePresetDragStart,
        handlePresetDragOver,
        handlePresetDrop,
        handlePresetDragEnd
    };
};
