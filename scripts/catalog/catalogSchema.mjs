export const ALLOWED_SPHERES = ['federal', 'estadual', 'distrital', 'municipal'];

export const ALLOWED_STATUSES = ['active', 'beta', 'coming_soon', 'archived'];

export const ALLOWED_REMUNERATION_MODEL_TYPES = [
  'activity_gratification',
  'subsidy',
  'performance_points',
];

export const ALLOWED_BRANCHES = [
  'pju',
  'mpu',
  'legislativo',
  'executivo',
  'estadual',
  'distrital',
  'municipal',
];

export const BRANCH_TO_EXPECTED_POWER = {
  pju: 'PJU',
  mpu: 'MPU',
  legislativo: 'LEGISLATIVO',
  executivo: 'EXECUTIVO',
};

export const REQUIRED_SHEET_FIELDS = [
  'org_slug',
  'org_name',
  'short_name',
  'power_name',
  'sphere',
  'branch',
  'status',
  'description',
  'display_order',
  'configuration',
];

export const FORBIDDEN_CONFIGURATION_KEYS = [
  'ir_tables',
  'pss_tables',
  'tax_tables',
  'deducao_dependente',
  'federal_max_basic_salary_reference',
  'constitutional_ceiling_reference',
  'penosidade_pay',
  'salary_tables',
  'funcoes_tables',
  'benefits',
  'adjustment_schedule',
  'career_catalog',
];

export const ALLOWED_ORG_CAPABILITY_SECTIONS = [
  'dailies',
  'overtime',
  'nightShiftHelp',
  'substitution',
  'transportIndemnity',
  'specialCompensation',
  'occupationalPay',
  'gecc',
  'birthAllowance',
  'healthPlan',
  'healthAssistance',
  'housingAllowance',
  'benefits',
  'personalAdvantages',
  'abateTeto',
  'aq',
  'specificGratification',
  'career',
];

const ALLOWED_EMBARKATION_MODES = ['selector', 'segments'];
const ALLOWED_NORM_PROFILES = ['stm', 'cjf', 'generic'];
const ALLOWED_DAILIES_NORM_PROFILES = ['stm', 'cjf', 'mpu', 'generic'];
const ALLOWED_GECC_NORM_PROFILES = ['stm', 'cjf', 'mpu', 'generic'];
const ALLOWED_NIGHT_SHIFT_NORM_PROFILES = ['stm', 'cjf', 'mpu', 'generic'];
const ALLOWED_BENEFITS_NORM_PROFILES = ['stm', 'cjf', 'pju_generic', 'mpu', 'generic'];
const ALLOWED_MPU_OR_GENERIC_NORM_PROFILES = ['mpu', 'generic'];
const ALLOWED_DANGER_PAY_NORM_PROFILES = ['cjf', 'mpu', 'generic'];
const ALLOWED_ATS_HELP_VARIANTS = ['jmu-cjf'];
const ALLOWED_AQ_MODES = ['pju_vr_transition', 'percentage'];
const ALLOWED_CAREER_NORM_PROFILES = ['pju', 'mpu', 'generic'];
const ALLOWED_SPECIFIC_GRAT_OPTIONS = ['gae', 'gas', 'gas_pesquisa', 'pericia', 'projeto'];
const ALLOWED_ASSISTED_AUTHORITY_IDS = [
  'ministro_cjf',
  'ministro_stm',
  'desembargador_trf',
  'juiz_federal',
  'juiz_militar',
  'desembargador_trt',
  'juiz_trabalho',
  'ministro_tse',
  'desembargador_tjdft',
  'juiz_tjdft',
  'ministro_stf',
  'ministro_stj',
  'juiz_stj',
  'pgr_subprocurador',
  'procurador_regional',
  'procurador_republica',
];

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const isPlainObject = (value) =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isNonEmptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

function validateEnumField(obj, field, allowed, label, errors) {
  if (obj[field] === undefined) return;
  if (typeof obj[field] !== 'string' || !allowed.includes(obj[field])) {
    errors.push(
      `${label}.${field} invalido: "${String(obj[field])}" (permitidos: ${allowed.join(', ')})`
    );
  }
}

function validateBooleanField(obj, field, label, errors) {
  if (obj[field] !== undefined && typeof obj[field] !== 'boolean') {
    errors.push(`${label}.${field} deve ser booleano`);
  }
}

function validatePositiveIntOrNumberField(obj, field, label, errors) {
  if (obj[field] !== undefined && (typeof obj[field] !== 'number' || !Number.isFinite(obj[field]) || obj[field] <= 0)) {
    errors.push(`${label}.${field} deve ser numero positivo`);
  }
}

