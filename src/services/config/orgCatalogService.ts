import { supabase } from '../../lib/supabase';
import type { OrgBranchTabId, OrgCatalogStatus, OrgSphere, PublicOrgCatalogItem } from '../../types';

export interface BranchTabDefinition {
  id: OrgBranchTabId;
  label: string;
}

export const BRANCH_TABS: BranchTabDefinition[] = [
  { id: 'all', label: 'Todos' },
  { id: 'pju', label: 'Judiciário (PJU)' },
  { id: 'mpu', label: 'Ministério Público (MPU)' },
  { id: 'legislativo', label: 'Legislativo' },
  { id: 'executivo', label: 'Executivo Federal' },
];

export const STATE_BRANCH_TAB: BranchTabDefinition = {
  id: 'estadual',
  label: 'Estadual',
};

export const FALLBACK_PUBLIC_ORG_CATALOG: PublicOrgCatalogItem[] = [
  {
    org_slug: 'jmu',
    org_name: 'Justiça Militar da União (STM e Auditorias)',
    short_name: 'JMU',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'active',
    description: 'Simulador completo para servidores da JMU (Lei 13.317/16 + Lei 15.292/26)',
    display_order: 10,
  },
  {
    org_slug: 'cjf',
    org_name: 'Justiça Federal (CJF e TRFs)',
    short_name: 'CJF / TRFs',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'active',
    description: 'Simulador completo para servidores do CJF e TRFs (Res. CJF 340/2015 + PJU)',
    display_order: 20,
  },
  {
    org_slug: 'stf',
    org_name: 'Supremo Tribunal Federal',
    short_name: 'STF',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'coming_soon',
    description: 'Em preparação para a esfera federal do Judiciário',
    display_order: 110,
  },
  {
    org_slug: 'stj',
    org_name: 'Superior Tribunal de Justiça',
    short_name: 'STJ',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'coming_soon',
    description: 'Em preparação para a esfera federal do Judiciário',
    display_order: 120,
  },
  {
    org_slug: 'tst',
    org_name: 'Tribunal Superior do Trabalho e TRTs',
    short_name: 'TST / TRTs',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'coming_soon',
    description: 'Justiça do Trabalho — em preparação no catálogo federal',
    display_order: 130,
  },
  {
    org_slug: 'tse',
    org_name: 'Tribunal Superior Eleitoral e TREs',
    short_name: 'TSE / TREs',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'coming_soon',
    description: 'Justiça Eleitoral — em preparação no catálogo federal',
    display_order: 140,
  },
  {
    org_slug: 'tjdft',
    org_name: 'Tribunal de Justiça do Distrito Federal e dos Territórios',
    short_name: 'TJDFT',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'coming_soon',
    description: 'Tribunal mantido pela União — em preparação',
    display_order: 150,
  },
  {
    org_slug: 'mpf',
    org_name: 'Ministério Público Federal',
    short_name: 'MPF',
    power_name: 'MPU',
    sphere: 'federal',
    branch: 'mpu',
    status: 'coming_soon',
    description: 'Ministério Público da União — carreira unificada',
    display_order: 210,
  },
  {
    org_slug: 'mpt',
    org_name: 'Ministério Público do Trabalho',
    short_name: 'MPT',
    power_name: 'MPU',
    sphere: 'federal',
    branch: 'mpu',
    status: 'coming_soon',
    description: 'Ministério Público da União — ramo Trabalhista',
    display_order: 220,
  },
  {
    org_slug: 'mpm',
    org_name: 'Ministério Público Militar',
    short_name: 'MPM',
    power_name: 'MPU',
    sphere: 'federal',
    branch: 'mpu',
    status: 'coming_soon',
    description: 'Ministério Público da União — ramo Militar',
    display_order: 230,
  },
  {
    org_slug: 'mpdft',
    org_name: 'Ministério Público do Distrito Federal e Territórios',
    short_name: 'MPDFT',
    power_name: 'MPU',
    sphere: 'federal',
    branch: 'mpu',
    status: 'coming_soon',
    description: 'Ministério Público da União — ramo do DF e Territórios',
    display_order: 240,
  },
  {
    org_slug: 'camara',
    org_name: 'Câmara dos Deputados',
    short_name: 'Câmara',
    power_name: 'LEGISLATIVO',
    sphere: 'federal',
    branch: 'legislativo',
    status: 'coming_soon',
    description: 'Poder Legislativo Federal — carreiras da Câmara dos Deputados',
    display_order: 310,
  },
  {
    org_slug: 'senado',
    org_name: 'Senado Federal',
    short_name: 'Senado',
    power_name: 'LEGISLATIVO',
    sphere: 'federal',
    branch: 'legislativo',
    status: 'coming_soon',
    description: 'Poder Legislativo Federal — carreiras do Senado Federal',
    display_order: 320,
  },
  {
    org_slug: 'tcu',
    org_name: 'Tribunal de Contas da União',
    short_name: 'TCU',
    power_name: 'LEGISLATIVO',
    sphere: 'federal',
    branch: 'legislativo',
    status: 'coming_soon',
    description: 'Controle Externo da União — em preparação',
    display_order: 330,
  },
  {
    org_slug: 'executivo-federal',
    org_name: 'Ministérios e Autarquias Federais',
    short_name: 'Executivo Federal',
    power_name: 'EXECUTIVO',
    sphere: 'federal',
    branch: 'executivo',
    status: 'coming_soon',
    description: 'Carreiras e órgãos da Administração Direta, Autárquica e Fundacional',
    display_order: 410,
  },
];

