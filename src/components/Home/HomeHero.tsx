import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowRight,
  Calculator,
  CalendarRange,
  FileSpreadsheet,
  Scale,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { PublicOrgCatalogItem } from '../../types';
import { PayslipSpecimen } from './PayslipSpecimen';
import './home-hero.css';

export interface HomeHeroProps {
  onChooseOrg: () => void;
  onHowItWorks: () => void;
  catalogItems: PublicOrgCatalogItem[];
  catalogLoading: boolean;
}

interface HeroPillar {
  title: string;
  description: string;
  icon: LucideIcon;
  badgeClass: string;
}

const HERO_PILLARS: HeroPillar[] = [
  {
    title: 'Detalhamento do salário item por item',
    description:
      'Vencimento, gratificações, adicionais, vantagens pessoais, previdência e imposto de renda calculados separadamente.',
    icon: Calculator,
    badgeClass: 'border border-brand-sky/30 bg-brand-sky/15 text-brand-sky',
  },
  {
    title: '13º, férias, HE, noturno, diárias e substituições',
    description:
      'Simule verbas eventuais, serviço extraordinário, adicional noturno, diárias de viagem e substituição de função.',
    icon: CalendarRange,
    badgeClass: 'border border-brand-teal/30 bg-brand-teal/15 text-brand-teal',
  },
  {
    title: 'Exportação PDF/Excel e histórico mensal',
    description:
      'Gere demonstrativos em PDF e planilha Excel e acompanhe suas simulações salvas mês a mês na Minha Área.',
    icon: FileSpreadsheet,
    badgeClass: 'border border-brand-green/30 bg-brand-green/15 text-brand-green',
  },
];

