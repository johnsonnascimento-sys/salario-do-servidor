import type { IncomeTaxCalculationMemory } from './incomeTax';

/** Vigência declarativa (AAAA-MM-DD) com fonte; `valid_to` nulo indica regra em vigor. */
export interface MilitaryRuleVersion {
    valid_from: string;
    valid_to: string | null;
    source: string;
}

/** Grau do adicional de insalubridade na folha militar. */
export type MilitaryHazardDegree = 'none' | 'minimo' | 'medio' | 'maximo';

/** Tipos de evento que podem coexistir no contrato da folha militar. */
export type MilitaryEventKind = 'folha_mensal' | 'decimo_adiantamento' | 'decimo_acerto' | 'ferias_terco';

export type MilitaryEventPaymentSource = 'estado_sp' | 'municipio_convenio' | 'externo';

export interface MilitaryEventLink {
    targetEventId: string;
    relation: 'adiantamento_vinculado' | 'referencia_base' | 'compensacao';
    amountPaid?: number;
    pensionAlreadyWithheld?: number;
}

export interface MilitaryPayrollEventInput {
    id: string;
    kind: MilitaryEventKind;
    exerciseYear: number;
    referencePeriod: string;
    paymentDate: string;
    sourcePayer: MilitaryEventPaymentSource;
    links?: MilitaryEventLink[];
}

export interface MilitaryEventParcel {
    code: string;
    label: string;
    type: 'C' | 'D';
    amount: number;
    signedCents: number;
}

export interface MilitaryEventBases {
    spprev: number;
    cbpm: number;
    irrf: number;
    ceiling?: number;
}

export interface MilitaryEventWithholdings {
    spprev: number;
    cbpm: number;
    irrf: number;
    abateTeto?: number;
    otherDebits?: number;
}

export interface MilitaryPayrollEventMemory {
    id: string;
    kind: MilitaryEventKind;
    label: string;
    exerciseYear: number;
    referencePeriod: string;
    paymentDate: string;
    sourcePayer: MilitaryEventPaymentSource;
    parcels: MilitaryEventParcel[];
    bases: MilitaryEventBases;
    withholdings: MilitaryEventWithholdings;
    links: MilitaryEventLink[];
    totalCredits: number;
    totalDebits: number;
    netAmount: number;
    status: 'calculated' | 'deferred_to_entrega_4';
    source?: string;
}

/** `power_config.military_payroll_rules`: folha de militar estadual. */
export interface MilitaryPayrollRules {
    /** Adicional de insalubridade em valor fixo (graus mínimo, médio e máximo). */
    hazard_pay: {
        label: string;
        default_enabled: boolean;
        versions: (MilitaryRuleVersion & {
            amount: number;
            degrees?: { minimo: number; medio: number; maximo: number };
            default_degree?: MilitaryHazardDegree;
        })[];
    };
    /** Contribuição de alíquota única, sem teto, dedutível do IR. */
    pension: { label: string; versions: (MilitaryRuleVersion & { rate: number })[] };
    /** Assistência médica: desconto que não deduz do IR. */
    medical_assistance: { label: string; default_enabled: boolean; versions: (MilitaryRuleVersion & { rate: number })[] };
    /** Quinquênios (percentual por período) e sexta-parte; ausente, a carreira não os calcula. */
    service_time?: {
        label: string;
        sixth_label: string;
        /** Removido o limite artificial (CE/SP veda limitar o adicional). */
        max_input_periods?: number | null;
        hazard_in_base_default: boolean;
        versions: (MilitaryRuleVersion & {
            period_rate: number;
            sixth_min_periods: number;
            sixth_divisor: number;
            sixth_includes_hazard: boolean;
            sixth_includes_hazard_pending?: string;
        })[];
    };
    /** Gratificação de função: percentual do padrão, só para os cargos listados. */
    pro_labore?: {
        label: string;
        cargos: string[];
        pension_contribution_default?: boolean;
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
    categoria?: 'avulsa' | 'representacao_nao_incorporada';
    incideIR: boolean;
    incidePrevidencia: boolean;
    incideAssistenciaMedica: boolean;
}

/** Escolhas da pessoa na folha militar; ficam no estado da calculadora e no holerite salvo. */
export interface MilitaryInputs {
    hazardPay: boolean;
    hazardDegree?: MilitaryHazardDegree;
    medicalAssistance: boolean;
    servicePeriods: number;
    serviceOnHazard: boolean;
    serviceSixthOnHazard?: boolean;
    proLaboreInPension?: boolean;
    functionCode: string;
    payMode: MilitaryPayMode;
    events?: MilitaryPayrollEventInput[];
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
    categoria?: 'avulsa' | 'representacao_nao_incorporada';
    incideIR: boolean;
    incidePrevidencia: boolean;
    incideAssistenciaMedica: boolean;
}

export interface MilitaryPayrollMemory {
    competence: string;
    padraoDisplay?: { key: string; label: string; standardCode?: string; note?: string };
    hazardPay: { label: string; amount: number; degree?: MilitaryHazardDegree; degreeLabel?: string; source: string };
    pension: { label: string; base: number; rate: number; amount: number; source: string };
    medicalAssistance: { label: string; base: number; rate: number; amount: number; source: string };
    bases?: MilitaryEventBases;
    events?: MilitaryPayrollEventMemory[];
    extra?: MilitaryExtraPay;
    duty?: MilitaryExtraDuty;
    ceiling?: MilitaryCeiling;
    manualRubrics?: MilitaryManualRubricMemory[];
    proLabore?: {
        label: string;
        functionCode?: string;
        functionLabel: string;
        rate: number;
        amount: number;
        pensionIncluded?: boolean;
        pensionPremise?: string;
        source: string;
    };
    serviceTime?: {
        label: string; periods: number; rate: number; base: number; amount: number; hazardInBase: boolean;
        sixthLabel: string; sixthBase: number; sixthAmount: number; hazardInSixth: boolean;
        indirectHazardReflectionInSixth?: boolean;
        sixthHazardRulePending?: boolean;
        sixthHazardPremise?: string;
        source: string;
    };
}
