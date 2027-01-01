import type { IrTableMetadata } from './irEa';
import type { TransportIndemnityConfig } from './transportIndemnity';
import type { AnalystC13SalaryConfig, CjfOccupationalConfig, FederalOccupationalConfig, OccupationalPeriod } from './occupationalPay';
import type { FederalMaxBasicSalaryReference, GeccConfig } from './gecc';
import type { BirthAllowanceConfig, FederalMinBasicSalaryReference } from './birthAllowance';
import type { HealthPlanConfig } from './healthPlan';
import type { HousingAllowanceConfig } from './housingAllowance';
import type { ConsignableMarginConfig } from './consignableMargin';
import type { NightShiftConfig } from './nightShift';
import type { DailiesAbroadConfig } from './dailiesAbroad';
import type { GaactaRulesConfig } from './gaacta';
import type { CreditIncidenceRules } from './creditIncidence';
import type { AbateTetoActivation, AbateTetoRules, ConstitutionalCeilingReference, ConstitutionalCeilingSubcapConfig } from './constitutionalCeiling';
import type { RemunerationModelConfig } from './remunerationModel';
import type { CompensatoryLeaveRules } from './licenca';
import type { CommissionConfig, RgpsConfig } from './commissionConfig';
import type {
  AssistedAuthorityOption,
  DailiesEmbarkationMode,
  DailiesNormProfileId,
  DiariasAutoridadeAssistida,
  NormativeProfileId,
  OrgCapabilities,
} from './orgCapabilities';
import type { OrgCatalogStatus, OrgSphere } from './orgCatalog';

export interface SalaryTable {
  [cargo: string]: {
    [padrao: string]: number;
  };
}

export interface FuncoesTable {
  [key: string]: number;
}

export interface TaxTable {
  teto_rgps: number;
  faixas: { min: number; max: number; rate: number }[];
  /** Vigência das faixas; ausente enquanto não cadastrada. */
  validFrom?: string;
  validTo?: string;
}

export interface IRBracket {
  min: number;
  max: number;
  rate: number;
  deduction: number;
}

export interface DailiesNormativeInfo {
  /** Aviso curto mostrado no card, fora da ajuda. */
  cardNotice?: string;
  generalRuleLabel?: string;
  branchRuleLabel?: string;
  localRuleLabel?: string;
  notes?: string[];
}

export interface DailiesRateReduction {
  id: string;
  label: string;
  /** Fração da diária que permanece (0,8 = 80%). */
  factor: number;
  /** Tabela própria do destino. Quando existe, substitui a tabela do órgão e `factor` serve só para o texto. */
  rates?: Record<string, number>;
  embarkationAdditional?: { completo: number; metade: number };
  reference?: string;
  /** Não vale para magistrado. */
  serverOnly?: boolean;
}

export interface DailiesConfig {
  enabled?: boolean;
  branchId?: string;
  orgSlug?: string;
  embarkationMode?: DailiesEmbarkationMode;
  assistedAuthorities?: AssistedAuthorityOption[];
  defaultAssistedAuthority?: DiariasAutoridadeAssistida;
  normProfile?: DailiesNormProfileId;
  rates: Record<string, number>;
  embarkationAdditional: {
    completo: number;
    metade: number;
  };
  /** O adicional é pago uma vez por cidade de destino, e o card pergunta quantas foram. */
  embarkationPerCity?: boolean;
  embarkationLabel?: string;
  embarkationDescription?: string;
  derivedFromMinister?: {
    enabled: boolean;
    ministerPerDiem: number;
    ratesPercentages: Record<string, number>;
    embarkationPercentageFull: number;
    embarkationPercentageHalf?: number;
    assistancePercentage?: number;
    fullTimeAccompanimentPercentage?: number;
    /** O órgão corta os centavos da diária de quem acompanha autoridade, em vez de arredondar. */
    truncateCents?: boolean;
    /** Nome da diária de referência nas notas da conta. */
    referenceLabel?: string;
  };
  externalGloss: {
    hospedagem: number;
    alimentacao: number;
    transporte: number;
  };
  ldoCap?: {
    enabled: boolean;
    perDiemLimit: number;
    allocateEmbarkationByDay?: boolean;
    /** Confere o limite em cada dia, depois dos descontos; a meia diária usa metade do limite. */
    afterDiscountsByDay?: boolean;
    /** O limite vale para uma diária cheia mais o adicional. O adicional pago é o que falta para chegar ao limite, em qualquer viagem. */
    additionalUpToLimit?: boolean;
    /** Confere a viagem inteira: diárias mais adicional, menos os descontos, até o limite vezes o número de diárias. */
    afterDiscountsTotal?: boolean;
    /** Quem acompanha autoridade também tem o limite conferido em cada dia, sem o adicional, antes do limite do total. */
    assistedByDay?: boolean;
    /** Limites que valeram até a competência indicada (AAAA-MM), inclusive. */
    earlierLimits?: Array<{ validTo: string; perDiemLimit: number }>;
  };
  discountRules?: {
    mandatoryBenefitDiscounts?: boolean;
    foodDivisor: number;
    transportDivisor: number;
    excludeWeekendsAndHolidays: boolean;
    holidays: string[];
    halfDailyOnBusinessReturnDay?: boolean;
    halfDiscountOnBusinessReturnDay?: boolean;
    holidayCalendarLabel?: string;
    holidayCalendarReference?: string;
    holidayCalendarVersion?: string;
  };
  /** Reduções da diária que dependem da viagem, marcadas por quem simula. */
  rateReductions?: DailiesRateReduction[];
  normativeInfo?: DailiesNormativeInfo;
  /** Diárias no exterior. Ausente quando o órgão não tem norma cadastrada. */
  abroad?: DailiesAbroadConfig;
  ownVehicle?: {
    requireAirCostComparison?: boolean;
    enabled: boolean;
    ratePerKm: number;
    maxKmPerTrip?: number;
    source?: string;
    notes?: string;
  };
}

