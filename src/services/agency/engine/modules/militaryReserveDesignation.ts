import type { MilitaryActiveCreditMemory } from '../../../../types/militaryActiveCredits';
import type { MilitaryInactiveInputs } from '../../../../types/militaryInactive';
import type { MilitaryPayrollRules, MilitaryVacationMemory } from '../../../../types/militaryPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents } from '../decimalPrecision';
import type { IAgencyCalculationParams } from '../types';
import type { MilitaryExtraPayContext } from './militaryExtraContext';
import { resolveUbvForCompetence } from './militaryFiscalUnits';
import { calculateMilitarySeparateIncomeTax } from './militaryIncomeTax';
import { requireRule } from './militaryRules';

const decimal = (value: number) => value.toFixed(2).replace('.', ',');

/** Só o militar da reserva pode ser designado (Decreto-Lei nº 260/1970, art. 26-A). */
export const acceptsDesignation = (rules: MilitaryPayrollRules, inputs?: Pick<MilitaryInactiveInputs, 'functionalStatus'>) =>
    Boolean(rules.reserve_designation && inputs?.functionalStatus === rules.reserve_designation.status);

/** Diária do quadro na competência; `undefined` enquanto o quadro não é conhecido. */
function resolveDaily(params: IAgencyCalculationParams, rules: MilitaryPayrollRules, competence: string) {
    const settings = rules.reserve_designation;
    if (!settings || !acceptsDesignation(rules, params.militaryInactive)) throw new Error('Reserva designada: disponível só para quem está na reserva.');
    const rule = requireRule(settings.versions, competence, settings.label);
    // Com o valor do holerite, o posto não aparece na tela: a pessoa escolhe o quadro.
    const cargo = params.militaryReserveDesignation?.cargo ?? (params.militaryInactive?.benefitMode === 'informado' ? undefined : params.cargo);
    const group = rule.coefficients.find(item => item.cargo === cargo);
    const ubv = resolveUbvForCompetence(rules, competence);
    return { settings, rule, group, ubv, unitCents: group ? roundHalfUpToCents(mulDecimal(ubv.value, group.coefficient)) : 0 };
}

/** Diárias do militar da reserva designado: UBV × coeficiente do quadro, por dia de 8 horas. */
export function calculateReserveDesignation(
    params: IAgencyCalculationParams, rules: MilitaryPayrollRules, competence: string,
): MilitaryActiveCreditMemory | undefined {
    const input = params.militaryReserveDesignation;
    if (!input) return undefined;
    const { settings: { label }, rule, group, ubv, unitCents } = resolveDaily(params, rules, competence);
    const days = Number(input.days ?? 0);
    if (!Number.isInteger(days) || days < 0 || days > rule.max_monthly_days) {
        throw new Error(`${label}: informe de 0 a ${rule.max_monthly_days} dias. A jornada é de até 40 horas por semana.`);
    }
    const amount = centsToCurrency(unitCents * days);
    return {
        label,
        amount,
        items: [{
            label: `${label}, ${days} ${days === 1 ? 'diária' : 'diárias'}`,
            amount,
            notes: group ? [`${group.label}: ${decimal(group.coefficient)} × UBV (R$ ${decimal(ubv.value)}) = R$ ${decimal(centsToCurrency(unitCents))} por dia de 8 horas.`] : [],
        }],
        pensionBase: 0,
        medicalBase: 0,
        taxBase: amount,
        pending: [
            ...(!group ? [`${label}: escolha se você é oficial ou praça para calcular a diária.`] : []),
            ...(group && days === 0 ? [`${label}: informe os dias trabalhados no mês.`] : []),
            ...(amount > 0 ? [`${label}: a diária entrou no IRRF, porque a isenção da Lei nº 7.713/1988, art. 6º, II, só cobre alimentação e pousada em outro município. Previdência e CBPM não incidem. Falta conferir em contracheque, e o enquadramento no teto também.`] : []),
        ],
        sources: [
            { label, source: rule.source }, { label: 'Lei da designação', source: rule.law_source },
            { label: 'IRRF da diária', source: rule.tax_source }, { label: ubv.label, source: ubv.source },
        ],
    };
}

/** 1/3 de férias da designação sobre o mês de referência de 20 diárias (Decreto nº 69.059/2024, art. 7º, I e § 1º). */
export function calculateDesignationVacation(context: MilitaryExtraPayContext): MilitaryVacationMemory | undefined {
    const { params, rules, current } = context;
    if (!params.militaryReserveDesignation?.vacationThird) return undefined;
    const { settings, rule, group, unitCents } = resolveDaily(params, rules, current.competence);
    if (!group) return undefined;
    const label = `1/3 de férias (${settings.label.toLowerCase()})`;
    const baseCents = unitCents * rule.vacation_days;
    const grossCents = roundHalfUpToCents(divDecimal(divDecimal(baseCents, 100), 3));
    // O imposto segue o terço da ativa: apuração própria, separada do mês.
    const vacationRule = requireRule(rules.vacation?.versions, current.competence, label);
    const tax = calculateMilitarySeparateIncomeTax(params, 'ferias', grossCents, 0, context.dependentsCents,
        { zeroUpToExemptIncome: vacationRule.zero_tax_up_to_exempt_income });
    const base = centsToCurrency(baseCents);
    return {
        label,
        days: rule.vacation_days,
        fullDays: rule.vacation_days,
        referenceCompetence: current.competence,
        base,
        components: [{ label: `${rule.vacation_days} diárias`, amount: base }],
        gross: centsToCurrency(grossCents),
        lines: [
            { label, credit: centsToCurrency(grossCents) },
            ...(tax.taxCents > 0 ? [{ label: 'IRRF das férias', debit: centsToCurrency(tax.taxCents) }] : []),
        ],
        notes: ['Devido depois de 12 meses seguidos de designação. O imposto é calculado à parte. Não entra no 13º.'],
        pending: [
            `${label}: calculado sobre ${rule.vacation_days} diárias, sem previdência e sem CBPM. Falta conferir em contracheque.`,
            ...(context.alimony ? [`${label}: a pensão alimentícia por percentual não foi calculada sobre ele.`] : []),
        ],
        source: rule.source,
        incomeTax: tax.memory,
    };
}
