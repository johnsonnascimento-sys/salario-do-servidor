/** Pensão alimentícia das folhas estaduais: resposta da pessoa e composição da base. */
export interface StateAlimonyInput {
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

/** Linha da composição da base. */
export interface StateAlimonyRow {
    key: string;
    label: string;
    amount: number;
    included: boolean;
}

/** Composição da base no cálculo por percentual. */
export interface StateAlimonyComposition {
    credits: StateAlimonyRow[];
    /** 13º, férias e outros eventos desta folha. */
    extraPays: StateAlimonyRow[];
    deductions: StateAlimonyRow[];
    otherBase: number;
    otherDeductions: number;
    /** Base líquida da folha mensal. */
    base: number;
}
