import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { WORKPLACE_BRANCHES, quickSimulationPath, workplaceLevelText, type Workplace, type WorkplaceLevel } from '../../services/config/workplaceDirectory';
import { buildOrgPriorityMailto } from '../orgContact';

const LEVEL_DOT: Record<WorkplaceLevel, string> = {
  own: 'bg-success-500',
  own_beta: 'bg-warning-400',
  general: 'bg-brand-blue dark:bg-brand-sky',
  unavailable: 'bg-neutral-400',
};

const WorkplaceRow: React.FC<{ workplace: Workplace }> = ({ workplace }) => {
  const { title, note } = workplaceLevelText(workplace);
  return (
    <li className="grid grid-cols-1 gap-3 px-5 py-5 md:grid-cols-12 md:items-center md:gap-6 md:px-6">
      <div className="md:col-span-5">
        <h4 className="text-h5 font-bold text-brand-ink dark:text-white">{workplace.name}</h4>
        <p className="text-body text-neutral-600 dark:text-neutral-300">{workplace.scope}</p>
      </div>
      <div className="md:col-span-4">
        <p className="flex items-center gap-2 text-body font-semibold text-neutral-900 dark:text-white">
          <span aria-hidden="true" className={`h-2.5 w-2.5 shrink-0 rounded-full ${LEVEL_DOT[workplace.level]}`} />
          {title}
        </p>
        <p className="text-body text-neutral-600 dark:text-neutral-300">{note}</p>
        {workplace.level === 'general' && (
          <a
            href={buildOrgPriorityMailto(`${workplace.name} (${workplace.scope})`)}
            aria-label={`Pedir prioridade para as normas próprias: ${workplace.name}`}
            className="inline-flex min-h-8 items-center text-body font-medium text-neutral-600 underline underline-offset-4 hover:text-brand-blue dark:text-neutral-300 dark:hover:text-brand-sky"
          >
            Pedir prioridade
          </a>
        )}
      </div>
      {workplace.target && (
        <div className="md:col-span-3 md:text-right">
          <Link
            to={quickSimulationPath(workplace.target)}
            aria-label={`Escolher: ${workplace.name}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-neutral-300 px-4 py-2 text-body font-bold text-brand-blue transition-colors hover:border-brand-blue hover:bg-brand-blue/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-blue dark:border-neutral-700 dark:text-brand-sky dark:hover:border-brand-sky dark:hover:bg-brand-sky/10"
          >
            Escolher
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      )}
    </li>
  );
};

export const OrgBranchList: React.FC<{ workplaces: Workplace[] }> = ({ workplaces }) => (
  <section
    id="simulators-section"
    className="scroll-mt-20 border-b border-neutral-200 bg-white py-16 dark:border-neutral-800 dark:bg-neutral-900 sm:py-20"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <h2 className="text-h1 font-extrabold tracking-tight text-brand-ink dark:text-white">
        Escolha onde você trabalha
      </h2>
      <p className="mt-2.5 max-w-3xl text-body-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
        No PJU, a tabela salarial é a mesma para todos. Algumas verbas, como hora extra, diárias e plano de saúde, seguem regras de cada ramo. Escolha o seu para o cálculo usar as regras certas. O MPU tem carreira própria.
      </p>
      <p className="mt-2 max-w-3xl text-body text-neutral-600 dark:text-neutral-300">
        “Escolher” abre a <strong>Simulação Rápida</strong>. Lá você pode passar para a <strong>Simulação Avançada</strong> quando quiser.
      </p>

      {WORKPLACE_BRANCHES.map((branch) => (
        <div key={branch.id} className="mt-10">
          <div className="mb-3 flex flex-wrap items-baseline gap-x-3">
            <h3 className="text-h3 font-bold tracking-tight text-brand-ink dark:text-white">{branch.name}</h3>
            <span className="text-body text-neutral-600 dark:text-neutral-400">{branch.law}</span>
          </div>
          <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
            {workplaces.filter((workplace) => workplace.branch === branch.id).map((workplace) => (
              <WorkplaceRow key={workplace.id} workplace={workplace} />
            ))}
          </ul>
        </div>
      ))}
    </div>
  </section>
);
