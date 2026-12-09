import React from 'react';

interface CalculationStep {
  number: string;
  title: string;
  description: string;
}

interface RuleLayer {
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
      'Mês, ano e enquadramento normativo. As tabelas e regras aplicadas são as que vigoravam naquele período.',
  },
  {
    number: '02',
    title: 'Seus dados',
    description:
      'Cargo, padrão, adicional de qualificação, vantagens pessoais, benefícios, previdência e dependentes para o imposto de renda. Créditos e descontos eventuais entram como lançamentos próprios.',
  },
  {
    number: '03',
    title: 'Resultado',
    description:
      'Detalhamento com créditos antes dos débitos, exportação em PDF e Excel e holerites salvos na Minha Área.',
  },
];

const RULE_LAYERS: RuleLayer[] = [
  {
    title: 'Regras gerais',
    description:
      'Imposto de renda, contribuição previdenciária, dedução por dependente e teto do RGPS.',
    accentClass: 'bg-brand-blue',
    borderClass: 'border-brand-blue/30 dark:border-brand-blue/50',
    offsetClass: 'md:mr-10',
  },
  {
    title: 'Carreira',
    description:
      'Tabelas de vencimento, gratificações, benefícios e regras de folha de cada Poder.',
    accentClass: 'bg-brand-sky',
    borderClass: 'border-brand-sky/40 dark:border-brand-sky/50',
    offsetClass: 'md:mx-5',
  },
  {
    title: 'Órgão',
    description: 'Só o que é próprio do órgão: exceções e particularidades locais.',
    accentClass: 'bg-brand-green',
    borderClass: 'border-brand-green/40 dark:border-brand-green/50',
    offsetClass: 'md:ml-10',
  },
];

export const HowItWorksSection: React.FC = () => (
  <section
    id="como-funciona"
    className="scroll-mt-20 bg-neutral-50 py-16 dark:bg-neutral-950 sm:py-20"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h2 className="text-h1 font-extrabold tracking-tight text-brand-ink dark:text-white">
          Como o cálculo é feito
        </h2>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
        {STEPS.map((step) => (
          <div
            key={step.number}
            className="border-t border-neutral-200 pt-6 dark:border-neutral-800"
          >
            <span className="font-mono text-body-lg font-bold tabular-nums text-brand-blue dark:text-brand-sky">
              {step.number}
            </span>
            <h3 className="mt-2 text-h3 font-bold text-brand-ink dark:text-white">
              {step.title}
            </h3>
            <p className="mt-3 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
              {step.description}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-16 grid grid-cols-1 items-center gap-10 border-t border-neutral-200 pt-14 dark:border-neutral-800 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <h3 className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
            De onde vêm as regras
          </h3>
          <p className="mt-4 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
            Quando duas regras tratam do mesmo ponto, prevalece a mais específica. Cada regra tem início e fim de vigência, e mudanças entram como nova versão, sem apagar o histórico.
          </p>
        </div>

        <div className="space-y-4 lg:col-span-7">
          {RULE_LAYERS.map((layer) => (
            <div
              key={layer.title}
              className={`flex items-start gap-4 rounded-2xl border bg-white px-5 py-4 dark:bg-neutral-900 md:rounded-full md:px-7 ${layer.borderClass} ${layer.offsetClass}`}
            >
              <span
                aria-hidden="true"
                className={`mt-2 h-2.5 w-2.5 shrink-0 rounded-full ${layer.accentClass}`}
              />
              <div>
                <h4 className="text-body-lg font-bold text-brand-ink dark:text-white">
                  {layer.title}
                </h4>
                <p className="mt-0.5 text-body text-neutral-600 dark:text-neutral-300">
                  {layer.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-12 text-body text-neutral-500 dark:text-neutral-400">
        A simulação não substitui o contracheque emitido pelo seu órgão.
      </p>
    </div>
  </section>
);
