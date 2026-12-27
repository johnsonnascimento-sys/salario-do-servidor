import type { StateCivilDifferenceTotals, StateCivilPayrollInput } from '../../../../types/stateCivilPayroll';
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
