/** Verbas que compõem a base do 13º e das férias. */
export type IncidenceCreditId = 'vencimento' | 'origem' | 'gaj' | 'funcao' | 'aqTitulo' | 'aqTreino' | 'vpniLei' | 'vpniDecisao'
  | 'ats' | 'gratificacao' | 'abono' | 'gaacta' | 'licencaAcervo' | 'licencaBage';

/** Incidência por competência (AAAA-MM). Sem `validFrom`, vale desde sempre. O fim é exclusivo. */
export interface CreditIncidenceVersion {
  validFrom?: string;
  validTo?: string | null;
  ir: boolean;
  /** Previdência do servidor. Não se aplica ao terço de férias. */
  pss?: boolean;
  reference: string;
}

type IncidenceByCredit = Partial<Record<IncidenceCreditId, CreditIncidenceVersion[]>>;

/** Padrão de IR e previdência por verba. O órgão substitui a lista de uma verba sem repetir as demais. */
export interface CreditIncidenceRules {
  thirteenth?: IncidenceByCredit;
  vacation?: IncidenceByCredit;
}

/** Escolhas da pessoa na simulação. Guarda só o que difere do padrão. */
export type CreditIncidenceChoices = Partial<Record<IncidenceCreditId, { ir?: boolean; pss?: boolean }>>;
