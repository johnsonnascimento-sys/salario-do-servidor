import type { MilitaryRuleVersion } from './militaryPayroll';

/** Diferença de vencimentos por substituição (LC nº 731/1993, art. 4º; Decreto nº 39.169/1994). */
export interface MilitarySubstitutionConfig {
    label: string;
    /** Quadro em que estão os postos que podem ser substituídos com remuneração. */
    replaced_cargo: string;
    versions: (MilitaryRuleVersion & {
        replaced_padroes: string[];
        day_divisor: number;
        pension_default: boolean;
        pension_source: string;
    })[];
}

export interface MilitarySubstitutionInput {
    id: string;
    /** Posto do substituído. */
    replacedPadrao: string;
    days: number;
    /** Função de direção ou comando do substituído, quando gera pro labore. */
    replacedFunction?: string;
    /** Valor mensal já incorporado de substituição ou pro labore (Decreto nº 39.169/1994, art. 4º, parágrafo único). */
    incorporatedAmount?: number;
    /** Oficial adido não recebe (art. 7º). */
    attached?: boolean;
    /** Opção de contribuir para a previdência (LC nº 1.013/2007, art. 7º, § 2º). */
    pensionIncluded?: boolean;
}

/** Ajuda de custo por remoção ou serviço em estância (Decreto nº 39.168/1994). */
export interface MilitaryRelocationConfig {
    label: string;
    annual_limit_cargos: string[];
    versions: (MilitaryRuleVersion & {
        rates: { above: number; between: number; below: number };
        min_km: number;
        max_km: number;
        reasons: { code: string; label: string; min_days?: number }[];
        resort: { label: string; rate: number; cargos: string[]; min_days: number };
        tax_source: string;
    })[];
}

/** Motivo do art. 3º: praça deslocada para serviço operacional em estância. */
export const MILITARY_RESORT_REASON = 'estancia';

export interface MilitaryRelocationInput {
    id: string;
    reason: string;
    distanceKm?: number;
    /** Duração do curso, da missão, da substituição ou da permanência. */
    days?: number;
    ownConvenience?: boolean;
    alreadyReceivedThisYear?: boolean;
}

/** Trinta dias de licença-prêmio em dinheiro (LC nº 857/1999, art. 4º-A; Decreto nº 52.031/2007). */
export interface MilitaryLeaveCashConfig {
    label: string;
    versions: (MilitaryRuleVersion & { days: number; law_source: string; tax_source: string })[];
}

export interface MilitaryLeaveCashInput {
    /** Valor do holerite; vazio usa a remuneração calculada na folha. */
    informedAmount?: number;
    birthdayMonth?: boolean;
    alreadyReceivedThisYear?: boolean;
}

export interface MilitaryActiveCreditsConfig {
    substitution?: MilitarySubstitutionConfig;
    relocation_allowance?: MilitaryRelocationConfig;
    leave_cash?: MilitaryLeaveCashConfig;
}

export interface MilitaryActiveCreditItem {
    label: string;
    amount: number;
    notes: string[];
}

export interface MilitaryActiveCreditMemory {
    label: string;
    amount: number;
    items: MilitaryActiveCreditItem[];
    pensionBase: number;
    medicalBase: number;
    taxBase: number;
    pending: string[];
    sources: { label: string; source: string }[];
}

export interface MilitaryActiveCreditsMemory {
    substitution?: MilitaryActiveCreditMemory;
    relocation?: MilitaryActiveCreditMemory;
    leaveCash?: MilitaryActiveCreditMemory;
}
