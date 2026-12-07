import type {
  AssistedAuthorityOption,
  CourtConfig,
  DailiesConfig,
  DiariasAutoridadeAssistida,
  OvertimeWeeklyPreset,
  ResolvedOrgCapabilities,
} from '../../types';

const JMU_AUTHORITIES: AssistedAuthorityOption[] = [
  { id: 'ministro_stm', label: 'Ministro do STM' },
  { id: 'juiz_federal', label: 'Juiz Federal da JMU / Substituto' },
];

const CJF_AUTHORITIES: AssistedAuthorityOption[] = [
  { id: 'desembargador_trf', label: 'Desembargador Federal / Membro de TRF' },
  { id: 'juiz_federal', label: 'Juiz Federal / Substituto' },
  { id: 'ministro_cjf', label: 'Ministro / Membro do CJF' },
];

const JMU_OVERTIME_PRESETS: OvertimeWeeklyPreset[] = [
  { hours: 35, divisor: 175, label: '35h semanais (Divisor 175) — Padrão da JMU (art. 7º, § 1º, I)', shortLabel: '35h semanais (Divisor 175) — Padrão da JMU' },
  { hours: 30, divisor: 150, label: '30h semanais (Divisor 150) — Jornada especial (art. 7º, § 1º, II)' },
  { hours: 20, divisor: 100, label: '20h semanais (Divisor 100) — Jornada especial (art. 7º, § 1º, III)' },
];

const CJF_OVERTIME_PRESETS: OvertimeWeeklyPreset[] = [
  { hours: 40, divisor: 200, label: '40h semanais (Divisor 200) — Padrão da JF (art. 46, § 1º)', shortLabel: '40h semanais (Divisor 200) — Padrão da JF' },
  { hours: 35, divisor: 175, label: '35h semanais (Divisor 175) — Jornada especial de 35h' },
  { hours: 30, divisor: 150, label: '30h semanais (Divisor 150) — Jornada especial de 30h' },
  { hours: 20, divisor: 100, label: '20h semanais (Divisor 100) — Médicos / Odontólogos (Lei 9.436/97)' },
];

const GENERIC_OVERTIME_PRESETS: OvertimeWeeklyPreset[] = [
  { hours: 40, divisor: 200, label: '40h semanais (Divisor 200) — Padrão', shortLabel: '40h semanais (Divisor 200) — Padrão' },
  { hours: 35, divisor: 175, label: '35h semanais (Divisor 175)' },
  { hours: 30, divisor: 150, label: '30h semanais (Divisor 150)' },
  { hours: 20, divisor: 100, label: '20h semanais (Divisor 100)' },
];

const isJmuLegacySlug = (slug: string) => slug === 'jmu' || slug === 'stm';
const isCjfLegacySlug = (slug: string) => slug === 'cjf' || /^trf[1-6]$/.test(slug);

const hasJmuDailiesHints = (dailies?: DailiesConfig, slug?: string) => {
  const normalizedSlug = (dailies?.orgSlug ?? slug ?? '').toLowerCase();
  const branchId = (dailies?.branchId ?? '').toLowerCase();
  const info = dailies?.normativeInfo;
  return Boolean(
    isJmuLegacySlug(normalizedSlug) ||
    isJmuLegacySlug(branchId) ||
    info?.localRuleLabel?.includes('STM') ||
    info?.localRuleLabel?.includes('JMU') ||
    info?.branchRuleLabel?.includes('STM') ||
    info?.branchRuleLabel?.includes('JMU') ||
    info?.notes?.some((note) => note.includes('STM') || note.includes('JMU'))
  );
};

