import type { StateCivilBase, StateCivilParcel, StateCivilPayrollRules } from '../../../../types/stateCivilPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents, truncateToCents, type DecimalInput } from '../decimalPrecision';
import { closeStateRubricCents } from './stateRounding';

/** Fecha a rubrica em centavos pelo modo cadastrado em `cents_rounding`. */
export const closeStateCivilCents = (rules: StateCivilPayrollRules, rubric: string, value: DecimalInput) =>
    rules.cents_rounding.default === 'truncate' ? truncateToCents(value) : closeStateRubricCents(rules.cents_rounding.truncate, rubric, value);

/** Percentual da configuração (7,5 = 7,5%) sobre um valor em centavos. */
export const percentOfCents = (cents: number, percent: DecimalInput) => divDecimal(mulDecimal(cents, percent), 10_000);

/** Monta a parcela com o nome, os códigos, a natureza e as bases da configuração. */
export function makeStateCivilParcel(
    rules: StateCivilPayrollRules,
    id: string,
    amountCents: number,
    detail: Omit<StateCivilParcel, 'id' | 'label' | 'code' | 'nature' | 'bases' | 'amount'>,
): StateCivilParcel {
    const rubric = rules.rubrics.find(item => item.id === id);
    if (!rubric) throw new Error(`Parcela "${id}": incidências não cadastradas na configuração.`);
    return {
        id, label: rubric.label, code: rubric.code, nature: rubric.nature, bases: rubric.bases,
        amount: centsToCurrency(amountCents), ...detail,
    };
}

/** Soma das parcelas de uma base. Incidência sem padrão definido é recusada, nunca tratada como zero. */
export function stateCivilBaseCents(parcels: StateCivilParcel[], base: StateCivilBase, includeOptional = false): number {
    return sumClosedCents(parcels.map(parcel => {
        const incidence = parcel.bases[base];
        if (incidence === 'yes' || (incidence === 'option_off' && includeOptional)) return roundHalfUpToCents(parcel.amount);
        if (incidence === 'no' || incidence === 'option_off') return 0;
        throw new Error(`${parcel.label}: incidência sem regra definida para a folha do mês.`);
    }));
}
