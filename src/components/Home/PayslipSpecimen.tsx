import React, { useState } from 'react';
import { FileSpreadsheet, FileText, History } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import logo from '../../assets/logo.png';

type SpecimenScenarioId = 'monthly' | 'vacation' | 'thirteenth' | 'function_overtime';

interface SpecimenRow {
  code: string;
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

interface SpecimenSeal {
  label: string;
  icon: LucideIcon;
}

const SPECIMEN_SEALS: SpecimenSeal[] = [
  { label: 'Exportação PDF', icon: FileText },
  { label: 'Planilha Excel', icon: FileSpreadsheet },
  { label: 'Histórico mensal', icon: History },
];

const SCENARIOS: Record<SpecimenScenarioId, SpecimenScenario> = {
  monthly: {
    id: 'monthly',
    label: 'Mensal',
    caption: 'Folha ordinária · Exemplo ilustrativo',
    credits: [
      { code: '001', label: 'Vencimento básico', amount: 8000.0 },
      { code: '014', label: 'Gratificação de atividade', amount: 4800.0 },
      { code: '028', label: 'Adicional de qualificação', amount: 1200.0 },
      { code: '102', label: 'Auxílio-alimentação', amount: 1100.0 },
    ],
    debits: [
      { code: '201', label: 'Contribuição previdenciária (PSS)', amount: 1450.0 },
      { code: '205', label: 'Imposto de renda retido', amount: 2150.0 },
    ],
  },
  vacation: {
    id: 'vacation',
    label: 'Férias',
    caption: 'Férias (1/3) · Exemplo ilustrativo',
    credits: [
      { code: '001', label: 'Vencimento básico', amount: 8000.0 },
      { code: '014', label: 'Gratificação de atividade', amount: 4800.0 },
      { code: '042', label: 'Terço constitucional de férias', amount: 4266.67 },
      { code: '102', label: 'Auxílio-alimentação', amount: 1100.0 },
    ],
    debits: [
      { code: '201', label: 'Contribuição previdenciária (PSS)', amount: 1450.0 },
      { code: '205', label: 'Imposto de renda retido', amount: 3120.0 },
    ],
  },
  thirteenth: {
    id: 'thirteenth',
    label: '13º',
    caption: 'Fechamento de 13º · Exemplo ilustrativo',
    credits: [
      { code: '001', label: 'Vencimento básico', amount: 8000.0 },
      { code: '014', label: 'Gratificação de atividade', amount: 4800.0 },
      { code: '055', label: 'Parcela final do 13º salário', amount: 6400.0 },
      { code: '102', label: 'Auxílio-alimentação', amount: 1100.0 },
    ],
    debits: [
      { code: '201', label: 'Contribuição previdenciária (PSS)', amount: 2680.0 },
      { code: '205', label: 'Imposto de renda (folha + 13º)', amount: 3890.0 },
    ],
  },
  function_overtime: {
    id: 'function_overtime',
    label: 'Função + HE',
    caption: 'Substituição e horas extras · Exemplo ilustrativo',
    credits: [
      { code: '001', label: 'Vencimento básico', amount: 8000.0 },
      { code: '014', label: 'Gratificação de atividade', amount: 4800.0 },
      { code: '061', label: 'Função comissionada / Substituição', amount: 2400.0 },
      { code: '074', label: 'Horas extras (serviço extraordinário)', amount: 1650.0 },
    ],
    debits: [
      { code: '201', label: 'Contribuição previdenciária (PSS)', amount: 1580.0 },
      { code: '205', label: 'Imposto de renda retido', amount: 2940.0 },
    ],
  },
};

/** Os valores são os mesmos: só mudam os nomes de cada carreira. */
const CAREERS = {
  pju: { label: 'PJU', position: 'Analista Judiciário', gratification: 'Gratificação de atividade (GAJ)' },
  mpu: { label: 'MPU', position: 'Analista do MPU', gratification: 'Gratificação de atividade (GAMPU)' },
} as const;

type SpecimenCareerId = keyof typeof CAREERS;

const GRATIFICATION_CODE = '014';

const SCENARIO_ORDER: SpecimenScenarioId[] = [
  'monthly',
  'vacation',
  'thirteenth',
  'function_overtime',
];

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
  const [careerId, setCareerId] = useState<SpecimenCareerId>('pju');
  const career = CAREERS[careerId];
  const scenario = SCENARIOS[scenarioId];
  const credits = scenario.credits.map((row) =>
    row.code === GRATIFICATION_CODE ? { ...row, label: career.gratification } : row);

