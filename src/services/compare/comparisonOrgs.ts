import type { PublicOrgCatalogItem } from '../../types';
import { calculatorPowerHubs } from '../config/catalogCalculatorGroups';
import { spellOut } from './comparisonLabels';

export interface ComparableOrg {
  slug: string;
  /** Nome por extenso, sem a lista de siglas entre parênteses. */
  name: string;
  /** Nome curto do catálogo, para colunas estreitas. */
  shortName: string;
  beta: boolean;
  /** Representa todo o grupo, sem as normas próprias de cada órgão. */
  generalRule: boolean;
}

const isAvailable = (item: PublicOrgCatalogItem) => item.status === 'active' || item.status === 'beta';

/** Regra geral disponível no grupo do órgão, se o grupo tiver uma. */
const generalSlugOf = (item: PublicOrgCatalogItem, items: PublicOrgCatalogItem[]) => {
  const slug = calculatorPowerHubs.find((hub) => hub.power_name === item.power_name)?.general_slug;
  return items.some((other) => other.org_slug === slug && isAvailable(other)) ? slug : undefined;
};

/**
 * Órgãos da comparação.
 * Por padrão lista cada órgão individualmente e deixa a regra geral após os tribunais concretos do mesmo poder.
 * Com `collapseGeneralRule: true` (usado no modo de progressão/reajuste), mostra apenas a regra geral do grupo.
 */
export function listComparableOrgs(
  items: PublicOrgCatalogItem[],
  options?: { collapseGeneralRule?: boolean }
): ComparableOrg[] {
  const available = items.filter(isAvailable);
  const entries = available.flatMap((item, index) => {
    const general = generalSlugOf(item, items);
    if (options?.collapseGeneralRule && general && general !== item.org_slug) return [];
    return [{
      index,
      powerName: item.power_name,
      org: {
        slug: item.org_slug,
        name: spellOut(item.org_name.replace(/\s*\([^)]*\)$/, '')),
        shortName: item.short_name || item.org_slug.toUpperCase(),
        beta: item.status === 'beta',
        generalRule: general === item.org_slug,
      },
    }];
  });

  if (options?.collapseGeneralRule) {
    return entries.map((entry) => entry.org);
  }

  return entries
    .sort((a, b) => {
      if (a.powerName === b.powerName && a.org.generalRule !== b.org.generalRule) {
        return a.org.generalRule ? 1 : -1;
      }
      return a.index - b.index;
    })
    .map((entry) => entry.org);
}

/** Órgão do endereço da página; preserva o slug individual sempre que ativo ou em beta. */
export function resolveComparableSlug(slug: string, items: PublicOrgCatalogItem[]): string | undefined {
  const item = items.find((other) => other.org_slug === slug && isAvailable(other));
  return item?.org_slug;
}
