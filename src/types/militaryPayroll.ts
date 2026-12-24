/** Vigência declarativa (AAAA-MM-DD) com fonte; `valid_to` nulo indica regra em vigor. */
export interface MilitaryRuleVersion {
    valid_from: string;
    valid_to: string | null;
    source: string;
}

/** `power_config.military_payroll_rules`: folha de militar estadual. */
export interface MilitaryPayrollRules {
    /** Adicional de insalubridade em valor fixo. */
    hazard_pay: { label: string; default_enabled: boolean; versions: (MilitaryRuleVersion & { amount: number })[] };
    /** Contribuição de alíquota única, sem teto, dedutível do IR. */
    pension: { label: string; versions: (MilitaryRuleVersion & { rate: number })[] };
    /** Assistência médica: desconto que não deduz do IR. */
    medical_assistance: { label: string; default_enabled: boolean; versions: (MilitaryRuleVersion & { rate: number })[] };
    /** Quinquênios (percentual por período) e sexta-parte; ausente, a carreira não os calcula. */
    service_time?: {
        label: string;
        sixth_label: string;
        /** Limite do formulário; a lei veda limitar o adicional. */
        max_input_periods: number;
        hazard_in_base_default: boolean;
        versions: (MilitaryRuleVersion & {
            period_rate: number;
            sixth_min_periods: number;
            sixth_divisor: number;
            sixth_includes_hazard: boolean;
        })[];
    };
    /** Gratificação de função: percentual do padrão, só para os cargos listados. */
    pro_labore?: {
        label: string;
        cargos: string[];
        versions: (MilitaryRuleVersion & { functions: { code: string; label: string; rate: number }[] })[];
    };
}

export interface MilitaryPayrollMemory {
    competence: string;
    hazardPay: { label: string; amount: number; source: string };
    pension: { label: string; base: number; rate: number; amount: number; source: string };
    medicalAssistance: { label: string; base: number; rate: number; amount: number; source: string };
    proLabore?: { label: string; functionLabel: string; rate: number; amount: number; source: string };
    serviceTime?: {
        label: string; periods: number; rate: number; base: number; amount: number; hazardInBase: boolean;
        sixthLabel: string; sixthBase: number; sixthAmount: number; hazardInSixth: boolean; source: string;
    };
}