export const resolveDailiesCapabilities = (
  dailiesConfig?: DailiesConfig,
  fallbackSlug?: string
): ResolvedOrgCapabilities['dailies'] => {
  const jmuHint = hasJmuDailiesHints(dailiesConfig, fallbackSlug);
  const cjfHint = !jmuHint && (
    dailiesConfig?.branchId === 'cjf' ||
    isCjfLegacySlug((dailiesConfig?.orgSlug ?? fallbackSlug ?? '').toLowerCase())
  );

  const normProfile = dailiesConfig?.normProfile ?? (jmuHint ? 'stm' : cjfHint ? 'cjf' : 'generic');
  const embarkationMode = dailiesConfig?.embarkationMode ?? (cjfHint ? 'segments' : 'selector');
  const assistedAuthorities = dailiesConfig?.assistedAuthorities?.length
    ? dailiesConfig.assistedAuthorities
    : normProfile === 'stm'
      ? JMU_AUTHORITIES
      : CJF_AUTHORITIES;
  const defaultAssistedAuthority = dailiesConfig?.defaultAssistedAuthority ?? (
    normProfile === 'stm' ? 'ministro_stm' : 'desembargador_trf'
  );

  return {
    embarkationMode,
    assistedAuthorities,
    defaultAssistedAuthority,
    normProfile,
  };
};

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
 * 3. Perfil retrocompatível para JMU/CJF até que a migration esteja aplicada em todos os ambientes
 * 4. Padrão genérico limpo para novos órgãos federais/estaduais.
 */