export interface PayrollRulesConfig {
  atsPercentageLimit?: number;
  specificGratificationPssDefaults?: Partial<Record<'gae' | 'gas' | 'pericia' | 'projeto', boolean>>;
  gajRate: number;
  specificGratificationRate: number;
  vrRateOnCj1: number;
  monthDayDivisor: number;
  overtimeMonthHours: number;
  /** Fatores sobre a hora normal, já com o acréscimo de 50% ou de 100%. */
  overtimeMultipliers?: { he50: number; he100: number };
  transportWorkdays: number;
  transportDiscountRate: number;
  irrfTopRate: number;
}

export interface PrevidenciaComplementarConfig {
  enabled: boolean;
  scope: 'patrocinado' | string;
  sponsoredRate: {
    min: number;
    max: number;
    step: number;
    defaultRpc: number;
  };
  facultativeRate: {
    minIfPositive: number;
    max?: number;
    step?: number;
    default: number;
  };
  linkedRate?: { min: number; max: number; step: number };
  minimumUrpUnits?: number;
  urpByCompetence?: Record<string, number>;
  urpSourcesByCompetence?: Record<string, string>;
  incidenceRules?: { fc: boolean; gas: boolean; gae: boolean; aqTreino: boolean };
  baseRule: string;
  includeThirteenth: boolean;
  historicalRules?: PensionHistoricalRule[];
  rubricCatalog?: PensionRubricRule[];
  costingDisclosure?: {
    loadingNormal?: number;
    loadingFacultative?: number;
    fcbeShareOfNormal?: number;
    adminRemidoAssistido?: number;
    effectiveFrom?: string;
  };
  references?: {
    regulamentoVersion?: string;
    planoCusteioRef?: string;
  };
}

export interface PensionRubricRule {
  id: string;
  label: string;
  classification: 'obrigatoria' | 'facultativa' | 'excluida' | 'pendente';
  validFrom: string;
  validTo?: string | null;
  source: string;
}

/** Explicit, sourced historical rules; never inferred from the current configuration. */
export interface PensionHistoricalRule {
  id: string;
  validFrom: string;
  validTo?: string | null;
  source: string;
  tabelaPSS: string;
  configuration: Omit<PrevidenciaComplementarConfig, 'historicalRules'>;
}

export interface CareerRankDenominationEntry {
  label: string;
  standardCode: string;
  note?: string;
}

export interface CareerBlockedRankEntry {
  key: string;
  cargo: string;
  label: string;
  standardCode: string;
  status: 'NC';
  reason: string;
}

export interface CareerRankDenominationVersion {
  valid_from: string;
  valid_to: string | null;
  source: string;
  cargo_labels?: Record<string, string>;
  padrao_labels: Record<string, CareerRankDenominationEntry>;
  blocked_ranks?: CareerBlockedRankEntry[];
  course_notes?: string[];
}

export interface CareerCatalogConfig {
  noFunctionCode: string;
  noFunctionLabel: string;
  cargoLabels: Record<string, string>;
  rankVersions?: CareerRankDenominationVersion[];
}

