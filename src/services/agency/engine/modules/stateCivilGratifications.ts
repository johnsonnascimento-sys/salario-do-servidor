import type { StateCivilParcel, StateCivilPayrollInput, StateCivilPayrollRules, StateCivilPosition } from '../../../../types/stateCivilPayroll';
import { resolveMonth } from '../../../config/monthlyRule';
import { centsToCurrency, roundHalfUpToCents } from '../decimalPrecision';
import { closeStateCivilCents, makeStateCivilParcel, percentOfCents } from './stateCivilParcels';
import type { StateCivilPendencySource } from './stateCivilPendencies';
import { requireRule } from './stateRuleVersions';

/** Rubrica da representação, cadastrada em bloco próprio porque o percentual ainda não tem ato confirmado. */
export const REPRESENTATION_ID = 'representacao';

export interface StateCivilGratificationOption {
    id: string;
    label: string;
    percent: number;
    source: string;
}

type Assignment = Pick<StateCivilPayrollInput, 'workplace'>;
/** Cargo e lotação em que a pessoa trabalha. */
type Exercise = Assignment & { position: StateCivilPosition };

/** Gratificações que o cargo em exercício e a lotação admitem na competência. */
export function eligibleStateCivilGratifications(
    rules: StateCivilPayrollRules, position: StateCivilPosition, { workplace }: Assignment, competence: string,
): StateCivilGratificationOption[] {
    const table = resolveMonth(rules.gratifications.versions, competence);
    const representation = resolveMonth(rules.representation.versions, competence);
    const labelOf = (id: string) => rules.rubrics.find(item => item.id === id)?.label ?? id;
    return [
        ...(table?.items ?? [])
            .filter(item => !item.eligible_position_ids || item.eligible_position_ids.includes(position.id))
            .filter(item => !item.workplaces || item.workplaces.includes(workplace))
            .map(({ id, percent }) => ({ id, percent, label: labelOf(id), source: table!.source })),
        ...(representation?.eligible_position_ids.includes(position.id)
            ? [{ id: REPRESENTATION_ID, percent: representation.percent, label: labelOf(REPRESENTATION_ID), source: representation.source }] : []),
    ];
}

/** A tabela do cargo já traz uma parcela em reais, igual à da insalubridade média: somar outra exige confirmação. */
export const hasFixedAmountInTable = (position: StateCivilPosition | undefined, { workplace }: Assignment) =>
    position?.workplaces[workplace]?.fixed_amount !== undefined;

/** Gratificações por designação, insalubridade e décimos informados. */
export function calculateStateCivilGratifications(
    input: StateCivilPayrollInput,
    rules: StateCivilPayrollRules,
    { hasFixedAmount, ...exercise }: Exercise & { hasFixedAmount: boolean },
    referenceCents: number,
    competence: string,
): { parcels: StateCivilParcel[]; pendencies: StateCivilPendencySource[] } {
    const parcels: StateCivilParcel[] = [];
    const pendencies: StateCivilPendencySource[] = [];
    const eligible = eligibleStateCivilGratifications(rules, exercise.position, exercise, competence);

    for (const id of new Set(input.gratifications)) {
        const item = eligible.find(option => option.id === id);
        if (!item) throw new Error(`${exercise.position.label}: a gratificação "${id}" não vale para este cargo, esta lotação ou este mês.`);
        const parcel = makeStateCivilParcel(rules, id, closeStateCivilCents(rules, id, percentOfCents(referenceCents, item.percent)), {
            percent: item.percent, percentBase: centsToCurrency(referenceCents), source: item.source, origin: 'gratificacao',
        });
        parcels.push(parcel);
        pendencies.push({ id: rules.cents_rounding.pending_id, subject: parcel.label, affectsNet: true });
        if (id === REPRESENTATION_ID) pendencies.push({ id: rules.representation.pending_id, subject: parcel.label, affectsNet: true });
    }

    if (input.hazardPay) {
        const { degree, besidesTableParcel } = input.hazardPay;
        const rule = requireRule(rules.hazard_pay.versions, competence, 'Insalubridade');
        const amount: number | undefined = Object.hasOwn(rule.degrees, degree) ? rule.degrees[degree] : undefined;
        if (amount === undefined) throw new Error(`Insalubridade: grau "${degree}" não cadastrado.`);
        if (hasFixedAmount && !besidesTableParcel) {
            throw new Error(`Insalubridade: a tabela do cargo já traz uma parcela em reais. Confirme se o contracheque paga também a insalubridade.`);
        }
        const parcel = makeStateCivilParcel(rules, 'insalubridade', closeStateCivilCents(rules, 'insalubridade', amount), {
            source: rule.source, origin: 'gratificacao',
        });
        parcels.push(parcel);
        pendencies.push({ id: rules.hazard_pay.pending_id, subject: parcel.label, affectsNet: true });
    }

    const incorporated = input.incorporatedAmount ?? 0;
    if (!Number.isFinite(incorporated) || incorporated < 0) throw new Error('Décimos incorporados: informe um valor a partir de zero.');
    if (incorporated > 0) {
        if (input.situation === 'so_comissao') throw new Error('Décimos incorporados valem só para titular de cargo efetivo.');
        parcels.push(makeStateCivilParcel(rules, 'decimos', roundHalfUpToCents(incorporated), { source: '', origin: 'incorporada' }));
    }
    return { parcels, pendencies };
}
