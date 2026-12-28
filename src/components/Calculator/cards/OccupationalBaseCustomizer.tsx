import React from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { OccupationalCompositionItem, OccupationalPayInput } from '../../../types/occupationalPay';
import { BaseCompositionRows, UNTAXED_ENTRY_REASON } from './BaseCompositionRows';

export type OccupationalBaseDraft = Pick<OccupationalPayInput, 'composicaoBase' | 'irPorVerba'>;

interface Props {
    title: string;
    ariaLabel: string;
    items: OccupationalCompositionItem[];
    draft: OccupationalBaseDraft | null;
    /** Lançamento sem IR em Ajustar tributação. */
    untaxed?: boolean;
    onOpen: () => void;
    onChangeDraft: React.Dispatch<React.SetStateAction<OccupationalBaseDraft | null>>;
    onCancel: () => void;
    onApply: () => void;
    styles: { checkboxLabel: string; checkbox?: string };
}

export function OccupationalBaseCustomizerButton({ onOpen }: { onOpen: () => void }) {
    return (
        <div className="flex justify-end border-t border-neutral-200 pt-4 dark:border-neutral-700">
            <button
                type="button"
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-neutral-300 px-4 py-2 text-body font-semibold dark:border-neutral-600"
                onClick={onOpen}
            >
                <SlidersHorizontal size={16} aria-hidden="true" />
                Personalizar cálculo
            </button>
        </div>
    );
}

export function OccupationalBaseCustomizer({
    title,
    ariaLabel,
    items,
    draft,
    untaxed,
    onChangeDraft,
    onCancel,
    onApply,
    styles,
}: Omit<Props, 'onOpen'>) {
    if (!draft) return null;

    return (
        <section className="space-y-4" aria-label={ariaLabel}>
            <h4 className="text-h5 text-neutral-900 dark:text-neutral-100">{title}</h4>
            <div className="space-y-3">
                <p className="mt-3 text-body-xs text-neutral-500 dark:text-neutral-400">
                    Selecione as parcelas que compõem a base de cálculo:
                </p>
                <BaseCompositionRows
                    items={items}
                    composition={draft.composicaoBase}
                    choices={draft.irPorVerba}
                    baseName="de cálculo"
                    untaxedReason={untaxed ? UNTAXED_ENTRY_REASON : undefined}
                    styles={styles}
                    onToggle={(key, checked) => onChangeDraft(current => (current
                        ? { ...current, composicaoBase: { ...current.composicaoBase, [key]: checked } } : current))}
                    onChoicesChange={irPorVerba => onChangeDraft(current => (current ? { ...current, irPorVerba } : current))}
                />
                <p className="mt-3 text-body-xs text-neutral-500 dark:text-neutral-400">
                    Por padrão, apenas o Vencimento Básico é selecionado. A seleção é uma opção da simulação e deve refletir as parcelas admitidas na sua folha.
                </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
                <button
                    type="button"
                    className="min-h-11 rounded-lg border border-neutral-300 px-4 py-2 dark:border-neutral-600"
                    onClick={onCancel}
                >
                    Cancelar
                </button>
                <button
                    type="button"
                    className="min-h-11 rounded-lg bg-neutral-800 px-4 py-2 font-semibold text-white dark:bg-neutral-200 dark:text-neutral-900"
                    onClick={onApply}
                >
                    Aplicar ajustes
                </button>
            </div>
        </section>
    );
}
