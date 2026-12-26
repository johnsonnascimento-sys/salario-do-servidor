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

/** Gratificação por sessão de órgão colegiado (Decreto-Lei nº 162/1969, art. 2º; LC nº 1.080/2008, art. 43). */
export interface MilitarySessionFeeConfig {
    label: string;
    versions: (MilitaryRuleVersion & {
        /** Coeficiente sobre a UBV por sessão. */
        groups: { code: string; label: string; coefficient: number }[];
        max_monthly_sessions: number;
        limit_source: string;
    })[];
}

export interface MilitarySessionFeeInput {
    id: string;
    organ?: string;
    group: string;
    sessions: number;
}

/** Abono igual à contribuição previdenciária, só para quem já tem decisão ou ato que o concede. */
export interface MilitaryPermanenceConfig {
    label: string;
    versions: (MilitaryRuleVersion & { reflex_source: string; tax_source: string })[];
}

export interface MilitaryPermanenceInput {
    /** Existe decisão judicial ou ato que concede o abono? Sem resposta, nada é pago. */
    hasTitle?: boolean;
    /** Parte da contribuição devolvida, de 1 a 100; ausente, inteira. */
    percent?: number;
    /** Valor do holerite; prevalece sobre o percentual. */
    informedAmount?: number;
}

export interface MilitaryInternationalTravelConfig {
    label: string;
    versions: MilitaryRuleVersion[];
}

export interface MilitaryInternationalTravelInput {
    id: string;
    destination: string;
    amount?: number;
}

/** Limites para empréstimos e cartões em folha (Decreto nº 60.435/2014, art. 2º). */
export interface MilitaryConsignableMarginConfig {
    label: string;
    versions: (MilitaryRuleVersion & {
        limits: { code: string; label: string; rate: number; source: string; note?: string }[];
        /** Parcelas que o decreto não resolve e que só entram por escolha. */
        optional_parcels: string[];
    })[];
}

export interface MilitaryConsignableMarginInput {
    included?: Record<string, boolean>;
}

export interface MilitaryConsignableMarginMemory {
    label: string;
    parcels: { key: string; label: string; amount: number; optional: boolean; included: boolean }[];
    deductions: { label: string; amount: number }[];
    base: number;
    limits: { label: string; rate: number; amount: number; source: string; note?: string }[];
    source: string;
}

/** Calendário de promoção por ano de ingresso; só informa, não troca a graduação. */
export interface MilitaryPromotionNoticeConfig {
    label: string;
    cargo: string;
    from_padrao: string;
    to_padrao: string;
    min_years: number;
    source: string;
    schedule: { admitted_until_year: number; promotes_on: string }[];
}

export interface MilitaryActiveCreditsConfig {
    session_fee?: MilitarySessionFeeConfig;
    permanence_allowance?: MilitaryPermanenceConfig;
    international_travel?: MilitaryInternationalTravelConfig;
    consignable_margin?: MilitaryConsignableMarginConfig;
    promotion_notice?: MilitaryPromotionNoticeConfig;
    substitution?: MilitarySubstitutionConfig;
    relocation_allowance?: MilitaryRelocationConfig;
    leave_cash?: MilitaryLeaveCashConfig;
}

/** Fase 3: verbas da ativa. Ausente significa não adicionada. */
export interface MilitaryActiveCreditsInputs {
    substitutions?: MilitarySubstitutionInput[];
    relocations?: MilitaryRelocationInput[];
    leaveCash?: MilitaryLeaveCashInput;
    sessionFees?: MilitarySessionFeeInput[];
    permanence?: MilitaryPermanenceInput;
    internationalTravels?: MilitaryInternationalTravelInput[];
    consignableMargin?: MilitaryConsignableMarginInput;
    /** Ano de ingresso na PM, só para o aviso de promoção. */
    admissionYear?: number;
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
    sessionFee?: MilitaryActiveCreditMemory;
    permanence?: MilitaryActiveCreditMemory;
    internationalTravel?: MilitaryActiveCreditMemory;
    leaveCash?: MilitaryActiveCreditMemory;
    designation?: MilitaryActiveCreditMemory;
}