function validateDailiesCapabilities(dailies, label, errors) {
  if (!isPlainObject(dailies)) {
    errors.push(`${label}.dailies deve ser um objeto JSON`);
    return;
  }
  validateEnumField(dailies, 'embarkationMode', ALLOWED_EMBARKATION_MODES, `${label}.dailies`, errors);
  validateBooleanField(dailies, 'enabled', `${label}.dailies`, errors);
  validateBooleanField(dailies, 'teamRate', `${label}.dailies`, errors);
  validateEnumField(dailies, 'normProfile', ALLOWED_DAILIES_NORM_PROFILES, `${label}.dailies`, errors);
  validateEnumField(
    dailies,
    'defaultAssistedAuthority',
    ALLOWED_ASSISTED_AUTHORITY_IDS,
    `${label}.dailies`,
    errors
  );

  if (dailies.assistedAuthorities !== undefined) {
    if (!Array.isArray(dailies.assistedAuthorities) || dailies.assistedAuthorities.length === 0) {
      errors.push(`${label}.dailies.assistedAuthorities deve ser um array nao vazio`);
    } else {
      dailies.assistedAuthorities.forEach((item, index) => {
        if (!isPlainObject(item)) {
          errors.push(`${label}.dailies.assistedAuthorities[${index}] deve ser um objeto`);
          return;
        }
        if (typeof item.id !== 'string' || !ALLOWED_ASSISTED_AUTHORITY_IDS.includes(item.id)) {
          errors.push(
            `${label}.dailies.assistedAuthorities[${index}].id invalido: "${String(item.id)}"`
          );
        }
        if (!isNonEmptyString(item.label)) {
          errors.push(`${label}.dailies.assistedAuthorities[${index}].label obrigatorio`);
        }
      });
    }
  }
}

function validateOvertimeCapabilities(overtime, label, errors) {
  if (!isPlainObject(overtime)) {
    errors.push(`${label}.overtime deve ser um objeto JSON`);
    return;
  }
  validatePositiveIntOrNumberField(overtime, 'defaultWeeklyHours', `${label}.overtime`, errors);
  validatePositiveIntOrNumberField(overtime, 'defaultDivisor', `${label}.overtime`, errors);
  validatePositiveIntOrNumberField(overtime, 'monthlyHourCap', `${label}.overtime`, errors);
  validatePositiveIntOrNumberField(overtime, 'recessMonthlyHourCap', `${label}.overtime`, errors);

  if (overtime.weeklyHoursPresets !== undefined) {
    if (!Array.isArray(overtime.weeklyHoursPresets) || overtime.weeklyHoursPresets.length === 0) {
      errors.push(`${label}.overtime.weeklyHoursPresets deve ser um array nao vazio`);
    } else {
      overtime.weeklyHoursPresets.forEach((preset, idx) => {
        if (!isPlainObject(preset)) {
          errors.push(`${label}.overtime.weeklyHoursPresets[${idx}] deve ser um objeto`);
          return;
        }
        validatePositiveIntOrNumberField(preset, 'hours', `${label}.overtime.weeklyHoursPresets[${idx}]`, errors);
        validatePositiveIntOrNumberField(preset, 'divisor', `${label}.overtime.weeklyHoursPresets[${idx}]`, errors);
        if (!isNonEmptyString(preset.label)) {
          errors.push(`${label}.overtime.weeklyHoursPresets[${idx}].label obrigatorio`);
        }
      });
    }
  }
}

