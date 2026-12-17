import React from 'react';
import type { CalculatorState, CourtConfig } from '../../../types';
import type { HealthPlanAgeBandId, HealthPlanInput } from '../../../types/healthPlan';
import {
  calculateHealthPlan,
  resolveHealthPlanMonthlyCap,
  resolveHealthPlanRule,
  sumHealthPlanBandCount,
} from '../../../services/agency/engine/modules/healthPlanCalculations';
import { mapStateToAgencyParams } from '../../../services/agency/adapters/stateToParams';
import { hydrateHealthPlanInput } from '../../../utils/healthAndHousingState';
import { formatCurrency } from '../../../utils/calculations';

interface Props {
  state: CalculatorState;
  update: (field: keyof CalculatorState, value: any) => void;
  styles: any;
  courtConfig: CourtConfig;
  competenciaReferencia: string;
}

const stepBtnClass =
  'h-11 w-11 shrink-0 rounded-lg border border-neutral-300 font-semibold focus-visible:outline focus-visible:outline-2 disabled:opacity-40 dark:border-neutral-700';

export const HealthPlanCard: React.FC<Props> = ({
  state,
  update,
  styles,
  courtConfig,
  competenciaReferencia,
}) => {
  const fieldId = React.useId();
  const [month, year] = competenciaReferencia.split('/');
  const competence = year && month ? `${year}-${month}` : '';
  const input = hydrateHealthPlanInput(state.planoSaudeInput);
  const agencyParams = mapStateToAgencyParams(state, courtConfig.orgSlug || '', courtConfig);
  const rule = resolveHealthPlanRule(courtConfig.healthPlan, competence);
  const capResolution = rule ? resolveHealthPlanMonthlyCap(rule, courtConfig, state.periodo, agencyParams) : undefined;

  const memory =
    state.healthPlanMemory && state.healthPlanMemory.competence === competence
      ? state.healthPlanMemory
      : calculateHealthPlan({
          ...agencyParams,
          competencia: competence,
          planoSaudeAtivo: true,
          planoSaudeInput: input,
        });

  const patchInput = (patch: Partial<HealthPlanInput>) => {
    update('planoSaudeInput', { ...input, ...patch });
  };

  const adjustBandCount = (
    role: 'dependentesPorFaixa' | 'especiaisPorFaixa',
    bandId: HealthPlanAgeBandId,
    delta: number,
  ) => {
    const currentMap = input[role];
    const currentQty = currentMap[bandId] ?? 0;
    const nextQty = Math.max(0, currentQty + delta);
    const nextMap = { ...currentMap };
    if (nextQty === 0) {
      delete nextMap[bandId];
    } else {
      nextMap[bandId] = nextQty;
    }
    patchInput({ [role]: nextMap });
  };

  const totalDependents = sumHealthPlanBandCount(input.dependentesPorFaixa);
  const totalSpecial = sumHealthPlanBandCount(input.especiaisPorFaixa);

  return (
    <div className="space-y-4">
      {rule && (
        <>
          <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 dark:border-neutral-800 dark:bg-neutral-900/50">
            <label className={styles.checkboxLabel}>
              <input
                type="checkbox"
                className={styles.checkbox}
                checked={input.incluirTitular}
                onChange={(event) => patchInput({ incluirTitular: event.target.checked })}
              />
              <span>
                Incluir titular (mensalidade + Fundo Garantidor de {formatCurrency(rule.guarantorFundMonthly)})
              </span>
            </label>

            {input.incluirTitular && (
              <div className="w-full max-w-sm">
                <label htmlFor={`${fieldId}-faixa-titular`} className={styles.label}>
                  Faixa etária do titular
                </label>
                <select
                  id={`${fieldId}-faixa-titular`}
                  className={styles.input}
                  value={input.faixaTitular}
                  onChange={(event) => patchInput({ faixaTitular: event.target.value as HealthPlanAgeBandId })}
                >
                  {rule.ageBands.map((band) => (
                    <option key={band.id} value={band.id}>
                      {band.label} anos — {formatCurrency(band.holderAndDependent)}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-body-xs font-semibold text-brand-ink dark:text-white">
                Dependentes e beneficiários especiais por faixa etária
              </p>
              <span className="text-body-xs text-neutral-600 dark:text-neutral-300">
                {totalDependents} dep. · {totalSpecial} esp.
              </span>
            </div>

            <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900/60">
              {rule.ageBands.map((band) => {
                const depQty = input.dependentesPorFaixa[band.id] ?? 0;
                const specQty = input.especiaisPorFaixa[band.id] ?? 0;
                return (
                  <div key={band.id} className="grid grid-cols-1 gap-3 p-3 sm:grid-cols-[minmax(90px,1fr)_auto_auto] sm:items-center">
                    <div className="text-body-xs font-semibold text-brand-ink dark:text-white">
                      {band.label} anos
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:justify-start">
                      <span className="text-body-xs text-neutral-600 dark:text-neutral-300">
                        Dep. ({formatCurrency(band.holderAndDependent)})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Remover dependente ${band.label}`}
                          className={stepBtnClass}
                          disabled={depQty <= 0}
                          onClick={() => adjustBandCount('dependentesPorFaixa', band.id, -1)}
                        >
                          −
                        </button>
                        <span className="w-7 text-center font-mono text-body-xs font-semibold" aria-label={`Quantidade dependentes ${band.label}`}>
                          {depQty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Adicionar dependente ${band.label}`}
                          className={stepBtnClass}
                          onClick={() => adjustBandCount('dependentesPorFaixa', band.id, 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 sm:justify-start">
                      <span className="text-body-xs text-neutral-600 dark:text-neutral-300">
                        Esp. ({formatCurrency(band.specialBeneficiary)})
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Remover beneficiário especial ${band.label}`}
                          className={stepBtnClass}
                          disabled={specQty <= 0}
                          onClick={() => adjustBandCount('especiaisPorFaixa', band.id, -1)}
                        >
                          −
                        </button>
                        <span className="w-7 text-center font-mono text-body-xs font-semibold" aria-label={`Quantidade especiais ${band.label}`}>
                          {specQty}
                        </span>
                        <button
                          type="button"
                          aria-label={`Adicionar beneficiário especial ${band.label}`}
                          className={stepBtnClass}
                          onClick={() => adjustBandCount('especiaisPorFaixa', band.id, 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${fieldId}-copart`} className={styles.label}>
                Coparticipação no mês (R$)
              </label>
              <input
                id={`${fieldId}-copart`}
                type="number"
                min={0}
                step="0.01"
                inputMode="decimal"
                className={styles.input}
                value={input.coparticipacaoMensal || ''}
                placeholder="0,00"
                onChange={(event) => {
                  const val = event.target.value === '' ? 0 : Math.max(0, Number(event.target.value));
                  patchInput({ coparticipacaoMensal: Number.isFinite(val) ? val : 0 });
                }}
              />
              <p className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-400">
                Limite bimestral (05/2026+): {formatCurrency(rule.coparticipationBimonthlyLimitGeneral)} (geral) e{' '}
                {formatCurrency(rule.coparticipationBimonthlyLimitSpecial)} (especificados).
              </p>
            </div>

            <div className="flex items-start pt-1 sm:pt-6">
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={input.aplicarTetoFolha}
                  onChange={(event) => patchInput({ aplicarTetoFolha: event.target.checked })}
                />
                <span>
                  Aplicar teto mensal em folha ({rule.monthlyPayrollCap.label}
                  {capResolution ? ` — ${formatCurrency(capResolution.capAmount)}` : ''})
                </span>
              </label>
            </div>
          </div>
        </>
      )}

      {memory.status === 'ready' && (
        <dl className="space-y-2 border-t border-neutral-200 pt-3 text-body-xs dark:border-neutral-800">
          {memory.titularAmount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-neutral-600 dark:text-neutral-300">Titular</dt>
              <dd className="font-mono font-semibold">{formatCurrency(memory.titularAmount)}</dd>
            </div>
          )}
          {memory.dependentsCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-neutral-600 dark:text-neutral-300">Dependentes ({memory.dependentsCount})</dt>
              <dd className="font-mono font-semibold">{formatCurrency(memory.dependentsAmount)}</dd>
            </div>
          )}
          {memory.specialCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-neutral-600 dark:text-neutral-300">Beneficiários especiais ({memory.specialCount})</dt>
              <dd className="font-mono font-semibold">{formatCurrency(memory.specialAmount)}</dd>
            </div>
          )}
          {memory.guarantorFundAmount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-neutral-600 dark:text-neutral-300">Fundo Garantidor de Cobertura</dt>
              <dd className="font-mono font-semibold">{formatCurrency(memory.guarantorFundAmount)}</dd>
            </div>
          )}
          {memory.coparticipationAmount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-neutral-600 dark:text-neutral-300">Coparticipação no mês</dt>
              <dd className="font-mono font-semibold">{formatCurrency(memory.coparticipationAmount)}</dd>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-neutral-600 dark:text-neutral-300">Total bruto do plano</dt>
            <dd className="font-mono font-semibold">{formatCurrency(memory.totalGrossCharges)}</dd>
          </div>
          {memory.excessOverCap > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-warning-700 dark:text-warning-300">
              <dt>Excedente acima do teto em folha</dt>
              <dd className="font-mono font-semibold">{formatCurrency(memory.excessOverCap)}</dd>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-error-700 dark:text-error-300">
            <dt>Desconto em folha</dt>
            <dd className="font-mono">{formatCurrency(memory.payrollDiscount)}</dd>
          </div>
        </dl>
      )}

      {memory.status === 'pending' && memory.reason && (
        <p role="alert" className="rounded-lg border border-warning-300 bg-warning-50 p-3 text-body-xs text-warning-900 dark:border-warning-700/60 dark:bg-warning-950/30 dark:text-warning-200">
          {memory.reason}
        </p>
      )}

      {memory.warnings.length > 0 && (
        <ul className="space-y-1.5 text-body-xs text-neutral-600 dark:text-neutral-300">
          {memory.warnings.map((warning, idx) => (
            <li key={idx}>• {warning}</li>
          ))}
        </ul>
      )}
    </div>
  );
};
