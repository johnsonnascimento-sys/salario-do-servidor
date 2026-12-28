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
  /** No 13º, a gratificação específica só entra na previdência se a pessoa marcou a opção na folha mensal. */
  pssByOption?: boolean;
  reference: string;
}

type IncidenceByCredit = Partial<Record<IncidenceCreditId, CreditIncidenceVersion[]>>;

/** Padrão de IR e previdência por verba. O órgão substitui a lista de uma verba sem repetir as demais. */
export interface CreditIncidenceRules {
  thirteenth?: IncidenceByCredit;
  vacation?: IncidenceByCredit;
  /** Gratificações que a norma exclui da previdência e da base de outras vantagens, como 13º e terço de férias. */
  gratificationsOutsideBases?: string[];
}

/** Escolhas da pessoa na simulação. Guarda só o que difere do padrão. */
export type IncidenceChoicesOf<Id extends string> = Partial<Record<Id, { ir?: boolean; pss?: boolean }>>;
export type CreditIncidenceChoices = IncidenceChoicesOf<IncidenceCreditId>;
