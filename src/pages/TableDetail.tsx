import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, Database } from 'lucide-react';
import { getRelatedGuides, getRelatedTables, getTableBySlug } from '../content/registry';
import { CONTENT_CATEGORY_LABELS } from '../content/types';
import { ContentBlockRenderer } from '../components/Content/ContentBlockRenderer';
import { formatValidityDate } from '../components/Content/formatters';
import { useDocumentSeo } from '../hooks/useDocumentSeo';

export default function TableDetail() {
  const { slug } = useParams<{ slug: string }>();
  const table = getTableBySlug(slug);

  const breadcrumbs = useMemo(
    () =>
      table
        ? [
            { name: 'Início', path: '/' },
            { name: 'Tabelas', path: '/tabelas' },
            { name: table.shortTitle, path: `/tabelas/${table.slug}` },
          ]
        : [
            { name: 'Início', path: '/' },
            { name: 'Tabelas', path: '/tabelas' },
          ],
    [table]
  );

  useDocumentSeo({
    title: table ? table.seoTitle : 'Tabela não encontrada | Salário do Servidor',
    description: table
      ? table.seoDescription
      : 'A tabela solicitada não foi encontrada. Consulte todas as tabelas oficiais atualizadas.',
    path: table ? `/tabelas/${table.slug}` : '/tabelas',
    schemaKind: table ? 'Dataset' : 'WebPage',
    publishedOrUpdated: table?.updatedAt,
    breadcrumbs,
    faq: table?.faq,
  });

  if (!table) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <h1 className="text-h2 font-extrabold text-brand-ink dark:text-white">Tabela não encontrada</h1>
        <p className="mt-3 text-body-lg text-neutral-600 dark:text-neutral-400">
          O endereço acessado não corresponde a uma tabela publicada.
        </p>
        <Link
          to="/tabelas"
          className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-brand-blue px-6 py-2.5 text-body font-bold text-white hover:bg-secondary-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Voltar para todas as tabelas
        </Link>
      </div>
    );
  }

  const relatedGuides = getRelatedGuides(table.relatedGuides);
  const relatedTables = getRelatedTables(table.relatedTables);

  return (
    <div className="bg-neutral-50 dark:bg-neutral-950">
      <section className="bg-brand-ink text-white dark:bg-neutral-950">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-2 text-body-sm text-neutral-300">
            <Link to="/tabelas" className="inline-flex items-center gap-1 hover:text-primary-300">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Tabelas
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-white">{table.shortTitle}</span>
          </nav>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-white/10 px-3 py-1 text-caption font-bold text-primary-300">
              {CONTENT_CATEGORY_LABELS[table.category]}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-primary-500/20 px-3 py-1 text-caption font-semibold text-primary-200">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              Dados carregados do banco
            </span>
          </div>

          <h1 className="mt-4 text-display-sm font-extrabold tracking-tight sm:text-display-md">
            {table.title}
          </h1>
          <p className="mt-4 max-w-3xl text-body-lg text-neutral-300">{table.description}</p>
          <p className="mt-4 text-caption text-neutral-400">
            Revisado em {formatValidityDate(table.updatedAt)} · Chaves monitoradas: {table.configKeys.join(', ')}
          </p>
        </div>
      </section>

      <article className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <ContentBlockRenderer
          blocks={table.blocks}
          legalBasis={table.legalBasis}
          faq={table.faq}
        />

        {(relatedGuides.length > 0 || relatedTables.length > 0) && (
          <aside className="mt-12 grid gap-6 border-t border-neutral-200 pt-10 md:grid-cols-2 dark:border-neutral-800">
            {relatedGuides.length > 0 && (
              <div>
                <h2 className="flex items-center gap-2 text-h4 font-extrabold text-brand-ink dark:text-white">
                  <BookOpen className="h-5 w-5 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
                  Guias relacionados
                </h2>
                <ul className="mt-4 space-y-2.5">
                  {relatedGuides.map((guide) => (
                    <li key={guide.slug}>
                      <Link
                        to={`/guias/${guide.slug}`}
                        className="group flex items-center justify-between rounded-xl border border-neutral-200 bg-white px-4 py-3 text-body font-semibold text-brand-ink transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-neutral-800 dark:bg-neutral-900 dark:text-white dark:hover:border-brand-sky dark:hover:text-brand-sky"
                      >
                        <span>{guide.shortTitle}</span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {relatedTables.length > 0 && (
              <div>
                <h2 className="text-h4 font-extrabold text-brand-ink dark:text-white">Outras tabelas</h2>
                <ul className="mt-4 space-y-2.5">
                  {relatedTables.map((item) => (
                    <li key={item.slug}>
                      <Link
                        to={`/tabelas/${item.slug}`}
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
