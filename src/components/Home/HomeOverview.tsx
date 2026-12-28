import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

const COVERAGE = [
  {
    title: 'Folha do mês',
    description: 'Vencimento, GAJ ou GAMPU, adicional de qualificação, FC, CJ ou CC, auxílios, PSS, Funpresp e Imposto de Renda.',
  },
  {
    title: '13º e férias',
    description: 'Parcelas do 13º, terço de férias, adiantamentos e os descontos de cada um.',
  },
  {
    title: 'Verbas eventuais',
    description: 'Hora extra, adicional noturno, diárias e substituição, conforme as normas disponíveis para o órgão.',
  },
];

const CONTENT_LINKS = [
  { kind: 'Guia', title: 'Como é calculado o salário no PJU', to: '/guias/como-e-calculado-salario-pju' },
  { kind: 'Guia', title: 'Como é calculado o salário no MPU', to: '/guias/como-e-calculado-salario-mpu' },
  { kind: 'Tabela', title: 'Vencimentos do PJU', to: '/tabelas/pju' },
  { kind: 'Tabela', title: 'Vencimentos do MPU', to: '/tabelas/mpu' },
];

/** O que o simulador calcula e onde ler mais sobre as duas carreiras. */
export const HomeOverview: React.FC = () => (
  <section className="border-b border-neutral-200 bg-neutral-50 py-16 dark:border-neutral-800 dark:bg-neutral-950 sm:py-20">
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
      <div>
        <h2 className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">O que entra na conta</h2>
        <dl className="mt-5 divide-y divide-neutral-200 dark:divide-neutral-800">
          {COVERAGE.map((item) => (
            <div key={item.title} className="py-4">
              <dt className="text-body-lg font-bold text-neutral-900 dark:text-white">{item.title}</dt>
              <dd className="mt-1 text-body-lg text-neutral-600 dark:text-neutral-300">{item.description}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div>
        <h2 className="text-h2 font-extrabold tracking-tight text-brand-ink dark:text-white">Guias e tabelas</h2>
        <ul className="mt-5 divide-y divide-neutral-200 dark:divide-neutral-800">
          {CONTENT_LINKS.map((item) => (
            <li key={item.to}>
              <Link
                to={item.to}
                className="group flex items-center justify-between gap-4 py-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue"
              >
                <span>
                  <span className="block text-body-lg font-bold text-neutral-900 group-hover:text-brand-blue dark:text-white dark:group-hover:text-brand-sky">
                    {item.title}
                  </span>
                  <span className="text-body text-neutral-600 dark:text-neutral-400">{item.kind}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);
