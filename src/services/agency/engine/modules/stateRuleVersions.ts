import { resolveMonth } from '../../../config/monthlyRule';

/** Vigência declarativa (AAAA-MM-DD) com fonte; `valid_to` nulo indica regra em vigor. */
export interface StateRuleVersion {
    valid_from: string;
    valid_to: string | null;
    source: string;
}

export function requireRule<T extends StateRuleVersion>(versions: T[] | undefined, competence: string, label: string): T {
    const rule = resolveMonth(versions, competence);
    if (!rule) throw new Error(`${label}: não há regra cadastrada para a competência ${competence || 'informada'}.`);
    return rule;
}

/** Limite que vem só da configuração: sem ele, o cálculo é recusado em vez de supor um número. */
export function requireLimit(value: number | undefined, label: string): number {
    if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`${label}: limite não cadastrado na configuração.`);
    return value;
}

/** Percentual de uma alíquota da configuração, para mensagens e telas. */
export const formatPercent = (rate: number, minimumFractionDigits = 0) =>
    `${(rate * 100).toLocaleString('pt-BR', { minimumFractionDigits, maximumFractionDigits: 2 })}%`;
