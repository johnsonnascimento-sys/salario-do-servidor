import React, { useLayoutEffect, useRef, useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import type { CalculatorState, CourtConfig } from '../../../types';
import type { HealthPlanAgeBandId, HealthPlanInput } from '../../../types/healthPlan';
import {
  calculateHealthPlan,
  resolveHealthPlanRule,
  sumHealthPlanBandCount,
} from '../../../services/agency/engine/modules/healthPlanCalculations';
import {
  buildHealthPlanNetBaseComponentsFromState,
  computeHealthPlanNetBase,
  isHealthPlanNetBaseCustomized,
} from '../../../services/agency/engine/modules/healthPlanNetBase';
import { mapStateToAgencyParams } from '../../../services/agency/adapters/stateToParams';
import { EMPTY_COPARTICIPATION_ENTRY, hydrateHealthPlanInput } from '../../../utils/healthAndHousingState';
import { formatCurrency } from '../../../utils/calculations';
import { HealthPlanNetBaseCustomizer } from './HealthPlanNetBaseCustomizer';

interface Props {
  state: CalculatorState;
  update: (field: keyof CalculatorState, value: any) => void;
  styles: any;
  courtConfig: CourtConfig;
  competenciaReferencia: string;
  calculationReady?: boolean;
}

const stepBtnClass =
  'h-11 w-11 shrink-0 rounded-lg border border-neutral-300 font-semibold focus-visible:outline focus-visible:outline-2 disabled:opacity-40 dark:border-neutral-700';

export const HealthPlanCard: React.FC<Props> = ({
  state,
  update,
  styles,
  courtConfig,
  competenciaReferencia,
  calculationReady = true,
}) => {
  const fieldId = React.useId();
  const [isEditingNetBase, setIsEditingNetBase] = useState(false);
  const customizeButtonRef = useRef<HTMLButtonElement>(null);
  const restoreFocus = useRef(false);
  const [month, year] = competenciaReferencia.split('/');
  const competence = year && month ? `${year}-${month}` : '';
  const input = hydrateHealthPlanInput(state.planoSaudeInput);
  const agencyParams = mapStateToAgencyParams(state, courtConfig.orgSlug || '', courtConfig);
  const rule = resolveHealthPlanRule(courtConfig.healthPlan, competence);
  const fallbackComponents = buildHealthPlanNetBaseComponentsFromState(state);
  const netBaseComponents = state.healthPlanMemory?.netBaseComponents ?? fallbackComponents;

  const memory =
    state.healthPlanMemory && state.healthPlanMemory.competence === competence
      ? state.healthPlanMemory
      : calculateHealthPlan(
          {
            ...agencyParams,
            competencia: competence,
            planoSaudeAtivo: true,
            planoSaudeInput: input,
          },
          netBaseComponents,
        );

  useLayoutEffect(() => {
    if (!isEditingNetBase && restoreFocus.current) {
      restoreFocus.current = false;
      customizeButtonRef.current?.focus();
    }
  }, [isEditingNetBase]);

  const patchInput = (patch: Partial<HealthPlanInput>) => {
    update('planoSaudeInput', { ...input, ...patch });
  };

  const copartEntries = input.coparticipacaoPorBeneficiario ?? [];
  const updateCopartEntry = (index: number, patch: Partial<typeof EMPTY_COPARTICIPATION_ENTRY>) =>
    patchInput({ coparticipacaoPorBeneficiario: copartEntries.map((entry, i) => i === index ? { ...entry, ...patch } : entry) });
  const usesStatement = input.modoCoparticipacao === 'extrato';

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
  const isManualNetBase = typeof input.remuneracaoLiquidaTitular === 'number' && Number.isFinite(input.remuneracaoLiquidaTitular);
  const isCustomizedNetBase = isHealthPlanNetBaseCustomized(input.composicaoRemuneracaoLiquida);
  const estimatedNetBase = computeHealthPlanNetBase(
    netBaseComponents,
    input.composicaoRemuneracaoLiquida,
    state.rubricasExtras,
  ).net;
  const displayNetBase = isManualNetBase ? input.remuneracaoLiquidaTitular! : (memory.referenceSalaryAmount || estimatedNetBase);
  const capRate = rule?.monthlyPayrollCap?.rate ?? 0.085;
  const displayCapAmount =
    memory.monthlyPayrollCap > 0
      ? memory.monthlyPayrollCap
      : Math.round((displayNetBase * capRate + Number.EPSILON) * 100) / 100;

  if (isEditingNetBase) {
    return (
      <HealthPlanNetBaseCustomizer
        state={state}
        components={netBaseComponents}
        initialComposition={input.composicaoRemuneracaoLiquida}
        initialManualNetBase={input.remuneracaoLiquidaTitular}
        capRate={capRate}
        calculationReady={calculationReady}
        styles={styles}
        onCancel={() => {
          restoreFocus.current = true;
          setIsEditingNetBase(false);
        }}
        onApply={(composicaoRemuneracaoLiquida, remuneracaoLiquidaTitular) => {
          patchInput({ composicaoRemuneracaoLiquida, remuneracaoLiquidaTitular });
          restoreFocus.current = true;
          setIsEditingNetBase(false);
        }}
      />
    );
  }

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

          <fieldset className="space-y-3">
            <legend className={styles.label}>Coparticipação</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className={styles.label}>
                Forma de lançamento
                <select className={styles.input} value={input.modoCoparticipacao ?? 'estimativa'}
                  onChange={(event) => patchInput({ modoCoparticipacao: event.target.value === 'extrato' ? 'extrato' : 'estimativa' })}>
                  <option value="estimativa">Estimar desconto pela remuneração líquida</option>
                  <option value="extrato">Informar desconto mensal do extrato</option>
                </select>
              </label>
              <label className={styles.label}>
                {usesStatement ? 'Desconto de coparticipação apurado em folha (R$)' : 'Saldo de coparticipação já apurado (R$)'}
                <input type="number" min={0} step="0.01" className={styles.input}
                  value={usesStatement ? input.descontoCoparticipacaoExtrato ?? '' : input.coparticipacaoMensal || ''}
                  onChange={(event) => {
                    const value = event.target.valueAsNumber;
                    patchInput(usesStatement
                      ? { descontoCoparticipacaoExtrato: Number.isFinite(value) ? value : undefined }
                      : { coparticipacaoMensal: value || 0 });
                  }} />
              </label>
            </div>
            {!usesStatement && (
              <>
                <div className="rounded-xl border border-neutral-200 bg-neutral-50/70 p-3.5 text-body-xs dark:border-neutral-800 dark:bg-neutral-900/50 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-neutral-700 dark:text-neutral-200">
                      {isManualNetBase
                        ? 'Remuneração líquida informada manualmente'
                        : isCustomizedNetBase
                          ? 'Remuneração líquida apurada pela folha (personalizada)'
                          : 'Remuneração líquida estimada pela folha'}
                    </span>
                    <span className="font-mono font-semibold text-neutral-900 dark:text-neutral-100">
                      {formatCurrency(displayNetBase)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-neutral-600 dark:text-neutral-300">
                    <span>Limite mensal de consignação ({(capRate * 100).toLocaleString('pt-BR')}%)</span>
                    <span className="font-mono font-semibold">{formatCurrency(displayCapAmount)}</span>
                  </div>
                  <p className="text-neutral-600 dark:text-neutral-400">
                    Considera vencimentos/gratificações da folha menos IRRF, previdência e pensão alimentícia ativa. Use <strong>Personalizar cálculo</strong> para escolher parcelas, incluir pensão/remuneração externa ou informar outro valor.
                  </p>
                  <div className="flex justify-end pt-1">
                    <button
                      ref={customizeButtonRef}
                      type="button"
                      className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-neutral-300 px-4 py-2 text-body font-semibold focus-visible:outline focus-visible:outline-2 dark:border-neutral-600"
                      onClick={() => setIsEditingNetBase(true)}
                    >
                      <SlidersHorizontal size={16} aria-hidden="true" />
                      Personalizar cálculo
                    </button>
                  </div>
                </div>
                <p className="text-body-xs text-neutral-600 dark:text-neutral-400">
                  Para estimar despesas ainda fora do saldo, informe uma linha por beneficiário e bimestre de atendimento. Use o acumulado individual anterior no mesmo bimestre. Despesas de livre escolha abatidas no reembolso ficam fora deste lançamento.
                </p>
                {copartEntries.map((entry, index) => (
                  <fieldset key={index} className="grid gap-2 rounded-lg border border-neutral-200 p-3 sm:grid-cols-2 dark:border-neutral-800">
                    <legend className={styles.label}>Beneficiário {index + 1}</legend>
                    <label className={styles.label}>Mês do atendimento
                      <input type="month" className={styles.input} value={entry.mesAtendimento}
                        onChange={(event) => updateCopartEntry(index, { mesAtendimento: event.target.value })} />
                    </label>
                    <label className={styles.checkboxLabel}>
                      <input type="checkbox" className={styles.checkbox} checked={entry.limiteEspecial}
                        onChange={(event) => updateCopartEntry(index, { limiteEspecial: event.target.checked })} />
                      Limite específico para pais, padrastos, mães, madrastas, curatelados ou beneficiários mantidos pelo art. 4º
                    </label>
                    {([
                      ['valorSujeitoAoLimite', 'Coparticipação sujeita ao limite (R$)'],
                      ['acumuladoBimestre', 'Acumulado sujeito ao limite no bimestre (R$)'],
                      ['valorForaDoLimite', 'Coparticipação excluída do limite bimestral (R$)'],
                    ] as const).map(([key, label]) => (
                      <label key={key} className={styles.label}>{label}
                        <input type="number" min={0} step="0.01" className={styles.input} value={entry[key] || ''}
                          onChange={(event) => updateCopartEntry(index, { [key]: event.target.valueAsNumber || 0 })} />
                      </label>
                    ))}
                    <button type="button" className="text-left text-body-xs underline"
                      onClick={() => patchInput({ coparticipacaoPorBeneficiario: copartEntries.filter((_, i) => i !== index) })}>
                      Remover beneficiário {index + 1}
                    </button>
                  </fieldset>
                ))}
                <button type="button" className="text-body-xs underline"
                  onClick={() => patchInput({ coparticipacaoPorBeneficiario: [...copartEntries, { ...EMPTY_COPARTICIPATION_ENTRY }] })}>
                  Adicionar coparticipação por beneficiário
                </button>
              </>
            )}
          </fieldset>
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
              <dt className="text-neutral-600 dark:text-neutral-300">Coparticipação apurada antes da consignação</dt>
              <dd className="font-mono font-semibold">{formatCurrency(memory.coparticipationAmount)}</dd>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-neutral-600 dark:text-neutral-300">Total bruto do plano</dt>
            <dd className="font-mono font-semibold">{formatCurrency(memory.totalGrossCharges)}</dd>
          </div>
          {memory.monthlyPayrollCapLabel && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt>Teto mensal da coparticipação</dt>
              <dd className="font-mono font-semibold">{formatCurrency(memory.monthlyPayrollCap)}</dd>
            </div>
          )}
          {memory.excessOverCap > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-warning-700 dark:text-warning-300">
              <dt>Saldo de coparticipação para meses seguintes</dt>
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
