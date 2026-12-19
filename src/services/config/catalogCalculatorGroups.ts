import type { CatalogSearchShortcut, PowerHubDefinition, PublicOrgCatalogItem } from '../../types';
import {
  getCareerSearchAliases,
  matchesCatalogSearch,
  normalizeCatalogSearchText,
} from './catalogCareerAliases';

// Relação entre as fichas do catálogo e os simuladores exibidos na Home.
export const catalogCalculatorGroups = [
  {
    org_slug: 'cjf',
    org_name: 'Justiça Federal (CJF e TRFs)',
    short_name: 'CJF / TRFs',
    members: ['trf1', 'trf2', 'trf3', 'trf4', 'trf5', 'trf6'],
  },
  {
    org_slug: 'tst',
    org_name: 'Justiça do Trabalho (TST, CSJT e TRTs)',
    short_name: 'TST / CSJT / TRTs',
    members: [
      'csjt', 'trt1', 'trt2', 'trt3', 'trt4', 'trt5', 'trt6', 'trt7', 'trt8', 'trt9',
      'trt10', 'trt11', 'trt12', 'trt13', 'trt14', 'trt15', 'trt16', 'trt17', 'trt18',
      'trt19', 'trt20', 'trt21', 'trt22', 'trt23', 'trt24',
    ],
  },
  {
    org_slug: 'tse',
    org_name: 'Justiça Eleitoral (TSE e TREs)',
    short_name: 'TSE / TREs',
    members: [
      'tre-ac', 'tre-al', 'tre-am', 'tre-ap', 'tre-ba', 'tre-ce', 'tre-df', 'tre-es',
      'tre-go', 'tre-ma', 'tre-mg', 'tre-ms', 'tre-mt', 'tre-pa', 'tre-pb', 'tre-pe',
      'tre-pi', 'tre-pr', 'tre-rj', 'tre-rn', 'tre-ro', 'tre-rr', 'tre-rs', 'tre-sc',
      'tre-se', 'tre-sp', 'tre-to',
    ],
  },
  {
    org_slug: 'mpu',
    org_name: 'MPU (MPM, MPF, MPT, MPDFT e CNMP)',
    short_name: 'MPU',
    members: ['mpf', 'mpt', 'mpm', 'mpdft', 'cnmp'],
  },
];

// Hubs de Poder: quando um ramo possui ao menos 1 simulador ativo/beta,
// o catálogo público da Home exibe um único card do Poder, concentrando os órgãos no seletor interno.
export const calculatorPowerHubs: PowerHubDefinition[] = [
  {
    hub_slug: 'pju',
    branch: 'pju',
    power_name: 'PJU',
    org_name: 'Poder Judiciário da União',
    short_name: 'PJU',
    description: 'Simulador unificado do PJU com regras validadas (JMU, CJF/TRFs) e Regra geral da Lei nº 11.416/2006.',
    general_slug: 'pju-geral',
    display_order: 10,
  },
];

export const getPowerHubBySlug = (slug?: string): PowerHubDefinition | undefined => {
  const normalized = slug?.trim().toLowerCase();
  if (!normalized) return undefined;
  return calculatorPowerHubs.find((hub) => hub.hub_slug === normalized);
};

export const getPowerHubByBranch = (branch?: string): PowerHubDefinition | undefined => {
  const normalized = branch?.trim().toLowerCase();
  if (!normalized) return undefined;
  return calculatorPowerHubs.find((hub) => hub.branch === normalized);
};

export function resolveHubSearchShortcut(
  item: PublicOrgCatalogItem,
  query: string
): CatalogSearchShortcut | null {
  if (!item.is_hub || !item.hub_members?.length) return null;
  const normalizedQuery = normalizeCatalogSearchText(query);
  if (!normalizedQuery) return null;

  const hubIdentity = normalizeCatalogSearchText(`${item.short_name} ${item.org_name} ${item.org_slug}`);
  if (hubIdentity.includes(normalizedQuery)) return null;

  const nonGeneralMatches = item.hub_members.filter((member) => {
    if (member.org_slug === item.general_slug) return false;
    const text = [
      member.short_name,
      member.org_name,
      member.org_slug,
      ...(member.search_aliases ?? []),
      ...getCareerSearchAliases(member),
    ]
      .filter(Boolean)
      .join(' ');
    return matchesCatalogSearch(text, query);
  });
  const activeMatches = nonGeneralMatches.filter((member) => member.status === 'active' || member.status === 'beta');
  const upcomingMatches = nonGeneralMatches.filter((member) => member.status === 'coming_soon');

  if (activeMatches.length === 1 && upcomingMatches.length === 0) {
    return {
      org_slug: activeMatches[0].org_slug,
      label: `Ir direto para ${activeMatches[0].short_name}`,
    };
  }

  const hasActiveGeneral = item.hub_members.some(
    (member) => member.org_slug === item.general_slug && (member.status === 'active' || member.status === 'beta')
  );
  if (!hasActiveGeneral || !item.general_slug) return null;

  if (activeMatches.length === 0 && upcomingMatches.length > 0) {
    return {
      org_slug: item.general_slug,
      label: 'Simular na Regra geral do PJU',
      is_general_fallback: true,
      upcoming_label:
        upcomingMatches.length === 1
          ? `${upcomingMatches[0].short_name} · normas locais em breve`
          : 'Normas locais em breve',
    };
  }

  const generalMember = item.hub_members.find((member) => {
    if (member.org_slug !== item.general_slug) return false;
    if (member.status !== 'active' && member.status !== 'beta') return false;
    const text = [member.short_name, member.org_name, member.org_slug, member.description, ...(member.search_aliases ?? [])]
      .filter(Boolean)
      .join(' ');
    return normalizeCatalogSearchText(text).includes(normalizedQuery);
  });
  if (generalMember) {
    return {
      org_slug: generalMember.org_slug,
      label: 'Ir direto para Regra geral do PJU',
    };
  }

  return null;
}
