/** Eventos da folha civil estadual: pagos à parte do mês, com linhas, bases, descontos e imposto próprios. */
import type { StateCivilDiscount, StateCivilMonthlyBase } from './stateCivilPayroll';

export type StateCivilEventId = 'decimo_terceiro' | 'terco_ferias' | 'pecunia_licenca' | 'pecunia_ferias';

/** Escolhas de "Personalizar". Ausentes, vale o padrão da configuração. */
export interface StateCivilEventOptions {
    /** Escolha por parcela da composição. */
    included?: Record<string, boolean>;
    /** Outras parcelas mensais somadas à base, em reais. */
    otherBase?: number;
    /** Bruto do evento no demonstrativo. Prevalece sobre a composição. */
    manualGross?: number;
}

/** Histórico do ano de uma parcela que entra pela média. */
export interface StateCivilAverageInput {
    /** Meses do ano em que a parcela foi recebida (0 a 12). */
    months?: number;
    /** Valor mensal, quando a parcela não está na folha de referência. */
    monthly?: number;
    /** Total recebido no ano, para a parcela paga por dia. */
    total?: number;
}

/**
 * 13º salário. `antecipacao` paga a parte adiantada; `acerto` paga o 13º do ano menos o que já foi adiantado.
 * Ano inteiro, antecipação recebida e histórico das médias não têm padrão: sem resposta, o cálculo é recusado.
 */
export interface StateCivilThirteenthInput extends StateCivilEventOptions {
    part: 'antecipacao' | 'acerto';
    /** Trabalhou o ano inteiro, sem ingresso, saída nem afastamento sem vencimentos. */
    fullYear?: boolean;
    /** Datas AAAA-MM-DD do ano incompleto. */
    startDate?: string;
    endDate?: string;
    unpaidPeriods?: { id: string; start: string; end: string }[];
    /** Antecipação bruta já recebida no ano. Zero é uma resposta. */
    advanceReceived?: number;
    averages?: Record<string, StateCivilAverageInput>;
    /** Pensão alimentícia já descontada na antecipação. */
    alimonyPaid?: number;
    /** Troca o padrão da SP-PREVCOM sobre o 13º. */
    complementaryPension?: boolean;
}

/**
 * Terço de férias. `integral` paga o terço de todos os dias de direito no primeiro período; `proporcional`, só o dos dias
 * deste período. Dias de direito e, no proporcional, período e dias não têm padrão: sem resposta, o cálculo é recusado.
 */
export interface StateCivilVacationInput extends StateCivilEventOptions {
    option: 'integral' | 'proporcional';
    /** Dias de férias do exercício: inteiros ou reduzidos por ausências. */
    entitledDays?: number;
    /** Ordem deste período no exercício. */
    period?: number;
    /** Dias deste período. */
    days?: number;
    /** Dias já gozados nos períodos anteriores do mesmo exercício. */
    previousDays?: number;
    /** Início das férias (AAAA-MM-DD). Ausente, vale o mês da folha. */
    startDate?: string;
    /** Desconta a previdência do cargo efetivo sobre o terço. */
    pension?: boolean;
}

export type StateCivilLeaveCashKind = 'licenca_premio' | 'ferias';

/** Dias pagos em dinheiro. Dias, motivo e, nas férias, terço já pago não têm padrão: sem resposta, o cálculo é recusado. */
export interface StateCivilLeaveCashInput extends StateCivilEventOptions {
    days?: number;
    /** Não gozada por necessidade do serviço: sem Imposto de Renda. */
    serviceNeed?: boolean;
    /** Só nas férias: o terço destes dias já foi pago. */
    thirdPaid?: boolean;
}

export interface StateCivilEventRow {
    key: string;
    label: string;
    amount: number;
    included: boolean;
}

export interface StateCivilAverageMemory {
    id: string;
    label: string;
    months?: number;
    /** Valor mensal usado na média. */
    monthly?: number;
    /** Total do ano informado. */
    total?: number;
    average: number;
    /** Valor do mês de referência, comparado só no ano completo. */
    reference?: number;
    /** Quinquênios e sexta-parte sobre a média, já somados em `used`. */
    addons?: number;
    used: number;
    included: boolean;
}

export interface StateCivilThirteenthDetail {
    part: StateCivilThirteenthInput['part'];
    year: number;
    /** Mês da tabela usada. */
    referenceCompetence: string;
    /** Soma das parcelas permanentes marcadas, por mês. */
    permanentBase: number;
    advancePercent: number;
    /** Meses que valem um avo; ausente na antecipação. */
    countedMonths?: number[];
    /** Dias de serviço por mês, quando o ano não é completo. */
    servedDays?: number[];
    averages: StateCivilAverageMemory[];
    /** Antecipação informada. */
    advanceReceived?: number;
}

export interface StateCivilVacationDetail {
    option: StateCivilVacationInput['option'];
    /** Mês da tabela usada. */
    referenceCompetence: string;
    /** Soma das parcelas marcadas, por mês. */
    monthlyBase: number;
    entitledDays: number;
    /** Dias pagos nesta folha. */
    paidDays: number;
    period: number;
    monthDays: number;
    thirdDivisor: number;
}

export interface StateCivilLeaveCashDetail {
    kind: StateCivilLeaveCashKind;
    days: number;
    /** Soma das parcelas marcadas, por mês. */
    monthlyBase: number;
    monthDays: number;
    /** Presente quando o terço entra na conta. */
    thirdDivisor?: number;
}

/** Evento calculado. O mês não muda quando ele entra; o líquido da folha soma os dois. */
export interface StateCivilEventMemory {
    id: StateCivilEventId;
    label: string;
    code: string[];
    /** Rótulo do crédito no holerite. */
    creditLabel: string;
    gross: number;
    /** O bruto foi informado pela pessoa. */
    manual: boolean;
    composition: StateCivilEventRow[];
    bases: Record<StateCivilMonthlyBase, number>;
    discounts: StateCivilDiscount[];
    net: number;
    source: string;
    thirteenth?: StateCivilThirteenthDetail;
    vacation?: StateCivilVacationDetail;
    leaveCash?: StateCivilLeaveCashDetail;
}
