import React from 'react';
import { Calendar, ChevronDown, Receipt } from 'lucide-react';
import { IrEaContextSection } from './IrEaContextSection';
import { toReferenceMonthIndex } from './referenceDateUtils';
import { occupationalPayAuditRows } from '../../utils/occupationalPayPresentation';
import { CalculatorState, CourtConfig } from '../../types';
import { formatCurrency } from '../../utils/calculations';
import { PayslipDisplayRow } from '../../utils/payslipRows';
import {
  MILITARY_INCOME_TAX_LABEL,
  MILITARY_THIRTEENTH_MEDICAL_LABEL,
  MILITARY_THIRTEENTH_PENSION_LABEL,
  MILITARY_VACATION_MEDICAL_LABEL,
  MILITARY_THIRTEENTH_TAX_LABEL,
  MILITARY_VACATION_TAX_LABEL,
  militaryExtraPays,
} from '../../utils/militaryPayslip';
import { PensionRegimeText } from '../PensionRegimeText';
import { getPayrollPresentation } from '../../utils/payrollPresentation';
import type { PayslipResultRow } from '../../types/user';
import { stateCivilRowMemory } from './StateCivilMemorySection';
import {
  IncomeTaxCalculationMemoryBlock,
  IrEaCalculationMemoryBlock,
  MilitaryContributionMemoryBlock,
  RppsCalculationMemoryBlock,
} from './taxBreakdownContent';

interface ResultsSummaryProps {
  state: CalculatorState;
  resultRows: PayslipResultRow[];
  dailiesResultRows?: PayslipResultRow[];
  update?: (key: keyof CalculatorState, value: any) => void;
  calculationError?: string | null;
  courtConfig?: CourtConfig;
  styles?: any;
}

interface SummaryTotal {
  label: string;
  value: number;
  tone?: 'default' | 'error' | 'success';
  emphasized?: boolean;
}

interface SummarySectionProps {
  title: string;
  rows: PayslipDisplayRow[];
  totals: SummaryTotal[];
  renderExtraDetails?: (row: PayslipDisplayRow) => React.ReactNode;
}

const renderRowTaxMemory = (row: PayslipDisplayRow, state: CalculatorState): React.ReactNode => {
  if (row.type !== 'D') return null;
  if (state.stateCivilMemory) return stateCivilRowMemory(row.label, state);
  if (row.label === 'CONTRIBUIÇÃO RPPS (PSS)' && state.pensionMemory?.mensal) {
    return (
      <RppsCalculationMemoryBlock
        memory={state.pensionMemory.mensal}
        totalLabel="Contribuição ao RPPS (mensal)"
        showBaseAndRate
      />
    );
  }
  if (
    row.label === 'CONTRIBUIÇÃO RPPS-GN(13º) ATIVO EC' &&
    state.pensionMemory?.thirteenth &&
    state.pensionMemory.thirteenth.baseRpps > 0
  ) {
    return (
      <RppsCalculationMemoryBlock
        memory={state.pensionMemory.thirteenth}
        totalLabel="Contribuição ao RPPS (13º salário)"
        showBaseAndRate
      />
    );
  }
  if (state.military && state.militaryMemory) {
    const { pension, medicalAssistance } = state.militaryMemory;
    const { thirteenth, vacation } = militaryExtraPays(state.militaryMemory);
    const thirteenthPension = thirteenth?.pension;
    if (row.label === pension.label) {
      return <MilitaryContributionMemoryBlock {...pension} totalLabel={pension.label} />;
    }
    if (row.label === medicalAssistance.label) {
      return <MilitaryContributionMemoryBlock {...medicalAssistance} totalLabel={medicalAssistance.label} />;
    }
    if (row.label === MILITARY_THIRTEENTH_PENSION_LABEL && thirteenthPension) {
      return <MilitaryContributionMemoryBlock {...thirteenthPension} totalContribution={thirteenthPension.totalAmount} totalLabel={MILITARY_THIRTEENTH_PENSION_LABEL} />;
    }
    if (row.label === MILITARY_THIRTEENTH_MEDICAL_LABEL && thirteenth?.medical) {
      return <MilitaryContributionMemoryBlock {...thirteenth.medical} totalContribution={thirteenth.medical.totalAmount} totalLabel={row.label} />;
    }
    if (row.label === MILITARY_VACATION_MEDICAL_LABEL && vacation?.medical) {
      return <MilitaryContributionMemoryBlock {...vacation.medical} totalLabel={row.label} />;
    }
    if (row.label === MILITARY_THIRTEENTH_TAX_LABEL && state.incomeTaxMemory?.thirteenth) {
      return <IncomeTaxCalculationMemoryBlock memory={state.incomeTaxMemory.thirteenth} pensionLabel={pension.label} totalLabel="Imposto retido (13º salário)" showHeaderSummary />;
    }
    if (row.label === MILITARY_VACATION_TAX_LABEL && state.incomeTaxMemory?.vacation) {
      return <IncomeTaxCalculationMemoryBlock memory={state.incomeTaxMemory.vacation} totalLabel="Imposto retido (férias)" showHeaderSummary />;
    }
  }
  const monthlyTaxLabel = state.military ? MILITARY_INCOME_TAX_LABEL : 'IMPOSTO DE RENDA-EC (EXERCÍCIO CORRENTE)';
  if (row.label === monthlyTaxLabel && state.incomeTaxMemory?.mensal) {
    return (
      <IncomeTaxCalculationMemoryBlock
        memory={state.incomeTaxMemory.mensal}
        pensionLabel={state.militaryMemory?.pension.label}
        totalLabel="Imposto retido (mensal)"
        showHeaderSummary
      />
    );
  }
  if (row.label === 'IMPOSTO DE RENDA-EA (EXERCÍCIO ANTERIOR)' && state.irEaMemory?.status === 'ready') {
    return <IrEaCalculationMemoryBlock memory={state.irEaMemory} />;
  }
  if (row.label === 'IMPOSTO DE RENDA-GN(13º) EC' && state.incomeTaxMemory?.thirteenth) {
    return (
      <IncomeTaxCalculationMemoryBlock
        memory={state.incomeTaxMemory.thirteenth}
        totalLabel="Imposto retido (13º salário)"
        showHeaderSummary
      />
    );
  }
  if (row.label === 'IMPOSTO DE RENDA (FÉRIAS)' && state.incomeTaxMemory?.vacation) {
    return (
      <IncomeTaxCalculationMemoryBlock
        memory={state.incomeTaxMemory.vacation}
        totalLabel="Imposto retido (férias)"
        showHeaderSummary
      />
    );
  }
  return null;
};

