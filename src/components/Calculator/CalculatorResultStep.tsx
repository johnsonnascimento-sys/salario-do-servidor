import React from 'react';
import { AlertCircle, ChevronDown } from 'lucide-react';
import { ResultsOverview } from './ResultsOverview';
import { ResultsSummary } from './ResultsSummary';
import type { RegimeNoticeData } from './RegimeNotice';
import type { LastChangeEffect } from './hooks/useLastChangeEffect';
import { IrEaContextSection } from './IrEaContextSection';
import { toReferenceMonthIndex } from './referenceDateUtils';
import { PayrollTablesCard } from './PayrollTablesCard';
import { commissionAuditRows } from '../../utils/commissionPresentation';
import type { CalculatorState, CourtConfig } from '../../types';
import type { PayslipResultRow } from '../../types/user';

interface CalculatorResultStepProps {
  hidden: boolean;
  calculationPending: { rubricaIds: string[]; message: string } | null;
  onlyEmptyRetroDrafts: boolean;
  pendingRubrics: CalculatorState['rubricasExtras'];
  pendingAction: React.ReactNode;
  effectiveState: CalculatorState;
  resultRows: PayslipResultRow[];
  dailiesResultRows: PayslipResultRow[];
  calculationReady: boolean;
  calculationStatus: string;
  calculationError: string | null;
  displayCalculationError: string | null;
  pensionConfigurationPending: boolean;
  resultMessage: string;
  isCeilingPending: boolean;
  courtConfig: CourtConfig;
  agencyName?: string;
  styles: any;
  update: (field: keyof CalculatorState, value: any) => void;
  onReviewCeiling: () => void;
  onExportPDF?: () => void;
  onExportExcel?: () => void;
  onSavePayslip?: () => void;
  canSaveOrExport?: boolean;
  savingPayslip?: boolean;
  regimeNotice?: RegimeNoticeData | null;
  lastChange?: LastChangeEffect | null;
}

