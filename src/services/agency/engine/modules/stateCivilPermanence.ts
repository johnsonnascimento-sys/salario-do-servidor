import type { CourtConfig } from '../../../../types';
import type { StateCivilParcel, StateCivilPayrollInput, StateCivilPayrollRules, StateCivilPendency } from '../../../../types/stateCivilPayroll';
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

/**
 * Abono do mês: percentual da contribuição à SPPREV já apurada sobre as outras parcelas. Vem por último
 * porque não entra na própria base. `pensionCutCents` é o abate-teto na base da SPPREV. Sem a resposta da previdência, espera: os descontos recusam o cálculo.
 */
export function calculateStateCivilPermanence(
    input: StateCivilPayrollInput, rules: StateCivilPayrollRules, config: CourtConfig, competence: string, parcels: StateCivilParcel[], pensionCutCents = 0,
): { parcels: StateCivilParcel[]; notices: StateCivilPendency[] } {
    const { permanence, pension } = input;
    if (!permanence) return { parcels: [], notices: [] };
    const problem = stateCivilPermanenceProblem(input, rules, competence);
    if (problem) throw new Error(problem);
    const rgps = resolveRgpsTable(config, competence);
    if (!pension || !rgps) return { parcels: [], notices: [] };

    const rule = requireRule(rules.permanence_allowance.versions, competence, LABEL);
    if (rule.contribution_percent === undefined) throw new Error(`${LABEL}: percentual ainda não cadastrado na configuração.`);
    const percent = permanence.percent ?? rule.contribution_percent;
    if (!Number.isFinite(percent) || percent <= 0 || percent > 100) throw new Error(`${LABEL}: informe um percentual maior que 0 e até 100.`);
    const [contribution] = calculateStateCivilPension({
        rules, input: { ...input, pension: { ...pension, complementaryPercent: 0 } }, competence, rgps, rgpsBaseCents: 0,
        ownBaseCents: stateCivilBaseCents(parcels, 'spprev', pension.includeOptionalParcels === true) - pensionCutCents,
    });
    const contributionCents = roundHalfUpToCents(contribution.amount);
    const informedCents = informedExtraCents(permanence.informedAmount, LABEL);
    const cents = informedCents ?? closeStateCivilCents(rules, PERMANENCE_ID, percentOfCents(contributionCents, percent));
    return {
        parcels: cents === 0 ? [] : [makeStateCivilParcel(rules, PERMANENCE_ID, cents, {
            origin: 'abono',
            ...(informedCents === undefined ? { percent, percentBase: centsToCurrency(contributionCents), source: rule.source } : { source: '' }),
        })],
        notices: cents <= contributionCents ? [] : [{
            id: `${PERMANENCE_ID}_limite`, subjects: [LABEL], affectsNet: true,
            message: 'O valor informado passa da SPPREV do mês, que é o limite do abono. Confira o contracheque.',
        }],
    };
}