const totalToneClasses: Record<NonNullable<SummaryTotal['tone']>, string> = {
  default: 'text-neutral-900 dark:text-white',
  error: 'text-error-700 dark:text-error-400',
  success: 'text-success-700 dark:text-success-400',
};

const valueToneClass = (type: 'C' | 'D') =>
  type === 'C' ? 'text-success-700 dark:text-success-400' : 'text-error-700 dark:text-error-400';

const groupStripClass = (type: 'C' | 'D') =>
  type === 'C'
    ? 'bg-success-50/80 text-success-700 dark:bg-success-900/20 dark:text-success-400'
    : 'bg-error-50/80 text-error-700 dark:bg-error-900/20 dark:text-error-400';

const splitRowsByType = (rows: PayslipDisplayRow[]) => ({
  credits: rows.filter((row) => row.type === 'C'),
  debits: rows.filter((row) => row.type === 'D'),
});

const RowDetailsItems: React.FC<{ details: NonNullable<PayslipDisplayRow['details']> }> = ({ details }) => (
  <>
    {details.map((detail, index) => (
      <div key={`${detail.label}-${index}`} className="flex flex-wrap items-start justify-between gap-2">
        <span className="text-body-xs text-neutral-600 dark:text-neutral-300">{detail.label}</span>
        <span className="whitespace-nowrap font-mono text-body-xs font-semibold tabular-nums text-neutral-800 dark:text-neutral-100">
          {formatCurrency(detail.value)}
        </span>
      </div>
    ))}
  </>
);