export const HomeHero: React.FC<HomeHeroProps> = ({
  onChooseOrg,
  onHowItWorks,
  catalogItems,
  catalogLoading,
}) => {
  const readyOrgs = catalogItems.filter((item) => item.status === 'active' || item.status === 'beta');
  const quickAccessOrgs = readyOrgs.slice(0, 4);
  const upcomingCount = catalogItems.filter((item) => item.status === 'coming_soon').length;
  const showCatalogJump = catalogItems.length > quickAccessOrgs.length;

  return (
    <section className="relative overflow-hidden bg-brand-ink text-white dark:bg-neutral-950">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
        <div className="home-hero__stage-glow absolute inset-0 opacity-70" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-8 pb-10 sm:px-6 lg:px-8 lg:pt-12 lg:pb-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="text-left lg:col-span-6">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 backdrop-blur-sm dark:border-white/15 dark:bg-neutral-800/50">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full bg-gradient-to-r from-brand-sky to-brand-green"
              />
              <p className="text-caption font-semibold text-neutral-100">
                Simulador de salários do serviço público
              </p>
            </div>

            <h1 className="mt-5 text-display-lg font-extrabold tracking-tight text-white md:text-display-xl">
              Simule seu salário{' '}
              <span className="text-brand-sky">item por item.</span>
            </h1>

            <p className="mt-5 max-w-xl text-body-xl leading-relaxed text-neutral-300">
              Feito para servidores públicos simularem cada adicional, desconto e o valor líquido pelas regras vigentes do órgão no mês e ano escolhidos.
            </p>

            <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-4">
              <button
                type="button"
                onClick={onChooseOrg}
                className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-brand-blue px-7 py-3.5 text-body-lg font-bold text-white shadow-lg transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky"
              >
                <span>Simular meu salário</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onHowItWorks}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-body-lg font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky dark:border-white/20 dark:bg-neutral-800/50 dark:hover:bg-neutral-800/80"
              >
                <span>Como o cálculo é feito</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <Link
              to="/comparar"
              className="group mt-4 flex max-w-xl items-center gap-3.5 rounded-2xl border border-brand-teal/40 bg-brand-teal/10 p-4 transition-colors hover:border-brand-teal hover:bg-brand-teal/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky"
            >
              <span
                aria-hidden="true"
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-teal/20 text-brand-teal"
              >
                <Scale className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-body-lg font-bold text-white">Compare cargos lado a lado</span>
                <span className="mt-0.5 block text-body text-neutral-300">
                  Até três opções, do mesmo órgão ou de órgãos diferentes, com bruto, descontos e líquido.
                </span>
              </span>
              <ArrowRight
                className="h-5 w-5 shrink-0 text-brand-teal transition-transform group-hover:translate-x-1 motion-reduce:transform-none"
                aria-hidden="true"
              />
            </Link>

            <div className="mt-8 border-t border-white/10 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-overline tracking-wider text-neutral-300">
                  {catalogLoading
                    ? 'Simuladores disponíveis agora'
                    : `Simuladores disponíveis agora (${readyOrgs.length})`}
                </p>
                {!catalogLoading && upcomingCount > 0 && (
                  <span className="text-caption text-neutral-300">
                    +{upcomingCount} {upcomingCount === 1 ? 'órgão' : 'órgãos'} no roadmap
                  </span>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                {catalogLoading && quickAccessOrgs.length === 0 ? (
                  <>
                    <span className="h-10 w-24 animate-pulse rounded-full bg-white/10 dark:bg-neutral-800" />
                    <span className="h-10 w-28 animate-pulse rounded-full bg-white/10 dark:bg-neutral-800" />
                  </>
                ) : (
                  quickAccessOrgs.map((item) => (
                    <Link
                      key={item.org_slug}
                      to={`/simulador/${item.org_slug}`}
                      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-body font-bold text-white transition-colors hover:border-brand-sky hover:bg-white/10 hover:text-brand-sky focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky dark:border-white/15 dark:bg-neutral-800/50 dark:hover:border-brand-sky dark:hover:bg-neutral-800/80"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${
                          item.status === 'beta' ? 'bg-warning-400' : 'bg-brand-green'
                        }`}
                      />
                      <span>{item.short_name}</span>
                      {item.status === 'beta' && (
                        <span className="rounded-full border border-warning-400/30 bg-warning-400/10 px-1.5 py-0.5 text-overline text-warning-300">
                          Beta
                        </span>
                      )}
                      <ArrowRight className="h-3.5 w-3.5 text-neutral-300" aria-hidden="true" />
                    </Link>
                  ))
                )}

                {showCatalogJump && (
                  <button
                    type="button"
                    onClick={onChooseOrg}
                    className="inline-flex min-h-10 items-center rounded-full border border-white/15 bg-white/5 px-4 py-2 text-body font-semibold text-neutral-200 transition-colors hover:border-brand-sky hover:text-brand-sky focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky dark:border-white/15 dark:bg-neutral-800/50"
                  >
                    Ver catálogo e próximos órgãos
                  </button>
                )}
              </div>

              <p className="mt-4 text-caption text-neutral-300">
                Gratuito e sem cadastro · Exportação em PDF e Excel · Histórico na Minha Área (beta)
              </p>
            </div>
          </div>

          <div className="relative lg:col-span-6">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-6 select-none sm:-inset-10 lg:-inset-12"
            >
              <div className="home-hero__stage-glow absolute inset-0" />
              <div className="home-hero__stage-grid absolute inset-0" />
            </div>
            <div className="relative z-10">
              <PayslipSpecimen />
            </div>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 border-t border-white/10 pt-8 md:grid-cols-3 md:gap-6">
          {HERO_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="flex items-start gap-3.5 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm dark:border-white/10 dark:bg-neutral-900/60"
              >
                <span
                  aria-hidden="true"
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${pillar.badgeClass}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-body-lg font-bold text-white">
                    {pillar.title}
                  </h2>
                  <p className="mt-1 text-body text-neutral-300">
                    {pillar.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="h-1 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
      />
    </section>
  );
};
