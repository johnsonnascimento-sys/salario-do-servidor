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
    <section className="bg-neutral-50 py-14 dark:bg-neutral-950 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white p-8 shadow-xs dark:border-neutral-800 dark:bg-neutral-900 sm:p-10">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green"
          />

          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
                Pronto para conferir seu contracheque?
              </h2>
              <p className="mt-2 text-body-lg text-neutral-600 dark:text-neutral-300">
                Selecione seu órgão e simule a remuneração detalhada em poucos minutos — sem cadastro e sem custo.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onChooseOrg}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-brand-blue px-6 py-3 text-body-lg font-bold text-white transition-colors hover:bg-brand-blue-dark focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-blue"
              >
                <span>Escolher meu órgão</span>
                <ArrowRight className="h-5 w-5" aria-hidden="true" />
              </button>

              <Link
                to={userAreaPath}
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-neutral-300 bg-white px-5 py-3 text-body font-semibold text-brand-ink transition-colors hover:border-brand-blue hover:text-brand-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:bg-neutral-950 dark:text-white dark:hover:border-brand-sky dark:hover:text-brand-sky"
              >
                {user ? 'Abrir Minha Área' : 'Acessar Minha Área'}
              </Link>

              <Link
                to="/apoiar"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-error-200 bg-error-50 px-5 py-3 text-body font-semibold text-error-700 transition-colors hover:bg-error-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-error-800 dark:bg-error-900/40 dark:text-error-300 dark:hover:bg-error-900/60"
              >
                <Heart className="h-4 w-4" aria-hidden="true" />
                <span>Apoiar</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
