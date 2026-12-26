import type { MilitaryRuleVersion } from './militaryPayroll';

/** Papéis da Compensação Orgânica / Aviação Policial (CAvPM — LC nº 745/1993). */
export type MilitaryAviationRole = 'piloto' | 'tripulante' | 'manutencao_voo_teste' | 'aprendizagem';

/** Três momentos do ciclo anual (Decreto nº 38.541/1994, arts. 1º a 3º). */
export type MilitaryAviationCyclePhase = 'aquisicao_inicial' | 'manutencao' | 'cessacao';

export interface MilitaryOrganicCompensationConfig {
    label: string;
    versions: (MilitaryRuleVersion & {
        decree_source: string;
        max_health_leave_days: number;
        roles: Record<MilitaryAviationRole, { label: string; min_annual_hours: number; rate: number }>;
    })[];
}

export interface MilitaryOrganicCompensationInput {
    active: boolean;
    role: MilitaryAviationRole;
    phase: MilitaryAviationCyclePhase;
    /** Ato oficial de designação/concessão. */
    grantAct: string;
    /** Período anual de apuração (ex.: "2026-01/2026-12"). */
    annualCycle: string;
    /** Início do ciclo seguinte (AAAA-MM), usado na cessação. */
    nextCycleStart?: string;
    /** Horas de voo em missão policial no ciclo atual (aquisição inicial). */
    currentCycleHours?: number;
    /** Horas de voo em missão policial no ciclo antecedente (manutenção/cessação). */
    previousCycleHours?: number;
    /** Dias acumulados de licença-saúde no ciclo (limite 45 dias). */
    healthLeaveDays?: number;
}

export interface MilitaryOrganicCompensationMemory {
    role: MilitaryAviationRole;
    roleLabel: string;
    phase: MilitaryAviationCyclePhase;
    grantAct: string;
    annualCycle: string;
    nextCycleStart?: string;
    minAnnualHours: number;
    recordedHours: number;
    rate: number;
    base: number;
    amount: number;
    status: 'active' | 'not_acquired' | 'ceased' | 'suspended_health_leave';
    eligibleForThirteenthVariable: boolean;
    incorporationGenerated: false;
    notes: string[];
    source: string;
    decreeSource: string;
}

/** 3B — Gratificações de Representação. */
export type MilitaryRepresentationOrgan = 'executivo' | 'mpsp' | 'outro_estadual' | 'gam_pmsp';
export type MilitaryRepresentationKind = 'funcao_atual' | 'diferenca' | 'decimos_incorporados';

export interface MilitaryRepresentationConfig {
    label: string;
    incorporation_cutoff_date: string;
    executive: {
        label: string;
        source: string;
        versions: (MilitaryRuleVersion & { groups: Record<string, number> })[];
    };
    mpsp: {
        label: string;
        automatic_table_suspended: boolean;
        pending_id?: string;
        pending_reason?: string;
        source: string;
        /** Coeficientes em UBV por posto ou graduação, com os efeitos de cada resolução. */
        versions?: (MilitaryRuleVersion & { coefficients_by_padrao: Record<string, number> })[];
    };
    /** Outros órgãos do Estado sem tabela cadastrada (Alesp, TJSP, TJM, Casa Militar): só valor informado. */
    other_state?: { label: string; source: string };
    gam_pmsp: {
        label: string;
        pending_id: string;
        blocked_from: string;
        source: string;
        versions: (MilitaryRuleVersion & {
            cda6_value: number;
            rates_by_padrao: Record<string, number>;
        })[];
    };
}

export interface MilitaryRepresentationEntryInput {
    id: string;
    organ: MilitaryRepresentationOrgan;
    organLabel?: string;
    kind: MilitaryRepresentationKind;
    act: string;
    periodStart: string;
    periodEnd?: string;
    /** Grupo do Decreto nº 53.966/2009 (I a XVII), usado no Executivo. */
    executiveGroup?: string;
    /** Modo de apuração: pela tabela do órgão, quando cadastrada, ou valor informado. */
    mode: 'automatic' | 'informed';
    informedAmount?: number;
    /** Para 'decimos_incorporados' (GRI): quantidade de décimos (1 a 10) e data de incorporação. */
    tenths?: number;
    incorporationDate?: string;
    /** Premissa contributiva de SPPREV (obrigatória para não presumir). */
    spprevIncluded?: boolean;
    /** GAM: IRRF já retido pela Prefeitura, do holerite municipal. */
    withheldIncomeTax?: number;
    /** Indica se há outra gratificação de mesma natureza (incompatível com GAM). */
    hasSameNatureAdvantage?: boolean;
}

