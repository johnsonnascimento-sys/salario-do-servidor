export type DiariasAutoridadeAssistida =
  | 'ministro_cjf'
  | 'ministro_stm'
  | 'desembargador_trf'
  | 'juiz_federal'
  | 'juiz_militar'
  | 'desembargador_trt'
  | 'juiz_trabalho'
  | 'ministro_tse'
  | 'desembargador_tjdft'
  | 'juiz_tjdft'
  | 'ministro_stf'
  | 'ministro_stj'
  | 'juiz_stj'
  | 'pgr_subprocurador'
  | 'procurador_regional'
  | 'procurador_republica';

export type DailiesEmbarkationMode = 'selector' | 'segments';

export type NormativeProfileId = 'stm' | 'cjf' | 'generic';
export type DailiesNormProfileId = NormativeProfileId | 'mpu';
export type GeccNormativeProfileId = NormativeProfileId | 'mpu';
export type NightShiftNormProfileId = NormativeProfileId | 'mpu';

export type AqMode = 'pju_vr_transition' | 'percentage';
export type AqNormativeProfileId = 'pju' | 'mpu' | 'generic';
export type SpecificGratificationOptionId = 'gae' | 'gas' | 'gas_pesquisa' | 'pericia' | 'projeto';
export type CareerNormativeProfileId = 'pju' | 'mpu' | 'generic';

export interface AqSelectOption {
  value: number;
  label: string;
  /** Cargos que podem receber. Sem a lista, vale para todos. */
  careers?: string[];
}

export interface AqCapabilitiesConfig {
  mode?: AqMode;
  normativeProfile?: AqNormativeProfileId;
  titleOptions?: AqSelectOption[];
  trainingOptions?: AqSelectOption[];
}

export interface SpecificGratificationCapabilitiesConfig {
  options?: SpecificGratificationOptionId[];
  normativeProfile?: CareerNormativeProfileId;
}

export interface CareerCapabilitiesConfig {
  normativeProfile?: CareerNormativeProfileId;
  functionFieldLabel?: string;
  functionShortLabel?: string;
  careerLawLabel?: string;
  careerLawUrl?: string;
  adjustmentLawLabel?: string;
  adjustmentLawUrl?: string;
}

export interface AssistedAuthorityOption {
  id: DiariasAutoridadeAssistida;
  label: string;
  rateKey?: string;
  defaultPercentage?: number;
}

export interface OvertimeWeeklyPreset {
  hours: number;
  divisor: number;
  label: string;
  shortLabel?: string;
}

export interface DailiesCapabilitiesConfig {
  /** `false` quando todo servidor tem a mesma diária: a opção de equipe de trabalho some do card. */
  teamRate?: boolean;
  enabled?: boolean;
  embarkationMode?: DailiesEmbarkationMode;
  assistedAuthorities?: AssistedAuthorityOption[];
  defaultAssistedAuthority?: DiariasAutoridadeAssistida;
  normProfile?: DailiesNormProfileId;
}

export interface OvertimeCapabilitiesConfig {
  defaultWeeklyHours?: number;
  defaultDivisor?: number;
  monthlyHourCap?: number;
  recessMonthlyHourCap?: number;
  weeklyHoursPresets?: OvertimeWeeklyPreset[];
  normBadgePrefix?: string;
  formulaLabel?: string;
  capNoticeRegular?: string;
  capNoticeRecess?: string;
  helpNormReference?: string;
  nightOvertimeNormReference?: string;
  gaactaIncompatibilityReference?: string;
  /** Regra do órgão sobre receber GAACTA e horas extras no mesmo mês. */
  gaactaCumulationNote?: string;
  customWeeklyHoursLabel?: string;
  /** Aviso curto mostrado no card. */
  notice?: string;
  cededOriginBase?: CededOvertimeOriginBase;
}

/** Norma que põe a remuneração do órgão de origem na base de horas extras do cedido, desde a competência AAAA-MM. */
export interface CededOvertimeOriginBase {
  validFrom: string;
  reference: string;
}

export interface NightShiftHelpCapabilitiesConfig {
  normProfile?: NightShiftNormProfileId;
  commissionBlockTitle?: string;
  commissionBlockMessage?: string;
  /** Aviso curto mostrado no card. */
  notice?: string;
}

