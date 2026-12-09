import React from 'react';
import logo from '../../assets/logo.png';

interface SpecimenRow {
  label: string;
  amount: string;
}

const CREDIT_ROWS: SpecimenRow[] = [
  { label: 'Vencimento básico', amount: '8.529,65' },
  { label: 'Gratificação de atividade (GAJ)', amount: '5.117,79' },
  { label: 'Adicional de qualificação', amount: '1.364,74' },
  { label: 'Auxílio-alimentação', amount: '1.393,10' },
];

const DEBIT_ROWS: SpecimenRow[] = [
  { label: 'Contribuição previdenciária (PSS)', amount: '1.650,44' },
  { label: 'Imposto de renda retido', amount: '2.411,42' },
];

export const PayslipSpecimen: React.FC = () => (
  <aside
    aria-label="Exemplo ilustrativo de demonstrativo simulado"
    className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
  >
    <div
      aria-hidden="true"
      className="absolute inset-y-0 left-0 w-1 bg-gradient-to-t from-brand-green via-brand-sky to-brand-blue"
    />

    <div className="p-6 pl-7 sm:p-7 sm:pl-8">
      <div className="flex items-center justify-between gap-4 border-b border-neutral-200 pb-4 dark:border-neutral-800">
        <div className="flex items-center gap-3">
          <img src={logo} alt="" className="h-8 w-8 shrink-0 object-contain" />
          <div>
            <p className="text-body-lg font-bold text-brand-ink dark:text-white">
              Demonstrativo simulado
            </p>
            <p className="text-body text-neutral-500 dark:text-neutral-400">
              Exemplo ilustrativo
            </p>
          </div>
        </div>
        <span className="rounded-full border border-neutral-200 bg-neutral-50 px-3 py-1 font-mono text-label text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
          R$
        </span>
      </div>

      <div className="mt-4 overflow-x-auto">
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
            {CREDIT_ROWS.map((row) => (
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
            {DEBIT_ROWS.map((row) => (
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
                16.405,28
              </td>
              <td className="whitespace-nowrap py-3 pl-2 text-right font-mono text-body font-bold tabular-nums text-error-600 dark:text-error-400">
                4.061,86
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3.5 dark:border-neutral-800 dark:bg-neutral-950">
        <span className="text-label uppercase tracking-wider text-neutral-600 dark:text-neutral-300">
          Líquido
        </span>
        <span className="whitespace-nowrap font-mono text-h3 font-bold tabular-nums text-brand-ink dark:text-white sm:text-h2">
          R$ 12.343,42
        </span>
      </div>

      <p className="mt-3 text-body text-neutral-500 dark:text-neutral-400">
        Valores ilustrativos. O cálculo real depende do órgão, da competência e dos seus dados.
      </p>
    </div>
  </aside>
);