const MobileRowGroup: React.FC<{
  rows: PayslipDisplayRow[];
  groupLabel: string;
  type: 'C' | 'D';
  renderExtraDetails?: (row: PayslipDisplayRow) => React.ReactNode;
}> = ({
  rows,
  groupLabel,
  type,
  renderExtraDetails,
}) => {
  if (rows.length === 0) return null;
  return (
    <>
      <div className={`px-4 py-2 ${groupStripClass(type)}`}>
        <p className="text-overline">
          {groupLabel} ({rows.length})
        </p>
      </div>
      {rows.map((row, idx) => {
        const extraDetails = renderExtraDetails?.(row);
        const hasRubricDetails = Boolean(row.details && row.details.length > 0);
        const hasAnyDetails = hasRubricDetails || Boolean(extraDetails);
        return (
        <div key={`${row.type}-${row.label}-${idx}`} className="px-4 py-3">
          {hasAnyDetails ? (
            <details className="group">
              <summary className="cursor-pointer list-none">
                <div className="flex items-start justify-between gap-3">
                  <p className="break-words text-body-xs font-semibold leading-snug text-neutral-800 dark:text-neutral-100">
                    {row.label}
                  </p>
                  <p className={`whitespace-nowrap font-mono text-body-xs font-bold tabular-nums ${valueToneClass(row.type)}`}>
                    {formatCurrency(row.value)}
                  </p>
                </div>
                <span className="mt-1.5 inline-flex items-center gap-1 text-body-xs font-semibold text-secondary-700 dark:text-secondary-400">
                  Ver detalhamento
                  <ChevronDown size={14} aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180" />
                </span>
              </summary>
              <div className="mt-2.5 space-y-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 dark:border-neutral-700 dark:bg-neutral-800">
                {hasRubricDetails && <RowDetailsItems details={row.details!} />}
                {extraDetails && (
                  <div className={hasRubricDetails ? 'space-y-2 border-t border-neutral-200 pt-2.5 dark:border-neutral-700' : 'space-y-2'}>
                    <p className="text-overline text-neutral-500 dark:text-neutral-400">Memória de cálculo</p>
                    {extraDetails}
                  </div>
                )}
              </div>
            </details>
          ) : (
            <div className="flex items-start justify-between gap-3">
              <p className="break-words text-body-xs font-medium leading-snug text-neutral-800 dark:text-neutral-100">
                {row.label}
              </p>
              <p className={`whitespace-nowrap font-mono text-body-xs font-bold tabular-nums ${valueToneClass(row.type)}`}>
                {formatCurrency(row.value)}
              </p>
            </div>
          )}
        </div>
        );
      })}
    </>
  );
};

