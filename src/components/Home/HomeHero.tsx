import React from 'react';
import { Link } from 'react-router-dom';
import type { Workplace } from '../../services/config/workplaceDirectory';
import { OrgFinder } from './OrgFinder';
import { PayslipSpecimen } from './PayslipSpecimen';
import './home-hero.css';

export interface HomeHeroProps {
  workplaces: Workplace[];
  onShowAll: () => void;
}

const LINK_CLASS =
  'inline-flex min-h-11 items-center text-body-lg font-semibold text-brand-sky underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky';

export const HomeHero: React.FC<HomeHeroProps> = ({ workplaces, onShowAll }) => (
  <section className="relative bg-brand-ink text-white dark:bg-neutral-950">
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none overflow-hidden">
      <div className="home-hero__stage-glow absolute inset-0 opacity-70" />
    </div>

    <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-start gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-14">
      <div className="lg:col-span-6 lg:pt-24">
        <h1 className="text-h1 font-extrabold tracking-tight text-white sm:text-display-lg">
          Seu salário no <span className="text-brand-sky">PJU</span> e no <span className="text-brand-sky">MPU</span>, item por item.
        </h1>
        <p className="mb-7 mt-5 max-w-xl text-body-xl leading-relaxed text-neutral-300">
          Para servidores do Poder Judiciário da União e do Ministério Público da União. Do bruto ao líquido, com as regras do mês escolhido.
        </p>

        <OrgFinder workplaces={workplaces} onShowAll={onShowAll} />
        <p className="mt-2 max-w-xl text-body text-neutral-300">
          “Simular” abre a <strong className="text-white">Simulação Rápida</strong>. Para hora extra, substituição ou adicional noturno, passe para a{' '}
          <a href="#modos-de-simulacao" onClick={event => { event.preventDefault(); document.getElementById('modos-de-simulacao')?.scrollIntoView({ behavior: 'smooth' }); }}
            className="font-semibold text-brand-sky underline underline-offset-4">Simulação Avançada</a>.
        </p>

        <div className="mt-3 flex flex-wrap gap-x-7">
          <button type="button" onClick={onShowAll} className={LINK_CLASS}>
            Ver todos os órgãos
          </button>
          <Link to="/comparar" className={LINK_CLASS}>
            Comparar cargos
          </Link>
        </div>

        <p className="mt-3 text-body text-neutral-300">Gratuito e sem cadastro. Exporta em PDF e Excel.</p>
      </div>

      <div className="lg:col-span-6">
        <PayslipSpecimen />
      </div>
    </div>
  </section>
);
