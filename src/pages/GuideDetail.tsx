import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, Database, Table2 } from 'lucide-react';
import { getGuideBySlug, getRelatedGuides, getRelatedTables } from '../content/registry';
import { CONTENT_CATEGORY_LABELS } from '../content/types';
import { ContentBlockRenderer } from '../components/Content/ContentBlockRenderer';
import { formatValidityDate } from '../components/Content/formatters';
import { useDocumentSeo } from '../hooks/useDocumentSeo';

export default function GuideDetail() {
  const { slug } = useParams<{ slug: string }>();
  const guide = getGuideBySlug(slug);

  const breadcrumbs = useMemo(
    () =>
      guide
        ? [
            { name: 'Início', path: '/' },
            { name: 'Guias', path: '/guias' },
            { name: guide.shortTitle, path: `/guias/${guide.slug}` },
          ]
        : [
            { name: 'Início', path: '/' },
            { name: 'Guias', path: '/guias' },
          ],
    [guide]
  );

  useDocumentSeo({
    title: guide ? guide.seoTitle : 'Guia não encontrado | Salário do Servidor',
    description: guide
      ? guide.seoDescription
      : 'O guia solicitado não foi encontrado. Explore todos os guias sobre remuneração no serviço público.',
    path: guide ? `/guias/${guide.slug}` : '/guias',
    type: guide ? 'article' : 'website',
    schemaKind: guide ? 'Article' : 'WebPage',
    publishedOrUpdated: guide?.updatedAt,
    breadcrumbs,
    faq: guide?.faq,
  });

  if (!guide) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-h2 font-extrabold text-brand-ink dark:text-white">Guia não encontrado</h1>
        <p className="mt-3 text-body-lg text-neutral-600 dark:text-neutral-400">
          O endereço acessado não corresponde a um guia publicado.
        </p>
        <Link
          to="/guias"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-blue px-6 py-2.5 text-body font-bold text-white hover:bg-secondary-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para todos os guias
        </Link>
      </div>
    );
  }

  const relatedGuides = getRelatedGuides(guide.relatedGuides);
  const relatedTables = getRelatedTables(guide.relatedTables);

  return (
    <div className="bg-neutral-50 dark:bg-neutral-950">
      <section className="bg-brand-ink text-white dark:bg-neutral-950">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-body-sm text-neutral-300">
            <Link to="/guias" className="inline-flex items-center gap-1 hover:text-primary-300">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Guias
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-white">{guide.shortTitle}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-white/10 px-3 py-1 text-caption font-bold text-primary-300">
              {CONTENT_CATEGORY_LABELS[guide.category]}
            </span>
            <span className="inline-flex items-center gap-1 text-caption text-neutral-300">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {guide.readingTimeMinutes} min de leitura
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-500/20 px-3 py-1 text-caption font-semibold text-primary-200">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Tabelas vivas
            </span>
          </div>

          <h1 className="mt-4 text-display-sm font-extrabold tracking-tight sm:text-display-md">
            {guide.title}
          </h1>
          <p className="mt-4 text-body-lg text-neutral-300">{guide.description}</p>
          <p className="mt-4 text-caption text-neutral-400">
            Revisado em {formatValidityDate(guide.updatedAt)} · Fonte técnica: configurações ativas do simulador
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <ContentBlockRenderer
          blocks={guide.blocks}
          legalBasis={guide.legalBasis}
          faq={guide.faq}
        />

        {(relatedTables.length > 0 || relatedGuides.length > 0) && (
          <aside className="mt-12 grid gap-6 border-t border-neutral-200 pt-10 md:grid-cols-2 dark:border-neutral-800">
            {relatedTables.length > 0 && (
              <div>
                <h2 className="flex items-center gap-2 text-h4 font-extrabold text-brand-ink dark:text-white">
                  <Table2 className="h-5 w-5 text-primary-600 dark:text-primary-400" aria-hidden="true" />
                  Tabelas relacionadas
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {relatedTables.map((table) => (
                    <li key={table.slug}>
                      <Link
                        to={`/tabelas/${table.slug}`}
                        className="group flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3 text-body font-semibold text-brand-ink transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-neutral-800 dark:bg-neutral-900 dark:text-white dark:hover:border-brand-sky dark:hover:text-brand-sky"
                      >
                        <span>{table.shortTitle}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedGuides.length > 0 && (
              <div>
                <h2 className="text-h4 font-extrabold text-brand-ink dark:text-white">Continue lendo</h2>
                <ul className="mt-4 space-y-2.5">
                  {relatedGuides.map((item) => (
                    <li key={item.slug}>
                      <Link
                        to={`/guias/${item.slug}`}
                        className="group flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3 text-body font-semibold text-brand-ink transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-neutral-800 dark:bg-neutral-900 dark:text-white dark:hover:border-brand-sky dark:hover:text-brand-sky"
                      >
                        <span>{item.shortTitle}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        )}
      </article>
    </div>
  );
}