const MobileSummarySection: React.FC<SummarySectionProps> = ({ title, rows, totals, renderExtraDetails }) => {
  const { credits, debits } = splitRowsByType(rows);
  return (
    <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-neutral-50 px-4 py-3 dark:border-neutral-700 dark:bg-neutral-800/80">
        <p className="text-overline text-neutral-600 dark:text-neutral-300">{title}</p>
        <span className="font-mono text-body-xs tabular-nums text-neutral-500 dark:text-neutral-400">
          {credits.length} C · {debits.length} D
        </span>
      </div>
      <div className="divide-y divide-neutral-100 dark:divide-neutral-800">
        <MobileRowGroup rows={credits} groupLabel="Créditos" type="C" />
        <MobileRowGroup rows={debits} groupLabel="Débitos" type="D" renderExtraDetails={renderExtraDetails} />
        {totals.map((total, idx) => (
          <div
            key={`${total.label}-${idx}`}
            className={`flex flex-wrap items-baseline justify-between gap-2 px-4 py-3.5 ${
              total.emphasized ? 'bg-neutral-100 dark:bg-neutral-800' : 'bg-neutral-50/70 dark:bg-neutral-900/70'
            }`}
          >
            <p className={`break-words text-body-xs font-bold uppercase tracking-wide ${totalToneClasses[total.tone || 'default']}`}>
              {total.label}
            </p>
            <p className={`whitespace-nowrap font-mono text-body font-bold tabular-nums ${totalToneClasses[total.tone || 'default']}`}>
              {formatCurrency(total.value)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
};

const DesktopRowGroup: React.FC<{
  rows: PayslipDisplayRow[];
  groupLabel: string;
  type: 'C' | 'D';
  renderExtraDetails?: (row: PayslipDisplayRow) => React.ReactNode;
}> = ({
  rows,
  groupLabel,
  type,
  renderExtraDetails,
}) => {
  if (rows.length === 0) return null;
  return (
    <>
      <tr className={groupStripClass(type)}>
        <th scope="colgroup" colSpan={2} className="px-5 py-2 text-left text-overline">
          {groupLabel} ({rows.length})
        </th>
      </tr>
      {rows.map((row, idx) => {
        const extraDetails = renderExtraDetails?.(row);
        const hasRubricDetails = Boolean(row.details && row.details.length > 0);
        const hasAnyDetails = hasRubricDetails || Boolean(extraDetails);
        return (
        <tr key={`${row.type}-${row.label}-${idx}`} className="bg-transparent transition-colors hover:bg-neutral-50/80 dark:bg-transparent dark:hover:bg-neutral-800/40">
          <td className="break-words px-5 py-3 text-body-xs font-medium text-neutral-800 dark:text-neutral-100">
            <div>{row.label}</div>
            {hasAnyDetails && (
              <details className="group mt-2 rounded-lg border border-neutral-200 bg-neutral-50 p-3 text-neutral-600 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300">
                <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-body-xs font-semibold text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white select-none">
                  Ver detalhamento
                  <ChevronDown size={14} aria-hidden="true" className="transition-transform duration-200 group-open:rotate-180" />
                </summary>
                <div className="mt-2.5 space-y-2 border-t border-neutral-200 pt-2.5 dark:border-neutral-700">
                  {hasRubricDetails && <RowDetailsItems details={row.details!} />}
                  {extraDetails && (
                    <div className={hasRubricDetails ? 'space-y-2 border-t border-neutral-200 pt-2.5 dark:border-neutral-700' : 'space-y-2'}>
                      <p className="text-overline text-neutral-500 dark:text-neutral-400">Memória de cálculo</p>
                      {extraDetails}
                    </div>
                  )}
                </div>
              </details>
            )}
          </td>
          <td className={`whitespace-nowrap px-5 py-3 text-right align-top font-mono text-body-xs font-bold tabular-nums ${valueToneClass(row.type)}`}>
            {formatCurrency(row.value)}
          </td>
        </tr>
        );
      })}
    </>
  );
};

const DesktopSummarySection: React.FC<SummarySectionProps> = ({ title, rows, totals, renderExtraDetails }) => {
  const { credits, debits } = splitRowsByType(rows);
  return (
    <section className="overflow-hidden rounded-xl border border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200 bg-neutral-50 px-5 py-3 dark:border-neutral-700 dark:bg-neutral-800/80">
        <p className="text-overline text-neutral-600 dark:text-neutral-300">{title}</p>
        <div className="flex items-center gap-2 text-body-xs font-semibold">
          <span className="rounded-md bg-success-50 px-2 py-0.5 font-mono tabular-nums text-success-700 dark:bg-success-900/25 dark:text-success-400">
            {credits.length} {credits.length === 1 ? 'crédito' : 'créditos'}
          </span>
          <span className="rounded-md bg-error-50 px-2 py-0.5 font-mono tabular-nums text-error-700 dark:bg-error-900/25 dark:text-error-400">
            {debits.length} {debits.length === 1 ? 'débito' : 'débitos'}
          </span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full table-auto border-collapse text-left">
          <thead className="border-b border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900">
            <tr>
              <th scope="col" className="px-5 py-3 text-left text-overline text-neutral-500 dark:text-neutral-400">
                Rubrica
              </th>
              <th scope="col" className="px-5 py-3 text-right text-overline text-neutral-500 dark:text-neutral-400">
                Valor
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            <DesktopRowGroup rows={credits} groupLabel="Créditos" type="C" />
            <DesktopRowGroup rows={debits} groupLabel="Débitos" type="D" renderExtraDetails={renderExtraDetails} />
          </tbody>
          <tfoot className="divide-y divide-neutral-200 border-t border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
            {totals.map((total, idx) => (
              <tr
                key={`${total.label}-${idx}`}
                className={total.emphasized ? 'bg-neutral-100 dark:bg-neutral-800' : 'bg-neutral-50/70 dark:bg-neutral-900/70'}
              >
                <th
                  scope="row"
                  className={`px-5 py-3.5 text-left text-body-xs font-bold uppercase tracking-wide ${totalToneClasses[total.tone || 'default']}`}
                >
                  {total.label}
                </th>
                <td
                  className={`whitespace-nowrap px-5 py-3.5 text-right font-mono text-body font-bold tabular-nums ${totalToneClasses[total.tone || 'default']}`}
                >
                  {formatCurrency(total.value)}
                </td>
              </tr>
            ))}
          </tfoot>
        </table>
      </div>
    </section>
  );
};

export const ResultsSummary: React.FC<ResultsSummaryProps> = ({
  state,
  resultRows,
  dailiesResultRows,
  update,
  calculationError,
  courtConfig,
  styles,
}) => {
  const {
    payrollRows,
    dailiesRows,
    payrollCredits,
    payrollDebits,
    payrollNet,
    dailiesCredits,
    dailiesDebits,
    dailiesNet,
  } = getPayrollPresentation(state, resultRows, dailiesResultRows);

  // Nas folhas estaduais não há diárias em pagamento separado.
  const payrollTitle = state.military || state.stateCivilMemory ? 'Contracheque' : 'Contracheque (sem diárias)';
  const payrollTotals: SummaryTotal[] = [
    { label: 'Total Créditos (Contracheque)', value: payrollCredits, tone: 'success' },
    { label: 'Total Débitos (Contracheque)', value: payrollDebits, tone: 'error' },
    { label: 'Total Líquido (Contracheque)', value: payrollNet, emphasized: true },
  ];

  const dailiesTotals: SummaryTotal[] = [
    { label: 'Total Diárias Bruto', value: dailiesCredits, tone: 'success' },
    { label: 'Total Débitos (Diárias)', value: dailiesDebits, tone: 'error' },
    { label: 'Diárias Líquidas', value: dailiesNet, tone: 'success', emphasized: true },
  ];

  const occupationalMemories = Array.isArray(state.occupationalPayMemories)
    ? state.occupationalPayMemories
    : state.occupationalPayMemory
      ? [state.occupationalPayMemory]
      : [];
  const readyOccupationalMemories = occupationalMemories.filter((m) => m.status === 'ready');

  return (
    <div
      id="detalhamento"
      tabIndex={-1}
      className="scroll-mt-24 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-card dark:border-neutral-800 dark:bg-neutral-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-brand-ink px-5 py-4 text-white dark:bg-neutral-950 sm:px-6">
        <h3 className="flex items-center gap-2.5 text-h5 font-bold text-white">
          <Receipt size={18} aria-hidden="true" className="shrink-0 text-brand-sky" />
          Detalhamento
        </h3>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-neutral-900/70 px-3 py-1 font-mono text-body-xs font-medium tabular-nums text-neutral-100 dark:bg-neutral-800">
          <Calendar size={13} aria-hidden="true" className="shrink-0 text-brand-teal" />
          Ref: {state.mesRef}/{state.anoRef}
        </span>
        <PensionRegimeText source={state} className="w-full text-body-xs text-neutral-200" />
      </div>

      <div className="space-y-6 p-4 sm:p-6">
        <div className="sm:hidden">
          <MobileSummarySection
            title={payrollTitle}
            rows={payrollRows}
            totals={payrollTotals}
            renderExtraDetails={(row) => renderRowTaxMemory(row, state)}
          />
        </div>
        <div className="hidden sm:block">
          <DesktopSummarySection
            title={payrollTitle}
            rows={payrollRows}
            totals={payrollTotals}
            renderExtraDetails={(row) => renderRowTaxMemory(row, state)}
          />
        </div>

        {dailiesRows.length > 0 && (
          <>
            <div className="sm:hidden">
              <MobileSummarySection title="Diárias (pagamento separado)" rows={dailiesRows} totals={dailiesTotals} />
            </div>
            <div className="hidden sm:block">
              <DesktopSummarySection title="Diárias (pagamento separado)" rows={dailiesRows} totals={dailiesTotals} />
            </div>
          </>
        )}

        {readyOccupationalMemories.length > 0 && (
          <div className="space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-800">
            {readyOccupationalMemories.map((memory, memoryIndex, memories) => (
              <details
                key={memory.entryId ?? memoryIndex}
                className="group overflow-hidden rounded-xl border border-neutral-200 bg-neutral-50/70 dark:border-neutral-700 dark:bg-neutral-800/50"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-transparent px-4 py-3 text-body-xs font-semibold text-neutral-800 transition-colors hover:bg-neutral-100/70 dark:bg-transparent dark:text-neutral-100 dark:hover:bg-neutral-800 select-none">
                  <span>
                    Memória de {memory.label.toLowerCase()}
                    {memories.length > 1 ? ` · instância ${memoryIndex + 1}` : ''}
                  </span>
                  <ChevronDown
                    size={16}
                    aria-hidden="true"
                    className="shrink-0 text-neutral-500 transition-transform duration-200 group-open:rotate-180 dark:text-neutral-400"
                  />
                </summary>
                <dl className="divide-y divide-neutral-200/70 border-t border-neutral-200 px-4 py-2 text-body-xs dark:divide-neutral-700/60 dark:border-neutral-700">
                  {occupationalPayAuditRows(memory).map(([label, value], index) => (
                    <div key={index} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                      <dt className="text-neutral-600 dark:text-neutral-400">{label}</dt>
                      <dd className="break-words text-right font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </details>
            ))}
          </div>
        )}

        {state.irEaMemory && update && (
          <div className="border-t border-neutral-200 pt-6 dark:border-neutral-800">
            <IrEaContextSection
              value={state.irEaContext}
              onChange={(context) => update('irEaContext', context)}
              styles={styles || {}}
              error={calculationError}
              mesFolha={
                toReferenceMonthIndex(state.mesRef)
                  ? `${state.anoRef}-${String(toReferenceMonthIndex(state.mesRef)).padStart(2, '0')}`
                  : undefined
              }
              dependentes={Number(state.dependentes) || 0}
              deducaoDependente={courtConfig?.values?.deducao_dep}
            />
          </div>
        )}
      </div>
    </div>
  );
};