export const resolveOrgCapabilities = (
  config?: CourtConfig | null,
  fallbackSlug?: string
): ResolvedOrgCapabilities => {
  const slug = (config?.orgSlug ?? fallbackSlug ?? '').trim().toLowerCase();
  const caps = config?.capabilities;

  const isJmuLegacy = isJmuLegacySlug(slug);
  const isCjfLegacy = isCjfLegacySlug(slug);
  const powerName = (config?.powerName ?? '').toUpperCase();

  // 1. Diárias
  const mergedDailiesConfig: DailiesConfig | undefined = config?.dailies || caps?.dailies
    ? {
        rates: config?.dailies?.rates ?? {},
        embarkationAdditional: config?.dailies?.embarkationAdditional ?? { completo: 0, metade: 0 },
        externalGloss: config?.dailies?.externalGloss ?? { hospedagem: 0, alimentacao: 0, transporte: 0 },
        ...config?.dailies,
        embarkationMode: caps?.dailies?.embarkationMode ?? config?.dailies?.embarkationMode,
        assistedAuthorities: caps?.dailies?.assistedAuthorities ?? config?.dailies?.assistedAuthorities,
        defaultAssistedAuthority: caps?.dailies?.defaultAssistedAuthority ?? config?.dailies?.defaultAssistedAuthority,
        normProfile: caps?.dailies?.normProfile ?? config?.dailies?.normProfile,
      }
    : undefined;
  const dailies = resolveDailiesCapabilities(mergedDailiesConfig, slug);

  // 2. Horas extras
  const configuredDivisor = config?.payrollRules?.overtimeMonthHours;
  const inferredWeeklyHours = caps?.overtime?.defaultWeeklyHours
    ?? (configuredDivisor && configuredDivisor > 0 ? Math.round((configuredDivisor / 30) * 6) : undefined)
    ?? (isJmuLegacy ? 35 : 40);
  const defaultDivisor = caps?.overtime?.defaultDivisor
    ?? (configuredDivisor && configuredDivisor > 0 ? configuredDivisor : undefined)
    ?? (isJmuLegacy ? 175 : 200);
  const monthlyHourCap = caps?.overtime?.monthlyHourCap ?? (isJmuLegacy ? 30 : 44);
  const recessMonthlyHourCap = caps?.overtime?.recessMonthlyHourCap ?? (isJmuLegacy ? 50 : undefined);
  const weeklyHoursPresets = caps?.overtime?.weeklyHoursPresets?.length
    ? caps.overtime.weeklyHoursPresets
    : isJmuLegacy
      ? JMU_OVERTIME_PRESETS
      : isCjfLegacy
        ? CJF_OVERTIME_PRESETS
        : GENERIC_OVERTIME_PRESETS;

  const normBadgePrefix = caps?.overtime?.normBadgePrefix
    ?? (isJmuLegacy ? 'Res. STM Nº 374/2025' : isCjfLegacy ? 'Res. CJF Nº 4/2008' : 'Lei nº 8.112/1990, art. 73');
  const formulaLabel = caps?.overtime?.formulaLabel
    ?? (isJmuLegacy
      ? 'Res. STM 374/2025, art. 7º: (Jornada ÷ 6) × 30'
      : isCjfLegacy
        ? 'Res. CJF 4/2008, art. 46: (Jornada ÷ 6) × 30'
        : 'Fórmula padrão: (Jornada ÷ 6) × 30');
  const capNoticeRegular = caps?.overtime?.capNoticeRegular
    ?? (isJmuLegacy
      ? 'no art. 6º, caput da Resolução STM Nº 374/2025 (redação da Resolução STM nº 399/2026; limite de 50h no recesso forense)'
      : isCjfLegacy
        ? 'no art. 45, § 3º da Resolução CJF Nº 4/2008 (redação da Resolução CJF Nº 973/2025)'
        : 'no limite mensal regulamentar do órgão');
  const capNoticeRecess = caps?.overtime?.capNoticeRecess
    ?? (isJmuLegacy ? 'no art. 6º, § 1º da Resolução STM Nº 374/2025 para período de recesso forense' : undefined);

  // 3. Adicional noturno (ajuda)
  const nightNormProfile = caps?.nightShiftHelp?.normProfile ?? (isJmuLegacy ? 'stm' : isCjfLegacy ? 'cjf' : 'generic');
  const commissionBlockTitle = caps?.nightShiftHelp?.commissionBlockTitle
    ?? (nightNormProfile === 'cjf'
      ? 'Vedado para titular de FC ou CJ (Art. 52 da Resolução CJF nº 4/2008)'
      : 'Vedado para titular de FC ou CJ');
  const commissionBlockMessage = caps?.nightShiftHelp?.commissionBlockMessage
    ?? (nightNormProfile === 'cjf'
      ? 'Na Justiça Federal, não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada. O cálculo continua liberado para fins de simulação.'
      : 'Não é permitido o pagamento de adicional noturno a servidor que exerça cargo em comissão ou função comissionada. O cálculo continua liberado para fins de simulação.');

  // 4. Indenização de transporte
  const allowCommissionedAdHoc = caps?.transportIndemnity?.allowCommissionedAdHoc ?? isJmuLegacy;
  const eligibilityHelpText = caps?.transportIndemnity?.eligibilityHelpText
    ?? (isCjfLegacy
      ? 'Destinada ao Analista Judiciário, Área Judiciária, especialidade Oficial de Justiça Avaliador Federal. Exclua férias, licenças, afastamentos e dias usados no cálculo de diárias. É vedado o uso de veículo oficial ou suprimento de fundos para a finalidade.'
      : 'Destinada ao Oficial de Justiça Avaliador Federal ou servidor designado ad hoc. Exclua afastamentos e demais impedimentos, inclusive dias incompatíveis com diárias.');
  const adHocConfirmationReason = caps?.transportIndemnity?.adHocConfirmationReason
    ?? (isJmuLegacy
      ? 'Confirme a designação ad hoc e a atestação da diligência na JMU.'
      : 'Confirme a designação ad hoc e a atestação da diligência.');

  // 5. GAACTA e Licenças Compensatórias
  const scNormProfile = caps?.specialCompensation?.normativeProfile ?? (isJmuLegacy ? 'stm' : isCjfLegacy ? 'cjf' : 'generic');
  const gaactaAvailable = caps?.specialCompensation?.gaactaAvailable
    ?? Boolean(config?.gaactaRules?.enabled || isJmuLegacy || isCjfLegacy);
  const localCompensatoryLeaveId = caps?.specialCompensation?.localCompensatoryLeaveId
    ?? (isJmuLegacy || config?.compensatoryLeaveRules?.versions?.some((rule) => rule.id === 'lotacao_bage')
      ? 'lotacao_bage'
      : undefined);

  // 6. Insalubridade / Periculosidade / Penosidade
  const usesCjfCommissionReference = caps?.occupationalPay?.usesCjfCommissionReference
    ?? (powerName === 'PJU' && isCjfLegacy);
  const insalubridadeNormBadge = caps?.occupationalPay?.insalubridadeNormBadge
    ?? (isCjfLegacy ? 'Resolução CJF nº 4/2008, art. 37' : 'Lei nº 8.270/1991, art. 12');

  // 7. GECC
  const geccNormProfile = caps?.gecc?.normativeProfile ?? (isCjfLegacy ? 'cjf' : isJmuLegacy ? 'stm' : 'generic');
  const geccNormBadge = caps?.gecc?.normBadge
    ?? (geccNormProfile === 'cjf'
      ? 'Resolução CJF nº 835/2023'
      : geccNormProfile === 'stm'
        ? 'ATN STM nº 31/2011, alterado pelo ATN STM nº 37/2013'
        : 'Decreto nº 11.069/2022 / Regulamento do órgão');

  // 8. Benefícios e Vantagens Pessoais
  const benefitsNormProfile = caps?.benefits?.normativeProfile
    ?? (isJmuLegacy ? 'stm' : isCjfLegacy ? 'cjf' : powerName === 'PJU' ? 'pju_generic' : 'generic');

  return {
    dailies,
    overtime: {
      defaultWeeklyHours: inferredWeeklyHours,
      defaultDivisor,
      monthlyHourCap,
      recessMonthlyHourCap,
      weeklyHoursPresets,
      normBadgePrefix,
      formulaLabel,
      capNoticeRegular,
      capNoticeRecess,
      helpNormReference: caps?.overtime?.helpNormReference
        ?? (isJmuLegacy
          ? 'art. 7º da Resolução STM nº 374/2025'
          : isCjfLegacy
            ? 'art. 46 da Resolução CJF nº 4/2008'
            : 'regulamentação aplicável do órgão'),
      nightOvertimeNormReference: caps?.overtime?.nightOvertimeNormReference
        ?? (isJmuLegacy
          ? 'art. 10 do Ato Normativo STM nº 683/2023, com redação dada pelo Ato Normativo nº 737/2024'
          : isCjfLegacy
            ? 'art. 51, caput, §§ 1º e 2º, da Resolução CJF nº 4/2008'
            : 'art. 75 da Lei nº 8.112/1990'),
      gaactaIncompatibilityReference: caps?.overtime?.gaactaIncompatibilityReference ?? 'Res. STM nº 397/2026, art. 6º',
      customWeeklyHoursLabel: caps?.overtime?.customWeeklyHoursLabel
        ?? (isJmuLegacy ? 'Outra jornada personalizada (art. 7º, § 2º)...' : 'Outra jornada personalizada...'),
    },
    nightShiftHelp: {
      normProfile: nightNormProfile,
      commissionBlockTitle,
      commissionBlockMessage,
    },
    transportIndemnity: {
      allowCommissionedAdHoc,
      eligibilityHelpText,
      adHocConfirmationReason,
    },
    specialCompensation: {
      gaactaAvailable,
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
    },
    occupationalPay: {
      usesCjfCommissionReference,
      insalubridadeNormBadge,
      dangerPayNormativeProfile: caps?.occupationalPay?.dangerPayNormativeProfile ?? (isCjfLegacy ? 'cjf' : 'generic'),
    },
    gecc: {
      normativeProfile: geccNormProfile,
      normBadge: geccNormBadge,
    },
    benefits: {
      normativeProfile: benefitsNormProfile,
      showPjuJointOrdinances: caps?.benefits?.showPjuJointOrdinances ?? (isJmuLegacy || isCjfLegacy || powerName === 'PJU'),
      proportionalFoodLabelTag: caps?.benefits?.proportionalFoodLabelTag
        ?? (isJmuLegacy ? 'STM' : config?.orgShortName?.trim() || powerName || 'PJU'),
    },
    personalAdvantages: {
      atsHelpVariant: caps?.personalAdvantages?.atsHelpVariant ?? (isJmuLegacy || isCjfLegacy ? 'jmu-cjf' : undefined),
    },
    abateTeto: {
      allowSubstitutionEstimate: caps?.abateTeto?.allowSubstitutionEstimate ?? isJmuLegacy,
    },
  };
};
