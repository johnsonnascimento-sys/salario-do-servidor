export interface MilitaryAlimonyInput {
    /** Valor do holerite, sem cálculo de percentual: a base depende de cada decisão. */
    amount: number;
    /** Há decisão judicial, acordo homologado ou escritura pública. Sem resposta, não reduz o IRRF. */
    hasLegalTitle?: boolean;
}

export interface MilitaryAlimonyMemory {
    label: string;
    amount: number;
    /** Entrou nas deduções legais do IRRF mensal. */
    deductible: boolean;
    source: string;
    pending?: string[];
}
