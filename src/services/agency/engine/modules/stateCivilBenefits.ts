import type {
    StateCivilBenefitsInput, StateCivilParcel, StateCivilPayrollRules,
} from '../../../../types/stateCivilPayroll';
import { mulDecimal } from '../decimalPrecision';
import { closeStateCivilCents, makeStateCivilParcel } from './stateCivilParcels';
import { requireRule } from './stateRuleVersions';

const count = (value: number | undefined, label: string) => {
    if (value === undefined) return 0;
    if (!Number.isInteger(value) || value < 0) throw new Error(`${label}: informe um número inteiro, a partir de zero.`);
    return value;
};

/** Dias do mês da competência (AAAA-MM). */
const daysInMonth = (competence: string) => {
    const [year, month] = competence.split('-').map(Number);
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
};

/** Motivo para recusar os dias e as quantidades, ou nada. */
export function stateCivilBenefitsProblem(input: StateCivilBenefitsInput | undefined, competence: string): string | undefined {
    if (!input) return undefined;
    try {
        const worked = count(input.workedDays, 'Dias trabalhados');
        const presential = count(input.presentialDays, 'Dias presenciais');
        const limit = daysInMonth(competence);
        if (worked > limit) return `Dias trabalhados: o mês tem ${limit} dias.`;
        if (presential > 0 && input.workedDays === undefined) return 'Informe os dias trabalhados: os presenciais fazem parte deles.';
        if (presential > worked) return 'Os dias presenciais não podem passar dos dias trabalhados.';
        count(input.childcareChildren, 'Creche-escola');
        count(input.disabledChildren, 'Filho com deficiência');
        if (input.healthAge !== undefined && (!Number.isInteger(input.healthAge) || input.healthAge <= 0)) {
            return 'Auxílio-saúde: informe a idade em anos completos.';
        }
        return undefined;
    } catch (error) {
        return error instanceof Error ? error.message : 'Revise os auxílios.';
    }
}

/**
 * Créditos indenizatórios do mês: alimentação, transporte, saúde, creche-escola e filho com deficiência.
 * Entram no bruto e em nenhuma base. Valores e faixas vêm da configuração; zero não gera linha.
 */
export function calculateStateCivilBenefits(
    input: StateCivilBenefitsInput | undefined, rules: StateCivilPayrollRules, competence: string,
): StateCivilParcel[] {
    if (!input) return [];
    const problem = stateCivilBenefitsProblem(input, competence);
    if (problem) throw new Error(problem);
    const parcel = (id: string, value: number, units: number, source: string, detail: Partial<StateCivilParcel> = {}) =>
        makeStateCivilParcel(rules, id, closeStateCivilCents(rules, id, mulDecimal(value, units)), { origin: 'auxilio', source, ...detail });
    const perUnit = (id: string, value: number, units: number, unit: 'dia' | 'filho', source: string) =>
        parcel(id, value, units, source, { units: { count: units, value, unit } });

    const parcels: StateCivilParcel[] = [];
    const { workedDays = 0, presentialDays = 0, healthAge, childcareChildren = 0, disabledChildren = 0 } = input;
    if (workedDays > 0) {
        const rule = requireRule(rules.benefits.food.versions, competence, 'Auxílio-alimentação');
        parcels.push(perUnit('alimentacao', rule.daily_amount, workedDays, 'dia', rule.source));
    }
    if (presentialDays > 0) {
        const rule = requireRule(rules.benefits.transport.versions, competence, 'Auxílio-transporte');
        parcels.push(perUnit('transporte', rule.daily_amount, presentialDays, 'dia', rule.source));
    }
    if (healthAge !== undefined) {
        const rule = requireRule(rules.benefits.health.versions, competence, 'Auxílio-saúde');
        const index = rule.age_bands.findIndex(band => band.max_age === null || healthAge <= band.max_age);
        if (index < 0) throw new Error('Auxílio-saúde: não há faixa cadastrada para esta idade.');
        const previous = rule.age_bands[index - 1]?.max_age;
        parcels.push(parcel('saude', rule.age_bands[index].amount, 1, rule.source, {
            ageBand: { from: typeof previous === 'number' ? previous + 1 : null, to: rule.age_bands[index].max_age },
        }));
    }
    if (childcareChildren > 0 || disabledChildren > 0) {
        const rule = requireRule(rules.benefits.childcare.versions, competence, 'Auxílio creche-escola');
        if (childcareChildren > 0) parcels.push(perUnit('creche', rule.amount, childcareChildren, 'filho', rule.source));
        if (disabledChildren > 0) parcels.push(perUnit('filho_deficiencia', rule.disability_amount, disabledChildren, 'filho', rule.source));
    }
    return parcels;
}
