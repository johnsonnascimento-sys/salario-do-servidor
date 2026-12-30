import type { CalculatorState } from '../types';
import { applyCalculatorPatch } from './calculatorState';

export const invalidateOptionAmountsOnBaseChange = (previous: CalculatorState, next: CalculatorState): CalculatorState => {
    const referenceChanged = previous.anoRef !== next.anoRef || previous.mesRef !== next.mesRef;
    const salarySelectionChanged = previous.cargo !== next.cargo || previous.padrao !== next.padrao || previous.periodo !== next.periodo;
    if (!referenceChanged && !salarySelectionChanged) return next;

    return {
        ...next,
        rubricasExtras: next.rubricasExtras.map(rubrica =>
            referenceChanged || (rubrica.vantagemPessoal === 'ATS' && rubrica.atsPercentual !== undefined)
                ? { ...rubrica, pensionOptionAmountConfirmed: false, pensionOptionConfirmedValue: undefined }
                : rubrica)
    };
};

export const applyCalculatorFormPatch = (previous: CalculatorState, patch: Partial<CalculatorState>): CalculatorState =>
    invalidateOptionAmountsOnBaseChange(previous, applyCalculatorPatch(previous, patch));
