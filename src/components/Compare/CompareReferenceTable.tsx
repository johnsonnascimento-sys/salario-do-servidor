import React from 'react';
import type {
  ComparisonReferenceValues,
  ReferenceMoneyValue,
  ReferenceTextValue,
} from '../../services/compare/comparisonReference';
import { formatBRL } from '../Content/formatters';

export interface CompareReferenceColumn {
  id: number;
  title: string;
  orgName: string;
  subtitle: string;
  shortLines: string[];
  generalRule?: boolean;
  reference: ComparisonReferenceValues | null;
}

type MoneyKey =
  | 'annualNetEstimate'
  | 'overtime50'
  | 'overtime100'
  | 'dailyRate'
  | 'abroadDailyRate'
  | 'embarkationAdditional'
  | 'ownVehiclePerKm'
  | 'transportIndemnity'
  | 'geccHourRate';
type TextKey = 'overtimeMonthlyCap' | 'healthAssistance' | 'gaacta';

interface ReferenceRow {
  key: MoneyKey | TextKey;
  label: string;
  kind: 'money' | 'text';
  currency?: 'BRL' | 'USD';
  /** Esconde a linha se nenhuma coluna tiver valor numérico. */
  hideWhenAllEmpty?: boolean;
}

const ROWS: ReferenceRow[] = [
  { key: 'annualNetEstimate', label: 'Estimativa anual líquida (com 13º e férias)', kind: 'money' },
  { key: 'overtime50', label: 'Hora extra 50% (dias úteis)', kind: 'money' },
  { key: 'overtime100', label: 'Hora extra 100% (domingos e feriados)', kind: 'money' },
  { key: 'overtimeMonthlyCap', label: 'Limite mensal de horas extras', kind: 'text' },
  { key: 'dailyRate', label: 'Diária nacional (1 dia)', kind: 'money' },
  { key: 'abroadDailyRate', label: 'Diária no exterior (1 dia)', kind: 'money', currency: 'USD', hideWhenAllEmpty: true },
  { key: 'embarkationAdditional', label: 'Adicional de embarque / deslocamento', kind: 'money' },
  { key: 'ownVehiclePerKm', label: 'Veículo próprio em viagem (por km)', kind: 'money', hideWhenAllEmpty: true },
  { key: 'transportIndemnity', label: 'Indenização de transporte (Oficial de Justiça)', kind: 'money', hideWhenAllEmpty: true },
  { key: 'geccHourRate', label: 'GECC (hora de instrutoria — referência)', kind: 'money', hideWhenAllEmpty: true },
  { key: 'healthAssistance', label: 'Assistência à saúde', kind: 'text' },
  { key: 'gaacta', label: 'GAACTA (acúmulo de acervo)', kind: 'text' },
];

const GRID: Record<number, string> = { 2: 'grid-cols-2', 3: 'grid-cols-3' };
const VALUE_CELL = 'min-w-0 px-2 text-right sm:px-5 sm:py-3';

