import type { StateCivilLeaveCashInput, StateCivilLeaveCashKind } from '../../../../types/stateCivilEvents';
import type { StateCivilDiscountId, StateCivilRubric } from '../../../../types/stateCivilPayroll';
import { centsToCurrency, divDecimal, mulDecimal, roundHalfUpToCents, sumClosedCents } from '../decimalPrecision';
import { ALIMONY_ID } from './stateCivilAlimony';
import { calculateStateCivilDiscounts, type StateCivilDiscounts } from './stateCivilDiscounts';
import {
    closeStateCivilEvent, designationParcels, requireStateCivilEventRubric, stateCivilEventBases, stateCivilEventCandidate, stateCivilEventNotice,
    type StateCivilEventContext, type StateCivilEventResult,
} from './stateCivilEvents';
import { closeStateCivilCents } from './stateCivilParcels';
import { composeExtraBase, manualExtraCents } from './stateExtraComposition';
import { requireRule } from './stateRuleVersions';

export const LEAVE_CASH_ID = 'pecunia';
const TARGET = 'Licença-prêmio e férias em dinheiro';

export const LEAVE_CASH_KINDS = [
    { kind: 'licenca_premio', id: 'pecunia_licenca', label: 'Licença-prêmio em dinheiro', suffix: 'licença-prêmio' },
    { kind: 'ferias', id: 'pecunia_ferias', label: 'Férias em dinheiro', suffix: 'férias em dinheiro' },
] as const satisfies readonly { kind: StateCivilLeaveCashKind; id: string; label: string; suffix: string }[];

type LeaveCashItem = typeof LEAVE_CASH_KINDS[number];

/** Dias indenizados à remuneração do mês, com bases próprias. */
function calculateItem(context: StateCivilEventContext, { kind, id, label, suffix }: LeaveCashItem, leave: StateCivilLeaveCashInput, shared: StateCivilRubric, month: () => StateCivilDiscounts): StateCivilEventResult {
    const { rules, input, competence } = context;
    const { others, designation } = designationParcels(context);
    const rule = requireRule(rules.leave_cash.versions, competence, label);
    const optional = rules.leave_cash.optional_rubrics;
    if (!optional) throw new Error(`${label}: composição ainda não cadastrada na configuração.`);
    const { days, serviceNeed, thirdPaid } = leave;
    const manualCents = manualExtraCents(leave, label);
    if (manualCents === undefined) {
        if (days === undefined || !Number.isInteger(days) || days <= 0) throw new Error(`${label}: informe quantos dias serão pagos.`);
        if (kind === 'ferias' && thirdPaid === undefined) throw new Error(`${label}: diga se o terço destas férias já foi pago.`);
    }
    // Isenção depende da resposta: sem ela, o cálculo é recusado.
    if (serviceNeed === undefined) throw new Error(`${label}: diga se os dias não foram gozados por necessidade do serviço.`);

    const composed = composeExtraBase([...others, ...designation].filter(parcel => parcel.nature !== 'indenizatoria')
        .map(parcel => stateCivilEventCandidate(parcel, input, !optional.includes(parcel.id))), leave, label);
    // O terço só entra nas férias, e se ainda não foi pago (Portaria nº 10.809/2026, art. 8º, § 3º).
    const thirdDivisor = kind === 'ferias' && thirdPaid === false ? requireRule(rules.vacation.versions, competence, label).third_divisor : undefined;
    const close = (cents: number) => closeStateCivilCents(rules, LEAVE_CASH_ID, divDecimal(
        mulDecimal(cents, (days ?? 0) * (thirdDivisor ? thirdDivisor + 1 : 1)), rule.month_day_divisor * (thirdDivisor ?? 1) * 100));
    const amounts = { computedCents: close(composed.totalCents), pensionCents: close(composed.pensionCents), medicalCents: close(composed.medicalCents), manualCents };

    const rubric: StateCivilRubric = { ...shared, label, bases: { ...shared.bases, irrf: serviceNeed ? shared.bases.irrf : 'yes' } };
    const bases = stateCivilEventBases(rubric, amounts);
    const closed = closeStateCivilEvent(context, id, {
        rubric, creditLabel: label, source: rule.source, amounts, composition: composed.composition,
        discount: {
            // O que for tributado soma com os rendimentos do mês: o evento paga só a diferença do imposto.
            event: { tax: 'mensal', suffix, ...(bases.irrf > 0 && { month: month() }) },
            bases, input: input.pension ? { ...input, pension: { ...input.pension, complementaryPercent: 0 } } : input,
        },
        ...(manualCents === undefined && { detail: { leaveCash: {
            kind, days: days!, monthlyBase: centsToCurrency(composed.totalCents), monthDays: rule.month_day_divisor, ...(thirdDivisor && { thirdDivisor }),
        } } }),
    });
    const notice = stateCivilEventNotice(id, label);
    const pendingIds = new Set([rules.leave_cash.pending_id, shared.pending?.spprev, shared.pending?.iamspe, serviceNeed ? shared.pending?.irrf : undefined]
        .filter((item): item is string => Boolean(item)));
    return {
        ...closed,
        pendencies: [...closed.pendencies, ...[...pendingIds].map(pending => ({ id: pending, subject: label, affectsNet: true }))],
        notices: [
            ...(bases.iamspe === 0 && input.health?.contributes ? [notice('iamspe', 'A conta não desconta IAMSPE desta verba. Confira o demonstrativo.')] : []),
            ...(serviceNeed ? [] : [notice('imposto', 'O imposto desta verba é a diferença entre o do mês com ela e o do mês. A folha pode juntar os dois em uma linha.')]),
        ],
    };
}

const add = (...values: number[]) => centsToCurrency(sumClosedCents(values.map(value => roundHalfUpToCents(value))));

/** Rendimento, imposto e pensão dedutível do mês, com os da verba já apurada. */
function addToMonth(month: StateCivilDiscounts, { event }: StateCivilEventResult, deductsAlimony: boolean): StateCivilDiscounts {
    const amountOf = (id: StateCivilDiscountId) => event.discounts.find(item => item.id === id)?.amount ?? 0;
    const { bases, discounts, incomeTaxDeductions: deductions } = month;
    return {
        ...month,
        bases: { ...bases, irrf: add(bases.irrf, event.bases.irrf) },
        discounts: discounts.map(item => item.id === 'irrf' ? { ...item, amount: add(item.amount, amountOf('irrf')) } : item),
        incomeTaxDeductions: { ...deductions, pensaoAlimenticia: add(deductions.pensaoAlimenticia ?? 0, deductsAlimony ? amountOf(ALIMONY_ID) : 0) },
    };
}

/** Licença-prêmio e férias pagas em dinheiro, fora da folha do mês. */
export function calculateStateCivilLeaveCash(context: StateCivilEventContext): StateCivilEventResult[] {
    const { params, config, rules, input, competence, parcels, alimony, ceilingCut } = context;
    let month: StateCivilDiscounts | undefined;
    const currentMonth = () => month ??= calculateStateCivilDiscounts(params, config, rules, input, competence, parcels, alimony, ceilingCut);
    return LEAVE_CASH_KINDS.flatMap(item => {
        const leave = input.leaveCash?.[item.kind];
        if (!leave) return [];
        const result = calculateItem(context, item, leave, requireStateCivilEventRubric(rules, LEAVE_CASH_ID, TARGET), currentMonth);
        // A segunda verba tributada soma com o mês e com a primeira.
        if (result.event.bases.irrf > 0) month = addToMonth(currentMonth(), result, alimony?.hasTitle === true);
        return [result];
    });
}
