import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowRight } from 'lucide-react';
import type { PublicOrgCatalogItem } from '../../types';
import { PayslipSpecimen } from './PayslipSpecimen';

interface HomeHeroProps {
  onChooseOrg: () => void;
  onHowItWorks: () => void;
  catalogItems: PublicOrgCatalogItem[];
  catalogLoading: boolean;
}

interface HeroPillar {
  title: string;
  description: string;
  dotClass: string;
}

const HERO_PILLARS: HeroPillar[] = [
  {
    title: 'Folha e encargos',
    description: 'Vencimento, gratificações, adicionais, vantagens pessoais, previdência e imposto de renda.',
    dotClass: 'bg-brand-blue',
  },
  {
    title: 'Verbas eventuais',
    description: '13º salário, férias, diárias, horas extras, adicional noturno e substituição.',
    dotClass: 'bg-brand-sky',
  },
  {
    title: 'Exportação e histórico',
    description: 'Holerite em PDF e Excel, e simulações salvas por competência na Minha Área.',
    dotClass: 'bg-brand-green',
  },
];

export const HomeHero: React.FC<HomeHeroProps> = ({
  onChooseOrg,
  onHowItWorks,
  catalogItems,
  catalogLoading,
}) => {
  const activeOrgs = catalogItems
    .filter((item) => item.status === 'active' || item.status === 'beta')
    .slice(0, 4);
  const showAllButton = catalogItems.length > activeOrgs.length;

  return (
    <section className="relative overflow-hidden bg-neutral-50 dark:bg-neutral-950">
      <svg
        aria-hidden="true"
        viewBox="0 0 640 540"
        fill="none"
        className="pointer-events-none absolute -right-12 -top-8 hidden h-full w-1/2 select-none lg:block"
      >
        <defs>
          <linearGradient id="heroRibbonGradient" x1="80" y1="40" x2="580" y2="480" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1747F5" />
            <stop offset="50%" stopColor="#00A8F0" />
            <stop offset="100%" stopColor="#00D86A" />
          </linearGradient>
        </defs>
        <g opacity="0.09" transform="rotate(-32 370 250)">
          <rect x="130" y="70" width="440" height="124" rx="62" fill="url(#heroRibbonGradient)" />
          <rect x="190" y="242" width="440" height="124" rx="62" fill="url(#heroRibbonGradient)" />
        </g>
      </svg>

      <div className="relative z-10 mx-auto max-w-7xl px-4 pt-10 pb-10 sm:px-6 lg:px-8 lg:pt-14 lg:pb-12">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="text-left lg:col-span-6">
            <div className="flex items-center gap-3">
              <span
                aria-hidden="true"
                className="h-1.5 w-7 shrink-0 rounded-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
              />
              <p className="text-body font-semibold text-brand-blue dark:text-brand-sky">
                Simulador de remuneração do servidor público
              </p>
            </div>

            <h1 className="mt-4 text-display-lg font-extrabold tracking-tight text-brand-ink dark:text-white md:text-display-xl">
              Do bruto ao líquido, rubrica por rubrica.
            </h1>

            <p className="mt-5 max-w-xl text-body-xl leading-relaxed text-neutral-600 dark:text-neutral-300">
              Escolha o órgão, informe cargo, padrão e vantagens e veja cada crédito e cada desconto com as regras vigentes na competência que você escolher.
            </p>

            <div className="mt-7 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
              <button
                type="button"
                onClick={onChooseOrg}
                className="inline-flex min-h-12 items-center justify-center gap-2.5 rounded-full bg-brand-blue px-7 py-3.5 text-body-lg font-bold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
              >
                <span>Escolher meu órgão</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onHowItWorks}
                className="inline-flex min-h-11 items-center gap-2 text-body-lg font-semibold text-neutral-700 transition-colors hover:text-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue dark:text-neutral-200 dark:hover:text-brand-sky"
              >
                <span>Como o cálculo é feito</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-7 border-t border-neutral-200 pt-6 dark:border-neutral-800">
              <p className="text-label uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Acesso rápido — simuladores disponíveis
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                {catalogLoading && activeOrgs.length === 0 ? (
                  <>
                    <span className="h-9 w-24 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
                    <span className="h-9 w-28 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
                  </>
                ) : (
                  activeOrgs.map((item) => (
                    <Link
                      key={item.org_slug}
                      to={`/simulador/${item.org_slug}`}
                      className="inline-flex min-h-10 items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-body font-bold text-brand-ink transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-white dark:hover:border-brand-sky dark:hover:text-brand-sky"
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${
                          item.status === 'beta' ? 'bg-warning-500' : 'bg-success-500'
                        }`}
                      />
                      <span>{item.short_name}</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  ))
                )}

                {showAllButton && (
                  <button
                    type="button"
                    onClick={onChooseOrg}
                    className="inline-flex min-h-10 items-center rounded-full border border-neutral-300 bg-transparent px-4 py-2 text-body font-semibold text-neutral-600 transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-brand-sky dark:hover:text-brand-sky"
                  >
                    Ver todos ({catalogItems.length})
                  </button>
                )}
              </div>

              <p className="mt-4 text-body text-neutral-500 dark:text-neutral-400">
                Gratuito e sem cadastro para simular. Salve seus holerites na Minha Área.
              </p>
            </div>
          </div>

          <div className="lg:col-span-6">
            <PayslipSpecimen />
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 border-t border-neutral-200 pt-8 dark:border-neutral-800 md:grid-cols-3">
          {HERO_PILLARS.map((pillar) => (
            <div key={pillar.title} className="flex items-start gap-3">
              <span
                aria-hidden="true"
                className={`mt-2 h-2 w-2 shrink-0 rounded-full ${pillar.dotClass}`}
              />
              <div>
                <h2 className="text-body-lg font-bold text-brand-ink dark:text-white">
                  {pillar.title}
                </h2>
                <p className="mt-1 text-body text-neutral-600 dark:text-neutral-300">
                  {pillar.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div
        aria-hidden="true"
        className="h-0.5 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
      />
    </section>
  );
};
