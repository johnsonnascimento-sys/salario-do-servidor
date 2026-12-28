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
