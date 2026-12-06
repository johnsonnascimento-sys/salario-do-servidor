import { Dispatch, SetStateAction, useEffect, useRef } from 'react';
import { CalculatorState, OvertimeEntry, SubstitutionEntry } from '../../../types';
import type { OccupationalPayEntry } from '../../../types/occupationalPay';
import { PresetInstance, createUniqueId } from '../dynamicPayrollForm.helpers';
import {
    areOvertimeEntriesEqual,
    areSubstitutionEntriesEqual,
    createOvertimeEntry,
    createSubstitutionEntry,
    getOccupationalEntries
} from './dynamicPresetHelpers';

interface UsePresetEntrySyncParams {
    state: CalculatorState;
    enabledPresets: PresetInstance[];
    setEnabledPresets: Dispatch<SetStateAction<PresetInstance[]>>;
    update: (field: keyof CalculatorState, value: any) => void;
}

export const usePresetEntrySync = ({
    state,
    enabledPresets,
    setEnabledPresets,
    update
}: UsePresetEntrySyncParams) => {
    const overtimeLegacyMigratedRef = useRef(false);
    const substitutionLegacyMigratedRef = useRef(false);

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

        if (!areOvertimeEntriesEqual(nextEntries, existingEntries)) {
            update('overtimeEntries', nextEntries);
        }
    }, [enabledPresets, hasLegacyOvertime, setEnabledPresets, state.heExcluirIR, state.heIsEA, state.heQtd100, state.heQtd50, state.overtimeEntries, update]);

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

        if (!areSubstitutionEntriesEqual(nextEntries, existingEntries)) {
            update('substitutionEntries', nextEntries);
        }
    }, [enabledPresets, hasLegacySubstitution, setEnabledPresets, state.substDias, state.substIsEA, state.substPssIsEA, state.substitutionEntries, update]);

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
};
