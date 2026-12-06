import React from 'react';
import { X } from 'lucide-react';
import type { RemovedCardState } from './hooks/useRemovedCardUndo';

interface RemovedCardToastProps {
    removedCard: RemovedCardState | null;
    undoButtonRef: React.RefObject<HTMLButtonElement>;
    onUndo: () => void;
    onDismiss: () => void;
}

export const RemovedCardToast: React.FC<RemovedCardToastProps> = ({
    removedCard,
    undoButtonRef,
    onUndo,
    onDismiss
}) => {
    if (!removedCard) return null;

    return (
        <div className="fixed inset-x-4 bottom-[calc(var(--calculator-bar-height,100px)_+_4.5rem)] z-40 mx-auto flex max-w-md items-center gap-2 rounded-xl border border-neutral-200 bg-white p-2 pl-3 shadow-xl min-[960px]:bottom-[calc(var(--calculator-bar-height,100px)_+_1rem)] dark:border-neutral-700 dark:bg-neutral-900">
            <p role="status" className="min-w-0 flex-1 truncate text-body-sm">Removido: {removedCard.name}</p>
            <button
                ref={undoButtonRef}
                type="button"
                onClick={onUndo}
                className="min-h-11 shrink-0 rounded-lg px-2 font-semibold text-secondary-800 hover:bg-secondary-50 focus-visible:outline focus-visible:outline-2 dark:text-secondary-300 dark:hover:bg-secondary-950"
            >
                Desfazer
            </button>
            <button
                type="button"
                aria-label="Fechar aviso de remoção"
                onClick={onDismiss}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-lg text-neutral-600 hover:bg-neutral-100 focus-visible:outline focus-visible:outline-2 dark:text-neutral-300 dark:hover:bg-neutral-700"
            >
                <X size={18} aria-hidden="true" />
            </button>
        </div>
    );
};
