import React from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { HomeBrandArtwork } from './HomeBrandArtwork';

interface HomeHeroProps {
  onStartSimulation: () => void;
  onExploreFeatures: () => void;
}

export function HomeHero({ onStartSimulation, onExploreFeatures }: HomeHeroProps) {
  return (
    <section aria-labelledby="home-title" className="bg-neutral-950 text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-5 py-10 sm:px-6 sm:py-14 lg:grid-cols-2 lg:gap-12 lg:px-8 lg:py-16">
        <div>
          <h1 id="home-title" className="text-h1 font-extrabold tracking-[-0.055em] sm:text-display-xl lg:text-display-lg xl:text-display-xl">
            Simule seu salário
            <span className="block text-primary-300">no serviço público.</span>
          </h1>
          <p className="mt-5 max-w-lg text-body-lg text-neutral-300 sm:mt-6 sm:text-body-xl">
            Escolha seu órgão para estimar a remuneração e conferir os vencimentos, benefícios e descontos da sua folha.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8">
            <button
              type="button"
              onClick={onStartSimulation}
              className="inline-flex min-h-12 items-center justify-center gap-3 rounded-xl bg-primary-300 px-5 py-3 text-body font-extrabold text-neutral-950 transition-colors hover:bg-primary-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-200"
            >
              Escolher meu órgão <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onExploreFeatures}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 px-5 py-3 text-body font-bold transition-colors hover:border-white/40 hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary-200"
            >
              Ver recursos <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
        <HomeBrandArtwork />
      </div>
    </section>
  );
}
