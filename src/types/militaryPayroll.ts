import type { MilitaryAlimonyInput, MilitaryAlimonyMemory } from './militaryAlimony';
import type { MilitaryCeiling } from './militaryCeiling';
import type { MilitaryInactiveConfig, MilitaryInactiveInputs, MilitaryInactiveMemory } from './militaryInactive';
import type {
    MilitaryActiveCreditsConfig, MilitaryActiveCreditsInputs, MilitaryActiveCreditsMemory, MilitaryConsignableMarginMemory,
} from './militaryActiveCredits';
import type {
    MilitaryEntrega3Memory,
    MilitaryExamBoardInput,
    MilitaryExamCommissionInput,
    MilitaryOrganicCompensationConfig,
    MilitaryOrganicCompensationInput,
    MilitaryRepresentationConfig,
    MilitaryRepresentationEntryInput,
    MilitaryResultsBonusConfig,
    MilitaryResultsBonusInput,
    MilitaryTeachingAndExamsConfig,
    MilitaryTeachingClassInput,
    MilitaryTravelDailiesConfig,
    MilitaryTravelDailyInput,
} from './militaryGratifications';
import type {
    MilitaryAlimonyRuleVersion, MilitaryCentsTruncation, MilitaryExtraPay,
    MilitaryThirteenthInput,
    MilitaryThirteenthMemory,
    MilitaryThirteenthRuleVersion,
    MilitaryVacationInput,
    MilitaryVacationMemory,
    MilitaryVacationRuleVersion,
} from './militaryThirteenthVacation';

export type { MilitaryAlimonyComposition, MilitaryAlimonyInput, MilitaryAlimonyMemory, MilitaryAlimonyRow } from './militaryAlimony';
export type { MilitaryCeiling } from './militaryCeiling';
export * from './militaryActiveCredits';
export * from './militaryGratifications';
export * from './militaryThirteenthVacation';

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
    /** `deferred_to_entrega_4` só aparece em holerites salvos antes da Entrega 4. */
    status: 'calculated' | 'not_calculated' | 'deferred_to_entrega_4';
    source?: string;
}

export type MilitaryDejemLeaveStatus = 'em_servico' | 'licenca_premio' | 'outro_afastamento';

export type MilitaryMealShiftCode = '8-12' | '12-18' | '18-24';

export type MilitaryMealShiftCounts = Partial<Record<MilitaryMealShiftCode, number>>;

export interface MilitaryDelegatedCapitalHours {
    comum?: number;
    noturna?: number;
    estrategica?: number;
    simultanea?: number;
}

export interface MilitaryDelegatedAgreementInput {
    id?: string;
    municipality: string;
    municipalityCode?: string;
    sourcePayer?: string;
    mode: 'informed' | 'capital_sp';
    informedAmount?: number;
    dailyHours?: number;
    monthlyHours?: number;
    localRuleExtendedConfirmed?: boolean;
    capitalHours?: MilitaryDelegatedCapitalHours;
    /** IR já retido pelo município, informado pelo usuário. */
    withheldIncomeTax?: number;
}

export type MilitaryShiftRecordKind =
    | 'dejem'
    | 'diaria_alimentacao'
    | 'auxilio_alimentacao'
    | 'atividade_delegada'
    | 'diaria_viagem';

export interface MilitaryShiftRecord {
    id: string;
    date: string;
    shift: string;
    kind: MilitaryShiftRecordKind;
    hours?: number;
    mealProvided?: boolean;
}

export interface MilitaryFiscalUnitConfig {
    label: string;
    versions: (MilitaryRuleVersion & { value: number; pending_check?: boolean; pending_id?: string })[];
}

export interface MilitaryDelegatedCapitalConfig {
    municipality_code: string;
    municipality_label: string;
    source: string;
    units_by_cargo: Record<string, number>;
    multipliers: { comum: number; noturna: number; estrategica: number; simultanea: number };
    night_window: string;
}

