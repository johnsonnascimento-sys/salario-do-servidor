import React from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { PayslipSpecimen } from './PayslipSpecimen';

interface HomeHeroProps {
  onChooseOrg: () => void;
  onHowItWorks: () => void;
}

export const HomeHero: React.FC<HomeHeroProps> = ({
  onChooseOrg,
  onHowItWorks,
}) => (
  <section className="relative bg-neutral-50 dark:bg-neutral-950">
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
      <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-12">
        <div className="text-left lg:col-span-6">
          <p className="text-body font-semibold text-brand-blue dark:text-brand-sky">
            Simulador de remuneração do servidor público
          </p>

          <h1 className="mt-4 text-display-lg font-extrabold tracking-tight text-brand-ink dark:text-white md:text-display-xl">
            Do bruto ao líquido, rubrica por rubrica.
          </h1>

          <p className="mt-6 max-w-xl text-body-xl leading-relaxed text-neutral-600 dark:text-neutral-300">
            Escolha o órgão, informe cargo, padrão e vantagens e veja cada crédito e cada desconto com as regras vigentes na competência que você escolher.
          </p>

          <div className="mt-8 flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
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

          <p className="mt-6 text-body text-neutral-500 dark:text-neutral-400">
            Gratuito e sem cadastro para simular. Salve seus holerites na Minha Área.
          </p>
        </div>

        <div className="lg:col-span-6">
          <PayslipSpecimen />
        </div>
      </div>
    </div>

    <div
      aria-hidden="true"
      className="h-0.5 w-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
    />
  </section>
);
