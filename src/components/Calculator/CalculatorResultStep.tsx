import React from 'react';
import { AlertCircle } from 'lucide-react';
import { AbateTetoDetails } from './AbateTetoDetails';
import { ResultsOverview } from './ResultsOverview';
import { ResultsSummary } from './ResultsSummary';
import { IrEaContextSection } from './IrEaContextSection';
import { toReferenceMonthIndex } from './referenceDateUtils';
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
  styles: any;
  update: (field: keyof CalculatorState, value: any) => void;
  onReviewCeiling: () => void;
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
  styles,
  update,
  onReviewCeiling,
}) => (
  <section id="resultado" tabIndex={-1} aria-label="Resultado da simulação" className="scroll-mt-28 space-y-5" hidden={hidden}>
    {calculationPending ? (
      <div id="calculator-pension-pending" className="divide-y divide-warning-200 overflow-hidden rounded-xl border border-warning-300 dark:divide-warning-800 dark:border-warning-800">
        <div role="status" className="flex items-center gap-3 bg-warning-50 px-4 py-4 text-warning-800 dark:bg-warning-900/30 dark:text-warning-200">
          <AlertCircle size={22} className="shrink-0" aria-hidden="true" />
          <h3 className="text-h5 font-bold">Apuração pendente</h3>
        </div>
        <div className="space-y-3 bg-white px-4 py-4 text-body dark:bg-neutral-800 sm:px-6">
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
            <ul aria-label="Rubricas a revisar" className="list-disc space-y-1 break-words pl-5 font-semibold">
              {pendingRubrics.map((rubrica) => (
                <li key={rubrica.id}>{rubrica.descricao.trim() || 'Rubrica manual sem descrição'}</li>
              ))}
            </ul>
          )}
          <div className="text-secondary-800 dark:text-secondary-300">{pendingAction}</div>
          <p className="text-body-sm text-neutral-600 dark:text-neutral-300">Salvar e exportar ficam disponíveis após a revisão.</p>
        </div>
      </div>
    ) : (
      <ResultsOverview
        state={effectiveState}
        resultRows={resultRows}
        dailiesResultRows={dailiesResultRows}
        calculationReady={calculationReady}
        resultMessage={resultMessage}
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
      <div id="calculator-ceiling-pending" className="divide-y divide-warning-200 overflow-hidden rounded-xl border border-warning-300 dark:divide-warning-800 dark:border-warning-800">
        <div role="status" className="flex items-center gap-3 bg-warning-50 px-4 py-4 text-warning-800 dark:bg-warning-900/30 dark:text-warning-200">
          <AlertCircle size={22} className="shrink-0" aria-hidden="true" />
          <h3 className="text-h5 font-bold">Apuração pendente no abate-teto</h3>
        </div>
        <div className="space-y-3 bg-white px-4 py-4 text-body dark:bg-neutral-800 sm:px-6">
          <p>{displayCalculationError}</p>
          <p className="text-body-sm text-neutral-600 dark:text-neutral-300">
            Abra o card de abate-teto em Descontos para revisar a apuração.
          </p>
          <div>
            <button
              type="button"
              onClick={onReviewCeiling}
              className="min-h-11 rounded-lg bg-secondary-800 px-4 font-semibold text-white hover:bg-secondary-900"
            >
              Revisar abate-teto
            </button>
          </div>
        </div>
      </div>
    ) : !calculationPending && (
      <p
        role={calculationStatus === 'error' ? 'alert' : 'status'}
        aria-live="polite"
        className="p-6 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200"
      >
        {(pensionConfigurationPending
          ? 'Aguardando a atualização da Funpresp para concluir o holerite.'
          : displayCalculationError) ||
          (calculationStatus === 'selection_required' ? resultMessage : 'Calculando os valores do holerite...')}
      </p>
    )}

    {calculationReady && <AbateTetoDetails memory={effectiveState.abateTetoMemory} />}

    {calculationReady && effectiveState.commissionMemory && (
      <details className="mt-4 rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-700 dark:bg-neutral-800">
        <summary className="cursor-pointer font-semibold">Memória do vínculo, CJ/FC e tributos</summary>
        <dl className="mt-3 divide-y divide-neutral-200 text-body-sm dark:divide-neutral-700">
          {commissionAuditRows(effectiveState).map(([label, value], index) => (
            <div key={`${label}-${index}`} className="flex flex-wrap justify-between gap-2 py-2">
              <dt>{label}</dt>
              <dd className="break-all text-right">
                {value.startsWith('https://') ? (
                  <a href={value} className="underline" target="_blank" rel="noreferrer">Consultar fonte</a>
                ) : value}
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
          deducaoDependente={courtConfig?.values?.deducao_dep || 189.59}
        />
      </div>
    )}
  </section>
);
