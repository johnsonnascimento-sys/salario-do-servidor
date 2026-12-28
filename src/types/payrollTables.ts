/** Tabela da previdência ou do Imposto de Renda usada na folha, com a vigência cadastrada na configuração. */
export interface PayrollTableUse {
    /** Como em "SPPREV" ou "Teto do INSS"; a do imposto é sempre `Imposto de Renda`. */
    label: string;
    validFrom: string;
    validTo: string | null;
}
