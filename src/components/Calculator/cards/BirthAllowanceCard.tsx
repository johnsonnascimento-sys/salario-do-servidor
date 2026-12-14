import React from 'react';
import type { CalculatorState, CourtConfig } from '../../../types';
import { resolveOrgCapabilities } from '../../../services/config/orgCapabilities';
import { resolveBirthAllowanceRule, resolveFederalMinBasicSalary } from '../../../services/agency/engine/modules/birthAllowanceCalculations';
import { formatCurrency } from '../../../utils/calculations';

interface Props {
  state: CalculatorState;
  update: (field: keyof CalculatorState, value: any) => void;
  styles: any;
  courtConfig: CourtConfig;
  competenciaReferencia: string;
}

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
  const badge = resolveOrgCapabilities(courtConfig).birthAllowance.normBadge;

  const setCount = (next: number) => {
    const normalized = Number.isFinite(next) ? Math.max(1, Math.floor(next)) : 1;
    update('auxilioNatalidadeQtd', normalized);
  };

  const handleInputChange = (raw: string) => {
    if (!raw.trim()) {
      update('auxilioNatalidadeQtd', 1);
      return;
    }
    const parsed = Math.floor(Number(raw));
    setCount(parsed >= 1 ? parsed : 1);
  };

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-body-xs font-semibold text-brand-blue dark:text-brand-sky">{badge}</p>
        <p className="text-body-sm text-neutral-600 dark:text-neutral-300">
          Equivalente ao menor vencimento básico do serviço público federal
          {reference ? ` (${formatCurrency(reference.amount)})` : ''}, acrescido de{' '}
          {rule?.additionalChildPercent ?? 50}% por nascituro excedente no caso de parto ou adoção múltipla.
          Isento de IR, sem PSS, sem Funpresp e fora do teto remuneratório.
        </p>
      </div>

      <div className="max-w-xs">
        <label htmlFor={`${fieldId}-nascituros`} className={styles.label}>
          Número de nascituros / adotandos
        </label>
        <div className="flex items-stretch gap-2">
          <button
            type="button"
            aria-label="Reduzir número de nascituros"
            disabled={count <= 1}
            onClick={() => setCount(count - 1)}
            className="min-h-11 min-w-11 rounded-xl border border-neutral-300 bg-white text-h4 font-bold text-brand-ink transition-colors hover:border-brand-blue/50 hover:bg-brand-blue/5 hover:text-brand-blue disabled:opacity-40 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky/50 dark:hover:text-brand-sky"
          >
            −
          </button>
          <input
            id={`${fieldId}-nascituros`}
            type="number"
            min={1}
            step={1}
            className={`${styles.input} text-center font-mono tabular-nums font-semibold`}
            value={count}
            onChange={(event) => handleInputChange(event.target.value)}
          />
          <button
            type="button"
            aria-label="Adicionar nascituro"
            onClick={() => setCount(count + 1)}
            className="min-h-11 min-w-11 rounded-xl border border-neutral-300 bg-white text-h4 font-bold text-brand-ink transition-colors hover:border-brand-blue/50 hover:bg-brand-blue/5 hover:text-brand-blue dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:hover:border-brand-sky/50 dark:hover:text-brand-sky"
          >
            +
          </button>
        </div>
      </div>

      {memory?.status === 'pending' && memory.reason && (
        <p role="alert" className="rounded-lg border border-warning-300 bg-warning-50 p-3 text-body-xs text-warning-900 dark:border-warning-700/60 dark:bg-warning-950/30 dark:text-warning-200">
          {memory.reason}
        </p>
      )}

      {memory?.status === 'ready' && memory.warnings.length > 0 && (
        <div className="space-y-1.5">
          {memory.warnings.map((warning) => (
            <p
              key={warning}
              role="status"
              className="rounded-lg border border-neutral-200 bg-neutral-50 p-2.5 text-body-xs text-neutral-700 dark:border-neutral-700 dark:bg-neutral-800/60 dark:text-neutral-300"
            >
              {warning}
            </p>
          ))}
        </div>
      )}
    </div>
  );
};
