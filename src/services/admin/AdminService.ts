import { supabase } from '../../lib/supabase';
import { readAdminPage, type AdminPage } from './adminPagination';
import { validatePensionConfigurationInput, validatePensionConfigurationChange, validateOrgPensionOverrideChange } from './pensionConfigValidation';
import { isConfigDate, validateConfigStartDate, validateConfigVersionDate } from './configVersionValidation';
import { isPayrollHistoryKey, preservePayrollTableKeys } from './globalConfigHistoryValidation';
import { preserveFederalSalaryReferenceHistory, validateFederalSalaryReference } from './federalSalaryReferenceValidation';
import { DECLARATIVE_PAYROLL_KEYS, isDeclarativePayrollKey, validateDeclarativePayrollConfig } from './remunerationConfigValidation';
import { STATE_CIVIL_CONFIG_KEYS } from './stateCivilConfigValidation';
import {
  GlobalConfig,
  OrgConfig,
  OrgConfigSummary,
  PowerConfig,
  UpsertGlobalConfigDTO,
  UpsertOrgConfigDTO,
  UpsertPowerConfigDTO,
  JsonObject,
} from '../../types/admin';

const isPlainObject = (value: unknown): value is JsonObject => {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
};

const parseJsonIfString = (value: unknown, fieldName: string): JsonObject => {
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (!isPlainObject(parsed)) {
        throw new Error(`${fieldName} deve ser um objeto JSON.`);
      }
      return parsed;
    } catch (err) {
      throw new Error(`${fieldName} invalido: ${(err as Error).message}`);
    }
  }

  if (!isPlainObject(value)) {
    throw new Error(`${fieldName} deve ser um objeto JSON.`);
  }

  return value;
};

const sanitizePayload = <T extends Record<string, unknown>>(payload: T) => {
  return Object.fromEntries(Object.entries(payload).filter(([, value]) => value !== undefined)) as Partial<T>;
};

const isFederalSalaryReferenceKey = (configKey: string) =>
  configKey === 'federal_max_basic_salary_reference' || configKey === 'federal_min_basic_salary_reference';

export class AdminService {
  static async getAdminAccessStatus(): Promise<boolean> {
    const { data, error } = await supabase.rpc('is_admin_user');

    if (error) {
      throw new Error(error.message);
    }

    return Boolean(data);
  }

  static async listGlobalConfigs(): Promise<GlobalConfig[]> {
    const { data, error } = await supabase
      .from('global_config')
      .select('*')
      .order('valid_from', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data || []) as GlobalConfig[];
  }

  static async getGlobalConfigById(id: string): Promise<GlobalConfig | null> {
    const { data, error } = await supabase
      .from('global_config')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }

