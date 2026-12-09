import React from 'react';

interface CalculationStep {
  number: string;
  title: string;
  description: string;
}

interface RuleLayer {
  level: string;
  title: string;
  description: string;
  accentClass: string;
  borderClass: string;
  offsetClass: string;
}

const STEPS: CalculationStep[] = [
  {
    number: '01',
    title: 'Competência',
    description:
      'Mês, ano e enquadramento normativo. As tabelas, alíquotas e tetos aplicados correspondem exatamente ao período escolhido.',
  },
  {
    number: '02',
    title: 'Seus dados',
    description:
      'Cargo, padrão, adicional de qualificação, vantagens pessoais, benefícios, previdência e dependentes. Verbas eventuais e descontos entram como lançamentos próprios.',
  },
  {
    number: '03',
    title: 'Resultado',
    description:
      'Detalhamento organizado com créditos antes dos débitos, exportação em PDF e Excel e salvamento por competência na Minha Área.',
  },
];

const RULE_LAYERS: RuleLayer[] = [
  {
    level: 'Base universal',
    title: 'Regras gerais',
    description:
      'Imposto de renda, contribuição previdenciária, dedução por dependente e teto do RGPS.',
    accentClass: 'bg-brand-blue',
    borderClass: 'border-brand-blue/30 dark:border-brand-blue/50',
    offsetClass: 'md:mr-10',
  },
  {
    level: 'Regras do Poder',
    title: 'Carreira',
    description:
      'Tabelas de vencimento, gratificações, benefícios e regras de folha comuns à carreira.',
    accentClass: 'bg-brand-sky',
    borderClass: 'border-brand-sky/40 dark:border-brand-sky/50',
    offsetClass: 'md:mx-5',
  },
  {
    level: 'Prevalece sobre as demais',
    title: 'Órgão',
    description:
      'Exceções, resoluções internas e particularidades locais de cada órgão.',
    accentClass: 'bg-brand-green',
    borderClass: 'border-brand-green/40 dark:border-brand-green/50',
    offsetClass: 'md:ml-10',
  },
];

export const HowItWorksSection: React.FC = () => (
  <section
    id="como-funciona"
    className="scroll-mt-20 border-b border-neutral-200 bg-neutral-50 py-16 dark:border-neutral-800 dark:bg-neutral-950 sm:py-20"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <p className="text-label uppercase tracking-wider text-brand-blue dark:text-brand-sky">
          Transparência no cálculo
        </p>
        <h2 className="mt-2 text-h1 font-extrabold tracking-tight text-brand-ink dark:text-white">
          Como o cálculo é feito
        </h2>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
        {STEPS.map((step) => (
          <div
            key={step.number}
            className="rounded-2xl border border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900"
          >
            <span className="font-mono text-body-lg font-bold tabular-nums text-brand-blue dark:text-brand-sky">
              {step.number}
            </span>
            <h3 className="mt-2 text-h3 font-bold text-brand-ink dark:text-white">
              {step.title}
            </h3>
            <p className="mt-2.5 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
              {step.description}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-14 grid grid-cols-1 items-center gap-10 border-t border-neutral-200 pt-14 dark:border-neutral-800 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <h3 className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
            De onde vêm as regras
          </h3>
          <p className="mt-4 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
            As regras são organizadas em camadas hierárquicas. Quando duas normas tratam do mesmo ponto, prevalece a mais específica. Cada regra possui vigência própria e novas alterações entram como nova versão, preservando o histórico.
          </p>
        </div>

        <div className="space-y-4 lg:col-span-7">
          {RULE_LAYERS.map((layer) => (
            <div
              key={layer.title}
              className={`flex items-start gap-4 rounded-2xl border bg-white px-5 py-4 dark:bg-neutral-900 md:px-6 ${layer.borderClass} ${layer.offsetClass}`}
            >
              <span
                aria-hidden="true"
                className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${layer.accentClass}`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-body-lg font-bold text-brand-ink dark:text-white">
                    {layer.title}
                  </h4>
                  <span className="text-caption text-neutral-500 dark:text-neutral-400">
                    {layer.level}
                  </span>
                </div>
                <p className="mt-1 text-body text-neutral-600 dark:text-neutral-300">
                  {layer.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-10 text-body text-neutral-500 dark:text-neutral-400">
        A simulação tem caráter informativo e não substitui o contracheque emitido pelo seu órgão.
      </p>
    </div>
  </section>
);