export interface MilitaryRepresentationItemMemory {
    id: string;
    organ: MilitaryRepresentationOrgan;
    organLabel: string;
    kind: MilitaryRepresentationKind;
    act: string;
    periodStart: string;
    periodEnd?: string;
    group?: string;
    amount: number;
    inAtsAndSixth: boolean;
    inRetp: false;
    inCbpm: false | 'NC';
    spprevStatus: 'included' | 'excluded' | 'pending_premise' | 'NC';
    irrfStatus: 'included' | 'NC';
    ceilingStatus: 'included' | 'NC';
    pendingId?: string;
    pendingIncidences?: string[];
    notes: string[];
    source: string;
}

export interface MilitaryRepresentationMemory {
    items: MilitaryRepresentationItemMemory[];
    totalAmount: number;
    incorporatedForTemporals: number;
    spprevBase: number;
    irrfBase: number;
    ceilingBase: number;
    /** IRRF da GAM informado, retido pelo município. */
    withheldIncomeTax?: number;
    notes: string[];
    sources: { label: string; source: string }[];
}

/** 3C — Aulas, Bancas e Comissões. */
export type MilitaryTeachingLevel = 'csp' | 'cao' | 'cfo' | 'cfs' | 'cfsd';

export interface MilitaryTeachingAndExamsConfig {
    label: string;
    reference_cargo: string;
    reference_padrao: string;
    versions: (MilitaryRuleVersion & {
        decree_source: string;
        max_weekly_class_hours: number;
        max_designation_exam_hours: number;
        exam_pending_id: string;
        /** Bancas e comissões entram no IRRF do mês (Lei nº 7.713/1988, art. 3º, § 4º). */
        exam_taxable?: boolean;
        exam_tax_source?: string;
        levels: Record<MilitaryTeachingLevel, { label: string; rate: number }>;
    })[];
}

export interface MilitaryTeachingClassInput {
    id: string;
    date: string;
    courseName: string;
    level: MilitaryTeachingLevel;
    hours: number;
    designationAct: string;
    /** Controvérsia pós-2019 na SPPREV (art. 9º, § 1º da LC 731/1993). */
    spprevIncluded?: boolean;
}

export interface MilitaryExamBoardInput {
    id: string;
    date: string;
    examName: string;
    designationId: string;
    commanderGeneralDesignation: string;
    level: MilitaryTeachingLevel;
    hours: number;
    /** Chave de atividade/turno para evitar duplicação das mesmas horas com comissões. */
    activitySlotKey?: string;
}

export interface MilitaryExamCommissionInput {
    id: string;
    date: string;
    examName: string;
    designationId: string;
    commanderGeneralDesignation: string;
    activity: 'elaboracao' | 'aplicacao' | 'correcao';
    level: MilitaryTeachingLevel;
    hours: number;
    /** Chave de atividade/turno para evitar duplicação das mesmas horas com bancas. */
    activitySlotKey?: string;
}

export interface MilitaryTeachingAndExamsMemory {
    referencePadrao: string;
    referenceValue: number;
    classes: {
        items: Array<{ id: string; date: string; isoWeek: string; courseName: string; level: MilitaryTeachingLevel; hours: number; unitValue: number; amount: number }>;
        totalHours: number;
        totalAmount: number;
        weeklyTotals: Record<string, number>;
        spprevBase: number;
        cbpmBase: number;
        irrfBase: number;
        ceilingBase: number;
        eligibleForThirteenthVariable: boolean;
        incorporationGenerated: false;
        notes: string[];
    };
    boards: {
        items: Array<{ id: string; date: string; examName: string; designationId: string; hours: number; unitValue: number; amount: number }>;
        totalHours: number;
        totalAmount: number;
        designationTotals: Record<string, number>;
        pendingId: string;
        pendingIncidences: string[];
        /** Entrou na base do IRRF do mês. */
        irrfIncluded?: boolean;
        notes: string[];
    };
    commissions: {
        items: Array<{ id: string; date: string; examName: string; designationId: string; activity: string; hours: number; unitValue: number; amount: number }>;
        totalHours: number;
        totalAmount: number;
        designationTotals: Record<string, number>;
        pendingId: string;
        pendingIncidences: string[];
        /** Entrou na base do IRRF do mês. */
        irrfIncluded?: boolean;
        notes: string[];
    };
    source: string;
    decreeSource: string;
    examTaxSource?: string;
}

/** 3D — Bonificação por Resultados (BR). */
export interface MilitaryResultsBonusConfig {
    label: string;
    /** Depois do fim do último ato, calcula com as cotas dele e marca como projeção. */
    projection_allowed?: boolean;
    versions: (MilitaryRuleVersion & {
        evaluated_year: number;
        standard_bimester_ubv: number;
        standard_annual_ubv: number;
        additional_bimester_ubv: number;
        additional_annual_ubv: number;
        min_participation_numerator: number;
        min_participation_denominator: number;
        irrf_source: string;
    })[];
}

