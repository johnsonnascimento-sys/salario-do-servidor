import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock } from 'lucide-react';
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
        className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-neutral-50 p-6 opacity-75 dark:border-neutral-800 dark:bg-neutral-950"
      >
        <div>
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-h3 font-extrabold tracking-tight text-neutral-600 dark:text-neutral-300">
              {item.short_name}
            </span>
            <span className="inline-flex items-center gap-1.5 text-body font-semibold text-neutral-500 dark:text-neutral-400">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Em breve
            </span>
          </div>

          <h3 className="text-body-lg font-semibold text-neutral-700 dark:text-neutral-200">
            {item.org_name}
          </h3>
          {item.description && (
            <p className="mt-2 line-clamp-2 text-body text-neutral-500 dark:text-neutral-400">
              {item.description}
            </p>
          )}
        </div>

        <p className="mt-5 border-t border-neutral-200 pt-3 text-body text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          {branchLabel}
        </p>
      </article>
    );
  }

  return (
    <Link
      to={`/simulador/${item.org_slug}`}
      className="group flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 transition-colors duration-200 hover:border-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-brand-sky"
    >
      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="text-h3 font-extrabold tracking-tight text-brand-ink dark:text-white">
            {item.short_name}
          </span>
          {isBeta ? (
<<<<<<< Updated upstream
            <span className="rounded-full bg-warning-100 px-2.5 py-1 text-label font-bold uppercase tracking-wider text-warning-800 dark:bg-warning-900/40 dark:text-warning-300">
              Beta
            </span>
          ) : (
            <span className="rounded-full bg-success-100 px-2.5 py-1 text-label font-bold uppercase tracking-wider text-success-700 dark:bg-success-900/40 dark:text-success-300">
=======
            <span className="inline-flex items-center gap-1.5 text-body font-semibold text-warning-700 dark:text-warning-300">
              <span className="h-2 w-2 rounded-full bg-warning-500" aria-hidden="true" />
              Beta
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-body font-semibold text-success-700 dark:text-success-400">
              <span className="h-2 w-2 rounded-full bg-success-500" aria-hidden="true" />
>>>>>>> Stashed changes
              Disponível
            </span>
          )}
        </div>

        <h3 className="text-body-lg font-semibold text-neutral-900 transition-colors group-hover:text-brand-blue dark:text-white dark:group-hover:text-brand-sky">
          {item.org_name}
        </h3>
        {item.description && (
          <p className="mt-2 line-clamp-2 text-body text-neutral-600 dark:text-neutral-300">
            {item.description}
          </p>
        )}
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-neutral-200 pt-3 dark:border-neutral-800">
        <span className="text-body text-neutral-500 dark:text-neutral-400">
          {branchLabel}
        </span>
        <span className="inline-flex items-center gap-1.5 text-body font-bold text-brand-blue dark:text-brand-sky">
          Simular
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
};
