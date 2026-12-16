import type { AnalystC13SalaryConfig, CjfOccupationalConfig, FederalOccupationalConfig, OccupationalPeriod } from '../../types/occupationalPay';
import type { FederalMaxBasicSalaryReference, GeccConfig } from '../../types/gecc';
import type { BirthAllowanceConfig, FederalMinBasicSalaryReference } from '../../types/birthAllowance';
import type { IrTableMetadata } from '../../types/irEa';
import type { TransportIndemnityConfig } from '../../types/transportIndemnity';
import type { GaactaRulesConfig } from '../../types/gaacta';
import type { AbateTetoActivation, AbateTetoRules, ConstitutionalCeilingReference, ConstitutionalCeilingSubcapConfig } from '../../types/constitutionalCeiling';
import type { OrgCapabilities } from '../../types/orgCapabilities';
import type { OrgCatalogStatus, OrgSphere } from '../../types/orgCatalog';
import type { RemunerationModelType } from '../../types/remunerationModel';

/**
 * Tipos para o Sistema de Configuração Hierárquica
 * 
 * Hierarquia: global_config → power_config → org_config
 * Configurações mais específicas sobrescrevem as mais genéricas.
 */

/**
 * Configuração Global
 * Regras que se aplicam a todos os órgãos (IR, PSS, etc.)
 */
export interface GlobalConfig {
    occupational_pay?: FederalOccupationalConfig;
    periculosidade_pay?: FederalOccupationalConfig<'danger'>;
    penosidade_pay?: FederalOccupationalConfig<'hardship'>;
    ir_deduction: IRDeductionConfig;
    pss_tables: PSSTablesConfig;
    dependent_deduction: number;
    rgps_tables?: RgpsTablesConfig;
    constitutional_ceiling_reference?: ConstitutionalCeilingReference;
    federal_max_basic_salary_reference?: FederalMaxBasicSalaryReference;
    federal_min_basic_salary_reference?: FederalMinBasicSalaryReference;
}

export interface RgpsTablesConfig {
    versions: Array<{
        valid_from: string;
        valid_to?: string | null;
        teto: number;
        faixas: Array<{ ate: number; aliq: number }>;
        source: string;
    }>;
}

export interface CommissionRulesConfig {
    enabled?: boolean;
    dailies_fc?: { valid_from: string; amount: number; source: string };
    gaacta_source?: { label: string; url: string };
    compensatory_leave?: {
        valid_from: string;
        valid_to: string;
        source: string;
        documented_gross?: boolean;
        max_days?: number;
        eligible_functions?: string[];
    };
    versions: Array<{
        valid_from: string;
        valid_to?: string | null;
        cj_integral: Record<string, number>;
        fc: Record<string, number>;
        cj_option_rate: number;
        cj_option_cap_rate?: number;
        source: string;
    }>;
}

/**
 * Configuração de Dedução de IR
 */
export interface IRDeductionConfig {
    [year: string]: {
        deduction: number;
        /** Calendar validity of the tax table, independently of config version dates. */
        valid_from?: string;
        valid_to?: string;
        reference?: string;
        revision?: string;
        rra?: IrTableMetadata['rra'];
        payroll?: IrTableMetadata['payroll'];
        brackets: Array<{
            min: number;
            max: number | null;
            rate: number;
            deduction: number;
        }>;
    };
}

/**
 * Configuração de Tabelas PSS
 */
export interface PSSTablesConfig {
    [year: string]: {
        ceiling: number;
        rates: Array<{
            min: number;
            max: number | null;
            rate: number;
        }>;
    };
}

export interface PerformancePointsPowerRule {
    default_points: number;
    max_points: number;
    min_points?: number;
    point_value?: number;
    point_values_by_cargo?: Record<string, number | Record<string, number>>;
    apply_adjustment_schedule?: boolean;
    incides_on_pss?: boolean;
    label?: string;
    short_label?: string;
}

