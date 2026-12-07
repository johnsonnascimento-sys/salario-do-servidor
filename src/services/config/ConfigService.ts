/**
 * ConfigService - Serviço de Configuração Hierárquica
 *
 * Implementa o sistema de configuração em 3 níveis:
 * 1. global_config - Regras federais (IR, PSS, etc.)
 * 2. power_config - Regras do poder (PJU, Executivo, etc.)
 * 3. org_config - Regras do órgão (JMU, CJF, etc.)
 *
 * Hierarquia de prioridade: org_config > power_config > global_config
 */

import { supabase } from '../../lib/supabase';
import { deepMergeMultiple } from './mergeConfig';
import { getTransitionalOrgFallback } from './transitionalOrgFallback';
import type {
  GlobalConfig,
  PowerConfig,
  OrgConfig,
  EffectiveConfig,
  GlobalConfigRecord,
  PowerConfigRecord,
  OrgConfigRecord,
} from './types';

export class ConfigLoadError extends Error {
  readonly code = 'CONFIG_LOAD_FAILED';
  constructor(message: string, public readonly cause?: unknown) {
    super(message);
    this.name = 'ConfigLoadError';
  }
}

export class ConfigNotFoundError extends Error {
  readonly code = 'CONFIG_NOT_FOUND';
  constructor(orgSlug: string) {
    super(`Órgão ${orgSlug} não cadastrado na configuração hierárquica`);
    this.name = 'ConfigNotFoundError';
  }
}

export class OrgComingSoonError extends Error {
  readonly code = 'ORG_COMING_SOON';
  constructor(public readonly orgSlug: string, public readonly orgName: string) {
    super(`O simulador para ${orgName} está em desenvolvimento e estará disponível em breve.`);
    this.name = 'OrgComingSoonError';
  }
}

export class ConfigService {
  /**
   * Cache de configurações para evitar múltiplas consultas ao banco
   */
  private cache: Map<string, EffectiveConfig> = new Map();

  /**
   * Busca configuração efetiva para um órgão
   * Aplica hierarquia: global < power < org
   *
   * @param orgSlug - Slug do órgão (ex: 'jmu', 'cjf')
   * @returns Configuração efetiva com merge completo
   */
  async getEffectiveConfig(orgSlug: string): Promise<EffectiveConfig> {
    if (this.cache.has(orgSlug)) {
      return this.cache.get(orgSlug)!;
    }

    const orgConfig = await this.fetchOrgConfig(orgSlug);

    if (orgConfig.status === 'coming_soon') {
      throw new OrgComingSoonError(orgConfig.org_slug, orgConfig.org_name);
    }

    const globalConfig = await this.fetchGlobalConfig();
    const powerConfig = await this.fetchPowerConfig(orgConfig.power_name);

    const effectiveConfig = this.mergeConfigs(
      globalConfig,
      powerConfig,
      orgConfig
    );

    this.cache.set(orgSlug, effectiveConfig);

    return effectiveConfig;
  }

  /**
   * Busca configuração global do banco
   * Retorna regras que se aplicam a todos os órgãos
   */
  private async fetchGlobalConfig(): Promise<GlobalConfig> {
    const { data, error } = await supabase
      .from('global_config')
      .select('*')
      .is('valid_to', null);

    if (error) {
      console.error('Erro operacional ao buscar global_config:', error);
      throw new ConfigLoadError('Falha operacional ao carregar configuração global', error);
    }

    if (!data || data.length === 0) {
      throw new ConfigNotFoundError('Configuração global ativa não cadastrada');
    }

    const config: Partial<GlobalConfig> = {};

    for (const record of data as GlobalConfigRecord[]) {
      if (Object.prototype.hasOwnProperty.call(config, record.config_key)) {
        throw new ConfigLoadError(`Mais de uma versão global ativa para ${record.config_key}`);
      }
      config[record.config_key as keyof GlobalConfig] = record.config_value;
    }

    return config as GlobalConfig;
  }

