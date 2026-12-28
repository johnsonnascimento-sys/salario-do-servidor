import React, { useEffect, useMemo, useState } from 'react';
import { Briefcase, Clock, Mail, Search, X } from 'lucide-react';
import type { PublicOrgCatalogItem } from '../../types';
import {
  filterOrgCatalogItems,
  listPublicOrgCatalog,
} from '../../services/config/orgCatalogService';
import { fetchCareerCount } from '../../services/config/careerCountService';
import { brazilianDate } from '../Content/formatters';
import { OrgCatalogCard, buildOrgPriorityMailto } from './OrgCatalogCard';
import { UpcomingOrgsPanel } from './UpcomingOrgsPanel';

export interface OrgCatalogSectionProps {
  items?: PublicOrgCatalogItem[];
  loading?: boolean;
}

export const OrgCatalogSection: React.FC<OrgCatalogSectionProps> = ({
  items: controlledItems,
  loading: controlledLoading,
}) => {
  const hasControlledItems = controlledItems !== undefined;
  const [internalItems, setInternalItems] = useState<PublicOrgCatalogItem[]>([]);
  const [internalLoading, setInternalLoading] = useState(!hasControlledItems);
  const [query, setQuery] = useState('');
  const [careerCount, setCareerCount] = useState<number | null>(null);

  useEffect(() => {
    if (hasControlledItems) return;
    let active = true;
    listPublicOrgCatalog()
      .then((catalog) => {
        if (active) setInternalItems(catalog);
      })
      .finally(() => {
        if (active) setInternalLoading(false);
      });
    return () => {
      active = false;
    };
  }, [hasControlledItems]);

  const items = hasControlledItems ? controlledItems : internalItems;
  const loading = hasControlledItems ? (controlledLoading ?? false) : internalLoading;

  useEffect(() => {
    let active = true;
    fetchCareerCount(items, brazilianDate()).then((count) => {
      if (active) setCareerCount(count);
    });
    return () => {
      active = false;
    };
  }, [items]);

  const isSearching = query.trim().length > 0;

  const allReadyItems = useMemo(
    () => items.filter((item) => item.status === 'active' || item.status === 'beta'),
    [items]
  );

  const allUpcomingItems = useMemo(
    () => items.filter((item) => item.status === 'coming_soon'),
    [items]
  );

  const matchedReadyItems = useMemo(
    () => filterOrgCatalogItems(allReadyItems, { query, branch: 'all' }),
    [allReadyItems, query]
  );

  const matchedUpcomingItems = useMemo(
    () => filterOrgCatalogItems(allUpcomingItems, { query, branch: 'all' }),
    [allUpcomingItems, query]
  );

  const totalMatchedCount = matchedReadyItems.length + matchedUpcomingItems.length;
  const hasNoMatchesAtAll = !loading && totalMatchedCount === 0 && (items.length === 0 || isSearching);

  return (
    <section
      id="simulators-section"
      className="scroll-mt-20 border-b border-neutral-200 bg-white py-16 dark:border-neutral-800 dark:bg-neutral-900 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-6 border-b border-neutral-200 pb-8 dark:border-neutral-800 xl:flex-row xl:items-end xl:justify-between">
          <div className="max-w-2xl text-left">
            <p className="text-label uppercase tracking-wider text-brand-blue dark:text-brand-sky">
              Catálogo de órgãos
            </p>
            <h2 className="mt-2 text-h1 font-extrabold tracking-tight text-brand-ink dark:text-white">
              Escolha seu órgão para simular seu salário
            </h2>
            <p className="mt-2.5 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
              Inicie imediatamente nos simuladores disponíveis ou consulte os órgãos mapeados no roadmap.
            </p>
          </div>

          <div className="flex flex-wrap items-stretch gap-3 shrink-0 xl:flex-nowrap xl:justify-end">
            {careerCount !== null && (
              <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-950">
                <Briefcase className="h-4 w-4 shrink-0 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
                <div className="flex items-baseline gap-2 md:flex-col md:items-start md:gap-0">
                  <span className="font-mono text-h2 font-extrabold leading-none tabular-nums text-brand-ink dark:text-white">
                    {careerCount}
                  </span>
                  <span className="whitespace-nowrap text-caption text-neutral-500 dark:text-neutral-400">
                    {careerCount === 1 ? 'cargo cadastrado' : 'cargos cadastrados'}
                  </span>
                </div>
              </div>
            )}

            <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-950">
              <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-success-500" />
              <div className="flex items-baseline gap-2 md:flex-col md:items-start md:gap-0">
                <span className="font-mono text-h2 font-extrabold leading-none tabular-nums text-brand-ink dark:text-white">
                  {loading ? '—' : allReadyItems.length}
                </span>
                <span className="whitespace-nowrap text-caption text-neutral-500 dark:text-neutral-400">
                  {allReadyItems.length === 1 ? 'simulador disponível' : 'simuladores disponíveis'}
                </span>
              </div>
            </div>

            {!loading && allUpcomingItems.length > 0 && (
              <div className="flex items-center gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-800 dark:bg-neutral-950">
                <Clock className="h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
                <div className="flex items-baseline gap-2 md:flex-col md:items-start md:gap-0">
                  <span className="font-mono text-h2 font-bold leading-none tabular-nums text-neutral-700 dark:text-neutral-200">
                    {allUpcomingItems.length}
                  </span>
                  <span className="whitespace-nowrap text-caption text-neutral-500 dark:text-neutral-400">
                    em preparação
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-8">
          <div className="space-y-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-neutral-400"
                aria-hidden="true"
              />
              <label htmlFor="org-catalog-search" className="sr-only">
                Buscar órgão, tribunal ou cargo
              </label>
              <input
                id="org-catalog-search"
                type="text"
                inputMode="search"
                enterKeyHint="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar órgão, tribunal ou cargo (ex.: PJU, JMU, TRT, MPF, Analista, Técnico)..."
                className="min-h-12 w-full rounded-xl border border-neutral-300 bg-white py-3 pl-12 pr-11 text-body text-neutral-900 shadow-xs transition-colors placeholder:text-neutral-400 focus:border-brand-blue focus:outline-none focus:ring-2 focus:ring-brand-blue/20 dark:border-neutral-700 dark:bg-neutral-950 dark:text-white dark:placeholder:text-neutral-500 dark:focus:border-brand-sky"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Limpar busca de órgãos"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:bg-transparent dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-body text-neutral-500 dark:text-neutral-400">
              <p role="status" aria-live="polite">
                {loading
                  ? 'Atualizando catálogo de órgãos...'
                  : isSearching
                    ? `${totalMatchedCount} ${totalMatchedCount === 1 ? 'órgão encontrado' : 'órgãos encontrados'} (${matchedReadyItems.length} ${matchedReadyItems.length === 1 ? 'disponível' : 'disponíveis'} e ${matchedUpcomingItems.length} em breve)`
                    : `${allReadyItems.length} ${allReadyItems.length === 1 ? 'simulador pronto para uso' : 'simuladores prontos para uso'} · ${allUpcomingItems.length} no roadmap`}
              </p>
              {isSearching && (
                <span>A busca consulta simuladores disponíveis e órgãos em breve ao mesmo tempo.</span>
              )}
            </div>
          </div>

          {loading && items.length === 0 ? (
            <div
              aria-busy="true"
              aria-label="Carregando catálogo de órgãos"
              className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
            >
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={`catalog-skeleton-${index}`}
                  className="h-44 animate-pulse rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-950"
                >
                  <div className="h-6 w-20 rounded bg-neutral-200 dark:bg-neutral-800" />
                  <div className="mt-4 h-5 w-3/4 rounded bg-neutral-200 dark:bg-neutral-800" />
                  <div className="mt-2 h-4 w-full rounded bg-neutral-100 dark:bg-neutral-800/70" />
                  <div className="mt-2 h-4 w-2/3 rounded bg-neutral-100 dark:bg-neutral-800/70" />
                </div>
              ))}
            </div>
          ) : hasNoMatchesAtAll ? (
            <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 p-8 text-center dark:border-neutral-700 dark:bg-neutral-950 sm:p-10">
              <p className="text-body-lg font-semibold text-neutral-800 dark:text-neutral-100">
                {isSearching ? (
                  <>Nenhum órgão encontrado para &ldquo;{query.trim()}&rdquo;.</>
                ) : (
                  'Nenhum órgão encontrado no catálogo.'
                )}
              </p>
              <p className="mt-1.5 text-body text-neutral-600 dark:text-neutral-300">
                Você pode tentar outra sigla, nome ou cargo, ou sugerir a inclusão do seu órgão para priorizarmos na fila.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                {isSearching && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="inline-flex min-h-11 items-center rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-body font-semibold text-neutral-800 transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky"
                  >
                    Limpar busca
                  </button>
                )}
                <a
                  href={buildOrgPriorityMailto(isSearching ? query.trim() : undefined)}
                  className="inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-blue px-5 py-2.5 text-body font-semibold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
                >
                  <Mail className="h-4 w-4" aria-hidden="true" />
                  <span>Sugerir inclusão deste órgão</span>
                </a>
              </div>
            </div>
          ) : (
            <div className="space-y-10">
              <div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full bg-success-500" />
                    <h3 className="text-h3 font-bold tracking-tight text-brand-ink dark:text-white">
                      Disponíveis agora
                    </h3>
                  </div>
                  <span className="text-body text-neutral-500 dark:text-neutral-400">
                    Clique para abrir a simulação completa do salário
                  </span>
                </div>

                {matchedReadyItems.length > 0 ? (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {matchedReadyItems.map((item) => (
                      <OrgCatalogCard key={item.org_slug} item={item} searchQuery={query} />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-neutral-200 bg-neutral-50 px-5 py-4 text-body text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
                    Ainda não há simulador ativo para &ldquo;{query.trim()}&rdquo;, mas encontramos{' '}
                    <strong className="font-semibold text-brand-ink dark:text-white">
                      {matchedUpcomingItems.length}{' '}
                      {matchedUpcomingItems.length === 1 ? 'órgão mapeado' : 'órgãos mapeados'}
                    </strong>{' '}
                    na lista de próximos órgãos abaixo.
                  </div>
                )}
              </div>

              <UpcomingOrgsPanel allUpcomingItems={allUpcomingItems} query={query} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
