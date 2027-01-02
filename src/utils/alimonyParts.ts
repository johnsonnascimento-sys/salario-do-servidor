import type { CalculatorState } from '../types';
import { toCurrencyCents } from './calculations';

/** Divide a pensão entre folha mensal, 13º e férias. Valor fixo é todo mensal. */
export function splitAlimonyByPayroll(state: CalculatorState) {
    const cents = (value: number | undefined) => Math.max(0, toCurrencyCents(Number(value) || 0));
    const total = state.pensaoAlimenticiaAtiva ? cents(state.pensao) : 0;
    const percentage = state.pensaoTipo !== 'fixo';
    const decimo = percentage ? Math.min(total, cents(state.pensaoParcela13)) : 0;
    const ferias = percentage ? Math.min(total - decimo, cents(state.pensaoParcelaFerias)) : 0;
    return { mensal: (total - decimo - ferias) / 100, decimo: decimo / 100, ferias: ferias / 100 };
}

/**
 * Parte mensal da pensão na margem consignável. Só a judicial é obrigatória; a voluntária é
 * facultativa. Sem resposta sobre o título, segue como obrigatória.
 */
export function alimonyForConsignableMargin(state: CalculatorState) {
    const { mensal } = splitAlimonyByPayroll(state);
    return state.pensaoTituloJudicial === false
        ? { pensao: 0, pensaoVoluntaria: mensal }
        : { pensao: mensal, pensaoVoluntaria: 0 };
}