/** `power_config.military_payroll_rules`: folha de militar estadual. */
export interface MilitaryPayrollRules extends MilitaryActiveCreditsConfig, MilitaryInactiveConfig {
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
    /** 13º: adiantamento só das parcelas permanentes e acerto com o valor inteiro. */
    thirteenth?: { label: string; versions: MilitaryThirteenthRuleVersion[] };
    /** Unidade fiscal do Estado (UFESP), usada em DEJEM, diária e auxílio-alimentação. */
    reference_unit?: MilitaryFiscalUnitConfig;
    /** Unidade Básica de Valor (UBV), versionada separadamente da UFESP. */
    ubv_unit?: MilitaryFiscalUnitConfig;
    /** Jornada extra paga por turno (DEJEM), sem SPPREV/CBPM e com IRRF ordinário (PUIL 022). */
    duty_shift?: {
        label: string;
        excluded_padroes: string[];
        versions: (MilitaryRuleVersion & {
            units_by_cargo: Record<string, number>;
            max_shifts: number;
            hours_per_shift?: number;
            credit_window_months: number;
            irrf_default_taxable?: boolean;
            irrf_source?: string;
            irrf_note?: string;
            allowed_leave_exceptions?: string[];
        })[];
    };
    /** Serviço na folga pago por convênio: valor informado ou tabela exclusiva da Capital SP. */
    delegated_activity?: {
        label: string;
        excluded_padroes: string[];
        max_daily_hours: number;
        max_monthly_hours: number;
        extended_max_daily_hours: number;
        extended_max_monthly_hours: number;
        capital_sp?: MilitaryDelegatedCapitalConfig;
    };
    /** Auxílio-alimentação estadual (LC nº 1.425/2025, arts. 7º e 9º, II). */
    food_allowance?: {
        label: string;
        versions: (MilitaryRuleVersion & {
            daily_value: number;
            income_limit_ufesp: number;
        })[];
    };
    meal_allowance?: {
        label: string;
        versions: (MilitaryRuleVersion & {
            max_monthly_units: number;
            shifts: { code: string; label: string; units: number; max_shifts: number }[];
        })[];
    };
    vacation?: { label: string; versions: MilitaryVacationRuleVersion[] };
    /** Pensão alimentícia por valor informado; reduz o IRRF mensal só com título (Lei nº 9.250/1995, art. 4º, II). */
    alimony?: { label: string; versions: MilitaryAlimonyRuleVersion[] };
    cents_truncation?: MilitaryCentsTruncation;
    /** Entrega 3: Compensação Orgânica (3A), Representações (3B), Aulas/Bancas/Comissões (3C), BR (3D) e Diárias (3E). */
    organic_compensation?: MilitaryOrganicCompensationConfig;
    representation_gratification?: MilitaryRepresentationConfig;
    teaching_and_exams?: MilitaryTeachingAndExamsConfig;
    results_bonus?: MilitaryResultsBonusConfig;
    travel_dailies?: MilitaryTravelDailiesConfig;
}

/** Escolha única de 13º ou férias dos holerites salvos antes da Entrega 4; os novos usam `thirteenth` e `vacation`. */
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
export interface MilitaryInputs extends MilitaryActiveCreditsInputs, MilitaryInactiveInputs {
    hazardPay: boolean;
    hazardDegree?: MilitaryHazardDegree;
    medicalAssistance: boolean;
    servicePeriods: number;
    serviceOnHazard: boolean;
    serviceSixthOnHazard?: boolean;
    proLaboreInPension?: boolean;
    functionCode: string;
    payMode: MilitaryPayMode;
    /** 13º e férias da folha; podem conviver e prevalecem sobre `payMode`. */
    thirteenth?: MilitaryThirteenthInput;
    vacation?: MilitaryVacationInput;
    events?: MilitaryPayrollEventInput[];
    mealShift: string;
    mealShifts: number;
    /** Lançamentos eventuais: ausente significa não adicionado. */
    dutyShifts?: number;
    dutyServiceCompetence?: string;
    dutySourcePayer?: string;
    dutyLeaveStatus?: MilitaryDejemLeaveStatus;
    dutyTaxExemptJudicial?: boolean;
    delegatedActivity?: number;
    delegatedMunicipality?: string;
    delegatedSourcePayer?: string;
    delegatedAgreements?: MilitaryDelegatedAgreementInput[];
    mealShiftCounts?: MilitaryMealShiftCounts;
    /** Mês do serviço (AAAA-MM) ou `anterior`; ausente em holerites salvos, que usam o mês da folha. */
    mealServiceCompetence?: string;
    mealProvided?: boolean;
    mealTravelAllowanceConflict?: boolean;
    foodAllowanceDays?: number;
    foodAllowancePriorMonthGross?: number | null;
    shiftRecords?: MilitaryShiftRecord[];
    otherDiscounts?: number;
    /** Ausente significa não adicionada. */
    alimony?: MilitaryAlimonyInput;
    /** Créditos e descontos avulsos da folha militar. */
    manualRubrics?: MilitaryManualRubric[];
    /** Entrega 3 (3A–3E). */
    organicCompensation?: MilitaryOrganicCompensationInput;
    representations?: MilitaryRepresentationEntryInput[];
    teachingClasses?: MilitaryTeachingClassInput[];
    examBoards?: MilitaryExamBoardInput[];
    examCommissions?: MilitaryExamCommissionInput[];
    resultsBonuses?: MilitaryResultsBonusInput[];
    travelDailies?: MilitaryTravelDailyInput[];
}

