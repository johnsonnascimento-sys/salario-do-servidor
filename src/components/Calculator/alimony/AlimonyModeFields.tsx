import React, { useId } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import { styles } from '../styles';
import { secondaryButton } from './alimonyStyles';

const amountModes = [
    { value: 'percentual', label: 'Percentual' },
    { value: 'fixo', label: 'Valor fixo' },
] as const;
const percentageShortcuts = [15, 20, 25, 30, 33.33, 50];

export type AlimonyMode = typeof amountModes[number]['value'];

interface Props {
    mode: AlimonyMode;
    percent: number;
    fixedAmount: number;
    onModeChange: (mode: AlimonyMode) => void;
    onPercentChange: (percent: number) => void;
    onFixedAmountChange: (amount: number) => void;
    onCustomize: () => void;
    customizeRef?: React.Ref<HTMLButtonElement>;
}

const positive = (value: string) => Math.max(0, parseFloat(value) || 0);

/** Modalidade, percentual (com atalhos e botão de personalizar) ou valor fixo da pensão alimentícia. */
export const AlimonyModeFields: React.FC<Props> = ({
    mode, percent, fixedAmount, onModeChange, onPercentChange, onFixedAmountChange, onCustomize, customizeRef,
}) => {
    const fieldId = useId();
    return (
        <>
            <fieldset className="min-w-0">
                <legend className={styles.label}>Modalidade da pensão</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                    {amountModes.map(option => (
                        <label
                            key={option.value}
                            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-neutral-200 px-3 py-2 text-body-xs font-medium text-neutral-700 has-[:checked]:border-neutral-500 has-[:checked]:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:has-[:checked]:border-neutral-400 dark:has-[:checked]:bg-neutral-800"
                        >
                            <input
                                type="radio"
                                name={`${fieldId}-modalidade`}
                                value={option.value}
                                checked={mode === option.value}
                                onChange={() => onModeChange(option.value)}
                                className="h-4 w-4 shrink-0 accent-neutral-700 dark:accent-neutral-300"
                            />
                            {option.label}
                        </label>
                    ))}
                </div>
            </fieldset>

            {mode === 'percentual' ? (
                <>
                    <div className="space-y-3">
                        <div>
                            <label htmlFor={`${fieldId}-pensaoPercentual`} className={styles.label}>Percentual da pensão alimentícia (%)</label>
                            <input
                                id={`${fieldId}-pensaoPercentual`}
                                type="number"
                                step="0.01"
                                min="0"
                                max="100"
                                className={`${styles.input} max-w-xs`}
                                value={percent}
                                onChange={event => onPercentChange(positive(event.target.value))}
                                placeholder="30,00"
                            />
                        </div>
                        <div role="group" aria-label="Atalhos de percentual" className="flex flex-wrap gap-2">
                            {percentageShortcuts.map(shortcut => (
                                <button
                                    key={shortcut}
                                    type="button"
                                    aria-pressed={percent === shortcut}
                                    className="min-h-11 rounded-lg border border-neutral-200 px-3 text-body-xs font-semibold text-neutral-700 hover:bg-neutral-50 aria-pressed:border-neutral-500 aria-pressed:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-200 dark:hover:bg-neutral-900 dark:aria-pressed:border-neutral-400 dark:aria-pressed:bg-neutral-800"
                                    onClick={() => onPercentChange(shortcut)}
                                >
                                    {shortcut.toLocaleString('pt-BR')}%
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="flex justify-end border-t border-neutral-200 pt-4 dark:border-neutral-700">
                        <button
                            ref={customizeRef}
                            type="button"
                            className={`${secondaryButton} inline-flex items-center gap-2 text-body font-semibold`}
                            onClick={onCustomize}
                        >
                            <SlidersHorizontal size={16} aria-hidden="true" />
                            Personalizar cálculo
                        </button>
                    </div>
                </>
            ) : (
                <div>
                    <label htmlFor={`${fieldId}-pensaoValorFixo`} className={styles.label}>Valor mensal fixo da pensão alimentícia (R$)</label>
                    <input
                        id={`${fieldId}-pensaoValorFixo`}
                        type="number"
                        step="0.01"
                        min="0"
                        className={`${styles.input} max-w-xs`}
                        value={fixedAmount || ''}
                        onChange={event => onFixedAmountChange(positive(event.target.value))}
                        placeholder="0,00"
                    />
                </div>
            )}
        </>
    );
};