    return data as GlobalConfig;
  }

  static async upsertGlobalConfig(payload: UpsertGlobalConfigDTO): Promise<GlobalConfig> {
    const configValue = parseJsonIfString(payload.config_value, 'config_value');
    if (isFederalSalaryReferenceKey(payload.config_key)) {
      validateFederalSalaryReference(configValue);
      const { data, error } = await supabase.from('global_config').select('id')
        .eq('config_key', payload.config_key).limit(1);
      if (error) throw new Error('Não foi possível conferir o histórico da referência federal.');
      if (payload.id || data?.length) throw new Error('Use o versionamento para preservar a referência federal existente.');
    }
    const sanitized = sanitizePayload({ ...payload, config_value: configValue });

    const { data, error } = await supabase
      .from('global_config')
      .upsert(sanitized)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data as GlobalConfig;
  }

  static async versionGlobalConfig(payload: UpsertGlobalConfigDTO & { previous_id: string }): Promise<void> {
    const configValue = parseJsonIfString(payload.config_value, 'config_value');
    const isFederalReference = isFederalSalaryReferenceKey(payload.config_key);
    if (isFederalReference || isPayrollHistoryKey(payload.config_key)) {
      const { data: previous, error } = await supabase.from('global_config')
        .select('config_key,config_value,valid_from,valid_to').eq('id', payload.previous_id).single();
      if (error || !previous || previous.config_key !== payload.config_key) {
        throw new Error('Não foi possível conferir a configuração global anterior com a mesma chave.');
      }
      const dateError = validateConfigVersionDate(previous, payload.valid_from);
      if (dateError) throw new Error(dateError);
      if (payload.valid_to != null && (!isConfigDate(payload.valid_to) || payload.valid_to < payload.valid_from)) {
        throw new Error('Informe um fim de vigência válido para a nova versão.');
      }
      if (isFederalReference) {
        preserveFederalSalaryReferenceHistory(previous.config_value, configValue);
      } else {
        preservePayrollTableKeys(payload.config_key, previous.config_value, configValue);
      }
    }
    const { error } = await supabase.rpc('admin_version_global_config', {
      p_previous_id: payload.previous_id,
      p_config_key: payload.config_key,
      p_config_value: configValue,
      p_valid_from: payload.valid_from,
      p_valid_to: payload.valid_to,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  static async listPowerConfigs(): Promise<PowerConfig[]> {
    const { data, error } = await supabase
      .from('power_config')
      .select('*')
      .order('power_name', { ascending: true })
      .order('valid_from', { ascending: false });

    if (error) {
      throw new Error(error.message);
    }

    return (data || []) as PowerConfig[];
  }

  static async upsertPowerConfig(payload: UpsertPowerConfigDTO): Promise<PowerConfig> {
    const configValue = parseJsonIfString(payload.config_value, 'config_value');
    validateDeclarativePayrollConfig(payload.config_key, configValue);
    if (payload.id) {
      const { data: previous, error: readError } = await supabase.from('power_config').select('config_key').eq('id', payload.id).single();
      if (readError || !previous) throw new Error('Não foi possível conferir a configuração anterior.');
      if (payload.config_key === 'previdencia_complementar' || previous.config_key === 'previdencia_complementar') {
        throw new Error('Use o versionamento para alterar uma configuração previdenciária publicada.');
      }
      if (isDeclarativePayrollKey(payload.config_key) || isDeclarativePayrollKey(previous.config_key)) {
        throw new Error('Use o versionamento para alterar uma configuração remuneratória publicada.');
      }
    }
    if (isDeclarativePayrollKey(payload.config_key)) {
      const dateError = validateConfigStartDate(payload.valid_from);
      if (dateError) throw new Error(dateError);
      if (payload.valid_to !== null) throw new Error('A configuração remuneratória deve ser cadastrada como ativa.');
      const { data: history, error: readError } = await supabase.from('power_config').select('valid_to')
        .eq('power_name', payload.power_name).eq('config_key', payload.config_key)
        .order('valid_to', { ascending: false, nullsFirst: true }).limit(1);
      if (readError) throw new Error('Não foi possível conferir o histórico da configuração remuneratória.');
      const previousEnd = history?.[0]?.valid_to;
      if (previousEnd === null) throw new Error('Já existe uma configuração ativa. Use o versionamento.');
      if (previousEnd && payload.valid_from <= previousEnd) {
        throw new Error('A vigência precisa iniciar depois do encerramento da última versão.');
      }
    }
    if (payload.config_key === 'previdencia_complementar') {
      validatePensionConfigurationInput(configValue);
      const { data: existing, error: readError } = await supabase.from('power_config').select('id')
        .eq('power_name', payload.power_name).eq('config_key', payload.config_key).limit(1);
      if (readError) throw new Error('Não foi possível conferir o histórico previdenciário.');
      if (existing?.length) throw new Error('Use o versionamento para preservar a configuração previdenciária existente.');
    }
    const sanitized = sanitizePayload({ ...payload, config_value: configValue });

    const { data, error } = await supabase
      .from('power_config')
      .upsert(sanitized)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data as PowerConfig;
  }

  static async versionPowerConfig(payload: UpsertPowerConfigDTO & { previous_id: string }): Promise<void> {
    const configValue = parseJsonIfString(payload.config_value, 'config_value');
    validateDeclarativePayrollConfig(payload.config_key, configValue);
    const { data: previous, error: readError } = await supabase.from('power_config').select('config_key,power_name,config_value,valid_from,valid_to')
      .eq('id', payload.previous_id).single();
    if (readError || !previous) throw new Error('Não foi possível conferir a versão anterior.');
    if (isDeclarativePayrollKey(payload.config_key) || isDeclarativePayrollKey(previous.config_key)) {
      const dateError = validateConfigVersionDate(previous, payload.valid_from);
      if (dateError) throw new Error(dateError);
      if (payload.valid_to !== null || payload.config_key !== previous.config_key || payload.power_name !== previous.power_name) {
        throw new Error('Preserve poder e chave e mantenha ativa a nova versão remuneratória.');
      }
    }
    if (payload.config_key === 'previdencia_complementar' || previous.config_key === 'previdencia_complementar') {
      const dateError = validateConfigVersionDate(previous, payload.valid_from);
      if (dateError) throw new Error(dateError);
      if (payload.valid_to !== null) throw new Error('A nova versão previdenciária deve permanecer ativa.');
      if (payload.config_key !== previous.config_key || payload.power_name !== previous.power_name || payload.valid_from <= previous.valid_from) {
        throw new Error('Preserve poder e chave e informe uma vigência posterior para a nova versão previdenciária.');
      }
      validatePensionConfigurationInput(configValue);
      validatePensionConfigurationChange(previous.config_value, configValue, payload.valid_from);
    }
    const { error } = await supabase.rpc('admin_version_power_config', {
      p_previous_id: payload.previous_id,
      p_power_name: payload.power_name,
      p_config_key: payload.config_key,
      p_config_value: configValue,
      p_valid_from: payload.valid_from,
      p_valid_to: payload.valid_to,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  private static orgSummaryQuery(count?: 'exact') {
    return supabase.from('org_config')
      .select('id,org_slug,org_name,power_name,status', { count })
      .order('org_slug', { ascending: true });
  }

  static listOrgConfigs(page = 1, search = ''): Promise<AdminPage<OrgConfigSummary>> {
    // Quote the literal regex for PostgREST's OR grammar and escape regex metacharacters.
    const term = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[\\"]/g, '\\$&');
    return readAdminPage(page, (from, to) => {
      let query = this.orgSummaryQuery('exact');
      if (term) query = query.or(`org_slug.imatch."${term}",org_name.imatch."${term}"`);
      return query.range(from, to);
    });
  }

  static async listOrgConfigSummaries(): Promise<OrgConfigSummary[]> {
    const summaries: OrgConfigSummary[] = [];
    const pageSize = 200;
    for (let offset = 0; ; offset += pageSize) {
      const { data, error } = await this.orgSummaryQuery().range(offset, offset + pageSize - 1);
      if (error) throw new Error(error.message);
      summaries.push(...(data ?? []));
      if ((data?.length ?? 0) < pageSize) return summaries;
    }
  }

  static async getOrgConfigById(id: string): Promise<OrgConfig | null> {
    const { data, error } = await supabase
      .from('org_config')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw new Error(error.message);
    }

    return data as OrgConfig;
  }

  static async upsertOrgConfig(payload: UpsertOrgConfigDTO): Promise<OrgConfig> {
    const configValue = parseJsonIfString(payload.configuration, 'configuration');
    for (const key of [...DECLARATIVE_PAYROLL_KEYS, ...STATE_CIVIL_CONFIG_KEYS]) {
      if (configValue[key] !== undefined) validateDeclarativePayrollConfig(key, configValue[key]);
    }
    const { data: previous, error: readError } = await supabase.from('org_config').select('configuration')
      .eq('org_slug', payload.org_slug).maybeSingle();
    if (readError) throw new Error('Não foi possível conferir os overrides previdenciários anteriores.');
    validateOrgPensionOverrideChange(previous?.configuration?.previdencia_complementar, configValue.previdencia_complementar);
    const sanitized = sanitizePayload({ ...payload, configuration: configValue });

    const { data, error } = await supabase
      .from('org_config')
      .upsert(sanitized)
      .select('*')
      .single();

    if (error) {
      throw new Error(error.message);
    }

    return data as OrgConfig;
  }
}
