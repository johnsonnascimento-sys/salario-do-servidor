import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Mail } from 'lucide-react';
import type { PublicOrgCatalogItem } from '../../types';
import { resolveHubSearchShortcut } from '../../services/config/orgCatalogService';
import { getMatchedCareerAliases } from '../../services/config/catalogCareerAliases';
import { careerSearchSuffix } from '../../services/config/catalogCareerSelection';

export const CONTACT_EMAIL = 'contato@salariodoservidor.com.br';

export const BRANCH_LABELS: Record<string, string> = {
  pju: 'Judiciário (PJU)',
  mpu: 'Ministério Público (MPU)',
  legislativo: 'Legislativo Federal',
  executivo: 'Executivo Federal',
  estadual: 'Esfera Estadual',
};

export function buildOrgPriorityMailto(orgLabel?: string): string {
  const trimmed = orgLabel?.trim();
  const subject = trimmed
    ? `Solicitação de prioridade: ${trimmed}`
    : 'Solicitação de inclusão de órgão no simulador';
  const body = trimmed
    ? `Olá,\n\nGostaria de solicitar prioridade para a liberação do simulador do órgão: ${trimmed}.\n\nCargo/carreira (opcional): `
    : 'Olá,\n\nGostaria de sugerir a inclusão do seguinte órgão no simulador:\n\nÓrgão: \nCargo/carreira (opcional): ';

  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

interface OrgCatalogCardProps {
  item: PublicOrgCatalogItem;
  searchQuery?: string;
}

const MatchedCareerBadges: React.FC<{ careers: string[] }> = ({ careers }) => {
  if (careers.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-1.5" aria-label="Cargos encontrados na busca">
      <span className="text-caption font-medium text-neutral-500 dark:text-neutral-400">
        {careers.length === 1 ? 'Cargo:' : 'Cargos:'}
      </span>
      {careers.map((career) => (
        <span
          key={career}
          className="inline-flex items-center rounded-full border border-brand-blue/20 bg-brand-blue/5 px-2.5 py-0.5 text-caption font-semibold text-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:text-brand-sky"
        >
          {career}
        </span>
      ))}
    </div>
  );
};

export const OrgCatalogCard: React.FC<OrgCatalogCardProps> = ({ item, searchQuery = '' }) => {
  const isComingSoon = item.status === 'coming_soon';
  const isBeta = item.status === 'beta';
  const branchLabel = BRANCH_LABELS[item.branch] || item.power_name;
  const searchShortcut = !isComingSoon ? resolveHubSearchShortcut(item, searchQuery) : null;
  const matchedCareers = getMatchedCareerAliases(item, searchQuery);
  const careerSuffix = careerSearchSuffix(matchedCareers);

  if (isComingSoon) {
    const priorityHref = buildOrgPriorityMailto(`${item.short_name} — ${item.org_name}`);
    if (searchShortcut) {
    return (
      <article className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200 bg-white p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-blue hover:shadow-card-hover motion-reduce:transform-none dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-brand-sky">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green opacity-85 transition-opacity group-hover:opacity-100"
        />

        <Link
          to={`/simulador/${item.org_slug}${careerSuffix}`}
          className="block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-h3 font-extrabold tracking-tight text-brand-ink dark:text-white">
              {item.short_name}
            </span>
            {isBeta ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-warning-200 bg-warning-50 px-3 py-1 text-caption font-semibold text-warning-700 dark:border-warning-800/60 dark:bg-warning-900/40 dark:text-warning-300">
                <span className="h-2 w-2 rounded-full bg-warning-500" aria-hidden="true" />
                Beta
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success-200 bg-success-50 px-3 py-1 text-caption font-semibold text-success-700 dark:border-success-800/60 dark:bg-success-900/40 dark:text-success-300">
                <span className="h-2 w-2 rounded-full bg-success-500" aria-hidden="true" />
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
          <MatchedCareerBadges careers={matchedCareers} />
        </Link>

        <div className="mt-5 space-y-2.5 border-t border-neutral-200 pt-4 dark:border-neutral-800">
          {searchShortcut.upcoming_label && (
            <p className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-caption font-medium text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{searchShortcut.upcoming_label}</span>
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              to={`/simulador/${item.org_slug}${careerSuffix}`}
              className="text-caption font-medium text-neutral-500 transition-colors hover:text-brand-blue dark:text-neutral-400 dark:hover:text-brand-sky"
            >
              Escolher tribunal no {item.short_name}
            </Link>
            <Link
              to={`/simulador/${searchShortcut.org_slug}${careerSuffix}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue/10 px-3 py-1.5 text-body-xs font-bold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:bg-brand-sky/15 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink"
            >
              <span>{searchShortcut.label}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
      <article
        aria-disabled="true"
        className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-neutral-950"
      >
        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <span className="text-h4 font-extrabold tracking-tight text-neutral-700 dark:text-neutral-200">
              {item.short_name}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 text-caption font-semibold text-neutral-500 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-400">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Em breve
            </span>
          </div>

          <h3 className="text-body-lg font-semibold text-neutral-800 dark:text-neutral-200">
            {item.org_name}
          </h3>
          {item.description && (
            <p className="mt-1.5 line-clamp-2 text-body text-neutral-500 dark:text-neutral-400">
              {item.description}
            </p>
          )}
          <MatchedCareerBadges careers={matchedCareers} />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-800">
          <span className="text-body text-neutral-500 dark:text-neutral-400">
            {branchLabel}
          </span>
          <a
            href={priorityHref}
            className="inline-flex items-center gap-1.5 text-body font-semibold text-brand-blue transition-colors hover:text-brand-blue-dark dark:text-brand-sky dark:hover:text-white"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Solicitar prioridade</span>
          </a>
        </div>
      </article>
    );
  }

  if (searchShortcut) {
    return (
      <article className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200 bg-white p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-blue hover:shadow-card-hover motion-reduce:transform-none dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-brand-sky">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green opacity-85 transition-opacity group-hover:opacity-100"
        />

        <Link
          to={`/simulador/${item.org_slug}${careerSuffix}`}
          className="block rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
        >
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-h3 font-extrabold tracking-tight text-brand-ink dark:text-white">
              {item.short_name}
            </span>
            {isBeta ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-warning-200 bg-warning-50 px-3 py-1 text-caption font-semibold text-warning-700 dark:border-warning-800/60 dark:bg-warning-900/40 dark:text-warning-300">
                <span className="h-2 w-2 rounded-full bg-warning-500" aria-hidden="true" />
                Beta
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-success-200 bg-success-50 px-3 py-1 text-caption font-semibold text-success-700 dark:border-success-800/60 dark:bg-success-900/40 dark:text-success-300">
                <span className="h-2 w-2 rounded-full bg-success-500" aria-hidden="true" />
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
          <MatchedCareerBadges careers={matchedCareers} />
        </Link>

        <div className="mt-5 space-y-2.5 border-t border-neutral-200 pt-4 dark:border-neutral-800">
          {searchShortcut.upcoming_label && (
            <p className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 text-caption font-medium text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{searchShortcut.upcoming_label}</span>
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              to={`/simulador/${item.org_slug}${careerSuffix}`}
              className="text-caption font-medium text-neutral-500 transition-colors hover:text-brand-blue dark:text-neutral-400 dark:hover:text-brand-sky"
            >
              Escolher tribunal no {item.short_name}
            </Link>
            <Link
              to={`/simulador/${searchShortcut.org_slug}${careerSuffix}`}
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue/10 px-3 py-1.5 text-body-xs font-bold text-brand-blue transition-colors hover:bg-brand-blue hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:bg-brand-sky/15 dark:text-brand-sky dark:hover:bg-brand-sky dark:hover:text-brand-ink"
            >
              <span>{searchShortcut.label}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <Link
      to={`/simulador/${item.org_slug}${careerSuffix}`}
      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-neutral-200 bg-white p-6 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-blue hover:shadow-card-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue motion-reduce:transform-none dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-brand-sky"
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green opacity-85 transition-opacity group-hover:opacity-100"
      />

      <div>
        <div className="mb-3 flex items-center justify-between gap-3">
          <span className="text-h3 font-extrabold tracking-tight text-brand-ink dark:text-white">
            {item.short_name}
          </span>
          {isBeta ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-warning-200 bg-warning-50 px-3 py-1 text-caption font-semibold text-warning-700 dark:border-warning-800/60 dark:bg-warning-900/40 dark:text-warning-300">
              <span className="h-2 w-2 rounded-full bg-warning-500" aria-hidden="true" />
              Beta
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-success-200 bg-success-50 px-3 py-1 text-caption font-semibold text-success-700 dark:border-success-800/60 dark:bg-success-900/40 dark:text-success-300">
              <span className="h-2 w-2 rounded-full bg-success-500" aria-hidden="true" />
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
        <MatchedCareerBadges careers={matchedCareers} />
      </div>

      <div className="mt-6 flex items-center justify-between border-t border-neutral-200 pt-4 dark:border-neutral-800">
        <span className="text-caption text-neutral-500 dark:text-neutral-400">
          {branchLabel}
        </span>
        <span className="inline-flex items-center gap-1.5 text-body font-bold text-brand-blue transition-colors group-hover:text-brand-blue-dark dark:text-brand-sky dark:group-hover:text-white">
          <span>Simular salário</span>
          <ArrowRight
            className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transform-none"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
};