const STATUS_RANK: Record<OrgCatalogStatus, number> = {
  active: 0,
  beta: 1,
  coming_soon: 2,
};

const normalizeStatus = (status: unknown): OrgCatalogStatus => {
  if (status === 'beta' || status === 'coming_soon' || status === 'active') {
    return status;
  }
  return 'active';
};

const normalizeSphere = (sphere: unknown): OrgSphere => {
  if (sphere === 'estadual' || sphere === 'distrital' || sphere === 'municipal' || sphere === 'federal') {
    return sphere;
  }
  return 'federal';
};

export const normalizeSearchText = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export const inferBranchFromPower = (powerName: string, explicitBranch?: string | null): string => {
  if (explicitBranch && explicitBranch.trim()) {
    return explicitBranch.trim().toLowerCase();
  }
  const normalizedPower = normalizeSearchText(powerName);
  if (normalizedPower.includes('mpu') || normalizedPower.includes('ministerio publico')) return 'mpu';
  if (normalizedPower.includes('legis')) return 'legislativo';
  if (normalizedPower.includes('exec')) return 'executivo';
  return 'pju';
};

export const normalizeCatalogItem = (raw: Partial<PublicOrgCatalogItem> & { org_slug: string }): PublicOrgCatalogItem => {
  const slug = raw.org_slug.trim().toLowerCase();
  const powerName = (raw.power_name || 'PJU').trim();
  const shortName = raw.short_name?.trim() || slug.toUpperCase();
  return {
    org_slug: slug,
    org_name: raw.org_name?.trim() || shortName,
    short_name: shortName,
    power_name: powerName,
    sphere: normalizeSphere(raw.sphere),
    branch: inferBranchFromPower(powerName, raw.branch),
    status: normalizeStatus(raw.status),
    description: raw.description ?? null,
    display_order: typeof raw.display_order === 'number' && Number.isFinite(raw.display_order) ? raw.display_order : 1000,
  };
};

export const sortOrgCatalogItems = (items: PublicOrgCatalogItem[]): PublicOrgCatalogItem[] =>
  [...items].sort((a, b) => {
    const statusDiff = (STATUS_RANK[a.status] ?? 9) - (STATUS_RANK[b.status] ?? 9);
    if (statusDiff !== 0) return statusDiff;
    const orderDiff = a.display_order - b.display_order;
    if (orderDiff !== 0) return orderDiff;
    return a.org_name.localeCompare(b.org_name, 'pt-BR');
  });

export const filterOrgCatalogItems = (
  items: PublicOrgCatalogItem[],
  filters: { query?: string; branch?: OrgBranchTabId }
): PublicOrgCatalogItem[] => {
  const branch = filters.branch ?? 'all';
  const query = normalizeSearchText(filters.query ?? '');

  return items.filter((item) => {
    if (branch === 'estadual') {
      if (item.sphere !== 'estadual' && item.branch !== 'estadual') return false;
    } else if (branch !== 'all') {
      if (item.branch !== branch) return false;
    }

    if (!query) return true;
    const haystack = normalizeSearchText(
      `${item.short_name} ${item.org_name} ${item.org_slug} ${item.power_name} ${item.description ?? ''}`
    );
    return haystack.includes(query);
  });
};

const mergeWithFallbackCatalog = (dbItems: PublicOrgCatalogItem[]): PublicOrgCatalogItem[] => {
  const seen = new Set(dbItems.map((item) => item.org_slug));
  const missingPreview = FALLBACK_PUBLIC_ORG_CATALOG.filter((item) => !seen.has(item.org_slug));
  return sortOrgCatalogItems([...dbItems, ...missingPreview]);
};

/**
 * Carrega o catálogo público leve de órgãos sem trafegar `org_config.configuration`.
 * Tenta a view `public_org_catalog`; se ainda não estiver aplicada, consulta apenas
 * colunas de metadados em `org_config` e completa com o catálogo base em memória.
 */
export async function listPublicOrgCatalog(): Promise<PublicOrgCatalogItem[]> {
  try {
    const { data, error } = await supabase
      .from('public_org_catalog')
      .select('org_slug, org_name, short_name, power_name, sphere, branch, status, description, display_order');

    if (!error && Array.isArray(data) && data.length > 0) {
      const normalized = data
        .filter((row) => Boolean(row && typeof row.org_slug === 'string'))
        .map((row) => normalizeCatalogItem(row as Partial<PublicOrgCatalogItem> & { org_slug: string }));
      return mergeWithFallbackCatalog(normalized);
    }
  } catch {
    // Segue para fallback seguro em org_config leve ou estático.
  }

  try {
    const { data, error } = await supabase
      .from('org_config')
      .select('org_slug, org_name, power_name');

    if (!error && Array.isArray(data) && data.length > 0) {
      const fallbackBySlug = new Map(FALLBACK_PUBLIC_ORG_CATALOG.map((item) => [item.org_slug, item]));
      const normalized = data
        .filter((row) => Boolean(row && typeof row.org_slug === 'string'))
        .map((row) => {
          const base = fallbackBySlug.get(String(row.org_slug).trim().toLowerCase());
          return normalizeCatalogItem({
            ...base,
            org_slug: String(row.org_slug),
            org_name: (row.org_name ? String(row.org_name) : undefined) || base?.org_name,
            power_name: (row.power_name ? String(row.power_name) : undefined) || base?.power_name,
            status: base?.status ?? 'active',
          });
        });
      return mergeWithFallbackCatalog(normalized);
    }
  } catch {
    // Retorna catálogo estático em modo offline.
  }

  return sortOrgCatalogItems(FALLBACK_PUBLIC_ORG_CATALOG);
}
