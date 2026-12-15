import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { OvertimeEntry } from '../../types';
import type { OvertimeFunctionDetail } from '../../types/irEa';
import { getSpecificGratificationShortLabel, isActiveSpecificGratification } from '../../utils/gratificationSelection';

interface OvertimeSubstitutionSectionProps {
  fieldId: string;
  entry: OvertimeEntry;
  functionKeys: string[];
  eligibleFunctionKeys: string[];
  functionDetails: OvertimeFunctionDetail[];
  calculationReady: boolean;
  functionToAdd: string;
  setFunctionToAdd: (value: string) => void;
  functionSelectRef: React.RefObject<HTMLSelectElement>;
  firstHoursRefs: React.MutableRefObject<Record<string, HTMLInputElement | null>>;
  canAddFunction: boolean;
  selectedFunctions: string[];
  availableFunctions: string[];
  addFunction: () => void;
  removeFunction: (func: string) => void;
  updateEntry: (id: string, patch: Partial<OvertimeEntry>) => void;
  nightOvertimeSection: React.ReactNode;
  gratEspecificaTipo?: string;
  styles: any;
}

export const OvertimeSubstitutionSection: React.FC<OvertimeSubstitutionSectionProps> = ({
  fieldId,
  entry,
  functionKeys,
  eligibleFunctionKeys,
  functionDetails,
  calculationReady,
  functionToAdd,
  setFunctionToAdd,
  functionSelectRef,
  firstHoursRefs,
  canAddFunction,
  selectedFunctions,
  availableFunctions,
  addFunction,
  removeFunction,
  updateEntry,
  nightOvertimeSection,
  gratEspecificaTipo,
  styles,
}) => {
  const nightOvertimeEnabled = Boolean(nightOvertimeSection);
  const hasGratification = isActiveSpecificGratification(gratEspecificaTipo);
  const gratLabel = getSpecificGratificationShortLabel(gratEspecificaTipo);
  const deductGratification = entry.descontarGratEspecifica !== false;

  return (
    <div className="mt-4 space-y-4">
      {hasGratification && (
        <div role="note" className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3 text-body-xs text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/30 dark:text-amber-200 space-y-2.5">
          <div className="flex items-start gap-2 leading-relaxed">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
            <p>
              {gratEspecificaTipo === 'gae' ? (
                <>
                  <strong>{gratLabel} marcada na simulação:</strong> a Lei nº 11.416/2006 (art. 16, § 2º) veda a percepção da GAE pelo servidor designado para função comissionada (FC) ou nomeado para cargo em comissão (CJ).
                </>
              ) : gratEspecificaTipo === 'gas_pesquisa' ? (
                <>
                  <strong>{gratLabel} marcada na simulação:</strong> confira a designação e o enquadramento no art. 17, § 2º, da Lei nº 13.316/2016.
                </>
              ) : (
                <>
                  <strong>{gratLabel} marcada na simulação:</strong> a Lei nº 11.416/2006 (art. 17, § 2º — Lei nº 15.285/2025) veda a percepção da GAS durante o exercício de FC ou CJ, salvo atribuições de segurança institucional com lotação nas unidades de segurança do Poder Judiciário.
                </>
              )}
            </p>
          </div>
          <label htmlFor={`${fieldId}-deduct-grat`} className={`${styles.checkboxLabel} pt-1 border-t border-amber-200/80 dark:border-amber-800/60`}>
            <input
              id={`${fieldId}-deduct-grat`}
              type="checkbox"
              className={styles.checkbox}
              checked={deductGratification}
              onChange={(event) => updateEntry(entry.id, { descontarGratEspecifica: event.target.checked })}
            />
            <span className="flex-1 space-y-0.5">
              <span className="block font-medium text-amber-950 dark:text-amber-100">
                Descontar proporcionalmente a {gratLabel} na substituição de FC/CJ
              </span>
              <span className="block text-amber-800/90 dark:text-amber-200/80 font-normal">
                Quando marcado, a {gratLabel} compõe o limite de abatimento para definir as funções substituíveis elegíveis. Desmarque se houver exceção legal aplicável{gratEspecificaTipo === 'gas' ? ' (ex.: segurança institucional)' : ''}.
              </span>
            </span>
          </label>
        </div>
      )}
      <div>
        <p className="p-3 text-body-xs text-neutral-500 dark:text-neutral-400">
          Apenas funções que geram diferença de substituição estão habilitadas. Funções menores ou iguais não geram valor neste modo. Para calcular horas extras pela sua função atual, desmarque a opção de substituição.
        </p>
        <div className="py-3 border-y border-neutral-200 dark:border-neutral-700 space-y-2">
          <label htmlFor={`${fieldId}-function-select`} className={styles.label}>Selecione a função substituída</label>
          <div className="flex flex-col sm:flex-row gap-2">
            <select
              id={`${fieldId}-function-select`}
              ref={functionSelectRef}
              className={`${styles.input} min-w-0 flex-1`}
              value={availableFunctions.includes(functionToAdd) ? functionToAdd : ''}
              disabled={!canAddFunction}
              onChange={(e) => setFunctionToAdd(e.target.value)}
            >
              <option value="">Selecione uma função</option>
              {availableFunctions.map((func) => (
                <option key={func} value={func} disabled={!eligibleFunctionKeys.includes(func)}>
                  {func.toUpperCase()}{!eligibleFunctionKeys.includes(func) ? ' — Sem diferença de substituição' : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addFunction}
              disabled={!canAddFunction || !availableFunctions.includes(functionToAdd) || !eligibleFunctionKeys.includes(functionToAdd)}
              className="min-h-11 shrink-0 rounded-lg bg-neutral-800 px-4 py-2 font-semibold text-white disabled:opacity-40 disabled:cursor-not-allowed dark:bg-neutral-200 dark:text-neutral-900"
            >
              Adicionar função
            </button>
          </div>
          <p role="status" className="text-body-xs text-neutral-500 dark:text-neutral-400">
            {!calculationReady ? 'Atualizando cálculo e funções elegíveis…'
              : functionKeys.length === 0 ? 'Catálogo de funções indisponível para esta simulação.'
                : !eligibleFunctionKeys.length ? 'Nenhuma função gera diferença de substituição nesta simulação.'
                  : !canAddFunction ? 'Todas as funções elegíveis já foram adicionadas.'
                    : selectedFunctions.length === 0 ? 'Adicione uma função para informar as horas trabalhadas.' : 'Você pode adicionar outra função, se necessário.'}
          </p>
        </div>
        <div className="divide-y divide-neutral-200 dark:divide-neutral-700" aria-busy={!calculationReady}>
          {selectedFunctions.map((func) => {
            const eligible = eligibleFunctionKeys.includes(func);
            const inCatalog = functionKeys.includes(func);
            const hours = entry.horasPorFuncao![func];
            const detail = functionDetails.find((item) => item.funcao === func);
            return (
              <div key={func} className="p-3 space-y-3">
                <div className="grid grid-cols-2 gap-3 items-end sm:grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]">
                  <div className="min-w-0 text-body-xs text-neutral-600 dark:text-neutral-400">
                    <span className="block">Função</span>
                    <span className="block py-3 font-semibold text-neutral-700 dark:text-neutral-300 break-words">{func.toUpperCase()}</span>
                  </div>
                  {(['qtd50', 'qtd100'] as const).map((kind, index) => (
                    <div key={kind} className="order-3 min-w-0 sm:order-none">
                      <label htmlFor={`${fieldId}-${func}-${kind}`} className={styles.label}>Horas ({index === 0 ? '50%' : '100%'})</label>
                      <input
                        id={`${fieldId}-${func}-${kind}`}
                        ref={index === 0 ? (node) => { firstHoursRefs.current[func] = node; } : undefined}
                        type="number"
                        min="0"
                        step="any"
                        value={hours[kind] || ''}
                        disabled={!inCatalog || (calculationReady && !eligible)}
                        readOnly={!calculationReady}
                        aria-label={`${func.toUpperCase()} — Horas (${index === 0 ? '50%' : '100%'})`}
                        onChange={(e) => {
                          const value = Number(e.target.value);
                          updateEntry(entry.id, {
                            horasPorFuncao: {
                              ...entry.horasPorFuncao,
                              [func]: { ...hours, [kind]: Number.isFinite(value) ? Math.max(0, value) : 0 },
                            },
                          });
                        }}
                        className={`${styles.input} min-h-11 disabled:opacity-40 disabled:cursor-not-allowed`}
                        placeholder="0"
                      />
                    </div>
                  ))}
                  <div className="order-4 col-span-2 min-w-0 text-body-xs text-neutral-600 dark:text-neutral-400 sm:order-none sm:col-span-1">
                    <span className="block">Subtotal bruto</span>
                    <output aria-label={`${func.toUpperCase()} — Subtotal bruto`} className="block py-3 font-mono font-semibold text-neutral-800 dark:text-neutral-200 break-words">
                      {!calculationReady ? 'Atualizando…' : detail
                        ? detail.heTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
                        : 'Aguardando cálculo…'}
                    </output>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remover ${func.toUpperCase()}`}
                    onClick={() => removeFunction(func)}
                    className="order-2 min-h-11 justify-self-end rounded-lg px-3 text-body-xs font-semibold text-error-700 hover:bg-error-50 dark:text-error-300 dark:hover:bg-error-950/30 sm:order-none sm:justify-self-start"
                  >
                    Remover
                  </button>
                </div>
                {nightOvertimeEnabled && entry.incluirNoturno && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    {(['qtd50Noturna', 'qtd100Noturna'] as const).map((kind, index) => (
                      <div key={kind}>
                        <label htmlFor={`${fieldId}-${func}-${kind}`} className={styles.label}>
                          {index === 0 ? 'HE 50% Noturna' : 'HE 100% Noturna'}
                        </label>
                        <input
                          id={`${fieldId}-${func}-${kind}`}
                          type="number"
                          min="0"
                          step="any"
                          value={hours[kind] || ''}
                          disabled={!inCatalog || (calculationReady && !eligible)}
                          readOnly={!calculationReady}
                          aria-label={`${func.toUpperCase()} — ${index === 0 ? 'HE 50% Noturna' : 'HE 100% Noturna'}`}
                          onChange={(e) => {
                            const value = Number(e.target.value);
                            updateEntry(entry.id, {
                              horasPorFuncao: {
                                ...entry.horasPorFuncao,
                                [func]: { ...hours, [kind]: Number.isFinite(value) ? Math.max(0, value) : 0 },
                              },
                            });
                          }}
                          className={`${styles.input} min-h-11 disabled:opacity-40 disabled:cursor-not-allowed`}
                          placeholder="0"
                        />
                      </div>
                    ))}
                  </div>
                )}
                {!inCatalog && <p className="text-body-xs text-warning-700 dark:text-warning-300">Função indisponível no catálogo. Revise este lançamento.</p>}
                {inCatalog && calculationReady && !eligible && <p className="text-body-xs text-neutral-500 dark:text-neutral-400">Sem diferença de substituição. Horas preservadas, sem valor neste modo.</p>}
              </div>
            );
          })}
        </div>
      </div>
      {nightOvertimeSection}
    </div>
  );
};
