import React, { useState } from 'react';
import logo from '../../assets/logo.png';

type SpecimenScenarioId = 'monthly' | 'vacation' | 'thirteenth';

interface SpecimenRow {
  label: string;
  amount: number;
}

interface SpecimenScenario {
  id: SpecimenScenarioId;
  label: string;
  caption: string;
  credits: SpecimenRow[];
  debits: SpecimenRow[];
}

const SCENARIOS: Record<SpecimenScenarioId, SpecimenScenario> = {
  monthly: {
    id: 'monthly',
    label: 'Mensal',
    caption: 'Folha ordinária · Exemplo ilustrativo',
    credits: [
      { label: 'Vencimento básico', amount: 8529.65 },
      { label: 'Gratificação de atividade', amount: 5117.79 },
      { label: 'Adicional de qualificação', amount: 1364.74 },
      { label: 'Auxílio-alimentação', amount: 1393.1 },
    ],
    debits: [
      { label: 'Contribuição previdenciária (PSS)', amount: 1650.44 },
      { label: 'Imposto de renda retido', amount: 2411.42 },
    ],
  },
  vacation: {
    id: 'vacation',
    label: 'Com férias',
    caption: 'Férias (1/3) · Exemplo ilustrativo',
    credits: [
      { label: 'Vencimento básico', amount: 8529.65 },
      { label: 'Gratificação de atividade', amount: 5117.79 },
      { label: 'Terço constitucional de férias', amount: 4549.15 },
      { label: 'Auxílio-alimentação', amount: 1393.1 },
    ],
    debits: [
      { label: 'Contribuição previdenciária (PSS)', amount: 1650.44 },
      { label: 'Imposto de renda retido', amount: 3395.2 },
    ],
  },
  thirteenth: {
    id: 'thirteenth',
    label: 'Com 13º',
    caption: 'Fechamento de 13º · Exemplo ilustrativo',
    credits: [
      { label: 'Vencimento básico', amount: 8529.65 },
      { label: 'Gratificação de atividade', amount: 5117.79 },
      { label: 'Parcela final do 13º salário', amount: 7506.09 },
      { label: 'Auxílio-alimentação', amount: 1393.1 },
    ],
    debits: [
      { label: 'Contribuição previdenciária (PSS)', amount: 3162.62 },
      { label: 'Imposto de renda (folha + 13º)', amount: 4728.9 },
    ],
  },
};

const SCENARIO_ORDER: SpecimenScenarioId[] = ['monthly', 'vacation', 'thirteenth'];

const brlFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const pctFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const formatAmount = (value: number) => brlFormatter.format(value);

export const PayslipSpecimen: React.FC = () => {
  const [scenarioId, setScenarioId] = useState<SpecimenScenarioId>('monthly');
  const scenario = SCENARIOS[scenarioId];

  const totalCredits = scenario.credits.reduce((sum, row) => sum + row.amount, 0);
  const totalDebits = scenario.debits.reduce((sum, row) => sum + row.amount, 0);
  const netAmount = Math.max(0, totalCredits - totalDebits);
  const netRatio = totalCredits > 0 ? (netAmount / totalCredits) * 100 : 0;
  const debitRatio = Math.max(0, 100 - netRatio);

  return (
    <aside
      aria-label="Exemplo ilustrativo de demonstrativo simulado"
      className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 z-10 w-1 bg-gradient-to-t from-brand-green via-brand-sky to-brand-blue"
      />

      <div className="border-b border-neutral-200 bg-brand-ink px-5 py-4 pl-6 text-white dark:border-neutral-800 dark:bg-neutral-950 sm:px-7 sm:pl-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <img src={logo} alt="" className="h-8 w-8 shrink-0 object-contain" />
            <div className="min-w-0">
              <p className="text-body-lg font-bold text-white">
                Demonstrativo simulado
              </p>
              <p className="text-body text-neutral-300">
                {scenario.caption}
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Cenário ilustrativo do demonstrativo"
            className="grid grid-cols-3 rounded-full border border-white/15 bg-neutral-950/40 p-1 sm:inline-flex dark:bg-neutral-900"
          >
            {SCENARIO_ORDER.map((id) => {
              const active = scenarioId === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setScenarioId(id)}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 text-center text-label transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${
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

      <div className="p-5 pt-4 pl-6 sm:p-7 sm:pt-5 sm:pl-8">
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
                  className="px-2 py-2 text-right text-label uppercase tracking-wider text-neutral-500 dark:text-neutral-400"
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
                  <td className="whitespace-nowrap px-2 py-2.5 text-right font-mono text-body font-medium tabular-nums text-neutral-900 dark:text-white">
                    {formatAmount(row.amount)}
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
                  <td className="px-2 py-2.5 text-right font-mono text-body tabular-nums text-neutral-400 dark:text-neutral-500">
                    —
                  </td>
                  <td className="whitespace-nowrap py-2.5 pl-2 text-right font-mono text-body font-medium tabular-nums text-error-600 dark:text-error-400">
                    {formatAmount(row.amount)}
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
                <td className="whitespace-nowrap px-2 py-3 text-right font-mono text-body font-bold tabular-nums text-neutral-900 dark:text-white">
                  {formatAmount(totalCredits)}
                </td>
                <td className="whitespace-nowrap py-3 pl-2 text-right font-mono text-body font-bold tabular-nums text-error-600 dark:text-error-400">
                  {formatAmount(totalDebits)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-4 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3.5 dark:border-neutral-800 dark:bg-neutral-950">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="text-label uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
              Líquido estimado
            </span>
            <span className="whitespace-nowrap font-mono text-h3 font-bold tabular-nums text-brand-ink dark:text-white sm:text-h2">
              R$ {formatAmount(netAmount)}
            </span>
          </div>

          <div
            aria-hidden="true"
            className="mt-3 flex h-2 w-full gap-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"
          >
            <div
              style={{ width: `${netRatio.toFixed(1)}%` }}
              className="rounded-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green transition-all duration-300 motion-reduce:transition-none"
            />
            <div className="flex-1 rounded-full bg-error-500 dark:bg-error-400" />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-body text-neutral-500 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand-sky" />
              Líquido ({pctFormatter.format(netRatio)}%)
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-error-500" />
              Descontos ({pctFormatter.format(debitRatio)}%)
            </span>
          </div>
        </div>

        <p className="mt-3 text-body text-neutral-500 dark:text-neutral-400">
          Valores meramente ilustrativos. O cálculo real aplica as tabelas vigentes do órgão e da competência escolhidos.
        </p>
      </div>
    </aside>
  );
};
