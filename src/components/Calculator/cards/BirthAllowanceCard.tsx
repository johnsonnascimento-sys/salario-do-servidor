import React from 'react';
import type { CalculatorState, CourtConfig } from '../../../types';
import {
  resolveBirthAllowanceRule,
  resolveFederalMinBasicSalary,
} from '../../../services/agency/engine/modules/birthAllowanceCalculations';
import { formatCurrency } from '../../../utils/calculations';

interface Props {
  state: CalculatorState;
  update: (field: keyof CalculatorState, value: any) => void;
  styles: any;
  courtConfig: CourtConfig;
  competenciaReferencia: string;
}

const stepButtonClass =
  'h-11 w-11 shrink-0 rounded-lg border border-neutral-300 font-semibold focus-visible:outline focus-visible:outline-2 disabled:opacity-50 dark:border-neutral-700';

const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export const BirthAllowanceCard: React.FC<Props> = ({
  state,
  update,
  styles,
  courtConfig,
  competenciaReferencia,
}) => {
  const fieldId = React.useId();
  const [month, year] = competenciaReferencia.split('/');
  const competence = year && month ? `${year}-${month}` : '';
  const count = Math.max(1, Math.floor(Number(state.auxilioNatalidadeQtd) || 1));
  const memory = state.birthAllowanceMemory;
  const rule = resolveBirthAllowanceRule(courtConfig.birthAllowance, competence);
  const reference = resolveFederalMinBasicSalary(courtConfig.federalMinBasicSalaryReference, competence);

  const referenceAmount = memory?.status === 'ready' ? memory.referenceAmount : reference?.amount;
  const additionalPercent = memory?.status === 'ready' ? memory.additionalChildPercent : rule?.additionalChildPercent;
  const totalAmount =
    memory?.status === 'ready' && memory.childrenCount === count
      ? memory.amount
      : referenceAmount !== undefined && additionalPercent !== undefined
        ? round(referenceAmount * (1 + (additionalPercent / 100) * (count - 1)))
        : undefined;
  const extraAmount =
    count > 1 && referenceAmount !== undefined && totalAmount !== undefined
      ? round(totalAmount - referenceAmount)
      : undefined;

  const setCount = (next: number) => {
    const normalized = Number.isFinite(next) ? Math.max(1, Math.trunc(next)) : 1;
    update('auxilioNatalidadeQtd', normalized);
  };

  const handleInputChange = (raw: string) => {
    if (!raw.trim()) {
      update('auxilioNatalidadeQtd', 1);
      return;
    }
    const parsed = Math.trunc(Number(raw));
    setCount(parsed >= 1 ? parsed : 1);
  };

  return (
    <div className="space-y-4">
      <div className="w-full max-w-xs">
        <label htmlFor={`${fieldId}-nascituros`} className={styles.label}>
          Número de nascituros / adotandos
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Reduzir número de nascituros"
            className={stepButtonClass}
            disabled={count <= 1}
            onClick={() => setCount(count - 1)}
          >
            −
          </button>
          <input
            id={`${fieldId}-nascituros`}
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            className={`${styles.input} text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none`}
            value={count}
            onChange={(event) => handleInputChange(event.target.value)}
          />
          <button
            type="button"
            aria-label="Adicionar nascituro"
            className={stepButtonClass}
            onClick={() => setCount(count + 1)}
          >
            +
          </button>
        </div>
      </div>

      <dl className="space-y-2 text-body-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-neutral-600 dark:text-neutral-300">Menor vencimento básico federal</dt>
          <dd className="font-mono font-semibold">
            {referenceAmount === undefined ? '—' : formatCurrency(referenceAmount)}
          </dd>
        </div>
        {count > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <dt className="text-neutral-600 dark:text-neutral-300">
              Acréscimo parto/adoção múltipla ({additionalPercent === undefined ? 'percentual não cadastrado' : `${additionalPercent}%`} × {count - 1})
            </dt>
            <dd className="font-mono font-semibold">
              {extraAmount === undefined ? '—' : formatCurrency(extraAmount)}
            </dd>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <dt className="text-neutral-600 dark:text-neutral-300">Valor na simulação</dt>
          <dd className="font-mono font-semibold">
            {totalAmount === undefined ? '—' : formatCurrency(totalAmount)}
          </dd>
        </div>
      </dl>

      {memory?.status === 'pending' && memory.reason && (
        <p role="alert" className="rounded-lg border border-warning-300 bg-warning-50 p-3 text-body-xs text-warning-900 dark:border-warning-700/60 dark:bg-warning-950/30 dark:text-warning-200">
          {memory.reason}
        </p>
      )}
    </div>
  );
};
