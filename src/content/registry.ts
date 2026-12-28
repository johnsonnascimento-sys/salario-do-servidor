import type { GuideEntry, TableEntry } from './types';

import irrfTable from './tabelas/irrf.json';
import pssTable from './tabelas/pss.json';
import pjuTable from './tabelas/pju.json';
import mpuTable from './tabelas/mpu.json';
import tjspTable from './tabelas/tjsp.json';

import irGuide from './guias/imposto-de-renda-servidor-publico.json';
import pssGuide from './guias/contribuicao-previdenciaria-pss-funpresp.json';
import pjuGuide from './guias/como-e-calculado-salario-pju.json';
import mpuGuide from './guias/como-e-calculado-salario-mpu.json';
import tetoGuide from './guias/teto-constitucional-abate-teto.json';
import ferias13Guide from './guias/ferias-e-decimo-terceiro-servidor-publico.json';
import pmespGuide from './guias/remuneracao-policia-militar-sp-pmesp.json';
import tjspGuide from './guias/remuneracao-servidor-tjsp.json';

export const TABLES: TableEntry[] = [
  irrfTable,
  pssTable,
  pjuTable,
  mpuTable,
  tjspTable,
] as TableEntry[];

export const GUIDES: GuideEntry[] = [
  irGuide,
  pssGuide,
  pjuGuide,
  mpuGuide,
  tetoGuide,
  ferias13Guide,
  pmespGuide,
  tjspGuide,
] as GuideEntry[];

export function getGuideBySlug(slug: string | undefined): GuideEntry | undefined {
  if (!slug) return undefined;
  return GUIDES.find((guide) => guide.slug === slug);
}

export function getTableBySlug(slug: string | undefined): TableEntry | undefined {
  if (!slug) return undefined;
  return TABLES.find((table) => table.slug === slug);
}

export function getRelatedGuides(slugs: string[] = []): GuideEntry[] {
  return slugs
    .map((slug) => getGuideBySlug(slug))
    .filter((entry): entry is GuideEntry => Boolean(entry));
}

export function getRelatedTables(slugs: string[] = []): TableEntry[] {
  return slugs
    .map((slug) => getTableBySlug(slug))
    .filter((entry): entry is TableEntry => Boolean(entry));
}
