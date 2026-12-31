/**
 * Lista "Onde você trabalha?" da página inicial.
 *
 * Reúne os órgãos do PJU e do MPU por ramo e indica o simulador de cada um. A situação sai do
 * catálogo: quando um ramo ganha simulador próprio, a linha deixa de usar a regra geral sozinha.
 */
import { orgStatusLabel } from './orgStatusLabel';
import type { PublicOrgCatalogItem } from '../../types';
import { catalogCalculatorGroups, getPowerHubByBranch } from './catalogCalculatorGroups';
import { getMatchedCareerAliases, normalizeCatalogSearchText } from './catalogCareerAliases';
import { careerSearchSuffix } from './catalogCareerSelection';
import { filterOrgCatalogItems } from './orgCatalogService';
import { CJM_SEARCH_TERMS, describeRegion, findSearchPlace, normalizeOrdinals, servesPlace, toKeywords } from './workplaceRegions';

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
  /** Outros nomes que a busca reconhece. */
  searchTerms?: string[];
}

export interface Workplace extends Omit<WorkplaceDefinition, 'members' | 'searchTerms'> {
  level: WorkplaceLevel;
  /** Simulador que atende a linha; `null` quando nenhum está no ar. */
  target: string | null;
  items: PublicOrgCatalogItem[];
}

export interface WorkplaceMatch {
  workplace: Workplace;
  careers: string[];
  /** Região que atende o estado, a cidade ou a circunscrição da busca. */
  region?: string;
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
    scope: 'Superior Tribunal Militar (STM) e auditorias',
    members: ['jmu'],
    rules: 'Normas do STM',
    searchTerms: CJM_SEARCH_TERMS,
  },
  {
    id: 'justica-federal',
    branch: 'pju',
    name: 'Justiça Federal',
    scope: 'Conselho da Justiça Federal (CJF), tribunais regionais federais (TRFs) e seções judiciárias',
    members: ['cjf'],
    rules: 'Normas do CJF',
  },
  {
    id: 'justica-do-trabalho',
    branch: 'pju',
    name: 'Justiça do Trabalho',
    scope: 'Tribunal Superior do Trabalho (TST), Conselho Superior da Justiça do Trabalho (CSJT) e tribunais regionais do trabalho (TRTs)',
    members: ['tst'],
    rules: 'Normas do CSJT',
  },
  {
    id: 'justica-eleitoral',
    branch: 'pju',
    name: 'Justiça Eleitoral',
    scope: 'Tribunal Superior Eleitoral (TSE) e tribunais regionais eleitorais (TREs)',
    members: ['tse'],
    rules: 'Normas do TSE',
  },
  {
    id: 'tjdft',
    branch: 'pju',
    name: 'Tribunal de Justiça do Distrito Federal e dos Territórios',
    scope: 'TJDFT',
    members: ['tjdft'],
    rules: 'Normas do TJDFT',
  },
  {
    id: 'stj',
    branch: 'pju',
    name: 'Superior Tribunal de Justiça',
    scope: 'STJ',
    members: ['stj'],
    rules: 'Normas do STJ',
  },
  {
    id: 'stf',
    branch: 'pju',
    name: 'Supremo Tribunal Federal',
    scope: 'STF',
    members: ['stf'],
    rules: 'Normas do STF',
  },
  {
    id: 'demais-tribunais',
    branch: 'pju',
    name: 'Conselho Nacional de Justiça',
    scope: 'CNJ',
    members: ['cnj'],
  },
  {
    id: 'mpu',
    branch: 'mpu',
    name: 'Ministério Público da União',
    scope: 'Carreira comum do MPU e do Conselho Nacional do Ministério Público (CNMP)',
    members: ['mpu'],
  },
];

/** A página inicial abre a simulação rápida no órgão escolhido, com o cargo achado na busca. */
export function quickSimulationPath(slug: string, careers: string[] = []) {
  const career = careerSearchSuffix(careers).replace('?', '&');
  return `/simulacao-rapida?orgao=${slug}${career}`;
}

const isReady = (item?: PublicOrgCatalogItem) => item?.status === 'active' || item?.status === 'beta';

const ownLevel = (item: PublicOrgCatalogItem): WorkplaceLevel => (item.status === 'beta' ? 'own_beta' : 'own');

