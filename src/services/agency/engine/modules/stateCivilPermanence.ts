import type { CourtConfig } from '../../../../types';
import type { StateCivilParcel, StateCivilPayrollInput, StateCivilPayrollRules, StateCivilPendency, StateCivilPosition } from '../../../../types/stateCivilPayroll';
import { centsToCurrency, roundHalfUpToCents } from '../decimalPrecision';
import { closeStateCivilCents, makeStateCivilParcel, percentOfCents, stateCivilBaseCents } from './stateCivilParcels';
import { calculateStateCivilPension, resolveRgpsTable } from './stateCivilPension';
import { informedExtraCents } from './stateExtraComposition';
import { requireRule } from './stateRuleVersions';

export const PERMANENCE_ID = 'abono_permanencia';
const LABEL = 'Abono de permanência';

/** O cargo efetivo está na lista dos que não recebem abono pela regra de aposentadoria atual. */
export const isPermanenceRestricted = (rules: StateCivilPayrollRules, positionId: string, competence: string) =>
    requireRule(rules.permanence_allowance.versions, competence, LABEL).restricted_position_ids.includes(positionId);

/** Motivo para recusar o abono, ou nada. Não decide o direito: só o que a portaria do ano veda. */
export function stateCivilPermanenceProblem(
    { situation, positionId, permanence }: Pick<StateCivilPayrollInput, 'situation' | 'positionId' | 'permanence'>, rules: StateCivilPayrollRules, competence: string,
): string | undefined {
    if (!permanence) return undefined;
    if (situation === 'so_comissao') return `${LABEL}: só para titular de cargo efetivo.`;
    if (isPermanenceRestricted(rules, positionId, competence) && permanence.earlierRetirementRule !== true) {
        return `${LABEL}: vedado para este cargo a quem se aposenta pelas regras atuais. Confirme se o seu direito vem de regra anterior.`;
    }
    return undefined;
}

/** SPPREV sobre uma base e o abono que ela gera, em centavos. Ausente sem a resposta da previdência. */
export function stateCivilPermanenceOn(
    input: StateCivilPayrollInput, rules: StateCivilPayrollRules, config: CourtConfig, competence: string, ownBaseCents: number,
): { contributionCents: number; percent: number; cents: number; source: string } | undefined {
    const { permanence, pension } = input;
    const rgps = resolveRgpsTable(config, competence);
    if (!permanence || !pension || !rgps) return undefined;
    const rule = requireRule(rules.permanence_allowance.versions, competence, LABEL);
    if (rule.contribution_percent === undefined) throw new Error(`${LABEL}: percentual ainda não cadastrado na configuração.`);
    const percent = permanence.percent ?? rule.contribution_percent;
    if (!Number.isFinite(percent) || percent <= 0 || percent > 100) throw new Error(`${LABEL}: informe um percentual maior que 0 e até 100.`);
    const [contribution] = calculateStateCivilPension({
        rules, input: { ...input, pension: { ...pension, complementaryPercent: 0 } }, competence, rgps, rgpsBaseCents: 0, ownBaseCents,
    });
    const contributionCents = roundHalfUpToCents(contribution.amount);
    return { contributionCents, percent, cents: closeStateCivilCents(rules, PERMANENCE_ID, percentOfCents(contributionCents, percent)), source: rule.source };
}

/** O abono em cargo que se extingue na vacância: a lei nega, e a portaria do ano não cita o cargo. */
function extinctionNotice(position: StateCivilPosition, rules: StateCivilPayrollRules, competence: string): StateCivilPendency[] {
    if (!position.extinction_source || isPermanenceRestricted(rules, position.id, competence)) return [];
    return [{
        id: `${PERMANENCE_ID}_extincao`, subjects: [LABEL], affectsNet: true,
        message: 'Este cargo está em extinção. A lei nega o abono nesse caso, mas a regra é discutida na Justiça, e a portaria do Tribunal não cita o cargo. Confira o contracheque.',
    }];
}

/**
 * Abono do mês: percentual da contribuição à SPPREV já apurada sobre as outras parcelas. Vem por último
 * porque não entra na própria base. `pensionCutCents` é o abate-teto na base da SPPREV. Sem a resposta da previdência, espera: os descontos recusam o cálculo.
 */
export function calculateStateCivilPermanence(
    input: StateCivilPayrollInput, rules: StateCivilPayrollRules, config: CourtConfig, competence: string, parcels: StateCivilParcel[], position: StateCivilPosition,
    pensionCutCents = 0,
): { parcels: StateCivilParcel[]; notices: StateCivilPendency[] } {
    const { permanence, pension } = input;
    if (!permanence) return { parcels: [], notices: [] };
    const problem = stateCivilPermanenceProblem(input, rules, competence);
    if (problem) throw new Error(problem);
    const due = stateCivilPermanenceOn(input, rules, config, competence,
        stateCivilBaseCents(parcels, 'spprev', pension?.includeOptionalParcels === true) - pensionCutCents);
    if (!due) return { parcels: [], notices: [] };

    const { contributionCents, percent, source } = due;
    const informedCents = informedExtraCents(permanence.informedAmount, LABEL);
    const cents = informedCents ?? due.cents;
    return {
        parcels: cents === 0 ? [] : [makeStateCivilParcel(rules, PERMANENCE_ID, cents, {
            origin: 'abono',
            ...(informedCents === undefined ? { percent, percentBase: centsToCurrency(contributionCents), source } : { source: '' }),
        })],
        notices: [
            ...(cents > 0 ? extinctionNotice(position, rules, competence) : []),
            ...(cents <= contributionCents ? [] : [{
                id: `${PERMANENCE_ID}_limite`, subjects: [LABEL], affectsNet: true,
                message: 'O valor informado passa da SPPREV do mês, que é o limite do abono. Confira o contracheque.',
            }]),
        ],
    };
}