export interface AdjustmentScheduleEntry {
  period: number;
  percentage: number;
  label?: string;
  date?: string;
  status?: 'promulgated' | 'vetoed' | 'projected';
  status_source?: string;
  vetoed?: boolean;
  veto_reference?: string;
}

export interface CourtConfig {
  specificGratificationRates?: { gas_pesquisa?: number };
  commission?: CommissionConfig;
  rgps?: RgpsConfig;
  retirementTaxExemption?: import('./militaryInactive').RetirementTaxExemptionConfig;
  minimumWage?: import('./militaryInactive').MinimumWageConfig;
  constitutionalCeilingReference?: ConstitutionalCeilingReference;
  constitutionalCeilingSubcap?: ConstitutionalCeilingSubcapConfig;
  remunerationModel?: RemunerationModelConfig;
  militaryPayroll?: import('./militaryPayroll').MilitaryPayrollRules;
  stateCivilPayroll?: import('./stateCivilPayroll').StateCivilPayrollConfig;
  abateTetoRules?: AbateTetoRules;
  abateTetoActivation?: AbateTetoActivation;
  orgSlug?: string;
  orgName?: string;
  orgShortName?: string;
  orgSphere?: OrgSphere;
  orgBranch?: string;
  orgStatus?: OrgCatalogStatus;
  orgDescription?: string | null;
  powerName?: string;
  capabilities?: OrgCapabilities;
  adjustment_schedule?: AdjustmentScheduleEntry[];
  bases: {
    salario: SalaryTable;
    funcoes: FuncoesTable;
    funcoesByPeriod?: Record<number, FuncoesTable>;
  };
  historico_pss: Record<string, TaxTable>;
  historico_ir: Record<string, number>;
  historico_ir_brackets: Record<string, IRBracket[]>;
  historico_ir_metadata?: Record<string, IrTableMetadata>;
  values: {
    food_allowance?: number;
    pre_school?: number;
    deducao_dep?: number;
    cj1_integral_base?: number;
    adjustment_schedule?: AdjustmentScheduleEntry[];
    reajustes?: Array<{ period: number; percentage: number; label?: string; date?: string }>;
  };
  menus?: {
    food_allowance?: Array<{ label: string; value: number }>;
    preschool_allowance?: Array<{ label: string; value: number }>;
  };
  dailies?: DailiesConfig;
  transportIndemnity?: TransportIndemnityConfig;
  gecc?: GeccConfig;
  birthAllowance?: BirthAllowanceConfig;
  healthPlan?: HealthPlanConfig;
  housingAllowance?: HousingAllowanceConfig;
  consignableMargin?: ConsignableMarginConfig;
  federalOccupationalPay?: FederalOccupationalConfig;
  federalDangerPay?: FederalOccupationalConfig<'danger'>;
  dangerPayEnabled?: boolean;
  federalHardshipPay?: FederalOccupationalConfig<'hardship'>;
  hardshipPayEnabled?: boolean;
  nightShift?: NightShiftConfig;
  cjfOccupationalPay?: CjfOccupationalConfig;
  analystC13Salary?: AnalystC13SalaryConfig;
  pjuOccupationalCeiling?: { versions: OccupationalPeriod[] };
  federalMaxBasicSalaryReference?: FederalMaxBasicSalaryReference;
  federalMinBasicSalaryReference?: FederalMinBasicSalaryReference;
  compensatoryLeaveRules?: CompensatoryLeaveRules;
  gaactaRules?: GaactaRulesConfig;
  /** IR e previdência padrão de cada verba no 13º e nas férias. */
  creditIncidenceRules?: CreditIncidenceRules;
  payrollRules?: PayrollRulesConfig;
  aqRules?: {
    mode?: 'pju_vr_transition' | 'percentage';
    oldSystem?: Record<string, number>;
    newSystem?: Record<string, number>;
    /** Fração do vencimento por conjunto de ações de treinamento, arredondada em separado. */
    trainingSetRate?: number;
    /** Opções de AQ em percentual do vencimento básico. */
    percentOptions?: {
      titles: Array<{ value: number; label: string; careers?: string[] }>;
      training: Array<{ value: number; label: string }>;
    };
    /** Opções de AQ em múltiplos do valor de referência (VR). */
    vrMultiples?: {
      titles: Array<{ value: number; label: string }>;
      training: Array<{ value: number; label: string }>;
    };
  };
  previdenciaComplementar?: PrevidenciaComplementarConfig;
  careerCatalog?: CareerCatalogConfig;
}
