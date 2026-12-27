import type { StateCivilVacationInput } from '../../../../types/stateCivilEvents';
import type { StateCivilPayrollRules, StateCivilRubric, StateCivilVersion } from '../../../../types/stateCivilPayroll';
import { centsToCurrency, divDecimal, mulDecimal } from '../decimalPrecision';
import {
    closeStateCivilEvent, missingTableMessage, referenceParcels, requireStateCivilEventRubric, resolveReference, stateCivilEventBases,
    stateCivilEventCandidate, stateCivilEventIncidence, stateCivilEventNotice, stateCivilEventPendencies, type StateCivilEventContext, type StateCivilEventResult,
} from './stateCivilEvents';
import { closeStateCivilCents, stateCivilBaseCents } from './stateCivilParcels';
import { SUBSTITUTION_ID } from './stateCivilSubstitution';
import { composeExtraBase, manualExtraCents } from './stateExtraComposition';
import { requireRule } from './stateRuleVersions';
import { parseUtcDate } from './stateServiceTime';

export const VACATION_ID = 'terco_ferias';
const TARGET = 'Terço de férias';

type VacationRule = StateCivilVersion<Required<StateCivilPayrollRules['vacation']['versions'][number]>>;

function requireVacationRule(rules: StateCivilPayrollRules, competence: string): VacationRule {
    const rule = requireRule(rules.vacation.versions, competence, TARGET);
    const { month_day_divisor, entitlement_days, reduced_entitlement_days } = rule;
    if (!month_day_divisor || !entitlement_days || !reduced_entitlement_days) throw new Error(`${TARGET}: dias de férias ainda não cadastrados na configuração.`);
    return { ...rule, month_day_divisor, entitlement_days, reduced_entitlement_days };
}

const isDays = (value: number | undefined): value is number => Number.isInteger(value) && value! > 0;

/** Dias pagos nesta folha, pelo fracionamento da Portaria nº 10.809/2026 (arts. 4º, 5º e 9º). */
function resolveDays(vacation: StateCivilVacationInput, rule: VacationRule): { entitledDays: number; paidDays: number; period: number } {
    const { entitledDays, period, days, previousDays } = vacation;
    if (entitledDays === undefined) throw new Error(`${TARGET}: informe a quantos dias de férias você tem direito no exercício.`);
    if (![rule.entitlement_days, rule.reduced_entitlement_days].includes(entitledDays)) {
        throw new Error(`${TARGET}: os dias de direito são ${rule.entitlement_days} ou ${rule.reduced_entitlement_days}.`);
    }
    // O terço inteiro sai de uma vez, no primeiro período: não depende de como as férias foram divididas.
    if (vacation.option === 'integral') return { entitledDays, paidDays: entitledDays, period: 1 };

    if (period === undefined) throw new Error(`${TARGET}: informe qual é este período de férias.`);
    if (!Number.isInteger(period) || period < 1 || period > rule.max_periods) throw new Error(`${TARGET}: as férias têm no máximo ${rule.max_periods} períodos.`);
    if (!isDays(days)) throw new Error(`${TARGET}: informe os dias deste período.`);
    if (period > 1 && !isDays(previousDays)) throw new Error(`${TARGET}: informe os dias já gozados nos períodos anteriores.`);
    const taken = period > 1 ? previousDays! : 0;
    if (taken < (period - 1) * rule.min_period_days) throw new Error(`${TARGET}: cada período anterior tem ao menos ${rule.min_period_days} dias. Confira os dias já gozados.`);
    if (taken + days > entitledDays) throw new Error(`${TARGET}: os períodos somam ${taken + days} dias, mais que os ${entitledDays} de direito.`);
    // Só o saldo final de um fracionamento pode ter menos dias que o mínimo.
    if (days < rule.min_period_days && !(period > 1 && taken + days === entitledDays)) {
        throw new Error(`${TARGET}: cada período tem ao menos ${rule.min_period_days} dias. Menos que isso, só o saldo que completa as férias.`);
    }
    return { entitledDays, paidDays: days, period };
}