export interface RemunerationModelPowerConfig {
    type: RemunerationModelType;
    base_label?: string;
    gratification_label?: string;
    activity_gratification_rate?: number;
    round_base_before_gratification?: boolean;
    performance_points?: PerformancePointsPowerRule;
}

/**
 * Configuração de Poder
 * Regras compartilhadas por um poder (PJU, Executivo, etc.)
 */
export interface PowerConfig {
    remuneration_model?: RemunerationModelPowerConfig;
    constitutional_ceiling_subcap?: ConstitutionalCeilingSubcapConfig;
    periculosidade_activation?: { enabled: boolean };
    penosidade_activation?: { enabled: boolean };
    adicional_noturno?: {
        enabled: boolean;
        rate: number;
        reduced_hour_minutes: number;
        block_for_commissioned?: boolean;
        apply_to_overtime?: boolean;
        norm_reference?: string;
    };
    cjf_occupational_pay?: CjfOccupationalConfig;
    analyst_c13_salary?: AnalystC13SalaryConfig;
    pju_occupational_ceiling?: { versions: OccupationalPeriod[] };
    occupational_ceiling?: { versions: OccupationalPeriod[] };
    gecc_rules?: GeccConfig;
    birth_allowance_rules?: BirthAllowanceConfig;
    abate_teto_rules?: AbateTetoRules;
    abate_teto_activation?: AbateTetoActivation;
    commission_rules?: CommissionRulesConfig;
    cj1_integral_base?: number;
    salary_bases?: SalaryBasesConfig;
    adjustment_schedule?: AdjustmentScheduleConfig;
    gratification_percentages?: GratificationPercentagesConfig;
    specific_gratification_rates?: { gas_pesquisa?: number };
    aq_rules?: AQRulesConfig;
    benefits?: BenefitsConfig;
    dailies_rules?: DailiesRulesConfig;
    payroll_rules?: PayrollRulesConfig;
    previdencia_complementar?: PrevidenciaComplementarPowerConfig;
    career_catalog?: CareerCatalogConfig;
    /** Specific external-service reimbursement, enabled only by an organ rule. */
    transport_indemnity?: TransportIndemnityConfig;
    compensatory_leave_rules?: import('../../types/licenca').CompensatoryLeaveRules;
    gaacta_rules?: GaactaRulesConfig;
    org_capabilities?: OrgCapabilities;
}

export interface PrevidenciaComplementarPowerConfig {
    enabled: boolean;
    scope: string;
    sponsored_rate: {
        min: number;
        max: number;
        step: number;
        default_rpc: number;
    };
    facultative_rate: {
        min_if_positive: number;
        max?: number;
        step?: number;
        default: number;
    };
    linked_rate?: { min: number; max: number; step: number };
    minimum_urp_units?: number;
    /** Competência YYYY-MM; valores apenas quando acompanhados de fonte verificável. */
    urp_by_competence?: Record<string, number>;
    urp_sources_by_competence?: Record<string, string>;
    /** true autoriza inclusão por opção expressa; não determina incidência automática. */
    incidence_rules?: { fc: boolean; gas: boolean; gae: boolean; aqTreino: boolean };
    base_rule: string;
    include_thirteenth: boolean;
    rubric_catalog?: Array<{
        id: string;
        label: string;
        classification: 'obrigatoria' | 'facultativa' | 'excluida' | 'pendente';
        valid_from: string;
        valid_to?: string | null;
        source: string;
    }>;
    historical_rules?: Array<{
        id: string;
        valid_from: string;
        valid_to?: string | null;
        source: string;
        tabela_pss: string;
        configuration: Omit<PrevidenciaComplementarPowerConfig, 'historical_rules'>;
    }>;
    costing_disclosure?: {
        loading_normal?: number;
        loading_facultative?: number;
        fcbe_share_of_normal?: number;
        admin_remido_assistido?: number;
        effective_from?: string;
    };
    references?: {
        regulamento_version?: string;
        plano_custeio_ref?: string;
    };
}

/**
 * Bases Salariais
 */