export function validateOrgCapabilities(capabilities, label = 'configuration.org_capabilities') {
  const errors = [];
  if (!isPlainObject(capabilities)) {
    return [`${label} deve ser um objeto JSON`];
  }

  for (const key of Object.keys(capabilities)) {
    if (!ALLOWED_ORG_CAPABILITY_SECTIONS.includes(key)) {
      errors.push(`${label} contem secao desconhecida: "${key}"`);
    }
  }

  if (capabilities.dailies !== undefined) {
    validateDailiesCapabilities(capabilities.dailies, label, errors);
  }
  if (capabilities.overtime !== undefined) {
    validateOvertimeCapabilities(capabilities.overtime, label, errors);
  }
  if (capabilities.nightShiftHelp !== undefined) {
    if (!isPlainObject(capabilities.nightShiftHelp)) {
      errors.push(`${label}.nightShiftHelp deve ser um objeto JSON`);
    } else {
      validateEnumField(
        capabilities.nightShiftHelp,
        'normProfile',
        ALLOWED_NIGHT_SHIFT_NORM_PROFILES,
        `${label}.nightShiftHelp`,
        errors
      );
    }
  }
  if (capabilities.transportIndemnity !== undefined) {
    if (!isPlainObject(capabilities.transportIndemnity)) {
      errors.push(`${label}.transportIndemnity deve ser um objeto JSON`);
    } else {
      validateBooleanField(
        capabilities.transportIndemnity,
        'allowCommissionedAdHoc',
        `${label}.transportIndemnity`,
        errors
      );
    }
  }
  if (capabilities.specialCompensation !== undefined) {
    if (!isPlainObject(capabilities.specialCompensation)) {
      errors.push(`${label}.specialCompensation deve ser um objeto JSON`);
    } else {
      validateBooleanField(
        capabilities.specialCompensation,
        'gaactaAvailable',
        `${label}.specialCompensation`,
        errors
      );
      validateBooleanField(
        capabilities.specialCompensation,
        'historicalLicenseAvailable',
        `${label}.specialCompensation`,
        errors
      );
      validateEnumField(
        capabilities.specialCompensation,
        'normativeProfile',
        ALLOWED_NORM_PROFILES,
        `${label}.specialCompensation`,
        errors
      );
    }
  }
  if (capabilities.occupationalPay !== undefined) {
    if (!isPlainObject(capabilities.occupationalPay)) {
      errors.push(`${label}.occupationalPay deve ser um objeto JSON`);
    } else {
      validateBooleanField(
        capabilities.occupationalPay,
        'usesCjfCommissionReference',
        `${label}.occupationalPay`,
        errors
      );
      validateBooleanField(
        capabilities.occupationalPay,
        'externalBaseWithoutLimit',
        `${label}.occupationalPay`,
        errors
      );
      validateEnumField(
        capabilities.occupationalPay,
        'dangerPayNormativeProfile',
        ALLOWED_DANGER_PAY_NORM_PROFILES,
        `${label}.occupationalPay`,
        errors
      );
      validateBooleanField(
        capabilities.occupationalPay,
        'ionizingRadiationEnabled',
        `${label}.occupationalPay`,
        errors
      );
      validateBooleanField(
        capabilities.occupationalPay,
        'inaccumulableOccupationalModalities',
        `${label}.occupationalPay`,
        errors
      );
    }
  }
  if (capabilities.gecc !== undefined) {
    if (!isPlainObject(capabilities.gecc)) {
      errors.push(`${label}.gecc deve ser um objeto JSON`);
    } else {
      validateEnumField(
        capabilities.gecc,
        'normativeProfile',
        ALLOWED_GECC_NORM_PROFILES,
        `${label}.gecc`,
        errors
      );
    }
  }
  if (capabilities.birthAllowance !== undefined) {
    if (!isPlainObject(capabilities.birthAllowance)) {
      errors.push(`${label}.birthAllowance deve ser um objeto JSON`);
    } else {
      validateEnumField(
        capabilities.birthAllowance,
        'normativeProfile',
        ALLOWED_NORM_PROFILES,
        `${label}.birthAllowance`,
        errors
      );
    }
  }
  if (capabilities.healthPlan !== undefined) {
    if (!isPlainObject(capabilities.healthPlan)) {
      errors.push(`${label}.healthPlan deve ser um objeto JSON`);
    } else {
      validateEnumField(
        capabilities.healthPlan,
        'normativeProfile',
        ['mpu', 'stm', 'generic'],
        `${label}.healthPlan`,
        errors
      );
    }
  }
  if (capabilities.healthAssistance !== undefined) {
    if (!isPlainObject(capabilities.healthAssistance)) {
      errors.push(`${label}.healthAssistance deve ser um objeto JSON`);
    }
  }
  if (capabilities.housingAllowance !== undefined) {
    if (!isPlainObject(capabilities.housingAllowance)) {
      errors.push(`${label}.housingAllowance deve ser um objeto JSON`);
    } else {
      validateEnumField(
        capabilities.housingAllowance,
        'normativeProfile',
        ALLOWED_MPU_OR_GENERIC_NORM_PROFILES,
        `${label}.housingAllowance`,
        errors
      );
    }
  }
  if (capabilities.benefits !== undefined) {
    if (!isPlainObject(capabilities.benefits)) {
      errors.push(`${label}.benefits deve ser um objeto JSON`);
    } else {
      validateEnumField(
        capabilities.benefits,
        'normativeProfile',
        ALLOWED_BENEFITS_NORM_PROFILES,
        `${label}.benefits`,
        errors
      );
      validateBooleanField(
        capabilities.benefits,
        'showPjuJointOrdinances',
        `${label}.benefits`,
        errors
      );
      const from = capabilities.benefits.transportByAttendanceFrom;
      if (from !== undefined) {
        const date = new Date(`${from}T00:00:00Z`);
        if (typeof from !== 'string' || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== from) {
          errors.push(`${label}.benefits.transportByAttendanceFrom deve ser uma data ISO (AAAA-MM-DD)`);
        }
      }
    }
  }
  if (capabilities.personalAdvantages !== undefined) {
    if (!isPlainObject(capabilities.personalAdvantages)) {
      errors.push(`${label}.personalAdvantages deve ser um objeto JSON`);
    } else {
      validateEnumField(
        capabilities.personalAdvantages,
        'atsHelpVariant',
        ALLOWED_ATS_HELP_VARIANTS,
        `${label}.personalAdvantages`,
        errors
      );
    }
  }
  if (capabilities.abateTeto !== undefined) {
    if (!isPlainObject(capabilities.abateTeto)) {
      errors.push(`${label}.abateTeto deve ser um objeto JSON`);
    } else {
      validateBooleanField(
        capabilities.abateTeto,
        'allowSubstitutionEstimate',
        `${label}.abateTeto`,
        errors
      );
    }
  }
  if (capabilities.aq !== undefined) {
    if (!isPlainObject(capabilities.aq)) {
      errors.push(`${label}.aq deve ser um objeto JSON`);
    } else {
      validateEnumField(capabilities.aq, 'mode', ALLOWED_AQ_MODES, `${label}.aq`, errors);
      validateEnumField(
        capabilities.aq,
        'normativeProfile',
        ALLOWED_CAREER_NORM_PROFILES,
        `${label}.aq`,
        errors
      );
      for (const listField of ['titleOptions', 'trainingOptions']) {
        const list = capabilities.aq[listField];
        if (list !== undefined) {
          if (!Array.isArray(list) || list.length === 0) {
            errors.push(`${label}.aq.${listField} deve ser um array nao vazio`);
          } else {
            list.forEach((opt, idx) => {
              if (!isPlainObject(opt)) {
                errors.push(`${label}.aq.${listField}[${idx}] deve ser um objeto`);
                return;
              }
              if (typeof opt.value !== 'number' || !Number.isFinite(opt.value) || opt.value < 0) {
                errors.push(`${label}.aq.${listField}[${idx}].value deve ser numero >= 0`);
              }
              if (!isNonEmptyString(opt.label)) {
                errors.push(`${label}.aq.${listField}[${idx}].label obrigatorio`);
              }
            });
          }
        }
      }
    }
  }
  if (capabilities.specificGratification !== undefined) {
    if (!isPlainObject(capabilities.specificGratification)) {
      errors.push(`${label}.specificGratification deve ser um objeto JSON`);
    } else {
      validateEnumField(
        capabilities.specificGratification,
        'normativeProfile',
        ALLOWED_CAREER_NORM_PROFILES,
        `${label}.specificGratification`,
        errors
      );
      if (capabilities.specificGratification.options !== undefined) {
        if (!Array.isArray(capabilities.specificGratification.options) || capabilities.specificGratification.options.length === 0) {
          errors.push(`${label}.specificGratification.options deve ser um array nao vazio`);
        } else {
          capabilities.specificGratification.options.forEach((opt, idx) => {
            if (typeof opt !== 'string' || !ALLOWED_SPECIFIC_GRAT_OPTIONS.includes(opt)) {
              errors.push(`${label}.specificGratification.options[${idx}] invalido: "${String(opt)}"`);
            }
          });
        }
      }
    }
  }
  if (capabilities.career !== undefined) {
    if (!isPlainObject(capabilities.career)) {
      errors.push(`${label}.career deve ser um objeto JSON`);
    } else {
      validateEnumField(
        capabilities.career,
        'normativeProfile',
        ALLOWED_CAREER_NORM_PROFILES,
        `${label}.career`,
        errors
      );
    }
  }

  return errors;
}

