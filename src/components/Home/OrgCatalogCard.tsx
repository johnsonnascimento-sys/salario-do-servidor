import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Clock, ShieldCheck } from 'lucide-react';
import type { PublicOrgCatalogItem } from '../../types';

interface OrgCatalogCardProps {
  item: PublicOrgCatalogItem;
}

const BRANCH_LABELS: Record<string, string> = {
  pju: 'Judiciário (PJU)',
  mpu: 'Ministério Público (MPU)',
  legislativo: 'Legislativo Federal',
  executivo: 'Executivo Federal',
  estadual: 'Esfera Estadual',
};

export const OrgCatalogCard: React.FC<OrgCatalogCardProps> = ({ item }) => {
  const isComingSoon = item.status === 'coming_soon';
  const isBeta = item.status === 'beta';
  const branchLabel = BRANCH_LABELS[item.branch] || item.power_name;

  if (isComingSoon) {
    return (
      <article
        aria-disabled="true"
        className="relative flex flex-col justify-between rounded-2xl border border-neutral-200 bg-neutral-50/70 p-6 opacity-80 dark:border-neutral-800 dark:bg-neutral-900/50"
      >
        <div>
          <div className="mb-4 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-neutral-200 bg-white p-2.5 text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-400">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-body-sm font-extrabold tracking-wide text-neutral-700 dark:text-neutral-200">
                {item.short_name}
              </span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-1 text-label font-semibold uppercase tracking-wider text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Em breve
            </span>
          </div>

          <h3 className="text-body-xl font-bold text-neutral-800 dark:text-neutral-100">
            {item.org_name}
          </h3>
          {item.description && (
            <p className="mt-2 line-clamp-2 text-body-sm text-neutral-600 dark:text-neutral-400">
              {item.description}
            </p>
          )}
        </div>

        <p className="mt-4 pt-3 border-t border-neutral-200/70 text-label font-semibold uppercase tracking-wider text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          {branchLabel}
        </p>
      </article>
    );
  }

  return (
    <Link
      to={`/simulador/${item.org_slug}`}
      className="group relative flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-secondary/40 hover:shadow-xl hover:shadow-secondary/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-secondary/50"
    >
      <div>
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 text-secondary-600 transition-transform duration-200 group-hover:scale-105 dark:border-neutral-800 dark:bg-neutral-800/80 dark:text-secondary-400">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="text-body-sm font-extrabold tracking-wide text-secondary-700 dark:text-secondary-300">
              {item.short_name}
            </span>
          </div>
          {isBeta ? (
            <span className="rounded-full bg-warning-100 px-2.5 py-1 text-label font-bold uppercase tracking-wider text-warning-800 dark:bg-warning-900/40 dark:text-warning-300">
              Beta
            </span>
          ) : (
            <span className="rounded-full bg-success-100 px-2.5 py-1 text-label font-bold uppercase tracking-wider text-success-700 dark:bg-success-900/40 dark:text-success-300">
              Disponível
            </span>
          )}
        </div>

        <h3 className="text-body-xl font-bold text-neutral-900 transition-colors group-hover:text-secondary dark:text-white">
          {item.org_name}
        </h3>
        {item.description && (
          <p className="mt-2 line-clamp-2 text-body-sm text-neutral-600 dark:text-neutral-300">
            {item.description}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-neutral-100 pt-3 dark:border-neutral-800">
        <span className="text-label font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          {branchLabel}
        </span>
        <span className="inline-flex items-center gap-1.5 text-body-sm font-bold text-secondary-700 dark:text-secondary-300">
          Simular <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
};