  const totalCredits = scenario.credits.reduce((sum, row) => sum + row.amount, 0);
  const totalDebits = scenario.debits.reduce((sum, row) => sum + row.amount, 0);
  const netAmount = Math.max(0, totalCredits - totalDebits);
  const netRatio = totalCredits > 0 ? (netAmount / totalCredits) * 100 : 0;
  const debitRatio = Math.max(0, 100 - netRatio);

  return (
    <aside
      aria-label="Exemplo ilustrativo de salário simulado"
      className="relative overflow-hidden rounded-2xl border border-white/15 bg-white text-neutral-900 shadow-floating dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
    >
      <div
        aria-hidden="true"
        className="absolute inset-y-0 left-0 z-10 w-1 bg-gradient-to-t from-brand-green via-brand-sky to-brand-blue"
      />

      <div className="bg-neutral-900 text-white dark:bg-neutral-950">
        <div className="px-4 pt-4 pb-3 pl-5 sm:px-6 sm:pl-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <img src={logo} alt="" className="h-8 w-8 shrink-0 object-contain" />
              <div className="min-w-0">
                <p className="text-body-lg font-bold text-white">
                  Salário simulado
                </p>
                <p className="text-caption text-neutral-300">
                  {scenario.caption}
                </p>
              </div>
            </div>

            <span className="inline-flex items-center rounded-full border border-brand-sky/30 bg-brand-sky/15 px-2.5 py-1 text-overline text-brand-sky">
              Exemplo ilustrativo
            </span>
          </div>

          <div
            role="group"
            aria-label="Cenário ilustrativo da simulação salarial"
            className="mt-3.5 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/5 p-1 dark:border-white/10 dark:bg-neutral-900/70 sm:grid-cols-4"
          >
            {SCENARIO_ORDER.map((id) => {
              const active = scenarioId === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setScenarioId(id)}
                  className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-center text-label transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky ${
                    active
                      ? 'bg-white text-brand-ink shadow-xs dark:bg-neutral-100 dark:text-brand-ink'
                      : 'text-neutral-200 hover:bg-white/10 hover:text-white dark:hover:bg-neutral-800'
                  }`}
                >
                  {SCENARIOS[id].label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/10 bg-neutral-950/60 px-4 py-2 pl-5 text-caption text-neutral-300 dark:border-neutral-800 dark:bg-neutral-900/70 sm:px-6 sm:pl-7">
          <span role="group" aria-label="Carreira do exemplo" className="inline-flex gap-1">
            {(Object.keys(CAREERS) as SpecimenCareerId[]).map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={careerId === id}
                onClick={() => setCareerId(id)}
                className={`min-h-8 rounded-lg px-2.5 text-label transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-sky ${
                  careerId === id ? 'bg-white text-brand-ink dark:bg-neutral-100' : 'text-neutral-200 hover:bg-white/10'
                }`}
              >
                {CAREERS[id].label}
              </button>
            ))}
          </span>
          <span aria-hidden="true" className="hidden text-neutral-500 sm:inline">
            |
          </span>
          <span>
            <strong className="font-semibold text-white">Cargo:</strong> {career.position}
          </span>
          <span aria-hidden="true" className="hidden text-neutral-500 sm:inline">
            |
          </span>
          <span>
            <strong className="font-semibold text-white">Competência:</strong> Folha ilustrativa
          </span>
        </div>
      </div>

      <div className="px-4 py-4 pl-5 sm:p-6 sm:pt-4 sm:pl-7">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-700">
                <th
                  scope="col"
                  className="hidden py-2 pr-2.5 text-overline text-neutral-500 dark:text-neutral-400 sm:table-cell"
                >
                  Cód.
                </th>
                <th
                  scope="col"
                  className="py-2 pr-2 text-overline text-neutral-500 dark:text-neutral-400 sm:pr-3"
                >
                  Item
                </th>
                <th
                  scope="col"
                  className="px-1.5 py-2 text-right text-overline text-neutral-500 dark:text-neutral-400 sm:px-2"
                >
                  Créditos
                </th>
                <th
                  scope="col"
                  className="py-2 pl-1.5 text-right text-overline text-neutral-500 dark:text-neutral-400 sm:pl-2"
                >
                  Débitos
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {credits.map((row) => (
                <tr key={row.code}>
                  <td className="hidden whitespace-nowrap py-2 pr-2.5 font-mono text-caption tabular-nums text-neutral-500 dark:text-neutral-400 sm:table-cell">
                    {row.code}
                  </td>
                  <td className="py-2 pr-2 text-body text-neutral-700 dark:text-neutral-200 sm:pr-3">
                    <span className="mr-1.5 font-mono text-caption text-neutral-400 dark:text-neutral-500 sm:hidden">
                      {row.code}
                    </span>
                    {row.label}
                  </td>
                  <td className="whitespace-nowrap px-1.5 py-2 text-right font-mono text-body font-medium tabular-nums text-neutral-900 dark:text-white sm:px-2">
                    {formatAmount(row.amount)}
                  </td>
                  <td className="py-2 pl-1.5 text-right font-mono text-body tabular-nums text-neutral-400 dark:text-neutral-500 sm:pl-2">
                    —
                  </td>
                </tr>
              ))}
              {scenario.debits.map((row) => (
                <tr key={row.code}>
                  <td className="hidden whitespace-nowrap py-2 pr-2.5 font-mono text-caption tabular-nums text-neutral-500 dark:text-neutral-400 sm:table-cell">
                    {row.code}
                  </td>
                  <td className="py-2 pr-2 text-body text-neutral-700 dark:text-neutral-200 sm:pr-3">
                    <span className="mr-1.5 font-mono text-caption text-neutral-400 dark:text-neutral-500 sm:hidden">
                      {row.code}
                    </span>
                    {row.label}
                  </td>
                  <td className="px-1.5 py-2 text-right font-mono text-body tabular-nums text-neutral-400 dark:text-neutral-500 sm:px-2">
                    —
                  </td>
                  <td className="whitespace-nowrap py-2 pl-1.5 text-right font-mono text-body font-medium tabular-nums text-error-600 dark:text-error-400 sm:pl-2">
                    {formatAmount(row.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-neutral-200 dark:border-neutral-700">
                <td className="hidden sm:table-cell" />
                <th
                  scope="row"
                  className="py-2.5 pr-2 text-body font-semibold text-neutral-700 dark:text-neutral-200 sm:pr-3"
                >
                  Totais
                </th>
                <td className="whitespace-nowrap px-1.5 py-2.5 text-right font-mono text-body font-bold tabular-nums text-neutral-900 dark:text-white sm:px-2">
                  {formatAmount(totalCredits)}
                </td>
                <td className="whitespace-nowrap py-2.5 pl-1.5 text-right font-mono text-body font-bold tabular-nums text-error-600 dark:text-error-400 sm:pl-2">
                  {formatAmount(totalDebits)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="mt-3.5 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3.5 dark:border-neutral-700 dark:bg-neutral-950">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="text-overline text-neutral-600 dark:text-neutral-300">
              Líquido estimado
            </span>
            <span className="whitespace-nowrap font-mono text-h3 font-bold tabular-nums text-brand-ink dark:text-white sm:text-h2">
              R$ {formatAmount(netAmount)}
            </span>
          </div>

          <div
            aria-hidden="true"
            className="mt-2.5 flex h-2 w-full gap-1 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"
          >
            <div
              style={{ width: `${netRatio.toFixed(1)}%` }}
              className="rounded-full bg-gradient-to-r from-brand-blue via-brand-sky to-brand-green transition-all duration-300 motion-reduce:transition-none"
            />
            <div className="flex-1 rounded-full bg-error-500 dark:bg-error-400" />
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-caption text-neutral-600 dark:text-neutral-300">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-brand-sky" />
              Líquido ({pctFormatter.format(netRatio)}%)
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-error-500" />
              Descontos ({pctFormatter.format(debitRatio)}%)
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-neutral-200 pt-2.5 dark:border-neutral-800">
            {SPECIMEN_SEALS.map((seal) => {
              const Icon = seal.icon;
              return (
                <span
                  key={seal.label}
                  className="inline-flex items-center gap-1 rounded-full border border-neutral-200 bg-white px-2.5 py-0.5 text-overline text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
                >
                  <Icon className="h-3 w-3 text-brand-blue dark:text-brand-sky" aria-hidden="true" />
                  <span>{seal.label}</span>
                </span>
              );
            })}
          </div>
        </div>

        <p className="mt-3 text-caption text-neutral-600 dark:text-neutral-400">
          Valores meramente ilustrativos. No simulador real, cada item aplica as tabelas e normas vigentes do órgão e do período (competência) escolhidos.
        </p>
      </div>
    </aside>
  );
};
