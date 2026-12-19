import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Mail } from 'lucide-react';
import type { OrgBranchTabId, PublicOrgCatalogItem } from '../../types';
import {
  BRANCH_TABS,
  STATE_BRANCH_TAB,
  filterOrgCatalogItems,
} from '../../services/config/orgCatalogService';
import { getMatchedCareerAliases } from '../../services/config/catalogCareerAliases';
import { BRANCH_LABELS, buildOrgPriorityMailto } from './OrgCatalogCard';

const PREVIEW_LIMIT = 9;
const EXPANDED_STEP = 24;

export interface UpcomingOrgsPanelProps {
  allUpcomingItems: PublicOrgCatalogItem[];
  query: string;
}

export const UpcomingOrgsPanel: React.FC<UpcomingOrgsPanelProps> = ({
  allUpcomingItems,
  query,
}) => {
  const [activeTab, setActiveTab] = useState<OrgBranchTabId>('all');
  const [expanded, setExpanded] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(EXPANDED_STEP);

  const isSearching = query.trim().length > 0;

  const hasStateItems = useMemo(
    () => allUpcomingItems.some((item) => item.sphere === 'estadual' || item.branch === 'estadual'),
    [allUpcomingItems]
  );

  const baseTabs = useMemo(
    () => (hasStateItems ? [...BRANCH_TABS, STATE_BRANCH_TAB] : BRANCH_TABS),
    [hasStateItems]
  );

  const tabs = useMemo(
    () =>
      baseTabs.filter(
        (tab) => tab.id === 'all' || filterOrgCatalogItems(allUpcomingItems, { branch: tab.id }).length > 0
      ),
    [baseTabs, allUpcomingItems]
  );

  const queryMatchedItems = useMemo(
    () => filterOrgCatalogItems(allUpcomingItems, { query, branch: 'all' }),
    [allUpcomingItems, query]
  );

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: queryMatchedItems.length };
    for (const tab of tabs) {
      if (tab.id === 'all') continue;
      counts[tab.id] = filterOrgCatalogItems(queryMatchedItems, { branch: tab.id }).length;
    }
    return counts;
  }, [queryMatchedItems, tabs]);

  const filteredItems = useMemo(
    () => filterOrgCatalogItems(allUpcomingItems, { query, branch: activeTab }),
    [allUpcomingItems, query, activeTab]
  );

  const isOpen = isSearching || expanded;
  const displayedItems = isSearching
    ? filteredItems
    : isOpen
      ? filteredItems.slice(0, visibleLimit)
      : filteredItems.slice(0, PREVIEW_LIMIT);
  const remainingCount = Math.max(0, filteredItems.length - displayedItems.length);

  const handleTabChange = (tabId: OrgBranchTabId) => {
    setActiveTab(tabId);
    setVisibleLimit(EXPANDED_STEP);
  };

  if (allUpcomingItems.length === 0) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-neutral-950 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-h3 font-bold tracking-tight text-brand-ink dark:text-white">
              Próximos órgãos (Em breve)
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-0.5 font-mono text-caption font-semibold tabular-nums text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
              <Clock className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
              {isSearching ? `${filteredItems.length} de ${allUpcomingItems.length}` : allUpcomingItems.length}
            </span>
          </div>
          <p className="mt-1 text-body text-neutral-600 dark:text-neutral-300">
            Solicite prioridade para a calculadora que atenderá ao seu órgão.
          </p>
        </div>

        {!isSearching && filteredItems.length > PREVIEW_LIMIT && (
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => {
              setExpanded((prev) => !prev);
              setVisibleLimit(EXPANDED_STEP);
            }}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 text-body font-semibold text-neutral-800 transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky dark:hover:text-brand-sky"
          >
            <span>{expanded ? 'Recolher lista' : `Ver lista completa (${filteredItems.length})`}</span>
            {expanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      <div
        role="tablist"
        aria-label="Filtrar próximos órgãos por Poder ou Ramo"
        className="mt-5 flex flex-wrap gap-2"
      >
        {tabs.map((tab) => {
          const selected = activeTab === tab.id;
          const count = tabCounts[tab.id] ?? 0;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => handleTabChange(tab.id)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 py-1.5 text-body font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue ${
                selected
                  ? 'border-brand-ink bg-brand-ink text-white dark:border-white dark:bg-white dark:text-neutral-900'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:text-brand-ink dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`font-mono text-caption tabular-nums ${
                  selected
                    ? 'text-neutral-300 dark:text-neutral-600'
                    : 'text-neutral-400 dark:text-neutral-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {displayedItems.length > 0 ? (
        <>
          <ul
            role="list"
            className="mt-5 grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3"
          >
            {displayedItems.map((item) => {
              const branchLabel = BRANCH_LABELS[item.branch] || item.power_name;
              const priorityHref = buildOrgPriorityMailto(`${item.short_name} — ${item.org_name}`);
              const matchedCareers = isSearching ? getMatchedCareerAliases(item, query) : [];
              return (
                <li
                  key={item.org_slug}
                  className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 transition-colors hover:border-neutral-300 dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-700"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-brand-ink dark:text-white">
                        {item.short_name}
                      </span>
                      <span className="truncate text-caption text-neutral-500 dark:text-neutral-400">
                        · {branchLabel}
                      </span>
                    </div>
                    <p className="break-words text-body text-neutral-600 dark:text-neutral-300">
                      {item.org_name}
                    </p>
                    {matchedCareers.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Cargos encontrados na busca">
                        {matchedCareers.map((career) => (
                          <span
                            key={career}
                            className="inline-flex items-center rounded-full border border-brand-blue/20 bg-brand-blue/5 px-2 py-0.5 text-caption font-semibold text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky"
                          >
                            {career}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <a
                    href={priorityHref}
                    aria-label={`Solicitar prioridade para ${item.short_name}`}
                    className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-caption font-semibold text-neutral-700 transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:border-brand-sky dark:hover:text-brand-sky"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Priorizar</span>
                  </a>
                </li>
              );
            })}
          </ul>

          {!isSearching && remainingCount > 0 && (
            <div className="mt-5 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  if (!expanded) {
                    setExpanded(true);
                    setVisibleLimit(EXPANDED_STEP);
                  } else {
                    setVisibleLimit((prev) => prev + EXPANDED_STEP);
                  }
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-neutral-300 bg-white px-5 py-2 text-body font-semibold text-neutral-800 transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky dark:hover:text-brand-sky"
              >
                <span>
                  {expanded
                    ? `Mostrar mais órgãos (${remainingCount} restantes)`
                    : `Explorar mais ${remainingCount} órgãos em preparação`}
                </span>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-neutral-300 bg-white p-6 text-center dark:border-neutral-700 dark:bg-neutral-900">
          <p className="text-body font-semibold text-neutral-800 dark:text-neutral-100">
            Nenhum órgão em preparação encontrado nesta aba.
          </p>
          {activeTab !== 'all' && (
            <button
              type="button"
              onClick={() => handleTabChange('all')}
              className="mt-3 inline-flex min-h-10 items-center rounded-full border border-neutral-300 bg-white px-4 py-1.5 text-body font-semibold text-neutral-700 transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:border-brand-sky"
            >
              Ver em todos os Poderes e Ramos
            </button>
          )}
        </div>
      )}
    </div>
  );
};