export const CalculatorResultStep: React.FC<CalculatorResultStepProps> = ({
  hidden,
  calculationPending,
  onlyEmptyRetroDrafts,
  pendingRubrics,
  pendingAction,
  effectiveState,
  resultRows,
  dailiesResultRows,
  calculationReady,
  calculationStatus,
  calculationError,
  displayCalculationError,
  pensionConfigurationPending,
  resultMessage,
  isCeilingPending,
  courtConfig,
  agencyName,
  styles,
  update,
  onReviewCeiling,
  onExportPDF,
  onExportExcel,
  onSavePayslip,
  canSaveOrExport,
  savingPayslip,
  regimeNotice,
  lastChange,
}) => (
  <section
    id="resultado"
    tabIndex={-1}
    aria-label="Resultado da simulação"
    className="scroll-mt-28 space-y-5"
    hidden={hidden}
  >
    {calculationReady && !calculationPending && (
      <PayrollTablesCard
        tables={effectiveState.tablesUsed} className={styles.formSection}
        competence={`${effectiveState.anoRef}-${String(toReferenceMonthIndex(effectiveState.mesRef)).padStart(2, '0')}`}
      />
    )}

    {calculationPending ? (
      <div
        id="calculator-pension-pending"
        className="divide-y divide-warning-200 overflow-hidden rounded-2xl border border-warning-300 bg-white shadow-card dark:divide-warning-800/60 dark:border-warning-700/70 dark:bg-neutral-900"
      >
        <div
          role="status"
          className="flex items-center gap-3 bg-warning-50 px-5 py-4 text-warning-900 dark:bg-warning-900/25 dark:text-warning-200"
        >
          <AlertCircle size={20} className="shrink-0 text-warning-600 dark:text-warning-300" aria-hidden="true" />
          <h3 className="text-h5 font-bold">Apuração pendente</h3>
        </div>
        <div className="space-y-3 bg-white px-5 py-4 text-body text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 sm:px-6">
          <p>
            {onlyEmptyRetroDrafts
              ? 'Há uma competência anterior vazia no rascunho, sem verba retroativa vinculada.'
              : calculationPending.message.replace(
                  /^Apuração pendente\s*(\([^)]+\))?:\s*(.)/i,
                  (_, competence: string | undefined, first: string) =>
                    (competence ? `${competence.slice(1, -1)} · ` : '') + first.toLocaleUpperCase('pt-BR')
                )}
          </p>
          {pendingRubrics.length > 0 && (
            <ul
              aria-label="Rubricas a revisar"
              className="list-disc space-y-1 break-words pl-5 font-semibold text-neutral-900 dark:text-white"
            >
              {pendingRubrics.map((rubrica) => (
                <li key={rubrica.id}>{rubrica.descricao.trim() || 'Rubrica manual sem descrição'}</li>
              ))}
            </ul>
          )}
          <div className="text-secondary-700 dark:text-secondary-300">{pendingAction}</div>
          <p className="text-body-sm text-neutral-600 dark:text-neutral-400">
            Salvar e exportar ficam disponíveis após a revisão.
          </p>
        </div>
      </div>
    ) : (
      <ResultsOverview
        state={effectiveState}
        courtConfig={courtConfig}
        agencyName={agencyName}
        resultRows={resultRows}
        dailiesResultRows={dailiesResultRows}
        calculationReady={calculationReady}
        resultMessage={resultMessage}
        onExportPDF={onExportPDF}
        onExportExcel={onExportExcel}
        onSavePayslip={onSavePayslip}
        canSaveOrExport={canSaveOrExport}
        savingPayslip={savingPayslip}
        regimeNotice={regimeNotice}
        lastChange={lastChange}
      />
    )}

    {calculationReady ? (
      <ResultsSummary
        dailiesResultRows={dailiesResultRows}
        state={effectiveState}
        resultRows={resultRows}
        update={update}
        calculationError={calculationError}
        courtConfig={courtConfig}
        styles={styles}
      />
    ) : isCeilingPending ? (
      <div
        id="calculator-ceiling-pending"
        className="divide-y divide-warning-200 overflow-hidden rounded-2xl border border-warning-300 bg-white shadow-card dark:divide-warning-800/60 dark:border-warning-700/70 dark:bg-neutral-900"
      >
        <div
          role="status"
          className="flex items-center gap-3 bg-warning-50 px-5 py-4 text-warning-900 dark:bg-warning-900/25 dark:text-warning-200"
        >
          <AlertCircle size={20} className="shrink-0 text-warning-600 dark:text-warning-300" aria-hidden="true" />
          <h3 className="text-h5 font-bold">Apuração pendente no abate-teto</h3>
        </div>
        <div className="space-y-3 bg-white px-5 py-4 text-body text-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 sm:px-6">
          <p>{displayCalculationError}</p>
          <p className="text-body-sm text-neutral-600 dark:text-neutral-400">
            Abra o card de abate-teto em Descontos para revisar a apuração.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onReviewCeiling}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-secondary-600 px-4 py-2.5 text-body-xs font-semibold text-white shadow-sm transition-colors hover:bg-secondary-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-500"
            >
              Revisar abate-teto
            </button>
          </div>
        </div>
      </div>
    ) : (
      !calculationPending && (
        <p
          role={calculationStatus === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className="rounded-2xl border border-neutral-200 bg-white px-5 py-5 text-body text-neutral-700 shadow-card dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-200"
        >
          {(pensionConfigurationPending
            ? 'Aguardando a atualização da Funpresp para concluir o contracheque.'
            : displayCalculationError) ||
            (calculationStatus === 'selection_required' ? resultMessage : 'Calculando os valores do contracheque...')}
        </p>
      )
    )}

    {calculationReady && effectiveState.commissionMemory && (
      <details className="group overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-card dark:border-neutral-800 dark:bg-neutral-900">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 bg-transparent px-5 py-4 text-body font-semibold text-neutral-900 transition-colors hover:bg-neutral-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary-500 dark:bg-transparent dark:text-white dark:hover:bg-neutral-800/60 select-none">
          <span>{`Memória do vínculo, ${effectiveState.commissionMemory.functionCode.toUpperCase().startsWith('CC') || effectiveState.commissionMemory.functionCode.toUpperCase() === 'CNE' ? 'CC/FC' : 'CJ/FC'} e tributos`}</span>
          <ChevronDown
            size={18}
            aria-hidden="true"
            className="shrink-0 text-neutral-500 transition-transform duration-200 group-open:rotate-180 dark:text-neutral-400"
          />
        </summary>
        <dl className="divide-y divide-neutral-100 border-t border-neutral-200 px-5 py-2 text-body-xs dark:divide-neutral-800 dark:border-neutral-800">
          {commissionAuditRows(effectiveState, courtConfig).map(([label, value], index) => (
            <div key={`${label}-${index}`} className="flex flex-wrap items-baseline justify-between gap-2 py-2.5">
              <dt className="text-neutral-600 dark:text-neutral-400">{label}</dt>
              <dd className="break-all text-right font-mono font-medium tabular-nums text-neutral-900 dark:text-neutral-100">
                {value.startsWith('https://') ? (
                  <a
                    href={value}
                    className="font-sans font-semibold text-secondary-600 underline hover:text-secondary-700 dark:text-secondary-400 dark:hover:text-secondary-300"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Consultar fonte
                  </a>
                ) : (
                  value
                )}
              </dd>
            </div>
          ))}
        </dl>
      </details>
    )}

    {!calculationReady && calculationError?.includes('IR-EA') && (
      <div id="apuracao-ir-ea" className="scroll-mt-20">
        <IrEaContextSection
          value={effectiveState.irEaContext}
          onChange={(context) => update('irEaContext', context)}
          styles={styles}
          error={calculationError}
          mesFolha={
            toReferenceMonthIndex(effectiveState.mesRef)
              ? `${effectiveState.anoRef}-${String(toReferenceMonthIndex(effectiveState.mesRef)).padStart(2, '0')}`
              : undefined
          }
          dependentes={Number(effectiveState.dependentes) || 0}
          deducaoDependente={courtConfig?.values?.deducao_dep}
        />
      </div>
    )}
  </section>
);
