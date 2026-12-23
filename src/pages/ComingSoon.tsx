import React from 'react';
import { ArrowDown, ArrowUpRight, Calculator, ListChecks, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import brandMark from '../assets/brand-mark.webp';
import { HomeBrandArtwork } from '../components/Home/HomeBrandArtwork';

const features = [
  {
    title: 'Simulação por órgão',
    description: 'Estime a remuneração considerando o cargo, a carreira e a competência da folha.',
    icon: Calculator,
    color: 'bg-secondary-50 text-secondary-700',
  },
  {
    title: 'Detalhamento do holerite',
    description: 'Veja como vencimentos, benefícios e descontos compõem o valor líquido.',
    icon: ListChecks,
    color: 'bg-info-50 text-info-700',
  },
  {
    title: 'Planejamento financeiro',
    description: 'Simule mudanças na remuneração para se preparar com antecedência.',
    icon: TrendingUp,
    color: 'bg-primary-50 text-primary-800',
  },
];

const contactEmail = 'contato@salariodoservidor.com.br';

export default function ComingSoon() {
  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 font-display text-neutral-900">
      <header className="border-b border-white/10 bg-neutral-950 text-white">
        <div className="mx-auto flex min-h-20 max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-1 px-5 py-3 sm:px-6 lg:px-8">
          <Link to="/" className="flex min-h-11 items-center gap-2.5 rounded-lg text-body font-extrabold tracking-tight focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-300 sm:text-body-lg">
            <img src={brandMark} alt="" width="544" height="720" className="h-8 w-auto sm:h-9" />
            <span>Salário do Servidor</span>
          </Link>
          <nav aria-label="Navegação principal" className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <Link
              to="/guias"
              className="inline-flex min-h-11 items-center rounded-xl px-3 text-body-sm font-bold text-neutral-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-300 sm:text-body"
            >
              Guias
            </Link>
            <Link
              to="/tabelas"
              className="inline-flex min-h-11 items-center rounded-xl px-3 text-body-sm font-bold text-neutral-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-300 sm:text-body"
            >
              Tabelas
            </Link>
            <Link
              to="/acesso"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-white/20 px-3 text-body-sm font-bold transition-colors hover:border-white/40 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary-300 sm:gap-2 sm:px-4 sm:text-body"
            >
              Minha área <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section aria-labelledby="landing-title" className="bg-neutral-950 text-white">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-16">
            <div>
              <p className="mb-5 flex items-center gap-2.5 text-label uppercase tracking-widest text-primary-200 sm:mb-6">
                <span className="h-2 w-2 rounded-full bg-primary-400 ring-4 ring-primary-400/15" aria-hidden="true" />
                Plataforma em desenvolvimento
              </p>
              <h1 id="landing-title" className="text-display-lg font-extrabold tracking-[-0.055em] sm:text-display-xl xl:text-display-2xl">
                Seu salário{' '}
                <span className="block text-primary-300">com clareza.</span>
              </h1>
              <p className="mt-5 max-w-lg text-body-lg text-neutral-300 sm:mt-6 sm:text-body-xl">
                Uma plataforma para servidores públicos simularem a remuneração e entenderem o que compõe o valor que recebem.
              </p>
              <a
                href="#recursos"
                className="mt-7 inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-primary-300 px-5 py-3 text-body font-extrabold text-neutral-950 transition-colors hover:bg-primary-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-200 sm:mt-8"
              >
                Conheça a plataforma <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
            <HomeBrandArtwork />
          </div>
        </section>

        <section id="recursos" aria-labelledby="landing-features" tabIndex={-1} className="scroll-mt-6">
          <div className="mx-auto max-w-7xl px-5 py-10 sm:px-6 sm:py-14 lg:px-8">
            <h2 id="landing-features" className="text-h2 font-extrabold tracking-tight">
              O que você vai poder fazer
            </h2>
            <ul className="mt-6 grid gap-4 md:grid-cols-3" role="list">
              {features.map(({ title, description, icon: Icon, color }) => (
                <li key={title} className="flex items-start gap-4 rounded-2xl border border-neutral-200 bg-white p-5">
                  <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${color}`}>
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-body-lg font-extrabold">{title}</h3>
                    <p className="mt-1 text-body text-neutral-600">{description}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-neutral-200">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-6 text-body-sm text-neutral-600 sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} Salário do Servidor</p>
          <nav aria-label="Links institucionais" className="flex flex-wrap gap-x-5">
            <Link to="/guias" className="inline-flex min-h-11 items-center rounded-sm font-semibold hover:text-secondary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary">Guias</Link>
            <Link to="/tabelas" className="inline-flex min-h-11 items-center rounded-sm font-semibold hover:text-secondary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary">Tabelas</Link>
            <Link to="/privacidade" className="inline-flex min-h-11 items-center rounded-sm font-semibold hover:text-secondary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary">Privacidade</Link>
            <a href={`mailto:${contactEmail}`} className="inline-flex min-h-11 items-center rounded-sm font-semibold hover:text-secondary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary">Contato</a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
