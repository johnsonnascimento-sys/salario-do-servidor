import type { PublicOrgCatalogItem } from '../../types';
import { isGeneralRuleOrgSlug } from '../config/catalogCalculatorGroups';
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
const isSelectable = (item: PublicOrgCatalogItem) =>
  isAvailable(item) && !isGeneralRuleOrgSlug(item.org_slug, item.branch);

/** Órgãos da comparação, excluindo perfis de regra geral. */
export function listComparableOrgs(items: PublicOrgCatalogItem[]): ComparableOrg[] {
  return items.filter(isSelectable).map((item) => ({
    slug: item.org_slug,
    name: spellOut(item.org_name.replace(/\s*\([^)]*\)$/, '')),
    shortName: item.short_name || item.org_slug.toUpperCase(),
    beta: item.status === 'beta',
    generalRule: false,
  }));
}

/** Órgão do endereço da página; preserva o slug individual sempre que ativo ou em beta. */
export function resolveComparableSlug(slug: string, items: PublicOrgCatalogItem[]): string | undefined {
  const item = items.find((other) => other.org_slug === slug && isSelectable(other));
  return item?.org_slug;
}
