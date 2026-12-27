import type { StateCivilDifferenceTotals, StateCivilParcel, StateCivilPayrollInput, StateCivilPendency } from '../../../../types/stateCivilPayroll';
import { centsToCurrency, roundHalfUpToCents } from '../decimalPrecision';
import type { StateCivilFixedRemuneration } from './stateCivilFixedRemuneration';

/** O que a pessoa já recebe antes da diferença, em centavos. */
export interface StateCivilHeldPay {
    /** Salário base do cargo em exercício, com os décimos já incorporados dele. */
    salaryCents: number;
    /** Gratificação Judiciária, parcela fixa e demais parcelas da tabela. */
    otherCents: number;
}

/** Décimos informados, em centavos: o total e a parte que é de salário base. */
export function stateCivilIncorporatedCents(
    { incorporatedAmount = 0, incorporatedJudicialAmount = 0 }: Pick<StateCivilPayrollInput, 'incorporatedAmount' | 'incorporatedJudicialAmount'>,
): { totalCents: number; salaryCents: number } {
    for (const value of [incorporatedAmount, incorporatedJudicialAmount]) {
        if (!Number.isFinite(value) || value < 0) throw new Error('Décimos incorporados: informe um valor a partir de zero.');
    }
    if (incorporatedJudicialAmount > incorporatedAmount) {
        throw new Error('Décimos incorporados: a parte da Gratificação Judiciária não pode passar do valor mensal.');
    }
    const totalCents = roundHalfUpToCents(incorporatedAmount);
    return { totalCents, salaryCents: totalCents - roundHalfUpToCents(incorporatedJudicialAmount) };
}

const GJ_ID = 'gj';
const RETEJ_ID = 'retej';

/** O que a pessoa recebe no cargo efetivo e o cargo exercido não tem, ou tem menor: nenhum ato lido diz como a folha paga. */
export function stateCivilDifferenceNotices(
    target: StateCivilParcel[], own: StateCivilParcel[], prefix: string, subjects: string[],
): StateCivilPendency[] {
    const amountOf = (parcels: StateCivilParcel[], id: string) => parcels.find(parcel => parcel.id === id)?.amount ?? 0;
    const notice = (id: string, message: string): StateCivilPendency => ({ id: `${prefix}_${id}`, message, subjects, affectsNet: true });
    return [
        ...(amountOf(target, GJ_ID) < amountOf(own, GJ_ID) ? [notice('gj_menor',
            'A Gratificação Judiciária do cargo exercido é menor que a do seu cargo. A conta compara o total dos dois cargos, e não cada parcela. Confira o contracheque.')] : []),
        ...(amountOf(own, RETEJ_ID) > amountOf(target, RETEJ_ID) ? [notice('retej',
            'A conta mantém a RETEJ do seu cargo e a desconta da diferença. Nenhuma norma lida diz se ela continua inteira. Confira o contracheque.')] : []),
    ];
}

/**
 * Diferença entre a tabela do cargo exercido e o que a pessoa já recebe. O salário base é comparado à parte: se o
 * dela, com os décimos, for maior, ela fica com ele e nada é descontado das outras parcelas (LC 1.111/2010, art. 6º,
 * e tutorial do contracheque da SGP, opção de vencimentos). Nas demais, vale a soma, com piso zero no total.
 */
export function stateCivilDifference(
    target: Pick<StateCivilFixedRemuneration, 'grossCents' | 'salaryCents'>, held: StateCivilHeldPay, incorporatedCents: number,
): { differenceCents: number; pay: StateCivilHeldPay; totals: StateCivilDifferenceTotals } {
    const excessCents = Math.max(0, held.salaryCents - target.salaryCents);
    const ownCents = held.salaryCents + held.otherCents - incorporatedCents;
    const differenceCents = Math.max(0, target.grossCents - ownCents - incorporatedCents + excessCents);
    const pay = differenceCents === 0 ? held
        : { salaryCents: Math.max(held.salaryCents, target.salaryCents), otherCents: target.grossCents - target.salaryCents };
    return {
        differenceCents, pay,
        totals: {
            total: centsToCurrency(target.grossCents), own: centsToCurrency(ownCents),
            ...(incorporatedCents > 0 && { incorporated: centsToCurrency(incorporatedCents) }),
            ...(excessCents > 0 && { salaryExcess: centsToCurrency(excessCents) }),
        },
    };
}
