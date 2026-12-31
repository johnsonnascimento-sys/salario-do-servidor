import { getGasPesquisaRate } from '../../utils/gratificationSelection';
import { GAACTA_THIRTEENTH_NOTES, GAACTA_VACATION_NOTES } from '../../utils/gaactaTexts';
import type {
  AssistedAuthorityOption,
  CourtConfig,
  DailiesConfig,
  DiariasAutoridadeAssistida,
  ResolvedOrgCapabilities,
} from '../../types';
import {
  DEFAULT_SPECIFIC_GRATIFICATION_OPTIONS,
  MPU_2026_ADJUSTMENT_LAW_URL,
  MPU_CAREER_LAW_URL,
  PJU_2026_ADJUSTMENT_LAW_URL,
  PJU_CAREER_LAW_URL,
} from './orgCapabilityDefaults';

const JMU_AUTHORITIES: AssistedAuthorityOption[] = [
  { id: 'ministro_stm', label: 'Ministro do STM' },
  { id: 'juiz_federal', label: 'Juiz Federal da JMU / Substituto' },
];

const CJF_AUTHORITIES: AssistedAuthorityOption[] = [
  { id: 'desembargador_trf', label: 'Desembargador Federal / Membro do TRF' },
  { id: 'juiz_federal', label: 'Juiz Federal / Substituto' },
  { id: 'ministro_cjf', label: 'Ministro / Membro do CJF' },
];

const MPU_AUTHORITIES: AssistedAuthorityOption[] = [
  { id: 'pgr_subprocurador', label: 'PGR / PG de Ramo / Subprocurador-Geral', rateKey: 'pgr' },
  { id: 'procurador_regional', label: 'Procurador Regional / Procurador de Justiça', rateKey: 'procurador_regional' },
  { id: 'procurador_republica', label: 'Procurador da República / Trabalho / Promotor', rateKey: 'procurador_republica' },
];

export const resolveDailiesCapabilities = (
  dailiesConfig?: DailiesConfig
): ResolvedOrgCapabilities['dailies'] => {
  const enabled = dailiesConfig?.enabled !== false;
  const normProfile = dailiesConfig?.normProfile ?? 'generic';
  const embarkationMode = dailiesConfig?.embarkationMode ?? (normProfile === 'cjf' ? 'segments' : 'selector');
  const assistedAuthorities = dailiesConfig?.assistedAuthorities?.length
    ? dailiesConfig.assistedAuthorities
    : normProfile === 'stm'
      ? JMU_AUTHORITIES
      : normProfile === 'mpu'
        ? MPU_AUTHORITIES
        : CJF_AUTHORITIES;
  const defaultAssistedAuthority = dailiesConfig?.defaultAssistedAuthority ?? (
    normProfile === 'stm'
      ? 'ministro_stm'
      : normProfile === 'mpu'
        ? 'pgr_subprocurador'
        : 'desembargador_trf'
  );

  return {
    enabled,
    embarkationMode,
    assistedAuthorities,
    defaultAssistedAuthority,
    normProfile,
  };
};

export const isDailiesEnabled = (config?: CourtConfig | null): boolean =>
  Boolean(config?.dailies && config.dailies.enabled !== false && config.capabilities?.dailies?.enabled !== false);

export const isVrAqPeriod = (periodo: number, config?: CourtConfig | null): boolean => {
  const mode = config?.capabilities?.aq?.mode ?? config?.aqRules?.mode ?? 'pju_vr_transition';
  if (mode === 'percentage') return false;
  return periodo >= 1;
};

/** Título em percentual permitido ao cargo, conforme `careers` no cadastro da opção. */
export const isAqTitleAllowedForCareer = (
  titleOptions: ResolvedOrgCapabilities['aq']['titleOptions'] | undefined,
  cargo: string,
  value?: number,
): boolean => {
  const percent = Number(value);
  // Simulações antigas guardam o percentual inteiro (5) em vez da fração (0,05).
  const option = titleOptions?.find((item) => item.value > 0 && (item.value === percent || item.value * 100 === percent));
  return !option?.careers?.length || option.careers.includes(cargo);
};

// Portaria PGR/MPU nº 90/2019: Gratificação de Perícia é privativa de Analista do MPU.
export const isSpecificGratificationAllowedForCareer = (
  profile: ResolvedOrgCapabilities['specificGratification']['normativeProfile'] | undefined,
  cargo: string,
  tipo?: string | null,
): boolean => profile !== 'mpu' || tipo !== 'pericia' || cargo === 'analista';