/** Terço de férias, fora da folha do mês, com bases e Imposto de Renda próprios. */
export function calculateStateCivilVacation(context: StateCivilEventContext): StateCivilEventResult | undefined {
    const { rules, input, competence, parcels: monthParcels } = context;
    const { vacation } = input;
    if (!vacation) return undefined;
    const rubric = requireStateCivilEventRubric(rules, VACATION_ID, TARGET);
    const rule = requireVacationRule(rules, competence);
    const { entitledDays, paidDays, period } = resolveDays(vacation, rule);
    if (vacation.startDate) parseUtcDate(vacation.startDate, 'o início das férias');
    const { reference, missing } = resolveReference(context, vacation.startDate?.slice(0, 7) ?? competence);

    // A substituição só segue nas férias depois de um ano: fica disponível, com o valor deste mês, mas desmarcada.
    const parcels = [...referenceParcels(context, reference), ...monthParcels.filter(parcel => parcel.id === SUBSTITUTION_ID)];
    const composed = composeExtraBase(parcels.flatMap(parcel => {
        const incidence = stateCivilEventIncidence(parcel, 'vacation', TARGET);
        return incidence === 'no' ? [] : [stateCivilEventCandidate(parcel, input, incidence === 'yes')];
    }), vacation, TARGET);
    const third = (cents: number) => closeStateCivilCents(rules, VACATION_ID,
        divDecimal(mulDecimal(cents, paidDays), rule.month_day_divisor * rule.third_divisor * 100));
    const amounts = {
        computedCents: third(composed.totalCents), pensionCents: third(composed.pensionCents), medicalCents: third(composed.medicalCents),
        manualCents: manualExtraCents(vacation, TARGET),
    };

    const onlyCommission = input.situation === 'so_comissao';
    const withPension = !onlyCommission && (vacation.pension ?? rubric.bases.spprev === 'yes');
    const optional = input.pension?.includeOptionalParcels === true;
    const closed = closeStateCivilEvent(context, VACATION_ID, {
        rubric, creditLabel: rubric.label, source: rule.source, amounts, composition: composed.composition,
        discount: {
            event: { tax: 'ferias', suffix: 'férias', monthBaseCents: {
                spprev: stateCivilBaseCents(monthParcels, 'spprev', optional), iamspe: 0, irrf: stateCivilBaseCents(monthParcels, 'irrf'),
            } },
            bases: stateCivilEventBases({ ...rubric, bases: { ...rubric.bases, spprev: withPension ? 'yes' : 'no' } }, amounts),
            // A SP-PREVCOM incide sobre vencimento e vantagens permanentes (Lei nº 14.653/2011, art. 29, § 2º): o terço fica fora.
            input: input.pension ? { ...input, pension: { ...input.pension, complementaryPercent: 0 } } : input,
        },
        detail: { vacation: {
            option: vacation.option, referenceCompetence: reference, monthlyBase: centsToCurrency(composed.totalCents),
            entitledDays, paidDays, period, monthDays: rule.month_day_divisor, thirdDivisor: rule.third_divisor,
        } },
    });
    // Trocado o padrão da previdência, o aviso dele deixa de valer. Quem está só em comissão não tem SPPREV.
    const keepsDefault = !onlyCommission && withPension === (rubric.bases.spprev === 'yes');
    const notice = stateCivilEventNotice(VACATION_ID, rubric.label);
    return {
        ...closed,
        pendencies: [...closed.pendencies, ...stateCivilEventPendencies(
            context, keepsDefault ? rubric : { ...rubric, pending: { ...rubric.pending, spprev: undefined } }, 'vacation', vacation, composed.composition,
            ['spprev', ...(input.health?.contributes ? ['iamspe' as const] : []), 'irrf'])],
        notices: [
            ...(missing ? [notice('tabela', missingTableMessage(missing, reference))] : []),
            ...(onlyCommission || withPension ? [notice('contribuicao',
                `${onlyCommission ? 'O INSS' : 'A SPPREV'} do terço é a diferença entre a contribuição com ele e a do mês. A folha pode juntar os dois em uma linha.`)] : []),
        ],
    };
}