  /**
   * Busca configuração de poder do banco
   * Retorna regras compartilhadas por um poder (ex: PJU)
   *
   * @param powerName - Nome do poder (ex: 'PJU')
   */
  private async fetchPowerConfig(powerName: string): Promise<PowerConfig> {
    const { data, error } = await supabase
      .from('power_config')
      .select('*')
      .eq('power_name', powerName)
      .is('valid_to', null);

    if (error) {
      console.error('Erro operacional ao buscar power_config:', error);
      throw new ConfigLoadError(`Falha operacional ao carregar configuração do poder ${powerName}`, error);
    }

    if (!data || data.length === 0) {
      throw new ConfigNotFoundError(`Configuração ativa do poder ${powerName} não cadastrada`);
    }

    const config: Partial<PowerConfig> = {};

    for (const record of data as PowerConfigRecord[]) {
      if (Object.prototype.hasOwnProperty.call(config, record.config_key)) {
        throw new ConfigLoadError(`Mais de uma versão ativa para ${powerName}/${record.config_key}`);
      }
      config[record.config_key as keyof PowerConfig] = record.config_value;
    }

    return config as PowerConfig;
  }

  /**
   * Busca configuração de organização do banco
   * Retorna regras específicas de um órgão (ex: JMU, CJF)
   *
   * Distingue ausência de cadastro de erro operacional de consulta.
   *
   * @param orgSlug - Slug do órgão (ex: 'jmu', 'cjf')
   */
  private async fetchOrgConfig(orgSlug: string): Promise<OrgConfig> {
    const { data, error } = await supabase
      .from('org_config')
      .select('*')
      .eq('org_slug', orgSlug)
      .maybeSingle();

    if (error) {
      console.error(`Erro operacional ao buscar org_config para "${orgSlug}":`, error);
      throw new ConfigLoadError(`Falha operacional ao carregar configuração do órgão ${orgSlug}`, error);
    }

    if (data) {
      const transitional = getTransitionalOrgFallback(orgSlug);
      let nextConfig = data.configuration || {};
      let modified = false;

      if (transitional?.configuration?.transport_indemnity && !nextConfig.transport_indemnity) {
        nextConfig = {
          ...nextConfig,
          transport_indemnity: transitional.configuration.transport_indemnity,
        };
        modified = true;
      }

      if (!nextConfig.gaacta_rules) {
        const defaultGaacta = transitional?.configuration?.gaacta_rules || ((orgSlug === 'jmu' || orgSlug === 'stm') ? {
          enabled: true,
          versions: [
            {
              validFrom: '2026-06',
              validTo: null,
              percentage: 0.15,
              reference: 'Resolução STM nº 397/2026; efeitos financeiros a partir de 01/06/2026',
            },
          ],
        } : undefined);

        if (defaultGaacta) {
          nextConfig = {
            ...nextConfig,
            gaacta_rules: defaultGaacta,
          };
          modified = true;
        }
      }

      if (modified) {
        return {
          ...data,
          configuration: nextConfig,
        } as OrgConfigRecord;
      }
      return data as OrgConfigRecord;
    }

    const transitional = getTransitionalOrgFallback(orgSlug);
    if (transitional) {
      console.warn(
        `[ConfigService] Órgão "${orgSlug}" não encontrado na tabela org_config do banco de dados. ` +
        `Utilizando fallback técnico transitório.`
      );
      return transitional;
    }

    throw new ConfigNotFoundError(orgSlug);
  }

  /**
   * Faz merge das configurações respeitando hierarquia
   */
  private mergeConfigs(
    global: GlobalConfig,
    power: PowerConfig,
    org: OrgConfig
  ): EffectiveConfig {
    const merged = deepMergeMultiple<any>(
      global,
      power,
      org.configuration
    );

    return {
      ...merged,
      org_slug: org.org_slug,
      org_name: org.org_name,
      power_name: org.power_name,
      org_sphere: org.sphere,
      org_branch: org.branch,
      org_status: org.status,
      org_short_name: org.short_name,
      org_description: org.description,
    } as EffectiveConfig;
  }

  clearCache(): void {
    this.cache.clear();
  }

  clearCacheForOrg(orgSlug: string): void {
    this.cache.delete(orgSlug);
  }
}

export const configService = new ConfigService();
