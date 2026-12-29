import { orgStatusLabel } from '../../services/config/orgStatusLabel';
import React, { useEffect, useId, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Clock, Mail, Scale, X } from 'lucide-react';
import type { PowerHubDefinition, PublicOrgCatalogItem } from '../../types';
import { buildOrgPriorityMailto } from '../orgContact';

interface HubOrgSwitcherModalProps {
  open: boolean;
  onClose: () => void;
  hub: PowerHubDefinition;
  members: PublicOrgCatalogItem[];
  currentOrgSlug?: string;
  onSelectOrg: (slug: string) => void;
}

export const HubOrgSwitcherModal: React.FC<HubOrgSwitcherModalProps> = ({
  open,
  onClose,
  hub,
  members,
  currentOrgSlug,
  onSelectOrg,
}) => {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        if (dialog.open) dialog.close();
        document.body.style.overflow = prevOverflow;
      };
    }
    if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  if (!open) return null;

  const readySpecific = members.filter(
    (item) => (item.status === 'active' || item.status === 'beta') && item.org_slug !== hub.general_slug
  );
  const generalOrg = members.find(
    (item) => item.org_slug === hub.general_slug && (item.status === 'active' || item.status === 'beta')
  );
  const upcoming = members.filter((item) => item.status === 'coming_soon');

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-0 h-screen max-h-none w-full max-w-none overflow-hidden bg-white p-0 text-neutral-900 backdrop:bg-brand-ink/60 dark:bg-neutral-900 dark:text-neutral-100 lg:m-auto lg:h-auto lg:max-h-[85vh] lg:w-11/12 lg:max-w-3xl lg:rounded-2xl lg:border lg:border-neutral-200 lg:shadow-2xl lg:dark:border-neutral-800"
    >
      <div className="flex max-h-screen flex-col lg:max-h-[85vh]">
        <header className="shrink-0 bg-brand-ink px-5 py-4 text-white dark:bg-neutral-950 lg:px-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-overline text-brand-sky">{hub.org_name}</p>
              <h2 id={titleId} className="mt-0.5 text-h5 font-bold text-white">
                Trocar tribunal na simulação
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar seletor de tribunal"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-neutral-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <p className="mt-1.5 text-body-xs text-neutral-300">
            Seus dados comuns serão mantidos; apenas regras exclusivas do tribunal anterior serão ajustadas.
          </p>
        </header>
        <div className="h-0.5 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green" />

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto overscroll-contain p-5 lg:p-6">
          <section className="space-y-2.5">
            <h3 className="text-overline uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
              Tribunais com regras próprias validadas
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {readySpecific.map((item) => {
                const isCurrent = item.org_slug === currentOrgSlug;
                return (
                  <button
                    key={item.org_slug}
                    type="button"
                    onClick={() => onSelectOrg(item.org_slug)}
                    className={`flex flex-col justify-between rounded-xl border p-4 text-left transition-colors ${
                      isCurrent
                        ? 'border-brand-blue bg-brand-blue/5 dark:border-brand-sky dark:bg-brand-sky/10'
                        : 'border-neutral-200 bg-white hover:border-brand-blue dark:border-neutral-700 dark:bg-neutral-800/60 dark:hover:border-brand-sky'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-body-lg font-extrabold text-brand-ink dark:text-white">
                          {item.short_name}
                        </span>
                        {isCurrent && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-brand-blue px-2.5 py-0.5 text-caption font-bold text-white dark:bg-brand-sky dark:text-brand-ink">
                            <Check className="h-3 w-3" aria-hidden="true" /> Atual
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-body-sm font-semibold text-neutral-800 dark:text-neutral-100">
                        {item.org_name}
                      </p>
                      <p className="text-body-xs text-neutral-600 dark:text-neutral-300">{orgStatusLabel(item.status)}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {generalOrg && (
            <section className="space-y-2.5">
              <h3 className="text-overline uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Regra geral do {hub.short_name}
              </h3>
              <button
                type="button"
                onClick={() => onSelectOrg(generalOrg.org_slug)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl border p-4 text-left transition-colors ${
                  generalOrg.org_slug === currentOrgSlug
                    ? 'border-brand-blue bg-brand-blue/5 dark:border-brand-sky dark:bg-brand-sky/10'
                    : 'border-neutral-200 bg-white hover:border-brand-blue dark:border-neutral-700 dark:bg-neutral-800/60 dark:hover:border-brand-sky'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Scale className="mt-0.5 h-5 w-5 shrink-0 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
                  <div>
                    <p className="text-body font-bold text-brand-ink dark:text-white">{generalOrg.org_name}</p>
                    <p className="mt-0.5 text-body-xs text-neutral-600 dark:text-neutral-300">
                      Lei nº 11.416/2006 e regras federais comuns, sem verbas de regulamento local.
                    </p>
                  </div>
                </div>
                {generalOrg.org_slug === currentOrgSlug ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-blue px-2.5 py-0.5 text-caption font-bold text-white dark:bg-brand-sky dark:text-brand-ink">
                    <Check className="h-3 w-3" aria-hidden="true" /> Atual
                  </span>
                ) : (
                  <ArrowRight className="h-4 w-4 shrink-0 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
                )}
              </button>
            </section>
          )}

          {upcoming.length > 0 && (
            <section className="space-y-2.5">
              <h3 className="flex items-center gap-1.5 text-overline uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                Normas locais em breve
              </h3>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {upcoming.map((item) => (
                  <li
                    key={item.org_slug}
                    className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 dark:border-neutral-800 dark:bg-neutral-950"
                  >
                    <div className="min-w-0">
                      <p className="text-body-sm font-bold text-neutral-800 dark:text-neutral-100">{item.short_name}</p>
                      <p className="truncate text-caption text-neutral-500 dark:text-neutral-400">{item.org_name}</p>
                    </div>
                    <a
                      href={buildOrgPriorityMailto(`${item.short_name} — ${item.org_name}`)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-neutral-200 bg-white px-2.5 py-1 text-caption font-semibold text-neutral-700 hover:border-brand-blue hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-brand-sky"
                    >
                      <Mail className="h-3 w-3" aria-hidden="true" />
                      <span>Priorizar</span>
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-neutral-50 px-5 py-3.5 dark:border-neutral-800 dark:bg-neutral-950 lg:px-6">
          <Link
            to="/#simulators"
            onClick={onClose}
            className="text-body-sm font-semibold text-brand-blue hover:underline dark:text-brand-sky"
          >
            Ver outros poderes na Home
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-10 items-center rounded-xl border border-neutral-300 bg-white px-4 py-2 text-body-sm font-semibold text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"
          >
            Cancelar
          </button>
        </footer>
      </div>
    </dialog>
  );
};
