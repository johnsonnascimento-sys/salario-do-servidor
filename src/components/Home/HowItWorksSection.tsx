import React from 'react';
import {
  ArrowRight,
  Building2,
  CalendarRange,
  FileCheck2,
  Info,
  Scale,
  ShieldCheck,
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

interface RuleLayer {
  order: string;
  level: string;
  title: string;
  description: string;
  icon: LucideIcon;
  accentClass: string;
  iconBgClass: string;
  borderClass: string;
  offsetClass: string;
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

const RULE_LAYERS: RuleLayer[] = [
  {
    order: 'Camada 1',
    level: 'Base universal',
    title: 'Regras gerais',
    icon: Scale,
    description:
      'Imposto de renda, contribuição previdenciária, dedução por dependente e teto do RGPS aplicáveis de forma transversal.',
    accentClass: 'bg-brand-blue',
    iconBgClass: 'bg-brand-blue/10 text-brand-blue dark:bg-brand-blue/20 dark:text-brand-sky',
    borderClass: 'border-brand-blue/30 dark:border-brand-blue/50',
    offsetClass: 'md:mr-10',
  },
  {
    order: 'Camada 2',
    level: 'Regras do Poder',
    title: 'Carreira',
    icon: ShieldCheck,
    description:
      'Tabelas de vencimento ou subsídio, gratificações, auxílios e regras de folha comuns à carreira ou ao poder.',
    accentClass: 'bg-brand-sky',
    iconBgClass: 'bg-info-50 text-info-700 dark:bg-info-900/40 dark:text-info-300',
    borderClass: 'border-brand-sky/40 dark:border-brand-sky/50',
    offsetClass: 'md:mx-5',
  },
  {
    order: 'Camada 3',
    level: 'Prevalece sobre as demais',
    title: 'Órgão',
    icon: Building2,
    description:
      'Exceções, resoluções internas e particularidades locais de cada órgão — sobressaindo quando houver norma específica.',
    accentClass: 'bg-brand-green',
    iconBgClass: 'bg-success-50 text-success-700 dark:bg-success-900/40 dark:text-success-300',
    borderClass: 'border-brand-green/40 dark:border-brand-green/50',
    offsetClass: 'md:ml-10',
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

      <div className="mt-14 grid grid-cols-1 items-center gap-10 border-t border-neutral-200 pt-14 dark:border-neutral-800 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-5">
          <p className="text-label uppercase tracking-wider text-brand-blue dark:text-brand-sky">
            Hierarquia normativa
          </p>
          <h3 className="mt-2 text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">
            De onde vêm as regras
          </h3>
          <p className="mt-4 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
            As normas são organizadas em camadas hierárquicas. Quando duas regras tratam do mesmo ponto, prevalece a mais específica. Alterações legais entram por vigência, preservando o histórico de competências anteriores.
          </p>

          <div className="mt-6 inline-flex flex-wrap items-center gap-2 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-caption font-semibold text-neutral-700 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200">
            <span>Regras gerais</span>
            <ArrowRight className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
            <span>Carreira</span>
            <ArrowRight className="h-3.5 w-3.5 text-neutral-400" aria-hidden="true" />
            <span className="text-brand-blue dark:text-brand-sky">Órgão (precedência máxima)</span>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-7">
          {RULE_LAYERS.map((layer) => {
            const LayerIcon = layer.icon;
            return (
              <div
                key={layer.title}
                className={`flex items-start gap-4 rounded-2xl border bg-neutral-50 px-5 py-4 dark:bg-neutral-950 md:px-6 ${layer.borderClass} ${layer.offsetClass}`}
              >
                <span className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${layer.iconBgClass}`}>
                  <LayerIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-caption font-semibold text-neutral-500 dark:text-neutral-400">
                        {layer.order}
                      </span>
                      <span aria-hidden="true" className="text-neutral-400 dark:text-neutral-500">
                        ·
                      </span>
                      <h4 className="text-body-lg font-bold text-brand-ink dark:text-white">
                        {layer.title}
                      </h4>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 text-caption font-semibold text-neutral-600 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${layer.accentClass}`} />
                      {layer.level}
                    </span>
                  </div>
                  <p className="mt-1.5 text-body text-neutral-600 dark:text-neutral-300">
                    {layer.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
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
