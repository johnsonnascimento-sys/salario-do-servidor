/**
 * Quantidade de cargos cadastrados nos simuladores disponíveis.
 *
 * A contagem é por carreira (`power_config`): órgãos que compartilham a mesma tabela não repetem cargos.
 */

import { supabase } from '../../lib/supabase';
import type { PublicOrgCatalogItem } from '../../types';

export interface CareerConfigRow {
  power_name: string;
  config_key: string;
  config_value: unknown;
}

const CAREER_KEYS = ['salary_bases', 'career_catalog', 'state_civil_positions'];

/** Chaves de `salary_bases` que são tabelas de função, e não cargos. */
const isFunctionTable = (key: string) => key.startsWith('funcoes');

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};

type PositionVersion = { valid_from?: string; valid_to?: string | null; positions?: Array<{ kind?: string }> };

/** Cargos efetivos da versão que vale na data; sem nenhuma, da versão de início mais recente. */
function currentPositions(value: unknown, today: string): number {
  const versions = asRecord(value).versions;
  if (!Array.isArray(versions) || versions.length === 0) return 0;
  const sorted = (versions as PositionVersion[])
    .slice()
    .sort((a, b) => String(b.valid_from ?? '').localeCompare(String(a.valid_from ?? '')));
  const version = sorted.find((item) =>
    String(item.valid_from ?? '') <= today && (!item.valid_to || item.valid_to >= today)) ?? sorted[0];
  return version.positions?.filter((position) => position.kind !== 'comissao').length ?? 0;
}

/**
 * Cargos de uma carreira: os efetivos da folha civil estadual; na militar, cada posto ou graduação;
 * nas demais, cada cargo com tabela de vencimentos.
 */
function countPowerCareers(entries: Record<string, unknown>, today: string): number {
  if (entries.state_civil_positions) return currentPositions(entries.state_civil_positions, today);

  const tables = Object.entries(asRecord(entries.salary_bases)).filter(([key]) => !isFunctionTable(key));
  const military = 'rank_versions' in asRecord(entries.career_catalog);
  return military
    ? tables.reduce((total, [, ranks]) => total + Object.keys(asRecord(ranks)).length, 0)
    : tables.length;
}

export function countCareers(rows: CareerConfigRow[], today: string): number {
  const powers = new Map<string, Record<string, unknown>>();
  for (const { power_name, config_key, config_value } of rows) {
    powers.set(power_name, { ...powers.get(power_name), [config_key]: config_value });
  }
  return [...powers.values()].reduce((total, entries) => total + countPowerCareers(entries, today), 0);
}

/** Retorna `null` quando não há como contar; a tela então não mostra o contador. */
export async function fetchCareerCount(items: PublicOrgCatalogItem[], today: string): Promise<number | null> {
  const powers = [...new Set(items.filter((item) => item.status !== 'coming_soon').map((item) => item.power_name))];
  if (powers.length === 0) return null;

  try {
    const { data, error } = await supabase
      .from('power_config')
      .select('power_name, config_key, config_value')
      .in('power_name', powers)
      .in('config_key', CAREER_KEYS)
      .is('valid_to', null);
    if (error || !Array.isArray(data)) return null;
    return countCareers(data as CareerConfigRow[], today) || null;
  } catch {
    return null;
  }
}
