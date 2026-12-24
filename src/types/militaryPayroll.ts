import type { IncomeTaxCalculationMemory } from './incomeTax';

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
    /** 13º: adiantamento sem as parcelas variáveis e acerto com o valor inteiro. */
    thirteenth?: {
        label: string;
        versions: (MilitaryRuleVersion & { advance_rate: number; advance_excludes_hazard: boolean; advance_excludes_pro_labore: boolean })[];
    };
    /** Unidade fiscal do Estado, usada no valor da diária por turno. */
    reference_unit?: { label: string; versions: (MilitaryRuleVersion & { value: number; pending_check?: boolean })[] };
    /** Jornada extra paga por turno, sem incidências. */
    duty_shift?: {
        label: string;
        excluded_padroes: string[];
        versions: (MilitaryRuleVersion & { units_by_cargo: Record<string, number>; max_shifts: number })[];
    };
    /** Serviço na folga pago por convênio: a pessoa informa o total. */
    delegated_activity?: { label: string; excluded_padroes: string[] };
    meal_allowance?: {
        label: string;
        versions: (MilitaryRuleVersion & { shifts: { code: string; label: string; units: number; max_shifts: number }[] })[];
    };
    vacation?: { label: string; versions: (MilitaryRuleVersion & { divisor: number; zero_tax_up_to_exempt_income: boolean })[] };
}

/** O que calcular junto com o mês. */
export type MilitaryPayMode = 'mensal' | 'natalina_1' | 'natalina_2' | 'ferias';

/** Lançamento avulso da folha militar (crédito com incidências opcionais ou desconto sem dedução tributária). */
export interface MilitaryManualRubric {
    id: string;
    tipo: 'C' | 'D';
    descricao: string;
    valor: number;
    incideIR: boolean;
    incidePrevidencia: boolean;
    incideAssistenciaMedica: boolean;
}

/** Escolhas da pessoa na folha militar; ficam no estado da calculadora e no holerite salvo. */
export interface MilitaryInputs {
    hazardPay: boolean;
    medicalAssistance: boolean;
    servicePeriods: number;
    serviceOnHazard: boolean;
    functionCode: string;
    payMode: MilitaryPayMode;
    mealShift: string;
    mealShifts: number;
    /** Lançamentos eventuais: ausente significa não adicionado. */
    dutyShifts?: number;
    delegatedActivity?: number;
    otherDiscounts?: number;
    /** Créditos e descontos avulsos da folha militar. */
    manualRubrics?: MilitaryManualRubric[];
}

/** Apuração do abate-teto mensal. */
export interface MilitaryCeiling {
    label: string;
    limit: number;
    base: number;
    amount: number;
    /** Fundamentos das parcelas que ficaram fora da soma. */
    excluded: string[];
    source: string;
}

export interface MilitaryExtraDuty {
    lines: { label: string; credit: number; benefit?: boolean }[];
    notes: string[];
    sources: { label: string; source: string }[];
}

export interface MilitaryExtraPay {
    label: string;
    lines: { label: string; credit?: number; debit?: number }[];
    notes: string[];
    source: string;
    pension?: {
        base: number;
        rate: number;
        amount: number;
        advanceAmount?: number;
        totalAmount?: number;
        source: string;
    };
    incomeTax?: IncomeTaxCalculationMemory;
}

export interface MilitaryManualRubricMemory {
    id: string;
    tipo: 'C' | 'D';
    label: string;
    amount: number;
    incideIR: boolean;
    incidePrevidencia: boolean;
    incideAssistenciaMedica: boolean;
}

export interface MilitaryPayrollMemory {
    competence: string;
    hazardPay: { label: string; amount: number; source: string };
    pension: { label: string; base: number; rate: number; amount: number; source: string };
    medicalAssistance: { label: string; base: number; rate: number; amount: number; source: string };
    extra?: MilitaryExtraPay;
    duty?: MilitaryExtraDuty;
    ceiling?: MilitaryCeiling;
    manualRubrics?: MilitaryManualRubricMemory[];
    proLabore?: { label: string; functionLabel: string; rate: number; amount: number; source: string };
    serviceTime?: {
        label: string; periods: number; rate: number; base: number; amount: number; hazardInBase: boolean;
        sixthLabel: string; sixthBase: number; sixthAmount: number; hazardInSixth: boolean; source: string;
    };
}
