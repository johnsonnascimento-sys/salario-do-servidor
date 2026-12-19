export type OrgSphere = 'federal' | 'estadual' | 'distrital' | 'municipal';

export type OrgCatalogStatus = 'active' | 'beta' | 'coming_soon';

export type OrgBranchTabId = 'all' | 'pju' | 'mpu' | 'legislativo' | 'executivo' | 'estadual';

export interface PowerHubDefinition {
  hub_slug: string;
  branch: string;
  power_name: string;
  org_name: string;
  short_name: string;
  description: string;
  general_slug: string;
  display_order: number;
}

export interface CatalogSearchShortcut {
  org_slug: string;
  label: string;
  is_general_fallback?: boolean;
  upcoming_label?: string;
}

export interface PublicOrgCatalogItem {
  org_slug: string;
  org_name: string;
  short_name: string;
  power_name: string;
  sphere: OrgSphere;
  branch: string;
  status: OrgCatalogStatus;
  description?: string | null;
  display_order: number;
  search_aliases?: string[];
  career_aliases?: string[];
  is_hub?: boolean;
  general_slug?: string;
  hub_members?: PublicOrgCatalogItem[];
}
