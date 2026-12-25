export interface MilitaryAlimonyInput {
    /** Valor mensal fixo (modalidade `fixo` e holerites salvos sem modalidade). */
    amount: number;
    /** Ausente em holerites salvos: valor fixo. */
    mode?: 'percentual' | 'fixo';
    percent?: number;
    /** Escolhas da composição da base que diferem do padrão, pela chave da linha. */
    included?: Record<string, boolean>;
    otherBase?: number;
    otherDeductions?: number;
    /** Há decisão judicial, acordo homologado ou escritura pública. Sem resposta, não reduz o IRRF. */
    hasLegalTitle?: boolean;
}

export interface MilitaryAlimonyRow {
    key: string;
    label: string;
    amount: number;
    included: boolean;
}

/** Composição da base no cálculo por percentual. */
export interface MilitaryAlimonyComposition {
    credits: MilitaryAlimonyRow[];
    /** 13º e 1/3 de férias desta folha. */
    extraPays: MilitaryAlimonyRow[];
    deductions: MilitaryAlimonyRow[];
    otherBase: number;
    otherDeductions: number;
    /** Base líquida da folha mensal. */
    base: number;
}

export interface MilitaryAlimonyMemory {
    label: string;
    /** Desconto da folha mensal. O do 13º e o das férias saem nas linhas de cada um. */
    amount: number;
    thirteenthAmount?: number;
    vacationAmount?: number;
    percent?: number;
    composition?: MilitaryAlimonyComposition;
    /** Entrou nas deduções legais do IRRF. */
    deductible: boolean;
    source: string;
    pending?: string[];
}