export function validateCatalogSheet(sheet, context = {}) {
  const label = context.filePath || sheet?.org_slug || 'ficha';
  const errors = [];

  if (!isPlainObject(sheet)) {
    return [`[${label}] O conteudo da ficha deve ser um objeto JSON`];
  }

  for (const field of REQUIRED_SHEET_FIELDS) {
    if (!(field in sheet) || sheet[field] === undefined) {
      errors.push(`[${label}] Campo obrigatorio ausente: "${field}"`);
    }
  }

  for (const key of Object.keys(sheet)) {
    if (!REQUIRED_SHEET_FIELDS.includes(key)) {
      errors.push(`[${label}] Campo nao permitido na raiz da ficha: "${key}"`);
    }
  }

  if (typeof sheet.org_slug !== 'string' || !SLUG_REGEX.test(sheet.org_slug)) {
    errors.push(`[${label}] org_slug invalido: "${String(sheet.org_slug)}" (use kebab-case minusculo)`);
  } else if (context.expectedSlug && sheet.org_slug !== context.expectedSlug) {
    errors.push(
      `[${label}] org_slug "${sheet.org_slug}" diverge do nome do arquivo "${context.expectedSlug}.json"`
    );
  }

  if (!isNonEmptyString(sheet.org_name)) {
    errors.push(`[${label}] org_name obrigatorio`);
  }
  if (!isNonEmptyString(sheet.short_name)) {
    errors.push(`[${label}] short_name obrigatorio`);
  }
  if (!isNonEmptyString(sheet.power_name)) {
    errors.push(`[${label}] power_name obrigatorio`);
  }

  if (typeof sheet.sphere !== 'string' || !ALLOWED_SPHERES.includes(sheet.sphere)) {
    errors.push(
      `[${label}] sphere invalida: "${String(sheet.sphere)}" (permitidas: ${ALLOWED_SPHERES.join(', ')})`
    );
  }

  if (typeof sheet.branch !== 'string' || !ALLOWED_BRANCHES.includes(sheet.branch)) {
    errors.push(
      `[${label}] branch invalida: "${String(sheet.branch)}" (permitidas: ${ALLOWED_BRANCHES.join(', ')})`
    );
  } else {
    if (context.expectedBranch && sheet.branch !== context.expectedBranch) {
      errors.push(
        `[${label}] branch "${sheet.branch}" diverge da pasta "${context.expectedBranch}"`
      );
    }
    if (sheet.branch === 'estadual' && sheet.sphere !== 'estadual') {
      errors.push(
        `[${label}] branch "estadual" exige sphere "estadual" (recebido: "${String(sheet.sphere)}")`
      );
    }
    const expectedPower = BRANCH_TO_EXPECTED_POWER[sheet.branch];
    if (expectedPower && isNonEmptyString(sheet.power_name) && sheet.power_name !== expectedPower) {
      errors.push(
        `[${label}] power_name "${sheet.power_name}" incompatível com branch "${sheet.branch}" (esperado: "${expectedPower}")`
      );
    }
  }

  if (typeof sheet.status !== 'string' || !ALLOWED_STATUSES.includes(sheet.status)) {
    errors.push(
      `[${label}] status invalido: "${String(sheet.status)}" (permitidos: ${ALLOWED_STATUSES.join(', ')})`
    );
  }

  if (sheet.description !== null && typeof sheet.description !== 'string') {
    errors.push(`[${label}] description deve ser string ou null`);
  } else if (typeof sheet.description === 'string' && sheet.description.trim().length === 0) {
    errors.push(`[${label}] description nao pode ser string vazia (use texto ou null)`);
  }

  if (
    typeof sheet.display_order !== 'number' ||
    !Number.isInteger(sheet.display_order) ||
    sheet.display_order < 0
  ) {
    errors.push(`[${label}] display_order deve ser inteiro >= 0`);
  }

  if (!isPlainObject(sheet.configuration)) {
    errors.push(`[${label}] configuration deve ser um objeto JSON`);
  } else {
    for (const forbidden of FORBIDDEN_CONFIGURATION_KEYS) {
      if (forbidden in sheet.configuration) {
        errors.push(
          `[${label}] configuration contem chave proibida de camada superior: "${forbidden}"`
        );
      }
    }

    if (sheet.configuration.org_capabilities !== undefined) {
      const capErrors = validateOrgCapabilities(
        sheet.configuration.org_capabilities,
        `[${label}] configuration.org_capabilities`
      );
      errors.push(...capErrors);
    }

    if (sheet.configuration.remuneration_model !== undefined) {
      const rm = sheet.configuration.remuneration_model;
      if (!isPlainObject(rm)) {
        errors.push(`[${label}] configuration.remuneration_model deve ser um objeto JSON`);
      } else {
        validateEnumField(
          rm,
          'type',
          ALLOWED_REMUNERATION_MODEL_TYPES,
          `[${label}] configuration.remuneration_model`,
          errors
        );
        if (rm.type === undefined) {
          errors.push(`[${label}] configuration.remuneration_model.type obrigatorio`);
        }
      }
    }
  }

  return errors;
}

export function serializeCatalogSheet(sheet) {
  const ordered = {};
  for (const field of REQUIRED_SHEET_FIELDS) {
    ordered[field] = sheet[field];
  }
  return `${JSON.stringify(ordered, null, 2)}\n`;
}
