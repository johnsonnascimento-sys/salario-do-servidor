import type {
    StateCivilDiscount, StateCivilDiscountId, StateCivilHealthInput, StateCivilPayrollRules, StateCivilRates,
} from '../../../../types/stateCivilPayroll';
import { addDecimal, centsToCurrency, dec, decimalToNumber } from '../decimalPrecision';
import { closeStateCivilCents, percentOfCents } from './stateCivilFixedRemuneration';
import { requireRule } from './stateRuleVersions';

/** IAMSPE do titular, dos beneficiários e dos agregados, cada um pela própria idade. */
export function calculateStateCivilHealthContribution(
    rules: StateCivilPayrollRules,
    input: StateCivilHealthInput | undefined,
    competence: string,
    baseCents: number,
): StateCivilDiscount[] {
    if (typeof input?.contributes !== 'boolean') throw new Error('Informe se há desconto do IAMSPE.');
    if (!input.contributes) return [];
    const rule = requireRule(rules.health_contribution.versions, competence, 'IAMSPE');
    const groups: [id: StateCivilDiscountId, label: string, ages: number[], rates: StateCivilRates][] = [
        ['iamspe', 'IAMSPE', [input.age], rule.member],
        ['iamspe_beneficiarios', 'IAMSPE: beneficiários', input.beneficiaryAges ?? [], rule.beneficiary],
        ['iamspe_agregados', 'IAMSPE: agregados', input.aggregateAges ?? [], rule.aggregate],
    ];
    return groups.filter(([, , ages]) => ages.length > 0).map(([id, label, ages, rates]) => {
        if (!ages.every(age => Number.isInteger(age) && age >= 0)) throw new Error(`${label}: informe a idade em anos completos.`);
        const percent = ages.reduce((sum, age) => addDecimal(sum, age >= rule.senior_age ? rates.senior : rates.base), dec(0));
        return {
            id, label, base: centsToCurrency(baseCents), percent: decimalToNumber(percent),
            amount: centsToCurrency(closeStateCivilCents(rules, id, percentOfCents(baseCents, percent))), source: rule.source,
        };
    });
}
