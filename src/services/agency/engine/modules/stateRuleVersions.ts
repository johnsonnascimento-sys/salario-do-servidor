import type { CourtConfig } from '../../../../types';
import { hasConfirmedMonthlyIncomeTaxTable } from '../../../config/monthlyIncomeTaxTable';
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

/** Tabela de padrões e tabela de IR vigentes na competência (AAAA-MM). */
export function resolveStateReferences(config: CourtConfig, competence: string) {
    const periodo = [...(config.adjustment_schedule ?? [])]
        .filter(entry => entry.date && entry.date.slice(0, 7) <= competence)
        .sort((a, b) => String(a.date).localeCompare(String(b.date))).pop()?.period;
    const tabelaIR = Object.entries(config.historico_ir_metadata ?? {})
        .filter(([key]) => hasConfirmedMonthlyIncomeTaxTable(config, key, competence))
        .sort(([, a], [, b]) => a.validFrom.localeCompare(b.validFrom)).pop()?.[0];
    return { periodo, tabelaIR };
}
