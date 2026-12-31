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

/** Órgãos da comparação: quando o grupo tem regra geral, só ela aparece, porque as normas locais não são comparadas. */
export function listComparableOrgs(items: PublicOrgCatalogItem[]): ComparableOrg[] {
  return items.filter(isAvailable).flatMap((item) => {
    const general = generalSlugOf(item, items);
    if (general && general !== item.org_slug) return [];
    return [{
      slug: item.org_slug,
      name: spellOut(item.org_name.replace(/\s*\([^)]*\)$/, '')),
      shortName: item.short_name || item.org_slug.toUpperCase(),
      beta: item.status === 'beta',
      generalRule: general === item.org_slug,
    }];
  });
}

/** Órgão do endereço da página; os que têm regra geral no grupo abrem nela. */
export function resolveComparableSlug(slug: string, items: PublicOrgCatalogItem[]): string | undefined {
  const item = items.find((other) => other.org_slug === slug && isAvailable(other));
  return item && (generalSlugOf(item, items) ?? item.org_slug);
}
