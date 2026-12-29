import type { CalculatorState } from '../types';
import type { SpecificGratificationType } from '../types/calculatorState';

/** Periculosidade lançada no card ou como rubrica manual de crédito. */
export const hasDangerPay = (state: Pick<CalculatorState, 'occupationalPayEntries' | 'rubricasExtras'>): boolean =>
    Boolean(state.occupationalPayEntries?.some(entry => entry.modality === 'danger')
        || state.rubricasExtras?.some(rubrica => rubrica.tipo === 'C' && /periculosidade/i.test(rubrica.descricao ?? '')));

const CJF_DECISION = 'Processo nº 0000881-13.2019.4.90.8000, de 05/08/2019';

/** Alerta de GAE ou GAS com periculosidade. Só avisa: o motor calcula as duas verbas. */
export const getDangerPayCumulationNotice = (type: SpecificGratificationType | undefined, isMpuNorm: boolean, unsettledOrgan?: string): { title: string; text: string } | null => {
    if (type === 'gae') return {
        title: 'Atenção: a GAE com periculosidade pode ser vedada.',
        text: 'O TJDFT já decidiu que a GAE compensa a atividade externa do oficial de justiça, ao negar a insalubridade (PAD nº 01266/2014). Não encontramos norma que trate da GAE com a periculosidade. Confira com o seu tribunal: a calculadora soma as duas.',
    };
    if (type !== 'gas' && type !== 'gas_pesquisa') return null;
    if (isMpuNorm) return {
        title: 'Atenção: a GAS com periculosidade pode ser vedada.',
        text: `No Judiciário, o Conselho da Justiça Federal decidiu que a GAS já remunera o risco da segurança e não se soma à periculosidade (${CJF_DECISION}). Não encontramos norma do MPU sobre o tema. Confira com o seu ramo: a calculadora soma as duas.`,
    };
    if (unsettledOrgan) return {
        title: 'Atenção: a GAS com periculosidade pode ser vedada.',
        text: `O Conselho da Justiça Federal decidiu que a GAS já remunera o risco da segurança e não se soma à periculosidade (${CJF_DECISION}). Não encontramos norma do ${unsettledOrgan} sobre o tema. Confira com o seu tribunal: a calculadora soma as duas.`,
    };
    return {
        title: 'Vedação: a GAS não se soma à periculosidade.',
        text: `O Conselho da Justiça Federal decidiu que a GAS já remunera o risco da segurança (${CJF_DECISION}). No STJ, a vedação está na Instrução Normativa STJ/GP nº 6/2026, art. 9º, § 4º. A Lei nº 11.416/2006 não trata do tema. Confira com o seu tribunal: a calculadora soma as duas.`,
    };
};
