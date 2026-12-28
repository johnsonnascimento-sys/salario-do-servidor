/** Viagem ao exterior lançada no card de Diárias. Os demais campos de diárias passam a valer só para os dias no Brasil. */
export interface DailiesAbroadInput {
  ativo: boolean;
  dias?: number;
  /** Reais por dólar, na data da ordem bancária. Sem cotação, nada é somado em reais. */
  cotacao?: number;
  diasDescAlimentacao?: number;
  diasDescTransporte?: number;
}

/** Tabela do órgão para o exterior. Só existe quando há norma cadastrada. */
export interface DailiesAbroadConfig {
  source: string;
  /** Diária de Ministro do STF no exterior, em dólar. */
  ministerPerDiem: number;
  rates: Record<string, number>;
  /** Sem moeda, a norma não prevê o adicional no exterior ou não diz em que moeda é pago. */
  embarkationCurrency?: 'USD' | 'BRL';
  embarkationAdditional?: { completo: number; metade: number };
  externalGloss: { hospedagem: number; alimentacao: number; transporte: number };
  /** Maior redução somada por benefício fornecido (0,5 = nunca passa da metade). */
  externalGlossLimit?: number;
  /** Reduções da diária que também valem no exterior. */
  reductionIds?: string[];
  notices?: string[];
  /** Aviso mostrado junto do adicional (ex.: moeda não definida na norma). */
  embarkationNotice?: string;
  /** Dúvida da norma sobre descontar os auxílios no exterior. Com o aviso, os dias só entram se a pessoa pedir. */
  discountNotice?: string;
  /** `false` quando os auxílios não são descontados nos dias no exterior. */
  benefitDiscounts?: boolean;
}

export interface DailiesAbroadMemory {
  dias: number;
  valorUnitarioUsd: number;
  diariasUsd: number;
  embarqueUsd: number;
  glosaUsd: number;
  totalUsd: number;
  cotacao?: number;
  /** Valores em reais; ficam zerados enquanto não há cotação. */
  diariasBrl: number;
  embarqueBrl: number;
  glosaBrl: number;
  descAlim: number;
  descTransp: number;
  totalBrl: number;
}
