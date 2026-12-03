import { DragEvent, useEffect, useMemo, useRef, useState } from 'react';
import { CalculatorState, NightShiftEntry, OvertimeEntry, SubstitutionEntry } from '../../../types';
import type { OccupationalPayEntry } from '../../../types/occupationalPay';
import {
    DEFAULT_PRESETS,
    MULTI_INSTANCE_PRESETS,
    PREDEFINED_OPTIONS,
    PredefinedRubricId,
    PresetInstance,
    createUniqueId,
    hasPresetValue
} from '../dynamicPayrollForm.helpers';

interface UseDynamicPresetInstancesParams {
    state: CalculatorState;
    initialState?: CalculatorState;
    update: (field: keyof CalculatorState, value: any) => void;
    updateSubstDays: (key: string, days: number) => void;
    functionKeys: string[];
    transportIndemnityEnabled: boolean;
    dangerPayEnabled?: boolean;
    hardshipPayEnabled?: boolean;
    nightShiftEnabled?: boolean;
}

const isCatalogPreset = (id: PredefinedRubricId) =>
    id !== 'gaacta' && id !== 'licenca' && id !== 'pre_escolar' && id !== 'aux_transporte';

const createOvertimeEntry = (): OvertimeEntry => ({
    id: createUniqueId('he-entry'),
    qtd50: 0,
    qtd100: 0,
    isEA: false,
    excluirIR: false,
    usarSubstituicaoFuncao: false,
    competenciaRef: '',
    emRecesso: false
});

const createNightShiftEntry = (): NightShiftEntry => ({
    id: createUniqueId('noturno-entry'),
    horasRelogio: 0,
    horasJaConvertidas: false,
    isEA: false,
    excluirIR: false
});

const createSubstitutionEntry = (): SubstitutionEntry => ({
    id: createUniqueId('subst-entry'),
    dias: {},
    isEA: false,
    excluirIR: false,
    pssIsEA: false
});

const createOccupationalPayEntry = (): OccupationalPayEntry => ({
    id: createUniqueId('occupational-entry'),
    modality: ''
});

const getOccupationalEntries = (state: CalculatorState): OccupationalPayEntry[] =>
    Array.isArray(state.occupationalPayEntries)
        ? state.occupationalPayEntries
        : state.occupationalPay ? [{ ...state.occupationalPay, id: 'occupational-legacy' }] : [];