export interface MilitaryResultsBonusInput {
    id: string;
    evaluatedYear: number;
    bimester: number;
    mode: 'reais' | 'ubvs' | 'indexes';
    informedReais?: number;
    informedUbvs?: number;
    goalAchievementIndex?: number;
    effectiveDaysRatio: number;
    previousAnnualUbvs?: number;
    additionalRegimeConfirmed?: boolean;
    policeActivityHealthLeave?: boolean;
    inInitialTraining?: boolean;
    inAdvisoryWithSpecificGratification?: boolean;
    /** Recebe vantagem de mesma natureza (LC nº 1.245/2014, art. 10, I). Ausente: não respondido. */
    receivesSameNatureAdvantage?: boolean;
}

export interface MilitaryResultsBonusMemory {
    items: Array<{
        id: string;
        evaluatedYear: number;
        bimester: number;
        paymentCompetence: string;
        mode: 'reais' | 'ubvs' | 'indexes';
        ubvsApplied: number;
        annualCapUbvs: number;
        amount: number;
        eligible: boolean;
        pendingIncidences: string[];
        notes: string[];
    }>;
    totalAmount: number;
    irrfBase: number;
    spprevBase: 0;
    pendingIncidences: string[];
    notes: string[];
    source: string;
    irrfSource: string;
    /** Calculada com o ato anterior, sem ato para o mês. */
    projected?: boolean;
}

/** 3E — Diárias de Viagem Nacional (Decreto nº 48.292/2003). */
export type MilitaryTravelDestinationTier =
    | 'df_manaus'
    | 'capitais_80'
    | 'outras_capitais_70'
    | 'municipio_grande_50'
    | 'base_0';

/** Fração da diária devida a partir de `min_minutes`; vale a maior faixa alcançada. */
export interface MilitaryDailyFraction {
    min_minutes: number;
    fraction: number;
}

export interface MilitaryTravelDailiesConfig {
    label: string;
    versions: (MilitaryRuleVersion & {
        ufesp_by_padrao: Record<string, number>;
        pending_rank_padroes: string[];
        destination_rates: Record<MilitaryTravelDestinationTier, number>;
        large_city_min_population: number;
        large_city_min_distance_km: number;
        governor_support_rate: number;
        public_lodging_fraction: number;
        /** Diária parcial sem pernoite, pela duração do deslocamento. */
        no_overnight_fractions: MilitaryDailyFraction[];
        /** Dia do regresso, pelo horário de chegada contado desde 0 h. */
        return_day_fractions: MilitaryDailyFraction[];
        max_monthly_ratio_without_auth: number;
        max_monthly_ratio_absolute: number;
        max_anticipated_dailies: number;
    })[];
}

export interface MilitaryTravelDailyInput {
    id: string;
    destination: string;
    destinationTier: MilitaryTravelDestinationTier;
    /** Obrigatórios para validar a faixa de 50%. */
    destinationPopulation?: number;
    distanceKm?: number;
    /** Apoio ao Governador ou Vice (+25% sobre valor já majorado). */
    governorOrViceSupport?: boolean;
    /** Número de pernoites (0 = deslocamento sem pernoite). */
    overnights: number;
    /** Duração total em minutos quando não há pernoite. */
    durationMinutesNoOvernight?: number;
    /** Duração do dia de regresso em minutos quando há pernoite. */
    returnDayMinutes?: number;
    publicLodging?: boolean;
    publicMeals?: boolean;
    isTransferTransit?: boolean;
    isRoutineDisplacement?: boolean;
    /** Diárias antecipadas para essa missão (teto separado de 30). */
    anticipatedDailiesCount?: number;
    /** Autorização excepcional prévia válida para ultrapassar 50% da retribuição mensal. */
    exceptionalAuthorization?: {
        granted: boolean;
        act: string;
        date: string;
    };
    /** Confirmação expressa para posto/graduação sinalizado como [P] (ex.: Aluno-Soldado). */
    pendingRankUfespConfirmed?: number;
    accountabilityDone?: boolean;
}

export interface MilitaryTravelDailiesMemory {
    items: Array<{
        id: string;
        destination: string;
        baseUfesp: number;
        fullDailyValue: number;
        destinationRateApplied: number;
        overnightFraction: number;
        returnFraction: number;
        amount: number;
        anticipatedDailiesCount: number;
        rankPending?: boolean;
        notes: string[];
    }>;
    totalAmount: number;
    monthlyRemunerationBase: number;
    monthlyRatio: number;
    requiresExceptionalAuth: boolean;
    totalAnticipatedDailies: number;
    notes: string[];
    source: string;
}

export interface MilitaryEntrega3Memory {
    organicCompensation?: MilitaryOrganicCompensationMemory;
    representation?: MilitaryRepresentationMemory;
    teachingAndExams?: MilitaryTeachingAndExamsMemory;
    resultsBonus?: MilitaryResultsBonusMemory;
    travelDailies?: MilitaryTravelDailiesMemory;
    pendingItems: Array<{ code: string; rubric: string; message: string }>;
}
