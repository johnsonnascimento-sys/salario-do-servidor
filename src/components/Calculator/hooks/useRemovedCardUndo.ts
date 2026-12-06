import { useEffect, useRef, useState } from 'react';
import { CalculatorState } from '../../../types';
import {
    MULTI_INSTANCE_PRESETS,
    PREDEFINED_OPTIONS,
    PRESET_CATALOG,
    PredefinedRubricId,
    PresetInstance
} from '../dynamicPayrollForm.helpers';

export interface RemovedCardState {
    name: string;
    cardId: string;
    presetId?: PredefinedRubricId;
    restore: (current: CalculatorState, instances: PresetInstance[]) => void;
}

interface UseRemovedCardUndoParams {
    currentInputs: CalculatorState;
    enabledPresets: PresetInstance[];
    updateMany: (patch: Partial<CalculatorState>) => void;
    removeRubrica: (id: string) => void;
    removePreset: (instance: PresetInstance) => ((current: CalculatorState, currentInstances: PresetInstance[]) => void) | undefined;
}

export const useRemovedCardUndo = ({
    currentInputs,
    enabledPresets,
    updateMany,
    removeRubrica,
    removePreset
}: UseRemovedCardUndoParams) => {
    const [removedCard, setRemovedCard] = useState<RemovedCardState | null>(null);
    const undoButton = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (removedCard) undoButton.current?.focus({ preventScroll: true });
    }, [removedCard]);

    const periodRevision = useRef(0);
    useEffect(() => {
        periodRevision.current += 1;
    }, [currentInputs.anoRef, currentInputs.mesRef]);

    const removeManualCard = (id: string) => {
        const index = currentInputs.rubricasExtras.findIndex(rubrica => rubrica.id === id);
        if (index < 0) return;
        const rubrica = currentInputs.rubricasExtras[index];
        const revisionOnRemoval = periodRevision.current;
        const linkedEntries = (inputs: CalculatorState) => inputs.pensionRetroEntries?.filter(entry =>
            entry.vinculos?.some(link => link.rubricaId === id)) ?? [];
        const originalLinks = linkedEntries(currentInputs);
        removeRubrica(id);
        setRemovedCard({
            name: rubrica.descricao.trim() || (rubrica.tipo === 'C' ? 'Crédito avulso' : 'Desconto avulso'),
            cardId: `manual-rubrica-${id}`,
            restore: current => {
                const rows = current.rubricasExtras;
                if (rows.some(row => row.id === id)) return;
                const links = linkedEntries(current);
                const confirmationStale = periodRevision.current !== revisionOnRemoval ||
                    links.length !== originalLinks.length || links.some((entry, i) => entry !== originalLinks[i]);
                const restored = rubrica.pensionOptionAmountConfirmed && confirmationStale
                    ? { ...rubrica, pensionOptionAmountConfirmed: false } : rubrica;
                updateMany({ rubricasExtras: [...rows.slice(0, index), restored, ...rows.slice(index)] });
            }
        });
    };

    const removePresetCard = (instance: PresetInstance) => {
        const restore = removePreset(instance);
        if (!restore) return;
        const name = PRESET_CATALOG.find(item => item.id === instance.presetId)?.label
            ?? PREDEFINED_OPTIONS.find(item => item.id === instance.presetId)?.label
            ?? 'Rubrica';
        setRemovedCard({ name, cardId: `preset-card-${instance.key}`, presetId: instance.presetId, restore });
    };

    const undoRemoval = () => {
        if (!removedCard) return;
        removedCard.restore(currentInputs, enabledPresets);
        setRemovedCard(null);
        requestAnimationFrame(() => {
            const card = document.getElementById(removedCard.cardId);
            if (card?.getClientRects().length) card.focus();
        });
    };

    const dismissRemovedCard = () => setRemovedCard(null);

    const clearRemovedCardIfPreset = (presetId: PredefinedRubricId) => {
        if (removedCard?.presetId === presetId && !MULTI_INSTANCE_PRESETS.has(presetId)) {
            setRemovedCard(null);
        }
    };

    return {
        removedCard,
        undoButton,
        removeManualCard,
        removePresetCard,
        undoRemoval,
        dismissRemovedCard,
        clearRemovedCardIfPreset
    };
};
