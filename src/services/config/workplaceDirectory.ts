/**
 * Lista "Onde você trabalha?" da página inicial.
 *
 * Reúne os órgãos do PJU e do MPU por ramo e indica o simulador de cada um. A situação sai do
 * catálogo: quando um ramo ganha simulador próprio, a linha deixa de usar a regra geral sozinha.
 */
import type { PublicOrgCatalogItem } from '../../types';
import { getPowerHubByBranch } from './catalogCalculatorGroups';
import { getMatchedCareerAliases } from './catalogCareerAliases';
import { careerSearchSuffix } from './catalogCareerSelection';
import { filterOrgCatalogItems } from './orgCatalogService';

export type WorkplaceLevel = 'own' | 'own_beta' | 'general' | 'unavailable';

interface WorkplaceDefinition {
  id: string;
  branch: 'pju' | 'mpu';
  name: string;
  scope: string;
  /** Órgãos do catálogo que formam a linha. */
  members: string[];
  /** Norma do ramo: já incluída ou em preparação, conforme a situação. */
  rules?: string;
}

export interface Workplace extends Omit<WorkplaceDefinition, 'members'> {
  level: WorkplaceLevel;
  /** Simulador que atende a linha; `null` quando nenhum está no ar. */
  target: string | null;
  items: PublicOrgCatalogItem[];
}

export interface WorkplaceMatch {
  workplace: Workplace;
  careers: string[];
  path: string | null;
}

export const WORKPLACE_BRANCHES = [
  { id: 'pju', name: 'Poder Judiciário da União', law: 'Lei nº 11.416/2006' },
  { id: 'mpu', name: 'Ministério Público da União', law: 'Lei nº 13.316/2016' },
] as const;

const WORKPLACES: WorkplaceDefinition[] = [
  {
    id: 'justica-militar',
    branch: 'pju',
    name: 'Justiça Militar da União',
    scope: 'STM e Auditorias',
    members: ['jmu'],
    rules: 'Normas do STM',
  },
  {
    id: 'justica-federal',
    branch: 'pju',
    name: 'Justiça Federal',
    scope: 'CJF, TRF1 a TRF6 e seções judiciárias',
    members: ['cjf'],
    rules: 'Normas do CJF',
  },
  {
    id: 'justica-do-trabalho',
    branch: 'pju',
    name: 'Justiça do Trabalho',
    scope: 'TST, CSJT e TRT1 a TRT24',
    members: ['tst'],
    rules: 'Normas do CSJT',
  },
  {
    id: 'justica-eleitoral',
    branch: 'pju',
    name: 'Justiça Eleitoral',
    scope: 'TSE e 27 TREs',
    members: ['tse'],
    rules: 'Normas do TSE',
  },
  {
    id: 'tjdft',
    branch: 'pju',
    name: 'TJDFT',
    scope: 'Justiça do Distrito Federal e dos Territórios',
    members: ['tjdft'],
    rules: 'Normas do TJDFT',
  },
  {
    id: 'stj',
    branch: 'pju',
    name: 'STJ',
    scope: 'Superior Tribunal de Justiça',
    members: ['stj'],
    rules: 'Normas do STJ',
  },
  {
    id: 'stf',
    branch: 'pju',
    name: 'STF',
    scope: 'Supremo Tribunal Federal',
    members: ['stf'],
    rules: 'Normas do STF',
  },
  {
    id: 'demais-tribunais',
    branch: 'pju',
    name: 'CNJ',
    scope: 'Conselho Nacional de Justiça',
    members: ['cnj'],
  },
  {
    id: 'mpu',
    branch: 'mpu',
    name: 'MPF, MPT, MPM, MPDFT e CNMP',
    scope: 'Carreira e normas comuns',
    members: ['mpu'],
  },
];

const isReady = (item?: PublicOrgCatalogItem) => item?.status === 'active' || item?.status === 'beta';

const ownLevel = (item: PublicOrgCatalogItem): WorkplaceLevel => (item.status === 'beta' ? 'own_beta' : 'own');

/** `items` é a lista de `listRawPublicOrgCatalog`, em que os regionais já estão no órgão central. */
export function buildWorkplaces(items: PublicOrgCatalogItem[]): Workplace[] {
  const bySlug = new Map(items.map((item) => [item.org_slug, item]));

  return WORKPLACES.flatMap(({ members, ...definition }): Workplace[] => {
    const generalSlug = getPowerHubByBranch(definition.branch)?.general_slug;
    const general = generalSlug && isReady(bySlug.get(generalSlug)) ? generalSlug : null;
    const found = members.map((slug) => bySlug.get(slug)).filter((item): item is PublicOrgCatalogItem => Boolean(item));
    const searchable = (item: PublicOrgCatalogItem, extra: string[]) => ({
      ...item,
      search_aliases: [...(item.search_aliases ?? []), ...extra],
    });

    if (members.length === 1 && isReady(found[0])) {
      return [{
        ...definition,
        level: ownLevel(found[0]),
        target: found[0].org_slug,
        items: [searchable(found[0], [definition.name, definition.scope])],
      }];
    }

    // Em linha com vários órgãos, quem ganha simulador próprio passa a ter linha própria.
    const ready = found.filter(isReady);
    const pending = found.filter((item) => !isReady(item));
    const own = ready.map((item): Workplace => ({
      id: item.org_slug,
      branch: definition.branch,
      name: item.org_name,
      scope: item.short_name,
      level: ownLevel(item),
      target: item.org_slug,
      items: [item],
    }));
    if (pending.length === 0) return own;

    return [...own, {
      ...definition,
      name: ready.length > 0 ? pending.map((item) => item.short_name).join(', ') : definition.name,
      level: general ? 'general' : 'unavailable',
      target: general,
      items: pending.map((item) => searchable(item, members.length === 1
        ? ['Regra geral', definition.name, definition.scope]
        : ['Regra geral'])),
    }];
  });
}

/** Busca por órgão, sigla ou cargo. O cargo encontrado segue no endereço do simulador. */
export function searchWorkplaces(workplaces: Workplace[], query: string): WorkplaceMatch[] {
  if (!query.trim()) return [];
  return workplaces.flatMap((workplace) => {
    const matches = filterOrgCatalogItems(workplace.items, { query });
    if (matches.length === 0) return [];
    const careers = getMatchedCareerAliases(matches[0], query);
    return [{
      workplace,
      careers,
      path: workplace.target ? `/simulador/${workplace.target}${careerSearchSuffix(careers)}` : null,
    }];
  });
}

export function workplaceLevelText({ level, rules }: Pick<Workplace, 'level' | 'rules'>): { title: string; note: string } {
  switch (level) {
    case 'own':
      return { title: 'Regras próprias', note: rules ? `${rules} já incluídas` : 'Normas locais já incluídas' };
    case 'own_beta':
      return { title: 'Regras próprias, em beta', note: 'Confira com o seu contracheque' };
    case 'general':
      return {
        title: 'Regra geral do PJU',
        note: rules ? `Sem as verbas de norma local. ${rules} em preparação` : 'Sem as verbas de norma local',
      };
    default:
      return { title: 'Indisponível no momento', note: 'Tente novamente mais tarde' };
  }
}
