import React, { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
<<<<<<< Updated upstream
import { FileText, ListChecks, TrendingUp } from 'lucide-react';
=======
>>>>>>> Stashed changes
import { HomeHero } from '../components/Home/HomeHero';
import { OrgCatalogSection } from '../components/Home/OrgCatalogSection';
import { HowItWorksSection } from '../components/Home/HowItWorksSection';

const features = [
  {
    title: 'Projeção de carreira',
    description: 'Explore como mudanças no seu enquadramento afetam a remuneração.',
    icon: TrendingUp,
  },
  {
    title: 'Detalhamento do cálculo',
    description: 'Confira os créditos e descontos que compõem o valor líquido estimado.',
    icon: ListChecks,
  },
  {
    title: 'Exportação em PDF e Excel',
    description: 'Baixe o holerite simulado para consultar ou comparar os resultados.',
    icon: FileText,
  },
];

function scrollToSection(sectionId: string) {
  const element = document.getElementById(sectionId);
  if (!element) return;

  element.focus({ preventScroll: true });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  element.scrollIntoView({ behavior: reduceMotion ? 'instant' : 'smooth' });
}

export default function Home() {
  const { hash, key } = useLocation();

  useEffect(() => {
    if (!hash) return;

    const id = hash.slice(1);
    const targetId = id === 'simulators' ? 'simulators-section' : id;
    const timer = window.setTimeout(() => scrollToSection(targetId), 100);
    return () => window.clearTimeout(timer);
  }, [hash, key]);

  return (
<<<<<<< Updated upstream
    <div className="min-h-screen bg-neutral-50 font-display text-neutral-900 selection:bg-secondary/20 dark:bg-neutral-950 dark:text-white">
=======
    <div className="min-h-screen bg-white font-sans text-neutral-900 selection:bg-brand-blue/20 dark:bg-neutral-900 dark:text-white">
>>>>>>> Stashed changes
      <HomeHero
        onChooseOrg={() => scrollToSection('simulators-section')}
        onHowItWorks={() => scrollToSection('como-funciona')}
      />

      <OrgCatalogSection />

<<<<<<< Updated upstream
      <section id="features" aria-labelledby="home-features" tabIndex={-1} className="scroll-mt-32 py-10 sm:py-14 lg:scroll-mt-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 id="home-features" className="text-h2 font-extrabold tracking-tight">Recursos do simulador</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-3" role="list">
            {features.map(({ title, description, icon: Icon }) => (
              <li key={title} className="flex items-start gap-4 rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-primary-50 text-primary-800 dark:bg-primary-950 dark:text-primary-200">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-body-lg font-extrabold">{title}</h3>
                  <p className="mt-1 text-body text-neutral-600 dark:text-neutral-300">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
=======
      <HowItWorksSection />
>>>>>>> Stashed changes
    </div>
  );
}
