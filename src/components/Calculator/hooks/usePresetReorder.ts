import { Dispatch, DragEvent, SetStateAction, useEffect, useState } from 'react';
import { PresetInstance } from '../dynamicPayrollForm.helpers';

interface UsePresetReorderParams {
    enabledPresets: PresetInstance[];
    setEnabledPresets: Dispatch<SetStateAction<PresetInstance[]>>;
}

export const usePresetReorder = ({
    enabledPresets,
    setEnabledPresets
}: UsePresetReorderParams) => {
    const [reorderMode, setReorderMode] = useState(false);
    const [draggingPreset, setDraggingPreset] = useState<string | null>(null);
    const [reorderAnnouncement, setReorderAnnouncement] = useState('');

    useEffect(() => {
        if (enabledPresets.length < 2 && reorderMode) {
            setReorderMode(false);
            setDraggingPreset(null);
        }
    }, [enabledPresets.length, reorderMode]);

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
        reorderMode,
        setReorderMode,
        draggingPreset,
        reorderAnnouncement,
        handlePresetDragStart,
        handlePresetDragOver,
        handlePresetDrop,
        handlePresetDragEnd,
        movePreset
    };
};