function formatMoney(value: number, currency: 'BRL' | 'USD' = 'BRL') {
  if (currency === 'USD') {
    return `US$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return formatBRL(value);
}

function describeMoneyDifference(current: number | null, reference: number | null, currency: 'BRL' | 'USD' = 'BRL') {
  if (current === null || reference === null) return undefined;
  const difference = Math.round((current - reference) * 100) / 100;
  if (difference === 0) return undefined;
  const direction = difference > 0 ? 'a mais' : 'a menos';
  return `${formatMoney(Math.abs(difference), currency)} ${direction}`;
}

export const CompareReferenceTable: React.FC<{ columns: CompareReferenceColumn[]; top: number }> = ({ columns, top }) => {
  if (!columns.some((column) => column.reference)) return null;

  const visibleRows = ROWS.filter((row) => {
    if (!row.hideWhenAllEmpty) return true;
    return columns.some((column) => column.reference && column.reference[row.key as MoneyKey].amount !== null);
  });

  const rowGrid = `grid ${GRID[columns.length] ?? 'grid-cols-3'} sm:table-row`;
  const referenceCol = columns[0]?.reference;

  return (
    <section aria-labelledby="compare-reference-heading" className="space-y-3">
      <div>
        <h2 id="compare-reference-heading" className="text-h3 font-extrabold text-brand-ink dark:text-white">
          Valores e regras de referência (fora do líquido)
        </h2>
        <p className="mt-1 text-body-sm text-neutral-600 dark:text-neutral-400">
          Estes itens não entram no bruto nem no líquido acima — mostram como cada órgão calcula verbas eventuais e benefícios locais.
        </p>
      </div>

      <div className="overflow-clip rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
        <table role="table" className="block w-full text-left text-body sm:table sm:table-fixed">
          <caption className="sr-only">
            Valores e regras de referência fora do líquido; nos valores numéricos, as diferenças são em relação à primeira opção.
          </caption>
          <thead
            role="rowgroup"
            style={{ top }}
            className="z-20 block border-b [@media(min-height:500px)]:sticky border-neutral-200 bg-neutral-50 sm:table-header-group dark:border-neutral-800 dark:bg-neutral-950"
          >
            <tr role="row" className={rowGrid}>
              <th
                role="columnheader"
                scope="col"
                className="sr-only text-body-sm font-bold text-neutral-700 sm:not-sr-only sm:!px-5 sm:!py-3 dark:text-neutral-300"
              >
                Item de referência
              </th>
              {columns.map((column) => (
                <th role="columnheader" scope="col" key={column.id} className={`${VALUE_CELL} break-words py-3 align-top`}>
                  <span className="block text-body-sm font-extrabold text-brand-ink sm:text-body dark:text-white">
                    {column.title}
                  </span>
                  {column.shortLines.map((line, index) => (
                    <span key={index} className="block text-caption font-semibold text-neutral-600 sm:hidden dark:text-neutral-400">
                      {line}
                    </span>
                  ))}
                  <span className="hidden font-bold text-brand-ink sm:block dark:text-white">{column.orgName}</span>
                  <span className="hidden text-caption font-semibold text-neutral-600 sm:block dark:text-neutral-400">
                    {column.subtitle}
                  </span>
                </th>
              ))}
            </tr>
          </thead>

          <tbody role="rowgroup" className="block divide-y divide-neutral-100 border-t border-neutral-200 sm:table-row-group dark:divide-neutral-800 dark:border-neutral-800">
            {visibleRows.map((row) => (
              <tr role="row" key={row.key} className={rowGrid}>
                <th
                  role="rowheader"
                  scope="row"
                  className="col-span-full px-3 pt-3 text-body-sm font-semibold text-neutral-900 sm:px-5 sm:py-3 sm:text-body dark:text-neutral-100"
                >
                  {row.label}
                </th>
                {columns.map((column, index) => {
                  const refData = column.reference;
                  const missingLabel = column.generalRule ? 'Varia por tribunal' : 'Não informado';

                  if (row.kind === 'money') {
                    const cell: ReferenceMoneyValue | undefined = refData ? refData[row.key as MoneyKey] : undefined;
                    const amount = cell?.amount ?? null;
                    const currency = cell?.currency ?? row.currency ?? 'BRL';
                    const refAmount = referenceCol ? referenceCol[row.key as MoneyKey].amount : null;
                    const difference = index > 0 ? describeMoneyDifference(amount, refAmount, currency) : undefined;
                    return (
                      <td
                        role="cell"
                        key={column.id}
                        className={`${VALUE_CELL} pb-3 pt-1 text-body-sm tabular-nums text-neutral-800 sm:text-body dark:text-neutral-200`}
                      >
                        {amount === null ? (
                          <span className="text-caption text-neutral-600 dark:text-neutral-400">{cell?.note ?? missingLabel}</span>
                        ) : (
                          <>
                            <span className="sm:font-mono">{formatMoney(amount, currency)}</span>
                            {cell?.note && (
                              <span className="block text-caption font-normal text-neutral-500 dark:text-neutral-400">
                                {cell.note}
                              </span>
                            )}
                            {difference && (
                              <span className="block text-caption font-normal text-neutral-500 dark:text-neutral-400">
                                {difference}
                              </span>
                            )}
                          </>
                        )}
                      </td>
                    );
                  }

                  const cell: ReferenceTextValue | undefined = refData ? refData[row.key as TextKey] : undefined;
                  const label = cell?.label ?? null;
                  return (
                    <td
                      role="cell"
                      key={column.id}
                      className={`${VALUE_CELL} pb-3 pt-1 text-body-sm text-neutral-800 sm:text-body dark:text-neutral-200`}
                    >
                      {label === null ? (
                        <span className="text-caption text-neutral-600 dark:text-neutral-400">{cell?.note ?? missingLabel}</span>
                      ) : (
                        <>
                          <span>{label}</span>
                          {cell?.note && (
                            <span className="block text-caption font-normal text-neutral-500 dark:text-neutral-400">
                              {cell.note}
                            </span>
                          )}
                        </>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
