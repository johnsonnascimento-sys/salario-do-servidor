import type { CalculatorState } from '../types';

const specificCredits = [
    { key: 'gaacta', label: 'GAACTA' },
    { key: 'licencaAcervo', label: 'Licença compensatória por cumulação de acervo' },
    { key: 'licencaBage', label: 'Licença compensatória por lotação e residência em Bagé' },
] as const;

export type SpecificCreditKey = typeof specificCredits[number]['key'];
export type SpecificCreditAmounts = Partial<Record<SpecificCreditKey, number>>;

export function specificCreditParts(amounts: SpecificCreditAmounts = {}) {
    return specificCredits.map(({ key, label }) => ({
        key, label, valor: amounts[key] ?? 0,
    }));
}

export function specificCreditAmountsFromState(state: CalculatorState): SpecificCreditAmounts {
    return {
        gaacta: state.gaactaAtivo ? state.gaactaValor : 0,
        licencaAcervo: state.licencaDias > 0 ? state.licencaValor : 0,
        licencaBage: (state.licencaBage?.dias ?? 0) > 0 ? state.licencaBageValor : 0,
    };
}

export const specificCreditReferenceId = (key: SpecificCreditKey) => `specific-credit:${key}`;

export function hasSpecificCreditSelection(selection?: Record<string, boolean>) {
    return specificCredits.some(({ key }) => selection?.[key] === true);
}

export function selectedSpecificCreditParts(amounts: SpecificCreditAmounts, selection?: Record<string, boolean>) {
    return specificCreditParts(amounts).filter(part =>
        part.valor > 0 && selection?.[specificCreditReferenceId(part.key)] === true);
}
