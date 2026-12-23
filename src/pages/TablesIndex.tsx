import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Database, Table2 } from 'lucide-react';
import { GUIDES, TABLES } from '../content/registry';
import { CONTENT_CATEGORY_LABELS } from '../content/types';
import { useDocumentSeo } from '../hooks/useDocumentSeo';

export default function TablesIndex() {
  useDocumentSeo({
    title: 'Tabelas Oficiais Atualizadas (IRRF, PSS, PJU, MPU) | Salário do Servidor',
    description:
      'Consulte tabelas progressivas de IRRF, PSS/RPPS, teto RGPS e tabelas remuneratórias de PJU e MPU carregadas diretamente da configuração ativa.',
    path: '/tabelas',
    breadcrumbs: [
      { name: 'Início', path: '/' },
      { name: 'Tabelas', path: '/tabelas' },
    ],
  });

  return (
    <div className="bg-neutral-50 dark:bg-neutral-950">
      <section className="bg-brand-ink text-white dark:bg-neutral-950">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-caption font-semibold text-primary-300">
            <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
            Consulta direta ao banco de regras
          </span>
          <h1 className="mt-4 max-w-3xl text-display-md font-extrabold tracking-tight sm:text-display-lg">
            Tabelas oficiais <span className="text-primary-300">sempre atualizadas</span>
          </h1>
          <p className="mt-4 max-w-2xl text-body-lg text-neutral-300">
            Nenhuma alíquota ou vencimento é digitado manualmente nestas páginas: todos os dados são lidos em tempo real das mesmas tabelas usadas pelo motor oficial de cálculo.
          </p>
          <div className="mt-7">
            <Link
              to="/guias"
              className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-body font-semibold text-white transition-colors hover:border-primary-300 hover:bg-white/10"
            >
              <BookOpen className="h-4 w-4 text-primary-300" aria-hidden="true" />
              <span>Explorar guias explicativos ({GUIDES.length})</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-5 md:grid-cols-2">
          {TABLES.map((table) => (
            <Link
              key={table.slug}
              to={`/tabelas/${table.slug}`}
              className="group flex flex-col rounded-2xl border border-neutral-200 bg-white p-6 transition-all hover:-translate-y-0.5 hover:border-brand-blue hover:shadow-md dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-brand-sky"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-secondary-50 px-3 py-1 text-caption font-bold text-secondary-700 dark:bg-secondary-900/30 dark:text-secondary-300">
                  {CONTENT_CATEGORY_LABELS[table.category]}
                </span>
                <span className="inline-flex items-center gap-1.5 text-caption font-semibold text-primary-700 dark:text-primary-300">
                  <Database className="h-3.5 w-3.5" aria-hidden="true" />
                  Dados vivos
                </span>
              </div>
              <h2 className="mt-4 text-h3 font-extrabold text-brand-ink transition-colors group-hover:text-brand-blue dark:text-white dark:group-hover:text-brand-sky">
                {table.title}
              </h2>
              <p className="mt-2 flex-1 text-body text-neutral-600 dark:text-neutral-400">
                {table.description}
              </p>
              <div className="mt-5 flex items-center justify-end border-t border-neutral-100 pt-4 text-body-sm font-bold text-brand-blue dark:border-neutral-800 dark:text-brand-sky">
                <span className="inline-flex items-center gap-1">
                  Consultar tabela <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