export const normalizeAssistedAuthority = (
  raw: string | undefined,
  dailiesCap: ResolvedOrgCapabilities['dailies']
): DiariasAutoridadeAssistida => {
  const allowedIds = new Set(dailiesCap.assistedAuthorities.map((item) => item.id));
  if (raw === 'juiz_militar' && allowedIds.has('juiz_federal')) {
    return 'juiz_federal';
  }
  if (raw && allowedIds.has(raw as DiariasAutoridadeAssistida)) {
    return raw as DiariasAutoridadeAssistida;
  }
  if (dailiesCap.normProfile === 'stm') {
    return raw === 'juiz_federal' || raw === 'juiz_militar' ? 'juiz_federal' : dailiesCap.defaultAssistedAuthority;
  }
  if (raw === 'ministro_stm' && allowedIds.has('ministro_cjf')) {
    return 'ministro_cjf';
  }
  return dailiesCap.defaultAssistedAuthority;
};

/**
 * Resolve capacidades declarativas do órgão com prioridade estrita:
 * 1. `config.capabilities` (declarado no banco/JSONB)
 * 2. Sinais estruturais da própria configuração (`payrollRules`, `gaactaRules`, `dailies`, etc.)
 * 3. Padrões genéricos compartilhados.
 */
export const resolveOrgCapabilities = (
  config?: CourtConfig | null
): ResolvedOrgCapabilities => {
  const caps = config?.capabilities;

  const powerName = (config?.powerName ?? '').toUpperCase();

  // 1. Diárias
  const mergedDailiesConfig: DailiesConfig | undefined = config?.dailies || caps?.dailies
    ? {
        rates: config?.dailies?.rates ?? {},
        embarkationAdditional: config?.dailies?.embarkationAdditional ?? { completo: 0, metade: 0 },
        externalGloss: config?.dailies?.externalGloss ?? { hospedagem: 0, alimentacao: 0, transporte: 0 },
        ...config?.dailies,
        enabled: caps?.dailies?.enabled ?? config?.dailies?.enabled,
        embarkationMode: caps?.dailies?.embarkationMode ?? config?.dailies?.embarkationMode,
        assistedAuthorities: caps?.dailies?.assistedAuthorities ?? config?.dailies?.assistedAuthorities,
        defaultAssistedAuthority: caps?.dailies?.defaultAssistedAuthority ?? config?.dailies?.defaultAssistedAuthority,
        normProfile: caps?.dailies?.normProfile ?? config?.dailies?.normProfile,
      }
    : undefined;
  const dailies = resolveDailiesCapabilities(mergedDailiesConfig);

  // 2. Horas extras
  const configuredDivisor = config?.payrollRules?.overtimeMonthHours;
  const inferredWeeklyHours = caps?.overtime?.defaultWeeklyHours
    ?? (configuredDivisor && configuredDivisor > 0 ? Math.round((configuredDivisor / 30) * 6) : undefined)
    ?? 0;
  const defaultDivisor = caps?.overtime?.defaultDivisor
    ?? (configuredDivisor && configuredDivisor > 0 ? configuredDivisor : undefined)
    ?? 0;
  const monthlyHourCap = caps?.overtime?.monthlyHourCap;
  const weeklyHoursPresets = caps?.overtime?.weeklyHoursPresets ?? [];
  const nightNormProfile = caps?.nightShiftHelp?.normProfile ?? 'generic';
  const commissionBlockTitle = caps?.nightShiftHelp?.commissionBlockTitle
    ?? (nightNormProfile === 'cjf'
      ? 'Vedado para titular de FC ou CJ (Art. 52 da Resolução CJF nº 4/2008)'
      : 'Vedado para titular de FC ou CJ');
  const commissionBlockMessage = caps?.nightShiftHelp?.commissionBlockMessage
    ?? (nightNormProfile === 'cjf'
      ? 'Na Justiça Federal, não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada. O cálculo continua liberado para fins de simulação.'
      : 'Não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada. O cálculo continua liberado para fins de simulação.');

  const scNormProfile = caps?.specialCompensation?.normativeProfile ?? 'generic';
  const gaactaAvailable = caps?.specialCompensation?.gaactaAvailable ?? Boolean(config?.gaactaRules?.enabled);
  const localCompensatoryLeaveId = caps?.specialCompensation?.localCompensatoryLeaveId
    ?? (config?.compensatoryLeaveRules?.versions?.some((rule) => rule.id === 'lotacao_bage') ? 'lotacao_bage' : undefined);

  const geccNormProfile = caps?.gecc?.normativeProfile ?? 'generic';
  const geccNormBadge = caps?.gecc?.normBadge
    ?? (geccNormProfile === 'cjf'
      ? 'Resolução CJF nº 835/2023'
      : geccNormProfile === 'stm'
        ? 'ATN STM nº 31/2011, alterado pelo ATN STM nº 37/2013'
        : geccNormProfile === 'mpu'
          ? 'Portaria PGR/MPU nº 652/2012 consolidada · Portaria PGR/MPU nº 170/2024'
          : 'Decreto nº 11.069/2022 / Regulamento do órgão');

  const birthAllowanceNormProfile = caps?.birthAllowance?.normativeProfile ?? 'generic';
  const birthAllowanceNormBadge = caps?.birthAllowance?.normBadge
    ?? (birthAllowanceNormProfile === 'cjf'
      ? 'Resolução CJF nº 2/2008, art. 5º (Res. CJF nº 542/2019)'
      : birthAllowanceNormProfile === 'stm'
        ? 'Ato Normativo STM nº 613/2023, art. 17'
        : 'Lei nº 8.112/1990, art. 196');

  const healthPlanNormProfile = caps?.healthPlan?.normativeProfile ?? 'generic';
  const healthPlanName = caps?.healthPlan?.planName
    ?? config?.healthPlan?.planName
    ?? 'Plano de Saúde';
  const healthPlanNormBadge = caps?.healthPlan?.normBadge
    ?? (healthPlanNormProfile === 'mpu'
      ? 'Boletim de Serviço MPU (08/04/2026) · NCs nº 47 e nº 49/2026'
      : healthPlanNormProfile === 'stm'
        ? 'Res. STM nº 334/2023 · ADs nº 142, 151, 153 e 159/2026'
        : 'Regulamento do órgão');

  const housingAllowanceNormProfile = caps?.housingAllowance?.normativeProfile ?? 'generic';
  const housingAllowanceNormBadge = caps?.housingAllowance?.normBadge
    ?? (housingAllowanceNormProfile === 'mpu'
      ? 'Portaria PGR/MPU nº 7/2025 (Anexo I) · Portaria PGR/MPU nº 653/2013 · Lei nº 8.112/1990'
      : 'Lei nº 8.112/1990, arts. 60-A a 60-E');

  const aqNormProfile = caps?.aq?.normativeProfile ?? (powerName === 'MPU' ? 'mpu' : 'pju');
  const aqMode = caps?.aq?.mode ?? config?.aqRules?.mode ?? (aqNormProfile === 'mpu' ? 'percentage' : 'pju_vr_transition');
  const aqTitleOptions = caps?.aq?.titleOptions?.length ? caps.aq.titleOptions : config?.aqRules?.percentOptions?.titles ?? [];
  const aqTrainingOptions = caps?.aq?.trainingOptions?.length
    ? caps.aq.trainingOptions
    : config?.aqRules?.percentOptions?.training ?? [];

  const specificGratProfile = caps?.specificGratification?.normativeProfile ?? (powerName === 'MPU' ? 'mpu' : 'pju');
  const baseSpecificGratOptions = caps?.specificGratification?.options?.length
    ? caps.specificGratification.options
    : DEFAULT_SPECIFIC_GRATIFICATION_OPTIONS;
  const hasGasPesquisa = getGasPesquisaRate(config) > 0;
  const specificGratOptions = baseSpecificGratOptions
    .filter(option => option !== 'gas_pesquisa')
    .flatMap(option => option === 'gas' && hasGasPesquisa ? [option, 'gas_pesquisa' as const] : [option]);

  const careerProfile = caps?.career?.normativeProfile ?? (powerName === 'MPU' ? 'mpu' : 'pju');
  const isMpuCareer = careerProfile === 'mpu';

  return {
    dailies: { ...dailies, teamRate: caps?.dailies?.teamRate !== false },
    overtime: {
      defaultWeeklyHours: inferredWeeklyHours,
      defaultDivisor,
      monthlyHourCap,
      recessMonthlyHourCap: caps?.overtime?.recessMonthlyHourCap,
      weeklyHoursPresets,
      normBadgePrefix: caps?.overtime?.normBadgePrefix ?? 'Lei nº 8.112/1990, art. 73',
      formulaLabel: caps?.overtime?.formulaLabel ?? 'Fórmula padrão: (Jornada ÷ 6) × 30',
      capNoticeRegular: caps?.overtime?.capNoticeRegular ?? 'no limite mensal regulamentar do órgão',
      capNoticeRecess: caps?.overtime?.capNoticeRecess,
      helpNormReference: caps?.overtime?.helpNormReference ?? 'regulamentação aplicável do órgão',
      nightOvertimeNormReference: caps?.overtime?.nightOvertimeNormReference ?? 'art. 75 da Lei nº 8.112/1990',
      gaactaIncompatibilityReference: caps?.overtime?.gaactaIncompatibilityReference
        ?? (scNormProfile === 'stm' ? 'Res. STM nº 397/2026, art. 6º' : undefined),
      gaactaCumulationNote: caps?.overtime?.gaactaCumulationNote,
      customWeeklyHoursLabel: caps?.overtime?.customWeeklyHoursLabel ?? 'Outra jornada personalizada...',
      notice: caps?.overtime?.notice,
      cededOriginBase: caps?.overtime?.cededOriginBase,
    },
    nightShiftHelp: {
      normProfile: nightNormProfile,
      commissionBlockTitle,
      commissionBlockMessage,
      notice: caps?.nightShiftHelp?.notice,
    },
    substitution: { notice: caps?.substitution?.notice },
    transportIndemnity: {
      allowCommissionedAdHoc: caps?.transportIndemnity?.allowCommissionedAdHoc ?? false,
      eligibilityHelpText: caps?.transportIndemnity?.eligibilityHelpText
        ?? 'Destinada ao Oficial de Justiça Avaliador Federal ou servidor designado ad hoc. Exclua afastamentos e demais impedimentos, inclusive dias incompatíveis com diárias.',
      adHocConfirmationReason: caps?.transportIndemnity?.adHocConfirmationReason
        ?? 'Confirme a designação ad hoc e a atestação da diligência.',
    },
    specialCompensation: {
      gaactaAvailable,
      historicalLicenseAvailable: caps?.specialCompensation?.historicalLicenseAvailable ?? true,
      localCompensatoryLeaveId,
      historicalLicenseTitle: caps?.specialCompensation?.historicalLicenseTitle
        ?? (scNormProfile === 'stm'
          ? 'Licença compensatória — cumulação de acervo (Resolução STM nº 376/2025)'
          : 'Licença compensatória — regime histórico'),
      historicalLicenseToggleLabel: caps?.specialCompensation?.historicalLicenseToggleLabel
        ?? (scNormProfile === 'stm'
          ? 'Incluir licença por cumulação de acervo'
          : 'Incluir licença compensatória histórica'),
      historicalLicenseStart: caps?.specialCompensation?.historicalLicenseStart
        ?? (scNormProfile === 'stm' ? '2025-07' : scNormProfile === 'cjf' ? '2026-01' : undefined),
      historicalLicenseEnd: caps?.specialCompensation?.historicalLicenseEnd
        ?? (scNormProfile === 'stm' || scNormProfile === 'cjf' ? '2026-06' : undefined),
      gaactaStart: caps?.specialCompensation?.gaactaStart
        ?? (scNormProfile === 'stm' || scNormProfile === 'cjf' ? '2026-06' : undefined),
      normativeProfile: scNormProfile,
      historicalStartWarning: caps?.specialCompensation?.historicalStartWarning
        ?? (scNormProfile === 'stm'
          ? 'A Licença Compensatória da Resolução STM nº 376/2025 tem efeitos a partir de julho de 2025.'
          : scNormProfile === 'cjf'
            ? 'O regime histórico de licença compensatória do CJF tem efeitos a partir de janeiro de 2026.'
            : undefined),
      historicalEndWarning: caps?.specialCompensation?.historicalEndWarning
        ?? (scNormProfile === 'stm'
          ? 'Esta competência é posterior ao período da licença por cumulação de acervo (Resolução nº 376/2025). A GAACTA tem efeitos financeiros a partir de junho de 2026.'
          : scNormProfile === 'cjf'
            ? 'Esta competência é posterior ao período do regime histórico de licença compensatória do CJF. A GAACTA tem efeitos financeiros a partir de junho de 2026.'
            : undefined),
      gaactaBeforeStartWarning: caps?.specialCompensation?.gaactaBeforeStartWarning
        ?? (scNormProfile === 'stm' ? 'A GAACTA tem efeitos financeiros na JMU a partir de junho de 2026.' : undefined),
      gaactaNotes: caps?.specialCompensation?.gaactaNotes ?? [],
      gaactaVacationNote: caps?.specialCompensation?.gaactaVacationNote ?? GAACTA_VACATION_NOTES[scNormProfile],
      gaactaThirteenthNotes: caps?.specialCompensation?.gaactaThirteenthNotes ?? GAACTA_THIRTEENTH_NOTES[scNormProfile],
    },
    occupationalPay: {
      usesCjfCommissionReference: caps?.occupationalPay?.usesCjfCommissionReference ?? false,
      externalBaseWithoutLimit: caps?.occupationalPay?.externalBaseWithoutLimit ?? false,
      notice: caps?.occupationalPay?.notice,
      gasCumulationUnsettledOrgan: caps?.occupationalPay?.gasCumulationUnsettledOrgan,
      insalubridadeNormBadge: caps?.occupationalPay?.insalubridadeNormBadge ?? 'Lei nº 8.270/1991, art. 12',
      dangerPayNormativeProfile: caps?.occupationalPay?.dangerPayNormativeProfile ?? 'generic',
      ionizingRadiationEnabled: caps?.occupationalPay?.ionizingRadiationEnabled ?? false,
      inaccumulableOccupationalModalities: caps?.occupationalPay?.inaccumulableOccupationalModalities ?? false,
    },
    gecc: {
      normativeProfile: geccNormProfile,
      normBadge: geccNormBadge,
    },
    birthAllowance: {
      normativeProfile: birthAllowanceNormProfile,
      normBadge: birthAllowanceNormBadge,
    },
    healthPlan: {
      normativeProfile: healthPlanNormProfile,
      planName: healthPlanName,
      normBadge: healthPlanNormBadge,
    },
    healthAssistance: caps?.healthAssistance ?? (
      config?.healthPlan?.enabled || caps?.healthPlan?.planName
        ? { hasSelfManagement: true, selfManagementName: healthPlanName }
        : {}
    ),
    housingAllowance: {
      normativeProfile: housingAllowanceNormProfile,
      normBadge: housingAllowanceNormBadge,
    },
    benefits: {
      normativeProfile: caps?.benefits?.normativeProfile ?? (powerName === 'PJU' ? 'pju_generic' : 'generic'),
      showPjuJointOrdinances: caps?.benefits?.showPjuJointOrdinances ?? (powerName === 'PJU'),
      proportionalFoodLabelTag: caps?.benefits?.proportionalFoodLabelTag
        ?? (config?.orgShortName?.trim() || powerName || 'PJU'),
      transportByAttendanceFrom: caps?.benefits?.transportByAttendanceFrom,
    },
    personalAdvantages: {
      atsHelpVariant: caps?.personalAdvantages?.atsHelpVariant,
    },
    abateTeto: {
      allowSubstitutionEstimate: caps?.abateTeto?.allowSubstitutionEstimate ?? false,
    },
    aq: {
      mode: aqMode,
      normativeProfile: aqNormProfile,
      titleOptions: aqTitleOptions,
      vrTitleOptions: config?.aqRules?.vrMultiples?.titles ?? [],
      vrTrainingOptions: config?.aqRules?.vrMultiples?.training ?? [],
      trainingOptions: aqTrainingOptions,
    },
    specificGratification: {
      options: specificGratOptions,
      normativeProfile: specificGratProfile,
    },
    career: {
      normativeProfile: careerProfile,
      functionFieldLabel: caps?.career?.functionFieldLabel ?? (isMpuCareer ? 'Função / Cargo (FC/CC)' : 'Função (FC/CJ)'),
      functionShortLabel: caps?.career?.functionShortLabel ?? (isMpuCareer ? 'FC/CC' : 'FC/CJ'),
      careerLawLabel: caps?.career?.careerLawLabel ?? (isMpuCareer ? 'Lei nº 13.316/2016' : 'Lei nº 11.416/2006'),
      careerLawUrl: caps?.career?.careerLawUrl ?? (isMpuCareer ? MPU_CAREER_LAW_URL : PJU_CAREER_LAW_URL),
      adjustmentLawLabel: caps?.career?.adjustmentLawLabel ?? (isMpuCareer ? 'Lei nº 15.373/2026' : 'Lei nº 15.293/2025'),
      adjustmentLawUrl: caps?.career?.adjustmentLawUrl ?? (isMpuCareer ? MPU_2026_ADJUSTMENT_LAW_URL : PJU_2026_ADJUSTMENT_LAW_URL),
    },
  };
};
