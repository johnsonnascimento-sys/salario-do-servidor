import React from 'react';
import {
  CalendarRange,
  FileCheck2,
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface CalculationStep {
  number: string;
  title: string;
  description: string;
  icon: LucideIcon;
  badge: string;
}

const STEPS: CalculationStep[] = [
  {
    number: '01',
    title: 'Competência',
    badge: 'Mês, ano e vigência',
    icon: CalendarRange,
    description:
      'Escolha o mês e o ano da folha. As tabelas, alíquotas e tetos aplicados correspondem exatamente ao período e ao enquadramento normativo selecionados.',
  },
  {
    number: '02',
    title: 'Dados e rubricas',
    badge: 'Carreira, verbas e eventos',
    icon: SlidersHorizontal,
    description:
      'Informe cargo, padrão, adicional de qualificação, vantagens pessoais, benefícios, previdência e dependentes, além de eventuais verbas sazonais ou descontos.',
  },
  {
    number: '03',
    title: 'Holerite detalhado',
    badge: 'Conferência e exportação',
    icon: FileCheck2,
    description:
      'Confira o contracheque rubrica por rubrica, com créditos antes dos débitos, exportação em PDF e Excel e salvamento por competência na Minha Área.',
  },
];

export const HowItWorksSection: React.FC = () => (
  <section
    id="como-funciona"
    className="scroll-mt-20 border-b border-neutral-200 bg-white py-16 dark:border-neutral-800 dark:bg-neutral-900 sm:py-20"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-label uppercase tracking-wider text-brand-blue dark:text-brand-sky">
          Metodologia do contracheque
        </p>
        <h2 className="mt-2 text-h1 font-extrabold tracking-tight text-brand-ink dark:text-white">
          Como seu holerite é calculado
        </h2>
        <p className="mt-3 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
          Do período escolhido ao demonstrativo final, o motor aplica regras versionadas em três etapas simples.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <article
              key={step.number}
              className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-950"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-white text-brand-blue shadow-xs dark:border-neutral-800 dark:bg-neutral-900 dark:text-brand-sky">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="rounded-full border border-neutral-200 bg-white px-3 py-1 font-mono text-caption font-bold tabular-nums text-brand-blue dark:border-neutral-800 dark:bg-neutral-900 dark:text-brand-sky">
                    Passo {step.number}
                  </span>
                </div>

                <p className="mt-5 text-overline text-neutral-500 dark:text-neutral-400">
                  {step.badge}
                </p>
                <h3 className="mt-1 text-h3 font-bold text-brand-ink dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
                  {step.description}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-10 flex items-start gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 text-body text-neutral-600 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" aria-hidden="true" />
        <p>
          A simulação tem caráter informativo e não substitui o contracheque emitido pelo seu órgão.
        </p>
      </div>
    </div>
  </section>
);
