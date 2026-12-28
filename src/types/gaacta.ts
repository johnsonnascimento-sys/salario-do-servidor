/** Regra de vigência institucional da GAACTA. Fim da vigência é exclusivo. */
export interface GaactaRulesConfig {
  enabled: boolean;
  versions: Array<{
    validFrom: string;
    validTo?: string | null;
    percentage: number;
    reference: string;
    /** Aviso mostrado no card quando a regra não vale para todos os órgãos do simulador. */
    notice?: string;
  }>;
}
