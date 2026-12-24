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
}

export interface MilitaryPayrollMemory {
    competence: string;
    hazardPay: { label: string; amount: number; source: string };
    pension: { label: string; base: number; rate: number; amount: number; source: string };
    medicalAssistance: { label: string; base: number; rate: number; amount: number; source: string };
}