/** `items` é a lista de `listRawPublicOrgCatalog`, em que os regionais já estão no órgão central. */
export function buildWorkplaces(items: PublicOrgCatalogItem[]): Workplace[] {
  const bySlug = new Map(items.map((item) => [item.org_slug, item]));

  return WORKPLACES.flatMap(({ members, searchTerms = [], ...definition }): Workplace[] => {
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
        items: [searchable(found[0], [definition.name, definition.scope, ...searchTerms])],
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
        ? ['Regra geral', definition.name, definition.scope, ...searchTerms]
        : ['Regra geral'])),
    }];
  });
}

export function workplaceSearchNotice(query: string): string | undefined {
  const text = normalizeCatalogSearchText(query);
  // Juiz de Fora é cidade, não cargo.
  if (/^(?!juiz\s+de\s+fora\b)(?:juiz(?:a|es|as)?|magistrad[oa]s?|(?:desembargador|procurador|promotor)(?:a|es|as)?)(?:\s|$)/.test(text)) {
    return 'O site simula salários de servidores do Poder Judiciário da União e do Ministério Público da União. Magistrados e membros do Ministério Público ficam fora da cobertura.';
  }
  if (/\b(?:policia|policial) federal\b/.test(text)) {
    return 'A Polícia Federal está fora da cobertura. Use a busca para encontrar seu órgão no Poder Judiciário da União ou no Ministério Público da União.';
  }
}

/** Busca por órgão, estado, cidade sede, circunscrição militar, sigla ou cargo. */
export function searchWorkplaces(workplaces: Workplace[], rawQuery: string): WorkplaceMatch[] {
  if (!rawQuery.trim() || workplaceSearchNotice(rawQuery)) return [];
  const query = normalizeOrdinals(rawQuery);
  const place = findSearchPlace(query);
  const direct = place && !place.partial ? [] : matchWorkplaces(workplaces, query);
  const inPlace = place
    ? matchWorkplaces(workplaces.filter(({ id }) => servesPlace(id, place)), place.rest)
    : [];

  return workplaces.flatMap((workplace) => {
    const match = inPlace.find((item) => item.workplace === workplace) ?? direct.find((item) => item.workplace === workplace);
    return match ? [{ ...match, region: describeRegion(workplace.id, query, place) }] : [];
  });
}

function matchWorkplaces(workplaces: Workplace[], query: string): WorkplaceMatch[] {
  const text = normalizeCatalogSearchText(query);
  const securitySearch = /^agentes? (?:de )?seguranca$/.test(text);
  // Um código regional exato identifica o ramo mesmo quando vem seguido do nome da cidade.
  const regionCode = text.match(/^([a-z]+)[ -]?(\d+)(?:\s|$)/);
  const groupSlug = regionCode && catalogCalculatorGroups.find(({ members }) =>
    members.includes(regionCode[1] + regionCode[2]))?.org_slug;

  // O nome do ramo por inteiro vence: "Justiça Federal" não é "Oficial de Justiça Avaliador Federal".
  const keywords = toKeywords(query);
  const named = workplaces.filter(({ name }) => keywords && toKeywords(name) === keywords);

  return (named.length > 0 ? named : workplaces).flatMap((workplace) => {
    const lookup = securitySearch ? 'agente de polícia' : query;
    const matches = filterOrgCatalogItems(workplace.items, { query: lookup });
    const item = matches[0] ?? (groupSlug ? workplace.items.find(item => item.org_slug === groupSlug) : undefined);
    if (!item) return [];
    const careers = getMatchedCareerAliases(item, lookup);
    return [{
      workplace,
      careers,
      path: workplace.target ? quickSimulationPath(workplace.target, careers) : null,
    }];
  });
}

export function workplaceLevelText({ level, rules }: Pick<Workplace, 'level' | 'rules'>): { title: string; note: string } {
  switch (level) {
    case 'own':
      return { title: orgStatusLabel('active'), note: rules ? `${rules} já incluídas` : 'Normas locais já incluídas' };
    case 'own_beta':
      return { title: orgStatusLabel('beta'), note: 'Confira com o seu contracheque' };
    case 'general':
      return {
        title: orgStatusLabel('active', true),
        note: rules ? `Sem as verbas de norma local. ${rules} em preparação` : 'Sem as verbas de norma local',
      };
    default:
      return { title: 'Indisponível no momento', note: 'Tente novamente mais tarde' };
  }
}
