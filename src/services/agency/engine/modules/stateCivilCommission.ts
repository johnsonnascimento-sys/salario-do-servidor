import type { CourtConfig } from '../../../../types';
import type {
    StateCivilCommissionInput, StateCivilPayrollInput, StateCivilPayrollRules, StateCivilPendency, StateCivilPosition, StateCivilPositions,
} from '../../../../types/stateCivilPayroll';
import { centsToCurrency } from '../decimalPrecision';
import { calculateStateCivilFixedRemuneration, type StateCivilFixedRemuneration } from './stateCivilFixedRemuneration';
import { makeStateCivilParcel } from './stateCivilParcels';

export const COMMISSION_DIFFERENCE_ID = 'diferenca_comissao';

type Assignment = Pick<StateCivilPayrollInput, 'situation' | 'positionId' | 'workplace'> & { commission?: StateCivilCommissionInput };

/** Cargo e lotação em exercício: os da comissão, para o efetivo nomeado. */
export const stateCivilExercise = ({ situation, positionId, workplace, commission }: Assignment) =>
    situation === 'efetivo_em_comissao' && commission ? { positionId: commission.positionId, workplace: commission.workplace } : { positionId, workplace };

/** Lotação da tabela do cargo efetivo: a parte própria do nomeado é sempre a da lotação geral. */
export const stateCivilOwnWorkplace = ({ situation, workplace, commission }: Assignment) =>
    situation === 'efetivo_em_comissao' && !commission?.keepsOwnPay ? 'geral' : workplace;

export interface StateCivilTableRemuneration extends StateCivilFixedRemuneration {
    /** Cargo em comissão do servidor efetivo. */
    commission?: { position: StateCivilPosition; initialStep: string };
    /** Avisos do caso, que não dependem de regra pendente. */
    notices: StateCivilPendency[];
}

/**
 * Parcelas da tabela em qualquer situação. O efetivo em comissão mantém as rubricas do cargo efetivo, na lotação
 * geral, e recebe em rubrica própria o que falta para o total da classe. Com a opção do art. 6º da
 * LC 1.111/2010, fica só o cargo efetivo.
 */
export function calculateStateCivilTableRemuneration(
    input: StateCivilPayrollInput, rules: StateCivilPayrollRules, positions: StateCivilPositions, config: CourtConfig, competence: string,
): StateCivilTableRemuneration {
    const { commission } = input;
    if (input.situation !== 'efetivo_em_comissao') {
        if (commission) throw new Error('Cargo em comissão: a situação informada não admite dois cargos.');
        return { ...calculateStateCivilFixedRemuneration(input, rules, positions, config, competence), notices: [] };
    }
    if (!commission) throw new Error('Informe o cargo em comissão, a lotação e o nível.');
    const tableOf = (target: Pick<StateCivilPayrollInput, 'situation' | 'positionId' | 'workplace' | 'step'>) =>
        calculateStateCivilFixedRemuneration({ ...target }, rules, positions, config, competence);
    const own = tableOf({ situation: 'efetivo', positionId: input.positionId, step: input.step, workplace: stateCivilOwnWorkplace(input) });
    const total = tableOf({ situation: 'so_comissao', positionId: commission.positionId, workplace: commission.workplace, step: commission.step });
    const base = { ...own, commission: { position: total.position, initialStep: total.initialStep } };
    const notice = (id: string, message: string): StateCivilPendency => ({ id, message, subjects: [], affectsNet: true });

    if (commission.keepsOwnPay) {
        return { ...base, notices: [notice('opcao_cargo_efetivo',
            'Com a opção pelo cargo efetivo, a conta paga só esse cargo. Confira se o contracheque traz outra parcela do cargo em comissão.')] };
    }
    const differenceCents = total.grossCents - own.grossCents;
    if (differenceCents <= 0) {
        return { ...base, notices: [notice('comissao_sem_diferenca',
            'A tabela do cargo em comissão não passa da do cargo efetivo. A conta mantém o cargo efetivo, sem diferença.')] };
    }
    const difference = makeStateCivilParcel(rules, COMMISSION_DIFFERENCE_ID, differenceCents, {
        source: total.parcels[0].source, difference: { total: centsToCurrency(total.grossCents), own: centsToCurrency(own.grossCents) },
    });
    return { ...base, parcels: [...own.parcels, difference], grossCents: total.grossCents, notices: [] };
}