export interface SalaryBasesConfig {
    analista: {
        [level: string]: number;
    };
    tecnico: {
        [level: string]: number;
    };
    funcoes: {
        [fc: string]: number;
    };
    funcoes_by_period?: {
        [period: string]: Record<string, number>;
    };
}

/**
 * Cronograma de Reajustes
 */
export interface AdjustmentScheduleConfig {
    [period: string]: {
        date: string;
        percentage: number;
        label?: string;
        status?: 'promulgated' | 'vetoed' | 'projected';
        status_source?: string;
        vetoed?: boolean;
        veto_reference?: string;
    };
}

/**
 * Percentuais de Gratificações
 */
export interface GratificationPercentagesConfig {
    gaj: number;
    gae?: number;
    gas: number;
    pericia?: number;
    projeto?: number;
}

/**
 * Regras de AQ (Adicional de Qualificação)
 */
export interface AQRulesConfig {
    mode?: 'pju_vr_transition' | 'percentage';
    old_system: {
        [qualification: string]: number;
    };
    new_system: {
        [qualification: string]: number;
    };
}

/**
 * Benefícios (Auxílios)
 */
export interface BenefitsConfig {
    auxilio_alimentacao: {
        [period: string]: number;
    };
    auxilio_preescolar: {
        [period: string]: number;
    };
}

/**
 * Regras de Diarias de Viagem
 */
export interface DailiesNormativeInfoConfig {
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
    };
    external_gloss: {
        hospedagem: number;
        alimentacao: number;
        transporte: number;
    };
    ldo_cap?: {
        enabled: boolean;
        per_diem_limit: number;
    };
    discount_rules?: {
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
    normative_info?: DailiesNormativeInfoConfig;
}

/**
 * Regras gerais de calculo da folha
 */
export interface PayrollRulesConfig {
    ats_percentage_limit?: number;
    specific_gratification_pss_defaults?: Partial<Record<'gae' | 'gas' | 'pericia' | 'projeto', boolean>>;
    gaj_rate: number;
    specific_gratification_rate: number;
    vr_rate_on_cj1: number;
    month_day_divisor: number;
    overtime_month_hours: number;
    transport_workdays: number;
    transport_discount_rate: number;
    irrf_top_rate: number;
}

/**
 * Catalogo de carreira para UI e parametros funcionais
 */
export interface CareerCatalogConfig {
    no_function_code: string;
    no_function_label: string;
    cargo_labels: Record<string, string>;
}

/**
 * Configuração de Organização
 * Regras específicas de um órgão (JMU, STM, etc.)
 */
export interface OrgConfig {
    org_slug: string;
    org_name: string;
    power_name: string;
    sphere?: OrgSphere;
    branch?: string;
    status?: OrgCatalogStatus;
    short_name?: string | null;
    description?: string | null;
    display_order?: number;
    configuration: Partial<PowerConfig>;
}

/**
 * Configuração Efetiva (Resultado do Merge)
 * União de global + power + org
 */
export interface EffectiveConfig extends GlobalConfig, PowerConfig {
    org_slug: string;
    org_name: string;
    power_name: string;
    org_sphere?: OrgSphere;
    org_branch?: string;
    org_status?: OrgCatalogStatus;
    org_short_name?: string | null;
    org_description?: string | null;
}

/**
 * Registro de Global Config do Banco
 */
export interface GlobalConfigRecord {
    id: string;
    config_key: string;
    config_value: any;
    valid_from: string;
    valid_to: string | null;
}

/**
 * Registro de Power Config do Banco
 */
export interface PowerConfigRecord {
    id: string;
    power_name: string;
    config_key: string;
    config_value: any;
    valid_from: string;
    valid_to: string | null;
}

/**
 * Registro de Org Config do Banco
 */
export interface OrgConfigRecord {
    id: string;
    org_slug: string;
    org_name: string;
    power_name: string;
    sphere?: OrgSphere;
    branch?: string;
    status?: OrgCatalogStatus;
    short_name?: string | null;
    description?: string | null;
    display_order?: number;
    configuration: any;
}
