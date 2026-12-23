import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock, Database, Search, Table2 } from 'lucide-react';
import { GUIDES, TABLES } from '../content/registry';
import { CONTENT_CATEGORY_LABELS, type ContentCategory } from '../content/types';
import { useDocumentSeo } from '../hooks/useDocumentSeo';

const ALL_CATEGORIES = 'all' as const;

export default function GuidesIndex() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ContentCategory | typeof ALL_CATEGORIES>(ALL_CATEGORIES);

  useDocumentSeo({
    title: 'Guias para Servidores Públicos | Salário do Servidor',
    description:
      'Artigos explicativos e data-driven sobre IRRF, PSS, Funpresp, salário do PJU, teto constitucional, férias e 13º salário com tabelas vivas.',
    path: '/guias',
    breadcrumbs: [
      { name: 'Início', path: '/' },
      { name: 'Guias', path: '/guias' },
    ],
  });

  const categories = useMemo(() => {
    const present = new Set<ContentCategory>();
    GUIDES.forEach((guide) => present.add(guide.category));
    return Array.from(present);
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GUIDES.filter((guide) => {
      if (category !== ALL_CATEGORIES && guide.category !== category) return false;
      if (!q) return true;
      return (
        guide.title.toLowerCase().includes(q) ||
        guide.description.toLowerCase().includes(q) ||
        CONTENT_CATEGORY_LABELS[guide.category].toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  return (
    <div className="bg-neutral-50 dark:bg-neutral-950">
      <section className="bg-brand-ink text-white dark:bg-neutral-950">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-caption font-semibold text-primary-300">
            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
            Guias vivos e data-driven
          </span>
          <h1 className="mt-4 max-w-3xl text-display-md font-extrabold tracking-tight sm:text-display-lg">
            Entenda cada item do seu <span className="text-primary-300">contracheque</span>
          </h1>
          <p className="mt-4 max-w-2xl text-body-lg text-neutral-300">
            Guias objetivos sobre tributação, previdência e remuneração no serviço público — com tabelas e exemplos calculados em tempo real pelo mesmo motor do simulador.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <label className="relative flex-1 sm:max-w-md">
              <span className="sr-only">Buscar guias</span>
              <Search
                className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-neutral-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar por IRRF, PSS, PJU, férias..."
                className="min-h-12 w-full rounded-full border border-white/15 bg-white/10 pr-4 pl-11 text-body text-white placeholder:text-neutral-400 focus:border-primary-300 focus:outline-none"
              />
            </label>
            <Link
              to="/tabelas"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-body font-semibold text-white transition-colors hover:border-primary-300 hover:bg-white/10"
            >
              <Table2 className="h-4 w-4 text-primary-300" aria-hidden="true" />
              <span>Ver tabelas oficiais ({TABLES.length})</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setCategory(ALL_CATEGORIES)}
            className={`rounded-full px-4 py-2 text-body-sm font-semibold transition-colors ${
              category === ALL_CATEGORIES
                ? 'bg-brand-blue text-white'
                : 'border border-neutral-200 bg-white text-neutral-700 hover:border-brand-blue dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
            }`}
          >
            Todos ({GUIDES.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-full px-4 py-2 text-body-sm font-semibold transition-colors ${
                category === cat
                  ? 'bg-brand-blue text-white'
                  : 'border border-neutral-200 bg-white text-neutral-700 hover:border-brand-blue dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300'
              }`}
            >
              {CONTENT_CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-neutral-200 bg-white p-8 text-center dark:border-neutral-800 dark:bg-neutral-900">
            <p className="text-body-lg font-semibold text-neutral-700 dark:text-neutral-300">
              Nenhum guia encontrado para a busca informada.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCategory(ALL_CATEGORIES);
              }}
              className="mt-4 text-body-sm font-bold text-brand-blue hover:underline dark:text-brand-sky"
            >
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((guide) => (
              <Link
                key={guide.slug}
                to={`/guias/${guide.slug}`}
                className="group flex flex-col rounded-2xl border border-neutral-200 bg-white p-6 transition-all hover:-translate-y-0.5 hover:border-brand-blue hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-brand-sky"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-secondary-50 px-3 py-1 text-caption font-bold text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-300">
                    {CONTENT_CATEGORY_LABELS[guide.category]}
                  </span>
                  <span className="inline-flex items-center gap-1 text-caption text-neutral-500 dark:text-neutral-400">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    {guide.readingTimeMinutes} min
                  </span>
                </div>
                <h2 className="mt-4 text-h4 font-extrabold text-brand-ink transition-colors group-hover:text-brand-blue dark:text-white dark:group-hover:text-brand-sky">
                  {guide.title}
                </h2>
                <p className="mt-2 flex-1 text-body text-neutral-600 dark:text-neutral-400">
                  {guide.description}
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-4 text-body-sm font-bold text-brand-blue dark:border-neutral-800 dark:text-brand-sky">
                  <span className="inline-flex items-center gap-1.5 text-caption font-semibold text-primary-700 dark:text-primary-300">
                    <Database className="h-3.5 w-3.5" aria-hidden="true" />
                    Dados vivos
                  </span>
                  <span className="inline-flex items-center gap-1">
                    Ler guia <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
