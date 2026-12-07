import React from 'react';
import type { JsonObject } from '../../types/admin';
import {
  DECLARATIVE_PAYROLL_KEYS,
  type DeclarativePayrollKey,
} from '../../services/admin/remunerationConfigValidation';

export const declarativePayrollKeyLabel: Record<DeclarativePayrollKey, string> = {
  remuneration_model: 'Perfil remuneratório',
  constitutional_ceiling_subcap: 'Subteto constitucional',
};

export function newDeclarativePayrollConfig(key: DeclarativePayrollKey): JsonObject {
  return key === 'remuneration_model'
    ? { type: '' }
    : { versions: [{ valid_from: '', valid_to: null, amount: null, label: '', source: '' }] };
}

export default function DeclarativePayrollConfigHelp({ configKey, overrides, onAdd }: {
  configKey?: DeclarativePayrollKey;
  overrides?: JsonObject;
  onAdd?: (key: DeclarativePayrollKey) => void;
}) {
  const keys = configKey ? [configKey] : DECLARATIVE_PAYROLL_KEYS;
  return <div className="mb-3 flex flex-wrap gap-3 text-body-xs text-neutral-700 dark:text-neutral-200">
    {keys.map(key => <div key={key} className="grow rounded-md border border-gray-300 p-3">
      <p className="font-semibold">{declarativePayrollKeyLabel[key]} <code>({key})</code></p>
      <p className="mt-1">
        {key === 'remuneration_model'
          ? <>Defina <code>type</code> como <code>activity_gratification</code>, <code>subsidy</code> ou <code>performance_points</code>.</>
          : <>Cadastre as vigências em <code>versions</code>, com rótulo, fonte HTTPS e valor próprio ou percentual do teto federal.</>}
      </p>
      <details className="mt-1">
        <summary className="cursor-pointer">Campos aceitos</summary>
        {key === 'remuneration_model'
          ? <p className="mt-1">Rótulos opcionais: <code>base_label</code> e <code>gratification_label</code>. Para desempenho, inclua <code>performance_points</code> com <code>default_points</code>, <code>max_points</code>, <code>min_points</code> (opcional) e <code>point_value</code> ou <code>point_values_by_cargo</code>.</p>
          : <p className="mt-1">Cada vigência exige <code>valid_from</code> (dia 01), <code>valid_to</code> (data ou <code>null</code>), <code>label</code>, <code>source</code> e um entre <code>amount</code> e <code>percentage_of_federal</code> (fração até 1).</p>}
      </details>
      {overrides && (overrides[key] !== undefined
        ? <p className="mt-2">Override local disponível para edição no JSON.</p>
        : <button type="button" disabled={!onAdd} onClick={() => onAdd?.(key)}
            className="mt-2 font-semibold text-secondary-700 underline disabled:opacity-60 dark:text-secondary-300">
            Adicionar override de {declarativePayrollKeyLabel[key].toLowerCase()}
          </button>)}
    </div>)}
  </div>;
}