export interface SubstitutionCapabilitiesConfig {
  /** Aviso curto mostrado no card. */
  notice?: string;
}

export interface TransportIndemnityCapabilitiesConfig {
  allowCommissionedAdHoc?: boolean;
  eligibilityHelpText?: string;
  adHocConfirmationReason?: string;
}

export interface SpecialCompensationCapabilitiesConfig {
  gaactaAvailable?: boolean;
  historicalLicenseAvailable?: boolean;
  localCompensatoryLeaveId?: string;
  historicalLicenseTitle?: string;
  historicalLicenseToggleLabel?: string;
  historicalLicenseStart?: string;
  historicalLicenseEnd?: string;
  gaactaStart?: string;
  normativeProfile?: NormativeProfileId;
  historicalStartWarning?: string;
  historicalEndWarning?: string;
  gaactaBeforeStartWarning?: string;
  /** Textos do órgão sobre a GAACTA: ajuda do card, férias e 13º. */
  gaactaNotes?: string[];
  gaactaVacationNote?: string;
  gaactaThirteenthNotes?: string[];
}

export interface OccupationalPayCapabilitiesConfig {
  usesCjfCommissionReference?: boolean;
  /** `true` quando a norma do órgão usa o vencimento de origem do cedido sem o limite do C13 de analista. */
  externalBaseWithoutLimit?: boolean;
  /** Aviso do órgão nos cards de insalubridade e periculosidade. */
  notice?: string;
  /** Sigla do órgão sem norma própria sobre GAS com periculosidade: o alerta diz "pode ser vedada". */
  gasCumulationUnsettledOrgan?: string;
  insalubridadeNormBadge?: string;
  dangerPayNormativeProfile?: 'cjf' | 'mpu' | 'generic';
  ionizingRadiationEnabled?: boolean;
  inaccumulableOccupationalModalities?: boolean;
}

export interface GeccCapabilitiesConfig {
  normativeProfile?: GeccNormativeProfileId;
  normBadge?: string;
}

export interface BirthAllowanceCapabilitiesConfig {
  normativeProfile?: NormativeProfileId;
  normBadge?: string;
}

export interface HealthAssistanceCapabilitiesConfig {
  hasSelfManagement?: boolean;
  selfManagementName?: string;
  hasHealthAllowance?: boolean;
  note?: string;
}

export interface HealthPlanCapabilitiesConfig {
  normativeProfile?: 'mpu' | 'stm' | 'generic';
  planName?: string;
  normBadge?: string;
}

export interface HousingAllowanceCapabilitiesConfig {
  normativeProfile?: 'mpu' | 'generic';
  normBadge?: string;
}

export interface BenefitsCapabilitiesConfig {
  normativeProfile?: 'stm' | 'cjf' | 'pju_generic' | 'mpu' | 'generic';
  showPjuJointOrdinances?: boolean;
  proportionalFoodLabelTag?: string;
  transportByAttendanceFrom?: string;
}

export interface PersonalAdvantagesCapabilitiesConfig {
  atsHelpVariant?: 'jmu-cjf';
}

export interface AbateTetoCapabilitiesConfig {
  allowSubstitutionEstimate?: boolean;
}

export interface OrgCapabilities {
  dailies?: DailiesCapabilitiesConfig;
  overtime?: OvertimeCapabilitiesConfig;
  nightShiftHelp?: NightShiftHelpCapabilitiesConfig;
  substitution?: SubstitutionCapabilitiesConfig;
  transportIndemnity?: TransportIndemnityCapabilitiesConfig;
  specialCompensation?: SpecialCompensationCapabilitiesConfig;
  occupationalPay?: OccupationalPayCapabilitiesConfig;
  gecc?: GeccCapabilitiesConfig;
  birthAllowance?: BirthAllowanceCapabilitiesConfig;
  healthPlan?: HealthPlanCapabilitiesConfig;
  healthAssistance?: HealthAssistanceCapabilitiesConfig;
  housingAllowance?: HousingAllowanceCapabilitiesConfig;
  benefits?: BenefitsCapabilitiesConfig;
  personalAdvantages?: PersonalAdvantagesCapabilitiesConfig;
  abateTeto?: AbateTetoCapabilitiesConfig;
  aq?: AqCapabilitiesConfig;
  specificGratification?: SpecificGratificationCapabilitiesConfig;
  career?: CareerCapabilitiesConfig;
}

