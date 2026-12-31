import { supabase } from '../../lib/supabase';
import type { OrgBranchTabId, OrgCatalogStatus, OrgSphere, PublicOrgCatalogItem } from '../../types';
import { calculatorPowerHubs, catalogCalculatorGroups } from './catalogCalculatorGroups';
import {
  getCareerSearchAliases,
  matchesCatalogSearch,
  normalizeCatalogSearchText,
} from './catalogCareerAliases';

export const FALLBACK_PUBLIC_ORG_CATALOG: PublicOrgCatalogItem[] = [
  {
    org_slug: 'pju-geral',
    org_name: 'Poder Judiciário da União — Regra geral',
    short_name: 'PJU (Regra geral)',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'active',
    description: 'Carreira comum do PJU (Lei nº 11.416/2006 e Lei nº 15.293/2025) e regras federais gerais da Lei nº 8.112/1990.',
    display_order: 5,
  },
  {
    org_slug: 'jmu',
    org_name: 'Justiça Militar da União',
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
    status: 'beta',
    description: 'Simulador para servidores do STF, com as normas do tribunal. Em beta: falta conferir com contracheques reais.',
    display_order: 70,
  },
  {
    org_slug: 'stj',
    org_name: 'Superior Tribunal de Justiça',
    short_name: 'STJ',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'beta',
    description: 'Simulador para servidores do STJ, com as normas do tribunal. Em beta: falta conferir com contracheques reais.',
    display_order: 60,
  },
  {
    org_slug: 'cnj',
    org_name: 'Conselho Nacional de Justiça',
    short_name: 'CNJ',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'coming_soon',
    description: 'Órgão de controle administrativo e financeiro do Judiciário — em preparação',
    display_order: 120,
  },
  {
    org_slug: 'tst',
    org_name: 'Justiça do Trabalho (TST, CSJT e TRTs)',
    short_name: 'TST / CSJT / TRTs',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'beta',
    description: 'Simulador para servidores do TST, do CSJT e dos TRTs, com as normas do CSJT. Em beta: falta conferir com contracheques reais.',
    display_order: 30,
  },
  {
    org_slug: 'tse',
    org_name: 'Justiça Eleitoral (TSE e TREs)',
    short_name: 'TSE / TREs',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'beta',
    description: 'Simulador para servidores do TSE e dos 27 TREs, com as normas do TSE. Em beta: falta conferir com contracheques reais.',
    display_order: 40,
  },
  {
    org_slug: 'tjdft',
    org_name: 'Tribunal de Justiça do Distrito Federal e dos Territórios',
    short_name: 'TJDFT',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'beta',
    description: 'Simulador para servidores do TJDFT, com as normas do tribunal. Em beta: falta conferir com contracheques reais.',
    display_order: 50,
  },
  {
    org_slug: 'mpu',
    org_name: 'Ministério Público da União (MPM, MPF, MPT, MPDFT e CNMP)',
    short_name: 'MPU',
    power_name: 'MPU',
    sphere: 'federal',
    branch: 'mpu',
    status: 'beta',
    description: 'Carreira unificada do Ministério Público da União e CNMP (Lei nº 13.316/2016, Lei nº 15.373/2026 e Portaria PGR/MPU nº 52/2024).',
    display_order: 200,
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
    org_slug: 'cnmp',
    org_name: 'Conselho Nacional do Ministério Público',
    short_name: 'CNMP',
    power_name: 'MPU',
    sphere: 'federal',
    branch: 'mpu',
    status: 'coming_soon',
    description: 'Controle administrativo e financeiro do Ministério Público',
    display_order: 250,
  },
];

const STATUS_RANK: Record<OrgCatalogStatus, number> = {
  active: 0,
  beta: 1,
  coming_soon: 2,
  archived: 3,
};

