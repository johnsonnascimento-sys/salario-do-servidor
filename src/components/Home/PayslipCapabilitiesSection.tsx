import React from 'react';
import {
  BookmarkCheck,
  CalendarClock,
  CalendarRange,
  FileSpreadsheet,
  FileText,
  Layers,
  ListChecks,
  Sparkles,
} from 'lucide-react';

interface RubricChip {
  label: string;
  dotClass: string;
}

const RUBRIC_CHIPS: RubricChip[] = [
  { label: 'Vencimento / Subsídio', dotClass: 'bg-success-500' },
  { label: 'Gratificações', dotClass: 'bg-success-500' },
  { label: 'Adicional de Qualificação', dotClass: 'bg-success-500' },
  { label: 'VPNI / ATS', dotClass: 'bg-success-500' },
  { label: 'Auxílios', dotClass: 'bg-brand-sky' },
  { label: 'PSS e Funpresp', dotClass: 'bg-error-500' },
  { label: 'IRRF e Abate-teto', dotClass: 'bg-error-500' },
];

const SEASONAL_EVENTS = [
  '13º salário',
  'Terço de férias',
  'Horas extras',
  'Adicional noturno',
  'Diárias',
  'Substituição de função',
];

const EXPORT_OUTPUTS = [
  {
    icon: FileText,
    title: 'PDF formatado',
    detail: 'Demonstrativo com créditos antes dos débitos e totais por bloco.',
    accentClass: 'bg-brand-blue/10 text-brand-blue dark:bg-brand-sky/15 dark:text-brand-sky',
  },
  {
    icon: FileSpreadsheet,
    title: 'Planilha Excel',
    detail: 'Rubricas e incidências estruturadas para conferência e memória de cálculo.',
    accentClass: 'bg-success-50 text-success-700 dark:bg-success-900/40 dark:text-success-300',
  },
  {
    icon: BookmarkCheck,
    title: 'Holerites salvos na Minha Área',
    detail: 'Histórico mensal organizado por competência para comparar evoluções.',
    accentClass: 'bg-primary-50 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300',
  },
];

export const PayslipCapabilitiesSection: React.FC = () => (
  <section
    id="especialidades"
    className="scroll-mt-20 border-b border-neutral-200 bg-neutral-50 py-16 dark:border-neutral-800 dark:bg-neutral-950 sm:py-20"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <p className="text-label uppercase tracking-wider text-brand-blue dark:text-brand-sky">
          Especializado no contracheque público
        </p>
        <h2 className="mt-2 text-h1 font-extrabold tracking-tight text-brand-ink dark:text-white">
          Tudo o que compõe o seu holerite, em um só lugar
        </h2>
        <p className="mt-3 text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
          Calculadoras genéricas aplicam descontos padrão sobre um valor bruto único. Aqui o cálculo segue a estrutura real da folha pública — da composição remuneratória às incidências específicas de cada poder e órgão.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <article className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs dark:border-neutral-800 dark:bg-neutral-900 sm:p-7 lg:col-span-7">
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue dark:bg-brand-sky/15 dark:text-brand-sky">
                <ListChecks className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-label uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Estrutura da folha
              </span>
            </div>

            <h3 className="mt-4 text-h3 font-bold tracking-tight text-brand-ink dark:text-white">
              Conferência rubrica por rubrica
            </h3>
            <p className="mt-2 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
              Visualize cada provento, indenização e retenção separadamente — com créditos apresentados antes dos débitos para facilitar a leitura linha a linha em frente ao contracheque oficial.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap gap-2">
            {RUBRIC_CHIPS.map((chip) => (
              <span
                key={chip.label}
                className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-50 px-3.5 py-1.5 text-body font-semibold text-neutral-800 dark:border-neutral-700 dark:bg-neutral-950 dark:text-neutral-200"
              >
                <span aria-hidden="true" className={`h-2 w-2 rounded-full ${chip.dotClass}`} />
                <span>{chip.label}</span>
              </span>
            ))}
          </div>
        </article>

        <article className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs dark:border-neutral-800 dark:bg-neutral-900 sm:p-7 lg:col-span-5">
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary-50 text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-label uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Ciclos e ocorrências
              </span>
            </div>

            <h3 className="mt-4 text-h3 font-bold tracking-tight text-brand-ink dark:text-white">
              Eventos sazonais e verbas extraordinárias
            </h3>
            <p className="mt-2 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
              Simule meses atípicos com reflexos previdenciários, tributários e limites normativos sem distorcer a folha mensal.
            </p>
          </div>

          <ul className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2" role="list">
            {SEASONAL_EVENTS.map((eventName) => (
              <li
                key={eventName}
                className="flex items-center gap-2.5 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2.5 text-body font-semibold text-neutral-800 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200"
              >
                <CalendarClock
                  className="h-4 w-4 shrink-0 text-brand-blue dark:text-brand-sky"
                  aria-hidden="true"
                />
                <span>{eventName}</span>
              </li>
            ))}
          </ul>
        </article>

        <article className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs dark:border-neutral-800 dark:bg-neutral-900 sm:p-7 lg:col-span-5">
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-50 text-secondary-700 dark:bg-secondary-900/40 dark:text-secondary-300">
                <CalendarRange className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-label uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Vigência e normas
              </span>
            </div>

            <h3 className="mt-4 text-h3 font-bold tracking-tight text-brand-ink dark:text-white">
              Regras por competência e órgão
            </h3>
            <p className="mt-2 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
              Cada simulação respeita a competência selecionada (mês e ano), preservando o histórico de tabelas e incorporando as particularidades normativas de cada poder e órgão.
            </p>
          </div>

          <div className="mt-6 space-y-2.5 rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-950">
            <div className="flex items-center justify-between gap-2 text-body">
              <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                Competência fechada (mês/ano)
              </span>
              <span className="rounded-full bg-brand-blue/10 px-2.5 py-0.5 text-caption font-semibold text-brand-blue dark:bg-brand-sky/15 dark:text-brand-sky">
                Histórico preservado
              </span>
            </div>
            <div className="flex items-center gap-2 text-body text-neutral-600 dark:text-neutral-300">
              <Layers className="h-4 w-4 shrink-0 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
              <span>Regras gerais → Carreira/Poder → Particularidades do órgão</span>
            </div>
          </div>
        </article>

        <article className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-6 shadow-xs dark:border-neutral-800 dark:bg-neutral-900 sm:p-7 lg:col-span-7">
          <div>
            <div className="flex items-center gap-3">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-success-50 text-success-700 dark:bg-success-900/40 dark:text-success-300">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-label uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                Exportação e histórico
              </span>
            </div>

            <h3 className="mt-4 text-h3 font-bold tracking-tight text-brand-ink dark:text-white">
              Saída pronta em PDF, Excel e histórico
            </h3>
            <p className="mt-2 text-body leading-relaxed text-neutral-600 dark:text-neutral-300">
              Leve o resultado da simulação para seu controle pessoal, compare cenários de mudança de padrão ou função e mantenha seus holerites organizados mês a mês.
            </p>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {EXPORT_OUTPUTS.map((output) => {
              const Icon = output.icon;
              return (
                <div
                  key={output.title}
                  className="rounded-xl border border-neutral-200 bg-neutral-50 p-4 dark:border-neutral-800 dark:bg-neutral-950"
                >
                  <span className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${output.accentClass}`}>
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <h4 className="mt-3 text-body font-bold text-brand-ink dark:text-white">
                    {output.title}
                  </h4>
                  <p className="mt-1 text-body text-neutral-600 dark:text-neutral-300">
                    {output.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </article>
      </div>
    </div>
  </section>
);