export interface ResolvedOrgCapabilities {
  dailies: {
    enabled: boolean;
    embarkationMode: DailiesEmbarkationMode;
    assistedAuthorities: AssistedAuthorityOption[];
    defaultAssistedAuthority: DiariasAutoridadeAssistida;
    normProfile: DailiesNormProfileId;
    teamRate?: boolean;
  };
  overtime: {
    defaultWeeklyHours: number;
    defaultDivisor: number;
    monthlyHourCap?: number;
    recessMonthlyHourCap?: number;
    weeklyHoursPresets: OvertimeWeeklyPreset[];
    normBadgePrefix: string;
    formulaLabel: string;
    capNoticeRegular: string;
    capNoticeRecess?: string;
    helpNormReference: string;
    nightOvertimeNormReference: string;
    /** Norma que veda acumular GAACTA e serviço extraordinário. Ausente quando o órgão não tem essa regra. */
    gaactaIncompatibilityReference?: string;
    gaactaCumulationNote?: string;
    customWeeklyHoursLabel: string;
    notice?: string;
    cededOriginBase?: CededOvertimeOriginBase;
  };
  nightShiftHelp: {
    normProfile: NightShiftNormProfileId;
    commissionBlockTitle: string;
    commissionBlockMessage: string;
    notice?: string;
  };
  substitution: { notice?: string };
  transportIndemnity: {
    allowCommissionedAdHoc: boolean;
    eligibilityHelpText: string;
    adHocConfirmationReason: string;
  };
  specialCompensation: {
    gaactaAvailable: boolean;
    historicalLicenseAvailable: boolean;
    localCompensatoryLeaveId?: string;
    historicalLicenseTitle: string;
    historicalLicenseToggleLabel: string;
    historicalLicenseStart?: string;
    historicalLicenseEnd?: string;
    gaactaStart?: string;
    normativeProfile: NormativeProfileId;
    historicalStartWarning?: string;
    historicalEndWarning?: string;
    gaactaBeforeStartWarning?: string;
    gaactaNotes: string[];
    gaactaVacationNote?: string;
    gaactaThirteenthNotes?: readonly string[];
  };
  occupationalPay: {
    usesCjfCommissionReference: boolean;
    externalBaseWithoutLimit: boolean;
    notice?: string;
    gasCumulationUnsettledOrgan?: string;
    insalubridadeNormBadge: string;
    dangerPayNormativeProfile: 'cjf' | 'mpu' | 'generic';
    ionizingRadiationEnabled: boolean;
    inaccumulableOccupationalModalities: boolean;
  };
  gecc: {
    normativeProfile: GeccNormativeProfileId;
    normBadge: string;
  };
  birthAllowance: {
    normativeProfile: NormativeProfileId;
    normBadge: string;
  };
  healthPlan: {
    normativeProfile: 'mpu' | 'stm' | 'generic';
    planName: string;
    normBadge: string;
  };
  healthAssistance: HealthAssistanceCapabilitiesConfig;
  housingAllowance: {
    normativeProfile: 'mpu' | 'generic';
    normBadge: string;
  };
  benefits: {
    normativeProfile: 'stm' | 'cjf' | 'pju_generic' | 'mpu' | 'generic';
    showPjuJointOrdinances: boolean;
    proportionalFoodLabelTag: string;
    transportByAttendanceFrom?: string;
  };
  personalAdvantages: {
    atsHelpVariant?: 'jmu-cjf';
  };
  abateTeto: {
    allowSubstitutionEstimate: boolean;
  };
  aq: {
    mode: AqMode;
    normativeProfile: AqNormativeProfileId;
    titleOptions: AqSelectOption[];
    vrTitleOptions: AqSelectOption[];
    vrTrainingOptions: AqSelectOption[];
    trainingOptions: AqSelectOption[];
  };
  specificGratification: {
    options: SpecificGratificationOptionId[];
    normativeProfile: CareerNormativeProfileId;
  };
  career: {
    normativeProfile: CareerNormativeProfileId;
    functionFieldLabel: string;
    functionShortLabel: string;
    careerLawLabel: string;
    careerLawUrl: string;
    adjustmentLawLabel: string;
    adjustmentLawUrl: string;
  };
}
