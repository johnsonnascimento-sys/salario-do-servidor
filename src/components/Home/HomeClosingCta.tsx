import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Heart } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface HomeClosingCtaProps {
  onChooseOrg: () => void;
}

export const HomeClosingCta: React.FC<HomeClosingCtaProps> = ({ onChooseOrg }) => {
  const { user } = useAuth();
  const userAreaPath = user ? '/minha-area' : '/acesso';

  return (
    <section className="bg-white py-14 dark:bg-neutral-900 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-brand-ink p-8 text-white shadow-floating dark:border-neutral-800 dark:bg-neutral-950 sm:p-10 lg:p-12">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
          />

          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-label uppercase tracking-wider text-brand-sky">
                Simulação gratuita
              </p>
              <h2 className="mt-2 text-h1 font-extrabold tracking-tight text-white">
                Pronto para simular e conferir seu contracheque?
              </h2>
              <p className="mt-3 text-body-lg leading-relaxed text-neutral-300">
                Selecione seu órgão e gere o holerite detalhado rubrica por rubrica em poucos minutos — sem cadastro e sem custo.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onChooseOrg}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand-blue px-6 py-3 text-body-lg font-bold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-sky"
              >
                <span>Escolher meu órgão</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <Link
                to={userAreaPath}
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/20 bg-white/10 px-5 py-3 text-body font-semibold text-white transition-colors hover:bg-white/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky dark:border-neutral-700 dark:bg-neutral-900 dark:hover:bg-neutral-800"
              >
                {user ? 'Abrir Minha Área' : 'Acessar Minha Área'}
              </Link>

              <Link
                to="/apoiar"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/5 px-5 py-3 text-body font-semibold text-white transition-colors hover:border-error-400/60 hover:bg-error-500/15 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-error-400/60 dark:hover:bg-error-500/15"
              >
                <Heart className="h-4 w-4 text-error-400" aria-hidden="true" />
                <span>Apoiar</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
