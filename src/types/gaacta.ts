/** Opção que a pessoa marca no card quando o órgão tem mais de um regime de GAACTA. */
export interface GaactaChoice {
  id: string;
  label: string;
  /** CJ para os quais a opção existe (ex.: `cj3`). Sem a lista, vale para todos. */
  roles?: string[];
}

/** Regra de vigência institucional da GAACTA. Fim da vigência é exclusivo. */
export interface GaactaRulesConfig {
  enabled: boolean;
  /** Pergunta e opções do card. Ausentes quando o órgão tem uma regra só. */
  choiceLabel?: string;
  choices?: GaactaChoice[];
  /** A norma alcança também quem não tem CJ. A pessoa marca se recebe. */
  openToAll?: boolean;
  /** `percentage` é o máximo da norma, e a pessoa pode informar um percentual menor. */
  percentageEditable?: boolean;
  /** Para quem foi cedido ao órgão, a base é só o valor do CJ ou da FC. */
  cededFunctionOnly?: boolean;
  /** A base para no teto do funcionalismo (art. 37, XI, da Constituição). */
  baseCeiling?: boolean;
  /** A GAACTA soma na remuneração e, com ela, para no teto do funcionalismo. */
  valueCeiling?: boolean;
  versions: Array<{
    validFrom: string;
    validTo?: string | null;
    /** Opções atendidas por esta versão. Obrigatória quando há `choices`. */
    choices?: string[];
    percentage: number;
    /** Percentual próprio por CJ (`cj1` a `cj4`). Quem não está na lista usa `percentage`. */
    percentages?: Record<string, number>;
    reference: string;
    /** Aviso mostrado no card quando a regra não vale para todos os órgãos do simulador. */
    notice?: string;
  }>;
}
