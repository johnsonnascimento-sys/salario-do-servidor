import React from 'react';
import { Clock, ChevronDown } from 'lucide-react';
import type { OvertimeEntry, ResolvedOrgCapabilities } from '../../types';
import { DecimalField, HoursField } from './NumericTextField';
import { unlessInvalidEntry } from './invalidEntry';

interface OvertimeCustomizePanelProps {
  fieldId: string;
  draft: OvertimeEntry;
  selectedOption: string;
  currentDivisor: number;
  defaultDivisor: number;
  overtimeCaps: ResolvedOrgCapabilities['overtime'];
  baseItems: Array<{ key: string; label: string; valor: number; selecionado: boolean }>;
  handleJornadaChange: (val: string) => void;
  handleDivisorChange: (raw: string) => void;
  handleCustomJornadaChange: (valStr: string) => void;
  onToggleBasePart: (key: string, checked: boolean) => void;
  onCancel: () => void;
  onApply: () => void;
  styles: any;
}

export const OvertimeCustomizePanel: React.FC<OvertimeCustomizePanelProps> = ({
  fieldId,
  draft,
  selectedOption,
  currentDivisor,
  defaultDivisor,
  overtimeCaps,
  baseItems,
  handleJornadaChange,
  handleDivisorChange,
  handleCustomJornadaChange,
  onToggleBasePart,
  onCancel,
  onApply,
  styles,
}) => (
  <section className="space-y-4" aria-label="Personalizar cálculo de Serviço Extraordinário">
    <h4 className="text-h5 text-neutral-900 dark:text-neutral-100">Personalizar horas extras</h4>
    <details className="group" open={selectedOption === 'custom' || undefined}>
      <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer inline-flex items-center gap-2 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900/40 px-3 py-2 text-body font-semibold text-neutral-700 dark:text-neutral-300 hover:text-secondary min-h-11 focus-visible:outline focus-visible:outline-2 focus-visible:outline-secondary-700">
        <Clock className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
        <span>Jornada e divisor</span>
        <span className="font-normal text-neutral-500 dark:text-neutral-400">Divisor: {currentDivisor}</span>
        <ChevronDown className="w-3.5 h-3.5 shrink-0 group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="mt-2.5">
        <div className="bg-white/80 dark:bg-neutral-800/80 p-3.5 rounded-xl border border-neutral-200 dark:border-neutral-700/80 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-body-xs font-semibold text-neutral-700 dark:text-neutral-200 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-secondary" />
              Jornada semanal e divisor mensal
            </span>
            <span className="text-label text-neutral-500 dark:text-neutral-400 font-normal">
              {overtimeCaps.formulaLabel}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor={`${fieldId}-field-1`} className={styles.label}>Jornada semanal</label>
              <select
                id={`${fieldId}-field-1`}
                className={styles.input}
                value={selectedOption}
                onChange={(e) => handleJornadaChange(e.target.value)}
              >
                {overtimeCaps.weeklyHoursPresets.map((preset) => (
                  <option key={preset.hours} value={String(preset.hours)}>
                    {preset.label}
                  </option>
                ))}
                <option value="custom">{overtimeCaps.customWeeklyHoursLabel}</option>
              </select>
            </div>

            <div>
              <label htmlFor={`${fieldId}-field-2`} className={styles.label}>Divisor mensal</label>
              <DecimalField
                id={`${fieldId}-field-2`}
                className={styles.input}
                value={draft.divisor ?? (draft.jornadaPersonalizada ? undefined : defaultDivisor)}
                placeholder={String(defaultDivisor)}
                onValue={value => handleDivisorChange(value === undefined ? '' : String(value))}
                title="Divisor mensal correspondente à jornada para cálculo da hora normal"
              />
            </div>
          </div>

          {selectedOption === 'custom' && (
            <div className="pt-2 border-t border-neutral-100 dark:border-neutral-700/60 flex items-center gap-3 flex-wrap">
              <label htmlFor={`${fieldId}-field-3`} className={`${styles.label} mb-0 shrink-0`}>Jornada semanal (h):</label>
              <div className="min-w-0">
                  <HoursField
                    id={`${fieldId}-field-3`}
                    className={`${styles.input} max-w-[120px] py-1.5 h-9`}
                    value={draft.jornadaSemanal}
                    placeholder="Ex: 25"
                    onValue={value => handleCustomJornadaChange(value === undefined ? '' : String(value))}
                  />
              </div>
              <span className="text-body-xs text-neutral-500 dark:text-neutral-400">
                Fórmula: ({draft.jornadaSemanal ?? 0} ÷ 6) × 30 = <strong>{currentDivisor}</strong>
              </span>
            </div>
          )}
        </div>
      </div>
    </details>

    <div className="space-y-3">
      <p className="mt-3 text-body-xs text-neutral-500 dark:text-neutral-400">
        Selecione as parcelas que compõem a remuneração para fins de cálculo da hora extra:
      </p>
      <div className="flex flex-col divide-y divide-neutral-200 dark:divide-neutral-700 [&>label]:py-3">
        {baseItems.map((part) => (
          <label key={part.key} className={styles.checkboxLabel}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={draft.composicaoBase?.[part.key] ?? part.selecionado}
              aria-label={`Incluir ${part.label} na base de HE`}
              onChange={(e) => onToggleBasePart(part.key, e.target.checked)}
            />
            <span className="flex flex-1 justify-between gap-2 text-body-xs">
              <span>{part.label}</span>
              <span className="shrink-0 font-mono font-semibold text-neutral-600 dark:text-neutral-400">
                {part.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
              </span>
            </span>
          </label>
        ))}
      </div>
      <p className="mt-3 text-body-xs text-neutral-500 dark:text-neutral-400">
        {baseItems.some(part => part.key === 'gaacta')
          ? 'GAACTA e créditos dinâmicos entram somente quando selecionados. A seleção é uma opção da simulação e deve refletir as parcelas admitidas na sua folha.'
          : 'Créditos dinâmicos entram somente quando selecionados. A seleção é uma opção da simulação e deve refletir as parcelas admitidas na sua folha.'}
      </p>
    </div>

    <div className="flex flex-wrap justify-end gap-2">
      <button type="button" className="min-h-11 rounded-lg border border-neutral-300 px-4 py-2 dark:border-neutral-600" onClick={onCancel}>
        Cancelar
      </button>
      <button
        type="button"
        className="min-h-11 rounded-lg bg-neutral-800 px-4 py-2 font-semibold text-white dark:bg-neutral-200 dark:text-neutral-900"
        onClick={unlessInvalidEntry(onApply)}
      >
        Aplicar ajustes
      </button>
    </div>
  </section>
);