export interface MilitaryDejemTaxImpact {
    dejemGross: number;
    irrfWithoutDejem: number;
    irrfWithDejem: number;
    deltaIrrf: number;
    redutorWithoutDejem: number;
    redutorWithDejem: number;
    deltaRedutor: number;
    deltaNet: number;
    judicialExemption: boolean;
}

export interface MilitaryFoodAllowanceMemory {
    status: 'not_requested' | 'eligible' | 'ineligible_income' | 'pending_income';
    days: number;
    dailyValue: number;
    limitUfesp: number;
    limitAmount: number;
    priorMonthGross: number | null;
    credit: number;
    competence: string;
}

export interface MilitaryMealSummaryMemory {
    /** Mês do serviço, que define a UFESP. */
    serviceCompetence?: string;
    totalUnits: number;
    maxUnits: number;
    maxAmount: number;
    byTier: Array<{ code: string; label: string; shifts: number; units: number; credit: number }>;
}

export interface MilitaryDelegatedSummaryMemory {
    totalCredit: number;
    totalMonthlyHours: number;
    maxDailyHours: number;
    maxMonthlyHours: number;
    items: Array<{ municipality: string; sourcePayer: string; mode: 'informed' | 'capital_sp'; credit: number; monthlyHours?: number }>;
}

export interface MilitaryShiftConflictMemory {
    status: 'ok' | 'requires_discrimination' | 'conflict';
    messages: string[];
}

export interface MilitaryExtraDuty {
    pending?: string[];
    withheldIncomeTax?: number;
    lines: { label: string; credit: number; benefit?: boolean }[];
    notes: string[];
    sources: { label: string; source: string }[];
    dejemGrossAmount?: number;
    dejemTaxableAmount?: number;
    dejemTaxExemptJudicial?: boolean;
    dejemServiceCompetence?: string;
    dejemSourcePayer?: string;
    dejemTaxImpact?: MilitaryDejemTaxImpact;
    foodAllowance?: MilitaryFoodAllowanceMemory;
    mealSummary?: MilitaryMealSummaryMemory;
    delegatedSummary?: MilitaryDelegatedSummaryMemory;
    shiftConflicts?: MilitaryShiftConflictMemory;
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
    inactive?: MilitaryInactiveMemory;
    standaloneBenefits?: import('./militaryStandaloneBenefits').MilitaryStandaloneBenefitsMemory;
    padraoDisplay?: { key: string; label: string; standardCode?: string; note?: string };
    hazardPay: { label: string; amount: number; degree?: MilitaryHazardDegree; degreeLabel?: string; source: string };
    pension: { label: string; base: number; rate: number; amount: number; source: string };
    medicalAssistance: { label: string; base: number; rate: number; amount: number; source: string };
    bases?: MilitaryEventBases;
    events?: MilitaryPayrollEventMemory[];
    /** 13º ou férias de holerites salvos antes da Entrega 4. */
    extra?: MilitaryExtraPay;
    thirteenth?: MilitaryThirteenthMemory;
    vacation?: MilitaryVacationMemory;
    duty?: MilitaryExtraDuty;
    ceiling?: MilitaryCeiling;
    /** Composição e excesso do teto sem desconto na folha: abate desligado ou teto do período a conferir. */
    ceilingPreview?: MilitaryCeiling;
    manualRubrics?: MilitaryManualRubricMemory[];
    alimony?: MilitaryAlimonyMemory;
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
        sixthLabel: string; sixthBase: number; sixthAmount: number; hazardInSixth: boolean; /** Partes vindas da insalubridade; já somadas nos totais. */ hazardAmount?: number; sixthHazardBase?: number; sixthHazardAmount?: number;
        indirectHazardReflectionInSixth?: boolean;
        sixthHazardRulePending?: boolean;
        sixthHazardPremise?: string;
        source: string;
    };
    entrega3?: MilitaryEntrega3Memory;
    activeCredits?: MilitaryActiveCreditsMemory;
    consignableMargin?: MilitaryConsignableMarginMemory;
    /** Ressalvas que impedem tratar o líquido como definitivo. */
    pendingWarnings?: string[];
}
