import React, { useEffect, useMemo, useState } from 'react';
import { Search, X } from 'lucide-react';
import type { OrgBranchTabId, PublicOrgCatalogItem } from '../../types';
import {
  BRANCH_TABS,
  STATE_BRANCH_TAB,
  filterOrgCatalogItems,
  listPublicOrgCatalog,
} from '../../services/config/orgCatalogService';
import { OrgCatalogCard } from './OrgCatalogCard';

const PAGE_SIZE = 24;

export const OrgCatalogSection: React.FC = () => {
  const [items, setItems] = useState<PublicOrgCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState<OrgBranchTabId>('all');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  useEffect(() => {
    let active = true;
    listPublicOrgCatalog()
      .then((catalog) => {
        if (active) setItems(catalog);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const hasStateItems = useMemo(
    () => items.some((item) => item.sphere === 'estadual' || item.branch === 'estadual'),
    [items]
  );

  const tabs = useMemo(
    () => (hasStateItems ? [...BRANCH_TABS, STATE_BRANCH_TAB] : BRANCH_TABS),
    [hasStateItems]
  );

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = { all: items.length };
    for (const tab of tabs) {
      if (tab.id === 'all') continue;
      counts[tab.id] = filterOrgCatalogItems(items, { branch: tab.id }).length;
    }
    return counts;
  }, [items, tabs]);

  const filteredItems = useMemo(
    () => filterOrgCatalogItems(items, { query, branch: activeTab }),
    [items, query, activeTab]
  );

  const isSearching = query.trim().length > 0;
  const displayedItems = isSearching ? filteredItems : filteredItems.slice(0, visibleLimit);
  const remainingCount = Math.max(0, filteredItems.length - displayedItems.length);
  const activeReadyCount = useMemo(
    () => items.filter((item) => item.status === 'active' || item.status === 'beta').length,
    [items]
  );

  const handleTabChange = (tabId: OrgBranchTabId) => {
    setActiveTab(tabId);
    setVisibleLimit(PAGE_SIZE);
  };

  return (
    <section
      id="simulators-section"
<<<<<<< Updated upstream
      aria-labelledby="org-catalog-title"
      tabIndex={-1}
      className="scroll-mt-32 border-y border-neutral-100 bg-white py-10 dark:border-neutral-800 dark:bg-neutral-900 sm:py-14 lg:scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <h2 id="org-catalog-title" className="text-h2 font-extrabold tracking-tight text-neutral-900 dark:text-white">
            Escolha seu órgão
          </h2>
          {!loading && activeReadyCount > 0 && (
            <p className="text-body-sm font-semibold text-neutral-600 dark:text-neutral-300">
              {activeReadyCount} {activeReadyCount === 1 ? 'simulador disponível' : 'simuladores disponíveis'}
            </p>
          )}
        </div>

        <div className="space-y-6 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-900/60 sm:p-6">
=======
      className="scroll-mt-20 border-b border-neutral-200 bg-white py-16 dark:border-neutral-800 dark:bg-neutral-900 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col gap-6 border-b border-neutral-200 pb-8 dark:border-neutral-800 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl text-left">
            <h2 className="text-h1 font-extrabold tracking-tight text-brand-ink dark:text-white">
              Escolha o órgão
            </h2>
            <p className="mt-2 text-body-lg text-neutral-600 dark:text-neutral-300">
              Busque pela sigla ou pelo nome, ou filtre por Poder e ramo.
            </p>
          </div>

          <div className="flex items-baseline gap-3 md:flex-col md:items-end md:gap-0.5">
            <span className="font-mono text-display-lg font-extrabold leading-none tabular-nums text-brand-ink dark:text-white">
              {loading ? '—' : activeReadyCount}
            </span>
            <span className="text-body text-neutral-500 dark:text-neutral-400">
              {activeReadyCount === 1 ? 'simulador disponível' : 'simuladores disponíveis'}
            </span>
          </div>
        </div>

        <div className="space-y-6">
>>>>>>> Stashed changes
          <div className="flex flex-col gap-4">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400"
                aria-hidden="true"
              />
              <label htmlFor="org-catalog-search" className="sr-only">
                Buscar órgão por sigla ou nome
              </label>
              <input
                id="org-catalog-search"
                type="search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setVisibleLimit(PAGE_SIZE);
                }}
<<<<<<< Updated upstream
                placeholder="Buscar órgão por sigla ou nome"
                className="min-h-12 w-full rounded-xl border border-neutral-300 bg-white py-3 pl-12 pr-11 text-body text-neutral-900 placeholder:text-neutral-500 focus:border-secondary focus:outline-none focus:ring-2 focus:ring-secondary/20 dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:placeholder:text-neutral-400 [&::-webkit-search-cancel-button]:appearance-none"
=======
                placeholder="Buscar órgão por sigla ou nome (ex.: JMU, CJF, TRF, MPF, Senado)..."
                className="min-h-12 w-full rounded-xl border border-neutral-300 bg-white py-3 pl-12 pr-11 text-body text-neutral-900 placeholder:text-neutral-400 focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20 dark:border-neutral-700 dark:bg-neutral-950 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-brand-sky"
>>>>>>> Stashed changes
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpar busca de órgãos"
                  className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div
              role="tablist"
              aria-label="Filtrar órgãos por Poder ou Ramo"
              className="flex flex-wrap gap-2"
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
<<<<<<< Updated upstream
                    className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-body-sm font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary ${
                      selected
                        ? 'border-primary-300 bg-primary-100 text-primary-950 dark:border-primary-800 dark:bg-primary-950 dark:text-primary-100'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:border-secondary/40 hover:text-secondary dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-secondary/50'
=======
                    className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 py-2 text-body font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue ${
                      selected
                        ? 'border-brand-ink bg-brand-ink text-white dark:border-white dark:bg-white dark:text-neutral-900'
                        : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400 hover:text-brand-ink dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-neutral-500 dark:hover:text-white'
>>>>>>> Stashed changes
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`font-mono text-body tabular-nums ${
                        selected
<<<<<<< Updated upstream
                          ? 'bg-primary-200 text-primary-950 dark:bg-primary-900 dark:text-primary-100'
                          : 'bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300'
=======
                          ? 'text-neutral-300 dark:text-neutral-600'
                          : 'text-neutral-400 dark:text-neutral-500'
>>>>>>> Stashed changes
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-body text-neutral-500 dark:text-neutral-400">
              <p role="status" aria-live="polite">
                {loading
                  ? 'Atualizando catálogo de órgãos...'
                  : `${filteredItems.length} ${filteredItems.length === 1 ? 'órgão encontrado' : 'órgãos encontrados'}`}
              </p>
              {isSearching && (
                <span>Órgãos ativos e em beta aparecem sempre no topo.</span>
              )}
            </div>
          </div>

          {loading && displayedItems.length === 0 ? (
            <div
              aria-busy="true"
              aria-label="Carregando catálogo de órgãos"
              className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
            >
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={`catalog-skeleton-${index}`}
<<<<<<< Updated upstream
                  className="h-44 rounded-2xl border border-neutral-200 bg-white p-5 motion-safe:animate-pulse dark:border-neutral-800 dark:bg-neutral-900"
=======
                  className="h-44 animate-pulse rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-950"
>>>>>>> Stashed changes
                >
                  <div className="h-6 w-20 rounded bg-neutral-200 dark:bg-neutral-800" />
                  <div className="mt-4 h-5 w-3/4 rounded bg-neutral-200 dark:bg-neutral-800" />
                  <div className="mt-2 h-4 w-full rounded bg-neutral-100 dark:bg-neutral-800/70" />
                  <div className="mt-2 h-4 w-2/3 rounded bg-neutral-100 dark:bg-neutral-800/70" />
                </div>
              ))}
            </div>
          ) : displayedItems.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {displayedItems.map((item) => (
                  <OrgCatalogCard key={item.org_slug} item={item} />
                ))}
              </div>
              {remainingCount > 0 && (
                <div className="flex justify-center pt-4">
                  <button
                    type="button"
                    onClick={() => setVisibleLimit((prev) => prev + PAGE_SIZE)}
                    className="min-h-11 rounded-full border border-neutral-300 bg-white px-6 py-2.5 text-body font-semibold text-neutral-800 transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky dark:hover:text-brand-sky"
                  >
                    Mostrar mais órgãos ({remainingCount} restantes)
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-10 text-center dark:border-neutral-700 dark:bg-neutral-950">
              <p className="text-body-lg font-semibold text-neutral-800 dark:text-neutral-100">
                {query.trim()
                  ? <>Nenhum órgão encontrado para &ldquo;{query.trim()}&rdquo; nesta aba.</>
                  : 'Nenhum órgão encontrado nesta aba.'}
              </p>
              <p className="mt-1 text-body text-neutral-500 dark:text-neutral-400">
                Tente buscar por outra sigla/nome ou amplie o filtro para todos os poderes e ramos.
              </p>
              {activeTab !== 'all' && (
                <button
                  type="button"
                  onClick={() => handleTabChange('all')}
                  className="mt-4 min-h-11 rounded-full bg-brand-blue px-6 py-2.5 text-body font-semibold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue"
                >
                  Buscar em todos os Poderes/Ramos
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