const normalizeStatus = (status: unknown): OrgCatalogStatus => {
  if (status === 'beta' || status === 'coming_soon' || status === 'active' || status === 'archived') {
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

export const normalizeSearchText = normalizeCatalogSearchText;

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

const orgSearchText = (item: PublicOrgCatalogItem): string =>
  [
    item.short_name,
    item.org_name,
    item.org_slug,
    item.power_name,
    item.description,
    ...(item.search_aliases ?? []),
    ...getCareerSearchAliases(item),
  ]
    .filter(Boolean)
    .join(' ');

function groupBranchCalculators(items: PublicOrgCatalogItem[]): PublicOrgCatalogItem[] {
  const entries = new Map(items.map((item) => [item.org_slug, item]));

  for (const { members, ...group } of catalogCalculatorGroups) {
    const pendingMembers = members
      .map((slug) => entries.get(slug))
      .filter((item): item is PublicOrgCatalogItem => item?.status === 'coming_soon');
    const representative = entries.get(group.org_slug) ?? pendingMembers[0];
    if (!representative) continue;

    for (const member of pendingMembers) entries.delete(member.org_slug);

    // As siglas previstas também são pesquisáveis no catálogo estático de contingência.
    const aliases = members
      .filter((slug) => !entries.has(slug))
      .flatMap((slug) => [slug, slug.replace(/([a-z])(?=\d)/, '$1-')]);

    entries.set(group.org_slug, {
      ...representative,
      ...group,
      search_aliases: [
        ...aliases,
        representative.short_name,
        representative.org_name,
        representative.org_slug,
        ...pendingMembers.map((member) => `${member.short_name} ${member.org_name} ${member.org_slug}`),
      ],
    });
  }

  return sortOrgCatalogItems([...entries.values()]);
}

function groupCatalogByCalculator(items: PublicOrgCatalogItem[]): PublicOrgCatalogItem[] {
  const entries = new Map(groupBranchCalculators(items).map((item) => [item.org_slug, item]));

  for (const hub of calculatorPowerHubs) {
    const branchItems = [...entries.values()].filter((item) => item.branch === hub.branch);
    const activeMembers = branchItems.filter((item) => item.status === 'active' || item.status === 'beta');
    if (activeMembers.length === 0) continue;

    for (const member of branchItems) {
      entries.delete(member.org_slug);
    }

    entries.set(hub.hub_slug, {
      org_slug: hub.hub_slug,
      org_name: hub.org_name,
      short_name: hub.short_name,
      power_name: hub.power_name,
      sphere: activeMembers[0].sphere,
      branch: hub.branch,
      status: activeMembers.some((item) => item.status === 'active') ? 'active' : 'beta',
      description: hub.description,
      display_order: hub.display_order,
      is_hub: true,
      general_slug: hub.general_slug,
      hub_members: branchItems,
      search_aliases: branchItems.flatMap((member) => [orgSearchText(member), ...(member.search_aliases ?? [])]),
    });
  }

  return sortOrgCatalogItems([...entries.values()]);
}

export const filterOrgCatalogItems = (
  items: PublicOrgCatalogItem[],
  filters: { query?: string; branch?: OrgBranchTabId }
): PublicOrgCatalogItem[] => {
  const branch = filters.branch ?? 'all';
  const rawQuery = filters.query ?? '';

  return items.filter((item) => {
    if (branch === 'estadual') {
      if (item.sphere !== 'estadual' && item.branch !== 'estadual') return false;
    } else if (branch !== 'all') {
      if (item.branch !== branch) return false;
    }

    return matchesCatalogSearch(orgSearchText(item), rawQuery);
  });
};

/** Órgão arquivado nunca aparece ao público, mesmo que a consulta o traga. */
const toPublicItems = (rows: Array<Partial<PublicOrgCatalogItem> & { org_slug: string }>) =>
  rows.map(normalizeCatalogItem).filter((item) => item.status !== 'archived');

const CATALOG_COLUMNS = 'org_slug, org_name, short_name, power_name, sphere, branch, status, description, display_order';

export async function listRawPublicOrgCatalog(): Promise<PublicOrgCatalogItem[]> {
  try {
    const { data, error } = await supabase.from('public_org_catalog').select(CATALOG_COLUMNS);
    if (!error && Array.isArray(data)) {
      return groupBranchCalculators(toPublicItems(data));
    }
  } catch {
    // A consulta falhou. O catálogo estático mantém a Home disponível.
  }

  return groupBranchCalculators(FALLBACK_PUBLIC_ORG_CATALOG);
}

export async function listPublicOrgCatalog(): Promise<PublicOrgCatalogItem[]> {
  try {
    const { data, error } = await supabase.from('public_org_catalog').select(CATALOG_COLUMNS);
    if (!error && Array.isArray(data)) {
      return groupCatalogByCalculator(toPublicItems(data));
    }
  } catch {
    // A consulta falhou. O catálogo estático mantém a Home disponível.
  }

  return groupCatalogByCalculator(FALLBACK_PUBLIC_ORG_CATALOG);
}

export async function getPublicOrgCatalogItem(slug: string): Promise<PublicOrgCatalogItem | null> {
  try {
    const { data, error } = await supabase
      .from('public_org_catalog')
      .select(CATALOG_COLUMNS)
      .eq('org_slug', slug)
      .maybeSingle();

    if (error) throw error;
    return data ? normalizeCatalogItem(data) : null;
  } catch {
    throw new Error('Não foi possível consultar o catálogo de órgãos. Tente novamente.');
  }
}

/** Órgãos fora do catálogo público, lidos do cadastro. Servem ao aviso de encerramento e ao painel. */
export async function listArchivedOrgs(): Promise<PublicOrgCatalogItem[]> {
  const { data, error } = await supabase.from('org_config').select(CATALOG_COLUMNS).eq('status', 'archived');
  if (error) throw new Error('Não foi possível consultar os órgãos arquivados. Tente novamente.');
  return (data ?? []).map(normalizeCatalogItem);
}
