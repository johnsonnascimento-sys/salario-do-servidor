import React from 'react';
import type { CalculatorState, CourtConfig } from '../../../types';
import type { HousingAllowanceInput, HousingAllowanceModality } from '../../../types/housingAllowance';
import {
  calculateHousingAllowance,
  resolveCommissionCargoIntegral,
  resolveHousingAllowanceRule,
} from '../../../services/agency/engine/modules/housingAllowanceCalculations';
import { mapStateToAgencyParams } from '../../../services/agency/adapters/stateToParams';
import { hydrateHousingAllowanceInput } from '../../../utils/healthAndHousingState';
import { formatCurrency } from '../../../utils/calculations';

interface Props {
  state: CalculatorState;
  update: (field: keyof CalculatorState, value: any) => void;
  styles: any;
  courtConfig: CourtConfig;
  competenciaReferencia: string;
}

export const HousingAllowanceCard: React.FC<Props> = ({
  state,
  update,
  styles,
  courtConfig,
  competenciaReferencia,
}) => {
  const fieldId = React.useId();
  const [month, year] = competenciaReferencia.split('/');
  const competence = year && month ? `${year}-${month}` : '';
  const input = hydrateHousingAllowanceInput(state.auxilioMoradiaInput);
  const rule = resolveHousingAllowanceRule(courtConfig.housingAllowance, competence);

  const memory =
    state.housingAllowanceMemory && state.housingAllowanceMemory.competence === competence
      ? state.housingAllowanceMemory
      : calculateHousingAllowance({
          ...mapStateToAgencyParams(state, courtConfig.orgSlug || '', courtConfig),
          competencia: competence,
          auxilioMoradiaAtivo: true,
          auxilioMoradiaInput: input,
        });

  const patchInput = (patch: Partial<HousingAllowanceInput>) => {
    update('auxilioMoradiaInput', { ...input, ...patch });
  };

  const eligibleCargos = rule?.eligibleCargoCodes ?? ['cc4', 'cc5', 'cc6', 'cc7', 'cne'];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${fieldId}-modalidade`} className={styles.label}>
            Modalidade de exercício
          </label>
          <select
            id={`${fieldId}-modalidade`}
            className={styles.input}
            value={input.modalidade}
            onChange={(event) => patchInput({ modalidade: event.target.value as HousingAllowanceModality })}
          >
            <option value="hibrido">Regime híbrido (proporcional aos dias presenciais)</option>
            <option value="integral">Regime presencial integral (até 25% do CC)</option>
          </select>
        </div>

        <div>
          <label htmlFor={`${fieldId}-cargo`} className={styles.label}>
            Cargo em comissão de referência
          </label>
          <select
            id={`${fieldId}-cargo`}
            className={styles.input}
            value={input.cargoReferencia ?? ''}
            onChange={(event) => patchInput({ cargoReferencia: event.target.value })}
          >
            <option value="">
              Usar cargo de Dados básicos ({state.funcao && state.funcao !== (courtConfig.careerCatalog?.noFunctionCode ?? '0') ? state.funcao.toUpperCase() : 'nenhum'})
            </option>
            {eligibleCargos.map((code) => {
              const integral = resolveCommissionCargoIntegral(courtConfig, competence, code);
              return (
                <option key={code} value={code}>
                  {code.toUpperCase()}
                  {integral !== undefined ? ` — integral ${formatCurrency(integral)}` : ''}
                </option>
              );
            })}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor={`${fieldId}-despesa`} className={styles.label}>
            Despesa comprovada (R$)
          </label>
          <input
            id={`${fieldId}-despesa`}
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            className={styles.input}
            value={input.despesaComprovada || ''}
            placeholder="0,00"
            onChange={(event) => {
              const val = event.target.value === '' ? 0 : Math.max(0, Number(event.target.value));
              patchInput({ despesaComprovada: Number.isFinite(val) ? val : 0 });
            }}
          />
          <p className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-400">
            Aluguel ou nota fiscal de hospedagem.
          </p>
        </div>

        {input.modalidade === 'hibrido' && (
          <>
            <div>
              <label htmlFor={`${fieldId}-presenciais`} className={styles.label}>
                Dias presenciais no mês
              </label>
              <input
                id={`${fieldId}-presenciais`}
                type="number"
                min={0}
                max={31}
                step={1}
                inputMode="numeric"
                className={styles.input}
                value={input.diasPresenciais}
                onChange={(event) => {
                  const parsed = Math.max(0, Math.trunc(Number(event.target.value) || 0));
                  patchInput({ diasPresenciais: parsed });
                }}
              />
            </div>

            <div>
              <label htmlFor={`${fieldId}-uteis`} className={styles.label}>
                Dias úteis no mês
              </label>
              <input
                id={`${fieldId}-uteis`}
                type="number"
                min={1}
                max={31}
                step={1}
                inputMode="numeric"
                className={styles.input}
                value={input.diasUteisMes ?? rule?.defaultBusinessDays ?? ''}
                onChange={(event) => {
                  const parsed = Math.trunc(Number(event.target.value) || 0);
                  patchInput({ diasUteisMes: parsed >= 1 ? parsed : undefined });
                }}
              />
            </div>
          </>
        )}
      </div>

      {input.modalidade === 'hibrido' && rule?.hybridFormulaLabel && (
        <p className="rounded-lg bg-neutral-50 px-3 py-2 text-body-xs text-neutral-700 dark:bg-neutral-900/60 dark:text-neutral-300">
          <strong>Anexo I (Portaria PGR/MPU nº 7/2025):</strong> {rule.hybridFormulaLabel}
        </p>
      )}

      <label className={styles.checkboxLabel}>
        <input
          type="checkbox"
          className={styles.checkbox}
          checked={input.semImovelOuAcumulacao}
          onChange={(event) => patchInput({ semImovelOuAcumulacao: event.target.checked })}
        />
        <span>
          Confirmo inexistência de imóvel funcional/próprio na localidade e não acumulação com cônjuge/companheiro
        </span>
      </label>

      {memory.status === 'ready' && memory.cargoEligible && (
        <dl className="space-y-2 border-t border-neutral-200 pt-3 text-body-xs dark:border-neutral-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-neutral-600 dark:text-neutral-300">
              Valor integral do cargo ({memory.cargoCode.toUpperCase()})
            </dt>
            <dd className="font-mono font-semibold">{formatCurrency(memory.cargoIntegralAmount)}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-neutral-600 dark:text-neutral-300">
              Teto integral ({Math.round(memory.rateOnCommissionCargo * 100)}%)
            </dt>
            <dd className="font-mono font-semibold">{formatCurrency(memory.fullMonthlyCap)}</dd>
          </div>
          {memory.modalidade === 'hibrido' && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <dt className="text-neutral-600 dark:text-neutral-300">
                Teto proporcional ({memory.presencialDays} / {memory.businessDays} dias úteis)
              </dt>
              <dd className="font-mono font-semibold">{formatCurrency(memory.effectiveMonthlyCap)}</dd>
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-neutral-600 dark:text-neutral-300">Despesa comprovada</dt>
            <dd className="font-mono font-semibold">{formatCurrency(memory.confirmedExpense)}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-brand-ink dark:text-white">
            <dt>Valor na simulação (isento de IR, PSS e Teto)</dt>
            <dd className="font-mono">{formatCurrency(memory.amount)}</dd>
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
