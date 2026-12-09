export type OrgSphere = 'federal' | 'estadual' | 'distrital' | 'municipal';

export type OrgCatalogStatus = 'active' | 'beta' | 'coming_soon';

export type OrgBranchTabId = 'all' | 'pju' | 'mpu' | 'legislativo' | 'executivo' | 'estadual';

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
}
