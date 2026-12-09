import React, { useState } from 'react';
import logo from '../../assets/logo.png';

type SpecimenScenarioId = 'monthly' | 'vacation';

interface SpecimenRow {
  label: string;
  amount: string;
}

interface SpecimenScenario {
  id: SpecimenScenarioId;
  label: string;
  credits: SpecimenRow[];
  debits: SpecimenRow[];
  totalCredits: string;
  totalDebits: string;
  net: string;
}

const SCENARIOS: Record<SpecimenScenarioId, SpecimenScenario> = {
  monthly: {
    id: 'monthly',
    label: 'Mensal',
    credits: [
      { label: 'Vencimento básico', amount: '8.529,65' },
      { label: 'Gratificação de atividade (GAJ)', amount: '5.117,79' },
      { label: 'Adicional de qualificação', amount: '1.364,74' },
      { label: 'Auxílio-alimentação', amount: '1.393,10' },
    ],
    debits: [
      { label: 'Contribuição previdenciária (PSS)', amount: '1.650,44' },
      { label: 'Imposto de renda retido', amount: '2.411,42' },
    ],
    totalCredits: '16.405,28',
    totalDebits: '4.061,86',
    net: 'R$ 12.343,42',
  },
  vacation: {
    id: 'vacation',
    label: 'Com férias',
    credits: [
      { label: 'Vencimento básico', amount: '8.529,65' },
      { label: 'Gratificação de atividade (GAJ)', amount: '5.117,79' },
      { label: 'Terço constitucional de férias', amount: '4.549,15' },
      { label: 'Auxílio-alimentação', amount: '1.393,10' },
    ],
    debits: [
      { label: 'Contribuição previdenciária (PSS)', amount: '1.650,44' },
      { label: 'Imposto de renda retido', amount: '3.395,20' },
    ],
    totalCredits: '19.589,69',
    totalDebits: '5.045,64',
    net: 'R$ 14.544,05',
  },
};

export const PayslipSpecimen: React.FC = () => {
  const [scenarioId, setScenarioId] = useState<SpecimenScenarioId>('monthly');
  const scenario = SCENARIOS[scenarioId];

  return (
    <aside
      aria-label="Exemplo ilustrativo de demonstrativo simulado"
      className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 z-10 w-1 bg-gradient-to-t from-brand-green via-brand-sky to-brand-blue"
      />

      <div className="border-b border-neutral-200 bg-brand-ink px-6 py-4 pl-7 text-white dark:border-neutral-800 dark:bg-neutral-950 sm:px-7 sm:pl-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img src={logo} alt="" className="h-8 w-8 shrink-0 object-contain" />
            <div>
              <p className="text-body-lg font-bold text-white">
                Demonstrativo simulado
              </p>
              <p className="text-body text-neutral-300">
                Exemplo ilustrativo
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Cenário ilustrativo do demonstrativo"
            className="inline-flex rounded-full border border-white/15 bg-neutral-950/40 p-1 dark:bg-neutral-900"
          >
            {(['monthly', 'vacation'] as const).map((id) => {
              const active = scenarioId === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setScenarioId(id)}
                  className={`rounded-full px-3 py-1 text-label transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${
                    active
                      ? 'bg-white text-brand-ink'
                      : 'text-neutral-200 hover:text-white'
                  }`}
                >
                  {SCENARIOS[id].label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="p-6 pt-4 pl-7 sm:p-7 sm:pt-5 sm:pl-8">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800">
                <th
                  scope="col"
                  className="py-2 pr-3 text-label uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                >
                  Rubrica
                </th>
                <th
                  scope="col"
                  className="py-2 px-2 text-right text-label uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                >
                  Créditos
                </th>
                <th
                  scope="col"
                  className="py-2 pl-2 text-right text-label uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
                >
                  Débitos
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {scenario.credits.map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 pr-3 text-body text-neutral-700 dark:text-neutral-200">
                    {row.label}
                  </td>
                  <td className="whitespace-nowrap py-2.5 px-2 text-right font-mono text-body font-medium tabular-nums text-neutral-900 dark:text-white">
                    {row.amount}
                  </td>
                  <td className="py-2.5 pl-2 text-right font-mono text-body tabular-nums text-neutral-400 dark:text-neutral-500">
                    —
                  </td>
                </tr>
              ))}
              {scenario.debits.map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 pr-3 text-body text-neutral-700 dark:text-neutral-200">
                    {row.label}
                  </td>
                  <td className="py-2.5 px-2 text-right font-mono text-body tabular-nums text-neutral-400 dark:text-neutral-500">
                    —
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-2 text-right font-mono text-body font-medium tabular-nums text-error-600 dark:text-error-400">
                    {row.amount}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-neutral-200 dark:border-neutral-700">
                <th
                  scope="row"
                  className="py-3 pr-3 text-body font-semibold text-neutral-600 dark:text-neutral-300"
                >
                  Totais
                </th>
                <td className="whitespace-nowrap py-3 px-2 text-right font-mono text-body font-bold tabular-nums text-neutral-900 dark:text-white">
                  {scenario.totalCredits}
                </td>
                <td className="whitespace-nowrap py-3 pl-2 text-right font-mono text-body font-bold tabular-nums text-error-600 dark:text-error-400">
                  {scenario.totalDebits}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3.5 dark:border-neutral-800 dark:bg-neutral-950">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="text-label uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
              Líquido
            </span>
            <span className="whitespace-nowrap font-mono text-h3 font-bold tabular-nums text-brand-ink dark:text-white sm:text-h2">
              {scenario.net}
            </span>
          </div>

          <div
            aria-hidden="true"
            className="mt-3 flex h-2 w-full gap-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"
          >
            <div className="w-3/4 rounded-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green" />
            <div className="flex-1 rounded-full bg-error-500 dark:bg-error-400" />
          </div>

          <div className="mt-2 flex items-center justify-between text-body text-neutral-500 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand-sky" />
              Líquido
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-error-500" />
              Descontos
            </span>
          </div>
        </div>

        <p className="mt-3 text-body text-neutral-500 dark:text-neutral-400">
          Valores ilustrativos. O cálculo real depende do órgão, da competência e dos seus dados.
        </p>
      </div>
    </aside>
  );
};
