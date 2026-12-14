import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Clock, Loader2, Mail, Scale } from 'lucide-react';
import type { PowerHubDefinition, PublicOrgCatalogItem } from '../../types';
import { buildOrgPriorityMailto } from '../Home/OrgCatalogCard';

interface HubOrgSelectorViewProps {
  header: React.ReactNode;
  hub: PowerHubDefinition;
  members: PublicOrgCatalogItem[];
  loading: boolean;
  onSelectOrg: (slug: string) => void;
}

export const HubOrgSelectorView: React.FC<HubOrgSelectorViewProps> = ({
  header,
  hub,
  members,
  loading,
  onSelectOrg,
}) => {
  const readySpecific = members.filter(
    (item) => (item.status === 'active' || item.status === 'beta') && item.org_slug !== hub.general_slug
  );
  const generalOrg = members.find(
    (item) => item.org_slug === hub.general_slug && (item.status === 'active' || item.status === 'beta')
  );
  const upcoming = members.filter((item) => item.status === 'coming_soon');

  return (
    <div className="calculator-workspace calculator-shell flex flex-col">
      {header}
      <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6 lg:py-10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
          <div className="max-w-2xl">
            <p className="text-overline uppercase tracking-wider text-brand-blue dark:text-brand-sky">
              {hub.short_name} · Seleção obrigatória de tribunal
            </p>
            <h1 className="mt-1.5 text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
              Escolha o tribunal ou perfil do {hub.org_name}
            </h1>
            <p className="mt-2 text-body text-neutral-600 dark:text-neutral-300">
              Cada ramo aplica normas próprias de diárias, horas extras, adicional noturno, licenças e auxílios. Você poderá trocar a qualquer momento sem perder os dados comuns.
            </p>
          </div>
          <Link
            to="/beta-access#simulators"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2 text-body-sm font-semibold text-neutral-700 transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-brand-sky dark:hover:text-brand-sky"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Ver outros poderes</span>
          </Link>
        </div>

        {loading && members.length === 0 ? (
          <div className="flex min-h-[240px] items-center justify-center rounded-2xl border border-neutral-200 bg-white p-8 dark:border-neutral-800 dark:bg-neutral-900">
            <div className="flex items-center gap-3 text-body text-neutral-600 dark:text-neutral-300">
              <Loader2 className="h-5 w-5 animate-spin text-brand-blue dark:text-brand-sky" aria-hidden="true" />
              <span>Carregando tribunais do {hub.short_name}...</span>
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            <section aria-labelledby="hub-validated-title" className="space-y-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-success-600 dark:text-success-400" aria-hidden="true" />
                <h2 id="hub-validated-title" className="text-h4 font-bold text-brand-ink dark:text-white">
                  Tribunais com regras próprias validadas
                </h2>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {readySpecific.map((item) => (
                  <button
                    key={item.org_slug}
                    type="button"
                    onClick={() => onSelectOrg(item.org_slug)}
                    className="group flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-blue hover:shadow-card-hover focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-brand-sky"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-h3 font-extrabold text-brand-ink dark:text-white">
                          {item.short_name}
                        </span>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-success-200 bg-success-50 px-2.5 py-0.5 text-caption font-semibold text-success-700 dark:border-success-800/60 dark:bg-success-900/40 dark:text-success-300">
                          <span className="h-2 w-2 rounded-full bg-success-500" aria-hidden="true" />
                          {item.status === 'beta' ? 'Beta' : 'Validado'}
                        </span>
                      </div>
                      <p className="mt-2 text-body-lg font-semibold text-neutral-900 group-hover:text-brand-blue dark:text-white dark:group-hover:text-brand-sky">
                        {item.org_name}
                      </p>
                      {item.description && (
                        <p className="mt-1.5 text-body-sm text-neutral-600 dark:text-neutral-300">
                          {item.description}
                        </p>
                      )}
                    </div>
                    <div className="mt-5 flex items-center justify-end gap-1.5 border-t border-neutral-100 pt-3 text-body-sm font-bold text-brand-blue dark:border-neutral-800 dark:text-brand-sky">
                      <span>Simular com este tribunal</span>
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {generalOrg && (
              <section aria-labelledby="hub-general-title" className="space-y-4">
                <div className="flex items-center gap-2">
                  <Scale className="h-5 w-5 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
                  <h2 id="hub-general-title" className="text-h4 font-bold text-brand-ink dark:text-white">
                    Regra geral do {hub.short_name} (Lei nº 11.416/2006)
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectOrg(generalOrg.org_slug)}
                  className="group flex w-full flex-col justify-between gap-4 rounded-2xl border border-brand-blue/30 bg-brand-blue/5 p-6 text-left transition-all hover:border-brand-blue hover:bg-brand-blue/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-brand-sky/30 dark:bg-brand-sky/10 dark:hover:border-brand-sky sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-h4 font-extrabold text-brand-ink dark:text-white">
                        {generalOrg.org_name}
                      </span>
                      <span className="rounded-full border border-brand-blue/25 bg-white px-2.5 py-0.5 text-caption font-semibold text-brand-blue dark:border-brand-sky/30 dark:bg-neutral-900 dark:text-brand-sky">
                        Carreira comum
                      </span>
                    </div>
                    <p className="text-body-sm text-neutral-700 dark:text-neutral-200">
                      Ideal para servidores de STF, STJ, TST/TRTs, TSE/TREs, TJDFT e CNJ simularem vencimento, GAJ, FC/CJ, AQ, benefícios PJU, férias, 13º, PSS/Funpresp-Jud, IR e horas extras padrão (40h/200). Verbas dependentes de regulamento local ficam desabilitadas.
                    </p>
                  </div>
                  <span className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-ink px-5 py-2.5 text-body-sm font-bold text-white transition-colors group-hover:bg-brand-blue dark:bg-brand-blue dark:group-hover:bg-brand-blue-dark">
                    <span>Usar Regra geral</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </span>
                </button>
              </section>
            )}

            {upcoming.length > 0 && (
              <section aria-labelledby="hub-upcoming-title" className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-neutral-950 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    <h2 id="hub-upcoming-title" className="text-h5 font-bold text-brand-ink dark:text-white">
                      Tribunais com normas locais em breve ({upcoming.length})
                    </h2>
                  </div>
                  <span className="text-caption text-neutral-500 dark:text-neutral-400">
                    Enquanto validamos os regulamentos locais, utilize a Regra geral.
                  </span>
                </div>
                <ul role="list" className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {upcoming.map((item) => (
                    <li
                      key={item.org_slug}
                      className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3 dark:border-neutral-800 dark:bg-neutral-900"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-brand-ink dark:text-white">{item.short_name}</span>
                          <span className="rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 text-caption font-semibold text-neutral-500 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-400">
                            Em breve
                          </span>
                        </div>
                        <p className="truncate text-body-xs text-neutral-600 dark:text-neutral-300">
                          {item.org_name}
                        </p>
                      </div>
                      <a
                        href={buildOrgPriorityMailto(`${item.short_name} — ${item.org_name}`)}
                        aria-label={`Solicitar prioridade para ${item.short_name}`}
                        className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1.5 text-caption font-semibold text-neutral-700 transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:border-brand-sky dark:hover:text-brand-sky"
                      >
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Priorizar</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