export const useDynamicPresetInstances = ({
    state,
    initialState = state,
    update,
    updateSubstDays,
    functionKeys,
    transportIndemnityEnabled,
    dangerPayEnabled = false,
    hardshipPayEnabled = false,
    nightShiftEnabled = false
}: UseDynamicPresetInstancesParams) => {
    const overtimeLegacyMigratedRef = useRef(false);
    const substitutionLegacyMigratedRef = useRef(false);

    const initialPresetInstances = useMemo<PresetInstance[]>(() => {
        const instances: PresetInstance[] = [];
        const selectedIds = Array.from(new Set([
            ...DEFAULT_PRESETS,
            ...PREDEFINED_OPTIONS.filter(option => isCatalogPreset(option.id) && hasPresetValue(option.id, initialState)).map(option => option.id)
        ]));

        selectedIds.forEach((presetId) => {
            if (presetId === 'hora_extra' && state.overtimeEntries.length > 0) {
                state.overtimeEntries.forEach((entry) => {
                    instances.push({
                        key: createUniqueId(`preset-${presetId}`),
                        presetId,
                        overtimeEntryId: entry.id
                    });
                });
                return;
            }
            if (presetId === 'adicional_noturno' && (state.nightShiftEntries?.length || 0) > 0) {
                (state.nightShiftEntries || []).forEach((entry) => {
                    instances.push({
                        key: createUniqueId(`preset-${presetId}`),
                        presetId,
                        nightShiftEntryId: entry.id
                    });
                });
                return;
            }
            if (presetId === 'substituicao' && state.substitutionEntries.length > 0) {
                state.substitutionEntries.forEach((entry) => {
                    instances.push({
                        key: createUniqueId(`preset-${presetId}`),
                        presetId,
                        substitutionEntryId: entry.id
                    });
                });
                return;
            }
            if (presetId === 'insalubridade' || presetId === 'periculosidade' || presetId === 'penosidade') {
                getOccupationalEntries(state).filter(entry => {
                    if (presetId === 'periculosidade') return entry.modality === 'danger';
                    if (presetId === 'penosidade') return entry.modality === 'hardship';
                    return entry.modality !== 'danger' && entry.modality !== 'hardship';
                }).forEach(entry => instances.push({
                    key: createUniqueId(`preset-${presetId}`), presetId, occupationalPayEntryId: entry.id
                }));
                if (instances.some(instance => instance.presetId === presetId)) return;
            }

            instances.push({
                key: createUniqueId(`preset-${presetId}`),
                presetId
            });
        });

        return instances;
    }, [state, initialState]);

    const [enabledPresets, setEnabledPresets] = useState<PresetInstance[]>(initialPresetInstances);
    const enabledPresetIds = useMemo(
        () => new Set(enabledPresets.map(instance => instance.presetId)),
        [enabledPresets]
    );
    const availablePresets = PREDEFINED_OPTIONS.filter(
        option => (option.id !== 'indenizacao_transporte' || transportIndemnityEnabled) &&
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
    }, [enabledPresets, transportIndemnityEnabled, dangerPayEnabled, hardshipPayEnabled, nightShiftEnabled, selectedPreset]);
    const [reorderMode, setReorderMode] = useState(false);
    const [draggingPreset, setDraggingPreset] = useState<string | null>(null);
    const [reorderAnnouncement, setReorderAnnouncement] = useState('');

    const hasLegacyOvertime =
        (state.heQtd50 || 0) > 0 ||
        (state.heQtd100 || 0) > 0 ||
        state.heIsEA ||
        state.heExcluirIR;

    const hasLegacySubstitution =
        Object.values(state.substDias || {}).some(days => Number(days) > 0) ||
        state.substIsEA ||
        state.substPssIsEA;

    useEffect(() => {
        if (enabledPresets.length < 2 && reorderMode) {
            setReorderMode(false);
            setDraggingPreset(null);
        }
    }, [enabledPresets.length, reorderMode]);

    useEffect(() => {
        const heInstances = enabledPresets.filter(item => item.presetId === 'hora_extra');
        if (heInstances.length === 0) {
            if (state.overtimeEntries.length > 0) {
                update('overtimeEntries', []);
            }
            return;
        }

        const existingEntries = state.overtimeEntries;
        const existingById = new Map<string, OvertimeEntry>(existingEntries.map(entry => [entry.id, entry]));
        const nextEntries: OvertimeEntry[] = [];
        const nextPresets = enabledPresets.map(instance => {
            if (instance.presetId !== 'hora_extra') {
                return instance;
            }

            const currentEntry =
                (instance.overtimeEntryId && existingById.get(instance.overtimeEntryId)) ||
                (existingEntries.length === 0 && hasLegacyOvertime
                    ? {
                        id: createUniqueId('he-entry'),
                        qtd50: Math.max(0, state.heQtd50 || 0),
                        qtd100: Math.max(0, state.heQtd100 || 0),
                        isEA: Boolean(state.heIsEA),
                        excluirIR: Boolean(state.heExcluirIR),
                        usarSubstituicaoFuncao: false,
                        competenciaRef: ''
                    }
                    : createOvertimeEntry());
            nextEntries.push(currentEntry);

            if (instance.overtimeEntryId !== currentEntry.id) {
                return { ...instance, overtimeEntryId: currentEntry.id };
            }
            return instance;
        });

        const needsPresetSync = nextPresets.some((instance, index) => {
            const current = enabledPresets[index];
            return current?.overtimeEntryId !== instance.overtimeEntryId;
        });
        if (needsPresetSync) {
            setEnabledPresets(nextPresets);
        }

        const sameLength = nextEntries.length === existingEntries.length;
        const sameIdsAndValues = sameLength && nextEntries.every((entry, index) => {
            const current = existingEntries[index];
            const horasPorFuncaoKeys = new Set([
                ...Object.keys(entry.horasPorFuncao || {}),
                ...Object.keys(current?.horasPorFuncao || {})
            ]);
            const horasPorFuncaoEqual = Array.from(horasPorFuncaoKeys).every((key) => (
                Object.prototype.hasOwnProperty.call(entry.horasPorFuncao || {}, key) ===
                    Object.prototype.hasOwnProperty.call(current?.horasPorFuncao || {}, key) &&
                (entry.horasPorFuncao?.[key]?.qtd50 || 0) === (current?.horasPorFuncao?.[key]?.qtd50 || 0) &&
                (entry.horasPorFuncao?.[key]?.qtd100 || 0) === (current?.horasPorFuncao?.[key]?.qtd100 || 0)
            ));
            return (
                !!current &&
                current.id === entry.id &&
                current.qtd50 === entry.qtd50 &&
                current.qtd100 === entry.qtd100 &&
                current.isEA === entry.isEA &&
                current.excluirIR === entry.excluirIR &&
                current.usarSubstituicaoFuncao === entry.usarSubstituicaoFuncao &&
                current.competenciaRef === entry.competenciaRef &&
                horasPorFuncaoEqual
            );
        });

        if (!sameIdsAndValues) {
            update('overtimeEntries', nextEntries);
        }
    }, [enabledPresets, hasLegacyOvertime, state.heExcluirIR, state.heIsEA, state.heQtd100, state.heQtd50, state.overtimeEntries, update]);

    useEffect(() => {
        const substInstances = enabledPresets.filter(item => item.presetId === 'substituicao');
        if (substInstances.length === 0) {
            if (state.substitutionEntries.length > 0) {
                update('substitutionEntries', []);
            }
            return;
        }

        const existingEntries = state.substitutionEntries;
        const existingById = new Map<string, SubstitutionEntry>(existingEntries.map(entry => [entry.id, entry]));
        const nextEntries: SubstitutionEntry[] = [];
        const nextPresets = enabledPresets.map(instance => {
            if (instance.presetId !== 'substituicao') {
                return instance;
            }

            const currentEntry =
                (instance.substitutionEntryId && existingById.get(instance.substitutionEntryId)) ||
                (existingEntries.length === 0 && hasLegacySubstitution
                    ? {
                        id: createUniqueId('subst-entry'),
                        dias: { ...(state.substDias || {}) },
                        isEA: Boolean(state.substIsEA),
                        excluirIR: false,
                        pssIsEA: Boolean(state.substPssIsEA)
                    }
                    : createSubstitutionEntry());
            nextEntries.push(currentEntry);

            if (instance.substitutionEntryId !== currentEntry.id) {
                return { ...instance, substitutionEntryId: currentEntry.id };
            }
            return instance;
        });

        const needsPresetSync = nextPresets.some((instance, index) => {
            const current = enabledPresets[index];
            return current?.substitutionEntryId !== instance.substitutionEntryId;
        });
        if (needsPresetSync) {
            setEnabledPresets(nextPresets);
        }

        const sameLength = nextEntries.length === existingEntries.length;
        const sameIdsAndValues = sameLength && nextEntries.every((entry, index) => {
            const current = existingEntries[index];
            const diasKeys = new Set([
                ...Object.keys(entry.dias || {}),
                ...Object.keys(current?.dias || {})
            ]);
            const diasEqual = Array.from(diasKeys).every((key) => (
                Object.prototype.hasOwnProperty.call(entry.dias || {}, key) ===
                    Object.prototype.hasOwnProperty.call(current?.dias || {}, key) &&
                (entry.dias?.[key] || 0) === (current?.dias?.[key] || 0)
            ));
            return (
                !!current &&
                current.id === entry.id &&
                current.isEA === entry.isEA &&
                current.excluirIR === entry.excluirIR &&
                current.pssIsEA === entry.pssIsEA &&
                diasEqual
            );
        });

        if (!sameIdsAndValues) {
            update('substitutionEntries', nextEntries);
        }
    }, [enabledPresets, hasLegacySubstitution, state.substDias, state.substIsEA, state.substPssIsEA, state.substitutionEntries, update]);

    useEffect(() => {
        const occupationalInstances = enabledPresets.filter(item =>
            item.presetId === 'insalubridade' || item.presetId === 'periculosidade' || item.presetId === 'penosidade');
        const currentEntries = getOccupationalEntries(state);
        if (!occupationalInstances.length || occupationalInstances.length !== currentEntries.length ||
            occupationalInstances.some(instance => !instance.occupationalPayEntryId)) return;
        const entriesById = new Map(currentEntries.map(entry => [entry.id, entry]));
        const orderedEntries = occupationalInstances.map(instance => entriesById.get(instance.occupationalPayEntryId!));
        if (orderedEntries.some(entry => !entry)) return;
        const nextEntries = orderedEntries as OccupationalPayEntry[];
        if (nextEntries.some((entry, index) => entry.id !== currentEntries[index]?.id)) {
            update('occupationalPayEntries', nextEntries);
        }
    }, [enabledPresets, state.occupationalPayEntries, state.occupationalPay, update]);

    useEffect(() => {
        if (overtimeLegacyMigratedRef.current) return;
        if (state.overtimeEntries.length > 0) {
            overtimeLegacyMigratedRef.current = true;
            return;
        }

        if (!hasLegacyOvertime) {
            overtimeLegacyMigratedRef.current = true;
            return;
        }

        update('overtimeEntries', [
            {
                id: createUniqueId('he-entry'),
                qtd50: Math.max(0, state.heQtd50 || 0),
                qtd100: Math.max(0, state.heQtd100 || 0),
                isEA: Boolean(state.heIsEA),
                excluirIR: Boolean(state.heExcluirIR),
                usarSubstituicaoFuncao: false,
                competenciaRef: ''
            }
        ]);
        overtimeLegacyMigratedRef.current = true;
    }, [hasLegacyOvertime, state.heExcluirIR, state.heIsEA, state.heQtd100, state.heQtd50, state.overtimeEntries.length, update]);

    useEffect(() => {
        if (substitutionLegacyMigratedRef.current) return;
        if (state.substitutionEntries.length > 0) {
            substitutionLegacyMigratedRef.current = true;
            return;
        }

        if (!hasLegacySubstitution) {
            substitutionLegacyMigratedRef.current = true;
            return;
        }

        update('substitutionEntries', [
            {
                id: createUniqueId('subst-entry'),
                dias: { ...(state.substDias || {}) },
                isEA: Boolean(state.substIsEA),
                excluirIR: false,
                pssIsEA: Boolean(state.substPssIsEA)
            }
        ]);
        substitutionLegacyMigratedRef.current = true;
    }, [hasLegacySubstitution, state.substDias, state.substIsEA, state.substPssIsEA, state.substitutionEntries.length, update]);

    const clearPreset = (presetId: PredefinedRubricId, update: UseDynamicPresetInstancesParams['update']) => {
        switch (presetId) {
            case 'aq':
                update('aqTituloPerc', 0);
                update('aqTreinoPerc', 0);
                update('aqTituloVR', 0);
                update('aqTreinoVR', 0);
                break;
            case 'gratificacao':
                update('gratEspecificaTipo', '0');
                update('gratEspecificaValor', 0);
                update('gratIncideVencimento', true);
                update('gratIncideGAJ', false);
                update('gratIncideFuncao', false);
                update('gratIncideAQTitulo', false);
                update('gratIncideAQTreino', false);
                update('gratIncideATS', false);
                update('gratIncideVPNI', false);
                update('gratIncideAbono', false);
                update('gratOutrasParcelas', 0);
                update('gratRubricasInclusas', {});
                break;
            case 'vantagens':
                update('vpni_lei', 0);
                update('vpni_decisao', 0);
                update('ats', 0);
                break;
            case 'abono':
                update('recebeAbono', false);
                break;
            case 'ferias':
                update('manualFerias', false);
                update('ferias1_3', 0);
                update('feriasDesc', 0);
                update('feriasDescManual', false);
                update('feriasAntecipadas', false);
                update('feriasIncideVencimento', true);
                update('feriasIncideGAJ', true);
                update('feriasIncideFuncao', true);
                update('feriasIncideAQTitulo', true);
                update('feriasIncideAQTreino', true);
                update('feriasIncideATS', true);
                update('feriasIncideVPNI', true);
                update('feriasIncideAbono', true);
                update('feriasIncideGrat', true);
                update('feriasOutrasParcelas', 0);
                update('feriasRubricasInclusas', {});
                break;
            case 'decimo':
                update('thirteenthPayroll', undefined);
                update('segunda13ModoVenc', undefined);
                update('segunda13ModoFC', undefined);
                update('manualAdiant13', false);
                update('adiant13Venc', 0);
                update('adiant13FC', 0);
                update('segunda13Venc', 0);
                update('segunda13FC', 0);
                update('decimoIncideAbono', true);
                break;
            case 'hora_extra':
                update('heQtd50', 0);
                update('heQtd100', 0);
                update('heIsEA', false);
                update('hePssIsEA', false);
                update('heExcluirIR', false);
                update('overtimeEntries', []);
                break;
            case 'substituicao':
                update('substIsEA', false);
                update('substPssIsEA', false);
                update('substitutionEntries', []);
                break;
            case 'insalubridade':
            case 'periculosidade':
            case 'penosidade':
                update('occupationalPay', undefined);
                break;
            case 'gecc':
                update('geccEntries', []);
                break;
            case 'indenizacao_transporte':
                update('transporteIndenizacaoAtivo', false);
                update('transporteIndenizacaoDias', 0);
                update('transporteIndenizacaoSelecao', undefined);
                break;
            case 'diarias':
                update('diariasQtd', 0);
                update('diariasEmbarque', 'nenhum');
                update('diariasTrechosTransporte', []);
                update('diariasModoDesconto', 'manual');
                update('diariasDataInicio', '');
                update('diariasDataFim', '');
                update('diariasFeriados', []);
                update('diariasDiasDescontoAlimentacao', 0);
                update('diariasDiasDescontoTransporte', 0);
                update('diariasDiasDescontoAlimentacaoCalc', 0);
                update('diariasDiasDescontoTransporteCalc', 0);
                update('diariasDescTranspRetorno', 0);
                update('diariasDescontarAlimentacao', true);
                update('diariasDescontarTransporte', true);
                update('diariasCorteLdo', 0);
                update('diariasGlosa', 0);
                update('diariasExtHospedagem', false);
                update('diariasExtAlimentacao', false);
                update('diariasExtTransporte', false);
                break;
            case 'pensao':
                update('pensaoAlimenticiaAtiva', false);
                update('pensao', 0);
                update('pensaoValorFixo', 0);
                update('pensaoBaseBruta', 0);
                update('pensaoTotalDeducoes', 0);
                update('pensaoBaseCalculo', 0);
                break;
        }
    };

    const includePreset = (targetPreset?: PredefinedRubricId) => {
        const preset = targetPreset || selectedPreset;
        if (!preset || !isCatalogPreset(preset)) return;
        if (preset === 'indenizacao_transporte' && !transportIndemnityEnabled) return;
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
                {
                    key,
                    presetId: 'adicional_noturno',
                    nightShiftEntryId: newEntry.id
                },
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
                {
                    key,
                    presetId: 'hora_extra',
                    overtimeEntryId: newEntry.id
                },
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
                {
                    key,
                    presetId: 'substituicao',
                    substitutionEntryId: newEntry.id
                },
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
        if (preset === 'pensao') {
            update('pensaoAlimenticiaAtiva', true);
            if (!state.pensaoTipo) update('pensaoTipo', 'percentual');
            if (!state.pensaoPercentual) update('pensaoPercentual', 30);
        }
        if (enabledPresetIds.has(preset)) return;
        const key = createUniqueId(`preset-${preset}`);
        setEnabledPresets(prev => [
            { key, presetId: preset },
            ...prev
        ]);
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
            clearPreset(instance.presetId, (field, value) => {
                if (field !== 'overtimeEntries' && field !== 'nightShiftEntries' && field !== 'substitutionEntries' && field !== 'occupationalPayEntries' && field !== 'occupationalPay') {
                    previousFields.set(field, initialState[field]);
                }
                update(field, value);
            });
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

    const handlePresetDragStart = (presetKey: string) => {
        if (!reorderMode) return;
        setDraggingPreset(presetKey);
    };

    const handlePresetDragOver = (e: DragEvent<HTMLDivElement>) => {
        if (!reorderMode) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
    };

    const handlePresetDrop = (targetPresetKey: string) => {
        if (!reorderMode || !draggingPreset || draggingPreset === targetPresetKey) {
            return;
        }

        setEnabledPresets(prev => {
            const fromIndex = prev.findIndex(item => item.key === draggingPreset);
            const toIndex = prev.findIndex(item => item.key === targetPresetKey);
            if (fromIndex < 0 || toIndex < 0) return prev;

            const next = [...prev];
            const [moved] = next.splice(fromIndex, 1);
            next.splice(toIndex, 0, moved);
            return next;
        });
    };

    const movePreset = (key: string, direction: -1 | 1) => {
        const index = enabledPresets.findIndex(instance => instance.key === key);
        if (index < 0) return;
        const isDiscount = enabledPresets[index].presetId === 'pensao';
        let destination = index + direction;
        while (destination >= 0 && destination < enabledPresets.length &&
            (enabledPresets[destination].presetId === 'pensao') !== isDiscount) {
            destination += direction;
        }
        if (index < 0 || destination < 0 || destination >= enabledPresets.length) return;
        const next = [...enabledPresets];
        const [moved] = next.splice(index, 1);
        next.splice(destination, 0, moved);
        setEnabledPresets(next);
        setReorderAnnouncement(`Card movido para a posição ${destination + 1} de ${next.length}.`);
    };

    const handlePresetDragEnd = () => {
        setDraggingPreset(null);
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
