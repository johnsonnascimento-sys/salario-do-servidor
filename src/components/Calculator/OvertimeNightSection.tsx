import React from 'react';
import { AlertTriangle, Moon } from 'lucide-react';
import type { OvertimeEntry } from '../../types';

interface OvertimeNightSectionProps {
  fieldId: string;
  entry: OvertimeEntry;
  usarSubstituicaoFuncao: boolean;
  isNightBlocked: boolean;
  nightRule: { rate: string; hour: string };
  commissionBlockTitle: string;
  horas50NoturnasComputadas?: number;
  horas100NoturnasComputadas?: number;
  updateEntry: (id: string, patch: Partial<OvertimeEntry>) => void;
  styles: any;
}

export const OvertimeNightSection: React.FC<OvertimeNightSectionProps> = ({
  fieldId,
  entry,
  usarSubstituicaoFuncao,
  isNightBlocked,
  nightRule,
  commissionBlockTitle,
  horas50NoturnasComputadas,
  horas100NoturnasComputadas,
  updateEntry,
  styles,
}) => (
  <div className="space-y-3 rounded-xl border border-neutral-200 bg-neutral-50/70 p-3 dark:border-neutral-700 dark:bg-neutral-900/40">
    <label className="flex items-center gap-2 text-body-xs font-semibold text-neutral-700 dark:text-neutral-200 cursor-pointer">
      <input
        type="checkbox"
        checked={Boolean(entry.incluirNoturno)}
        onChange={(e) => updateEntry(entry.id, { incluirNoturno: e.target.checked })}
        className="rounded text-secondary focus:ring-secondary w-4 h-4"
      />
      <Moon className="h-3.5 w-3.5 text-secondary" aria-hidden="true" />
      <span>Incluir horas extras noturnas (22h–5h · {nightRule.rate} sobre a HE · {nightRule.hour})</span>
    </label>

    {entry.incluirNoturno && (
      <div className="space-y-3">
        {isNightBlocked && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-warning-300 bg-warning-50/90 p-2.5 text-body-xs text-warning-900 dark:border-warning-700/80 dark:bg-warning-950/40 dark:text-warning-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-600 dark:text-warning-400" aria-hidden="true" />
            <span>
              {commissionBlockTitle}. As horas extras diurnas continuam sendo calculadas normalmente.
            </span>
          </div>
        )}
        {!usarSubstituicaoFuncao && (
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor={`${fieldId}-not-50`} className={styles.label}>HE 50% Noturna</label>
              <input
                id={`${fieldId}-not-50`}
                type="number"
                min={0}
                step="any"
                className={styles.input}
                value={entry.qtd50Noturna || ''}
                placeholder="0"
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateEntry(entry.id, { qtd50Noturna: Number.isFinite(val) ? Math.max(0, val) : 0 });
                }}
              />
              {Boolean(entry.qtd50Noturna) && horas50NoturnasComputadas !== undefined && (
                <p className="mt-1 text-label text-neutral-500 dark:text-neutral-400">
                  Computadas: {horas50NoturnasComputadas.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} h
                </p>
              )}
            </div>
            <div>
              <label htmlFor={`${fieldId}-not-100`} className={styles.label}>HE 100% Noturna</label>
              <input
                id={`${fieldId}-not-100`}
                type="number"
                min={0}
                step="any"
                className={styles.input}
                value={entry.qtd100Noturna || ''}
                placeholder="0"
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateEntry(entry.id, { qtd100Noturna: Number.isFinite(val) ? Math.max(0, val) : 0 });
                }}
              />
              {Boolean(entry.qtd100Noturna) && horas100NoturnasComputadas !== undefined && (
                <p className="mt-1 text-label text-neutral-500 dark:text-neutral-400">
                  Computadas: {horas100NoturnasComputadas.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} h
                </p>
              )}
            </div>
          </div>
        )}
        <label className="flex items-center gap-2 text-body-xs text-neutral-600 dark:text-neutral-400 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(entry.horasNoturnasJaConvertidas)}
            onChange={(e) => updateEntry(entry.id, { horasNoturnasJaConvertidas: e.target.checked })}
            className="rounded text-secondary focus:ring-secondary w-4 h-4"
          />
          <span>Horas noturnas já convertidas ({nightRule.hour})</span>
        </label>
      </div>
    )}
  </div>
);
