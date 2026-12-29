/**
 * Regras de Diárias de Viagem (extraídas de types.ts para manutenibilidade)
 */
export interface DailiesNormativeInfoConfig {
    card_notice?: string;
    general_rule_label?: string;
    branch_rule_label?: string;
    local_rule_label?: string;
    notes?: string[];
}

export interface DailiesRulesConfig {
    enabled?: boolean;
    tariff_versions?: Array<{
        valid_from: string;
        valid_to: string | null;
        source: string;
        minister_per_diem: number;
        rates: Record<string, number>;
        embarkation_additional: { completo: number; metade: number };
        per_diem_limit: number;
        embarkation_description: string;
    }>;
    rates: Record<string, number>;
    embarkation_additional: {
        completo: number;
        metade: number;
    };
    embarkation_per_city?: boolean;
    embarkation_label?: string;
    embarkation_description?: string;
    derived_from_minister?: {
        enabled: boolean;
        minister_per_diem: number;
        rates_percentages: Record<string, number>;
        embarkation_percentage_full: number;
        embarkation_percentage_half?: number;
        assistance_percentage?: number;
        full_time_accompaniment_percentage?: number;
        truncate_cents?: boolean;
        reference_label?: string;
    };
    external_gloss: {
        hospedagem: number;
        alimentacao: number;
        transporte: number;
    };
    ldo_cap?: {
        enabled: boolean;
        per_diem_limit: number;
        allocate_embarkation_by_day?: boolean;
        after_discounts_by_day?: boolean;
        additional_up_to_limit?: boolean;
        after_discounts_total?: boolean;
        assisted_by_day?: boolean;
        earlier_limits?: Array<{ valid_to: string; per_diem_limit: number }>;
    };
    discount_rules?: {
        mandatory_benefit_discounts?: boolean;
        food_divisor: number;
        transport_divisor: number;
        exclude_weekends_and_holidays: boolean;
        holidays: string[];
        return_day_half_diem_business_day?: boolean;
        return_day_half_discount_business_day?: boolean;
        holiday_calendar_label?: string;
        holiday_calendar_reference?: string;
        holiday_calendar_version?: string;
    };
    rate_reductions?: Array<{ id: string; label: string; factor: number; rates?: Record<string, number>;
        embarkation_additional?: { completo: number; metade: number }; reference?: string; server_only?: boolean }>;
    normative_info?: DailiesNormativeInfoConfig;
    /** Tabela em dólar para viagem ao exterior. */
    abroad?: {
        source: string;
        minister_per_diem: number;
        rates: Record<string, number>;
        embarkation_currency?: 'USD' | 'BRL';
        embarkation_additional?: { completo: number; metade: number };
        external_gloss?: { hospedagem?: number; alimentacao?: number; transporte?: number };
        external_gloss_limit?: number;
        reduction_ids?: string[];
        notices?: string[];
        embarkation_notice?: string;
        discount_notice?: string;
        benefit_discounts?: boolean;
    };
    own_vehicle?: {
        require_air_cost_comparison?: boolean;
        enabled: boolean;
        rate_per_km: number;
        max_km_per_trip?: number;
        source?: string;
        notes?: string;
    };
}
