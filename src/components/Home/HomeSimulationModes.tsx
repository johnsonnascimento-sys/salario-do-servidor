import React from 'react';
import { SIMULATION_MODES } from '../QuickSimulation/simulationModesText';

/** Explica, antes da escolha do órgão, as duas formas de abrir a calculadora. */
export const HomeSimulationModes: React.FC = () => (
  <section
    id="modos-de-simulacao"
    aria-labelledby="modos-titulo"
    className="scroll-mt-20 border-b border-neutral-200 bg-neutral-50 py-12 dark:border-neutral-800 dark:bg-neutral-950"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <h2 id="modos-titulo" className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
        Duas formas de simular
      </h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {SIMULATION_MODES.map(mode => (
          <article key={mode.id} className="rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-900">
            <h3 className="text-h4 font-bold text-brand-ink dark:text-white">{mode.title}</h3>
            <p className="mt-1 text-body-lg font-semibold text-neutral-800 dark:text-neutral-100">{mode.summary}</p>
            <p className="mt-2 text-body text-neutral-600 dark:text-neutral-300">{mode.details}</p>
          </article>
        ))}
      </div>
      <p className="mt-4 text-body text-neutral-600 dark:text-neutral-300">
        Escolha o órgão para começar pela Rápida. A troca para a Avançada fica no alto da calculadora e leva o que você preencheu.
      </p>
    </div>
  </section>
);
