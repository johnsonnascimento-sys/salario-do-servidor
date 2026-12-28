import { IrEaCompetencias, getDefaultEaCompetencia } from '../IrEaCompetencias';
import { GAACTA_OVERTIME_NO_RULE } from '../../../utils/gaactaTexts';
import React from 'react';
import { AlertTriangle, SlidersHorizontal } from 'lucide-react';
import { IR_OPTIONS, IR_SUMMARY, TaxAdjustmentPanel, TaxChoices } from '../TaxAdjustmentPanel';
import { CalculatorState, CourtConfig, OvertimeEntry } from '../../../types';
import type { OvertimeFunctionDetail } from '../../../types/irEa';
import { formatNightShiftRule } from '../../../utils/nightShiftLabels';
import { cededOvertimeRule } from '../../../services/agency/engine/modules/overtimeCalculations';
import { resolveOrgCapabilities } from '../../../services/config/orgCapabilities';
import { OvertimeSubstitutionSection } from '../OvertimeSubstitutionSection';
import { OvertimeCustomizePanel } from '../OvertimeCustomizePanel';
import { OvertimeNightSection } from '../OvertimeNightSection';

interface OvertimeCardProps {
  entry: OvertimeEntry;
  updateEntry: (id: string, patch: Partial<OvertimeEntry>) => void;
  functionKeys: string[];
  eligibleFunctionKeys?: string[];
  functionDetails?: OvertimeFunctionDetail[];
  grossTotal?: number;
  calculationReady?: boolean;
  baseItems?: Array<{ key: string; label: string; valor: number; selecionado: boolean }>;
  baseTotal?: number;
  competenciaReferencia: string;
  styles: any;
  courtConfig?: CourtConfig;
  gratEspecificaTipo?: string;
  gaactaAtivo?: boolean;
  gaactaRecesso?: boolean;
  noturnoBloqueadoPorFuncao?: boolean;
  horas50NoturnasComputadas?: number;
  horas100NoturnasComputadas?: number;
  commissionProfile?: CalculatorState['commissionProfile'];
  funcao?: string;
  updateCommissionProfile?: (profile: CalculatorState['commissionProfile']) => void;
}

export const OvertimeCard: React.FC<OvertimeCardProps> = ({
  entry: savedEntry,
  updateEntry: saveEntry,
  functionKeys,
  eligibleFunctionKeys = [],
  functionDetails = [],
  grossTotal = 0,
  calculationReady = true,
  baseItems = [],
  competenciaReferencia,
  styles,
  courtConfig,
  gratEspecificaTipo,
  gaactaAtivo,
  gaactaRecesso,
  noturnoBloqueadoPorFuncao = false,
  horas50NoturnasComputadas,
  horas100NoturnasComputadas,
  commissionProfile,
  funcao = '',
  updateCommissionProfile,
}) => {
  const fieldId = React.useId();
  const [taxOpen, setTaxOpen] = React.useState(Boolean(savedEntry.isEA || savedEntry.excluirIR));
  const [draft, setDraft] = React.useState<OvertimeEntry | null>(null);
  const [dismissedGaactaWarning, setDismissedGaactaWarning] = React.useState(false);
  const [functionToAdd, setFunctionToAdd] = React.useState('');
  const functionSelectRef = React.useRef<HTMLSelectElement>(null);
  const firstHoursRefs = React.useRef<Record<string, HTMLInputElement | null>>({});
  const addedFunctionRef = React.useRef<string | null>(null);
  const focusFunctionSelectRef = React.useRef(false);
  const cardContentRef = React.useRef<HTMLDivElement>(null);
  const wasEditing = React.useRef(false);

  React.useLayoutEffect(() => {
    const isEditing = Boolean(draft);
    if (isEditing !== wasEditing.current) {
      cardContentRef.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
      wasEditing.current = isEditing;
    }
  }, [Boolean(draft)]);

  const entry = draft ?? savedEntry;
  const irRegime = entry.excluirIR ? 'excluir' : entry.isEA ? 'rra' : 'mensal';
  const updateEntry = (id: string, patch: Partial<OvertimeEntry>) => {
    if (draft) setDraft((current) => (current ? { ...current, ...patch } : current));
    else saveEntry(id, patch);
  };

  const usarSubstituicaoFuncao = Boolean(entry.usarSubstituicaoFuncao);
  const selectedFunctions = Object.keys(entry.horasPorFuncao || {});
  const availableFunctions = functionKeys.filter((func) => !selectedFunctions.includes(func));
  const canAddFunction = calculationReady && availableFunctions.some((func) => eligibleFunctionKeys.includes(func));

  React.useLayoutEffect(() => {
    if (focusFunctionSelectRef.current && canAddFunction) {
      functionSelectRef.current?.focus();
      focusFunctionSelectRef.current = false;
    }
  }, [canAddFunction, entry.horasPorFuncao]);

  React.useLayoutEffect(() => {
    const func = addedFunctionRef.current;
    if (func && selectedFunctions.includes(func) && !firstHoursRefs.current[func]?.disabled) {
      firstHoursRefs.current[func]?.focus();
      addedFunctionRef.current = null;
    }
  }, [entry.horasPorFuncao]);

  const addFunction = () => {
    if (!calculationReady || !availableFunctions.includes(functionToAdd) || !eligibleFunctionKeys.includes(functionToAdd)) return;
    addedFunctionRef.current = functionToAdd;
    focusFunctionSelectRef.current = false;
    updateEntry(entry.id, { horasPorFuncao: { ...entry.horasPorFuncao, [functionToAdd]: { qtd50: 0, qtd100: 0 } } });
    setFunctionToAdd('');
  };

  const removeFunction = (func: string) => {
    const next = { ...entry.horasPorFuncao };
    delete next[func];
    focusFunctionSelectRef.current = true;
    updateEntry(entry.id, { horasPorFuncao: next });
  };

  const { overtime: overtimeCaps, nightShiftHelp } = resolveOrgCapabilities(courtConfig);
  const defaultDivisor = overtimeCaps.defaultDivisor;
  const defaultJornada = overtimeCaps.defaultWeeklyHours;
  const currentDivisor = entry.divisor && entry.divisor > 0 ? entry.divisor : defaultDivisor;

  const [referenceMonth, referenceYear] = competenciaReferencia.split('/');
  const cededRule = cededOvertimeRule(courtConfig, commissionProfile, funcao, `${referenceYear}-${referenceMonth}`, entry);

  const nightOvertimeEnabled = Boolean(courtConfig?.nightShift?.enabled && courtConfig.nightShift.applyToOvertime);
  const isNightBlocked = noturnoBloqueadoPorFuncao || (usarSubstituicaoFuncao && courtConfig?.nightShift?.blockForCommissioned !== false);
  const nightOvertimeSection = nightOvertimeEnabled ? (
    <OvertimeNightSection
      fieldId={fieldId}
      entry={entry}
      usarSubstituicaoFuncao={usarSubstituicaoFuncao}
      isNightBlocked={isNightBlocked}
      nightRule={formatNightShiftRule(courtConfig?.nightShift)}
      commissionBlockTitle={nightShiftHelp.commissionBlockTitle}
      horas50NoturnasComputadas={horas50NoturnasComputadas}
      horas100NoturnasComputadas={horas100NoturnasComputadas}
      updateEntry={updateEntry}
      styles={styles}
    />
  ) : null;

  const totalHoras: number = usarSubstituicaoFuncao
    ? Object.entries((entry.horasPorFuncao || {}) as Record<string, { qtd50?: number; qtd100?: number; qtd50Noturna?: number; qtd100Noturna?: number }>).reduce(
        (acc: number, [key, h]) => acc + (eligibleFunctionKeys.includes(key)
          ? (Number(h?.qtd50) || 0) + (Number(h?.qtd100) || 0) +
            (nightOvertimeEnabled && entry.incluirNoturno
              ? (Number(h?.qtd50Noturna) || 0) + (Number(h?.qtd100Noturna) || 0)
              : 0)
          : 0),
        0
      )
    : (Number(entry.qtd50) || 0) + (Number(entry.qtd100) || 0) +
      (nightOvertimeEnabled && entry.incluirNoturno
        ? (horas50NoturnasComputadas ?? (Number(entry.qtd50Noturna) || 0)) +
          (horas100NoturnasComputadas ?? (Number(entry.qtd100Noturna) || 0))
        : 0);

  const tetoHoras = entry.emRecesso && overtimeCaps.recessMonthlyHourCap
    ? overtimeCaps.recessMonthlyHourCap
    : overtimeCaps.monthlyHourCap;
  const isExcedido = tetoHoras !== undefined && totalHoras > tetoHoras;
  const capNotice = entry.emRecesso && overtimeCaps.capNoticeRecess
    ? overtimeCaps.capNoticeRecess
    : overtimeCaps.capNoticeRegular;

  const isStandardPreset = (hours?: number, div?: number): string | null => {
    const matched = overtimeCaps.weeklyHoursPresets.find((preset) => preset.hours === hours && preset.divisor === div);
    return matched ? String(matched.hours) : null;
  };

  const getJornadaOption = (): string => {
    if (entry.jornadaPersonalizada === true) return 'custom';
    if (entry.jornadaPersonalizada === false) {
      return isStandardPreset(entry.jornadaSemanal, currentDivisor) ?? String(defaultJornada);
    }
    if (entry.jornadaSemanal !== undefined) {
      return isStandardPreset(entry.jornadaSemanal, currentDivisor) ?? 'custom';
    }
    if (entry.divisor !== undefined) {
      return isStandardPreset(defaultJornada, entry.divisor) ?? 'custom';
    }
    return String(defaultJornada);
  };

  const selectedOption = getJornadaOption();

  const handleJornadaChange = (val: string) => {
    const matched = overtimeCaps.weeklyHoursPresets.find((preset) => String(preset.hours) === val);
    if (matched) {
      updateEntry(entry.id, { jornadaPersonalizada: false, jornadaSemanal: matched.hours, divisor: matched.divisor });
    } else if (val === 'custom') {
      const j = entry.jornadaSemanal || defaultJornada || undefined;
      const d = entry.divisor || (j ? Math.round((j / 6) * 30 * 100) / 100 : undefined);
      updateEntry(entry.id, { jornadaPersonalizada: true, jornadaSemanal: j, divisor: d });
    }
  };

  const handleCustomJornadaChange = (valStr: string) => {
    if (valStr === '') {
      updateEntry(entry.id, { jornadaPersonalizada: true, jornadaSemanal: undefined });
      return;
    }
    const j = Number(valStr);
    if (isNaN(j) || j < 0) return;
    const d = j > 0 ? Math.round((j / 6) * 30 * 100) / 100 : 0;
    updateEntry(entry.id, { jornadaPersonalizada: true, jornadaSemanal: j, divisor: d > 0 ? d : undefined });
  };

  const handleDivisorChange = (raw: string) => {
    if (raw === '') {
      updateEntry(entry.id, { divisor: undefined, jornadaPersonalizada: true });
      return;
    }
    const div = Number(raw);
    if (isNaN(div) || div < 0) return;
    updateEntry(entry.id, { divisor: div > 0 ? div : undefined, jornadaPersonalizada: true });
  };

  return (
    <div ref={cardContentRef} className="space-y-4 scroll-mt-4">
      {!draft && (
        <>
          <div className="space-y-4">
            {gaactaAtivo && !overtimeCaps.gaactaIncompatibilityReference && (
              <p className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-body-xs text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300">
                {overtimeCaps.gaactaCumulationNote ?? GAACTA_OVERTIME_NO_RULE}
              </p>
            )}
            {gaactaAtivo && !gaactaRecesso && overtimeCaps.gaactaIncompatibilityReference && !dismissedGaactaWarning && (
              <div className="p-3 rounded-xl bg-error-50 dark:bg-error-950/30 border border-error-200 dark:border-error-800/60 text-body-xs text-error-800 dark:text-error-300 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-error-600 dark:text-error-400" />
                <div className="flex-1 space-y-0.5">
                  <span className="font-bold text-body-xs block text-error-900 dark:text-error-200">
                    Incompatibilidade Legal ({overtimeCaps.gaactaIncompatibilityReference})
                  </span>
                  <p className="text-body-xs text-error-800 dark:text-error-300">
                    O acúmulo da GAACTA é incompatível com a prestação de serviço extraordinário. Em período concomitante, o servidor deverá <strong>optar</strong> entre a GAACTA e o serviço extraordinário (salvo no período do recesso judiciário).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedGaactaWarning(true)}
                  className="shrink-0 font-semibold underline underline-offset-2 hover:no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-error-600"
                  aria-label="Fechar alerta de incompatibilidade com a GAACTA"
                >
                  Fechar
                </button>
              </div>
            )}
            {(gratEspecificaTipo === 'pericia' || gratEspecificaTipo === 'projeto') && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-700/60 text-body-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                <p><strong>Vedação legal (Lei nº 13.316/2016, art. 16, § 3º):</strong> a {gratEspecificaTipo === 'pericia' ? 'Gratificação de Perícia' : 'Gratificação de Projeto'} não pode ser percebida cumulativamente com horas extras.</p>
              </div>
            )}
            {isExcedido && (
              <div className="p-3 rounded-xl bg-warning-50 dark:bg-warning-950/30 border border-warning-200 dark:border-warning-800/60 text-body-xs text-warning-800 dark:text-warning-300 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-warning-600 dark:text-warning-400" />
                <div className="space-y-0.5">
                  <span className="font-bold text-body-xs block text-warning-900 dark:text-warning-200">Atenção ao limite regulamentar:</span>
                  <p className="text-body-xs text-warning-800 dark:text-warning-300">
                    O total lançado ({totalHoras}h) excede o teto mensal de <strong>{tetoHoras} horas</strong> estabelecido {capNotice}. O cálculo é realizado integralmente para acomodar passivos e acertos retroativos.
                  </p>
                </div>
              </div>
            )}
          </div>

          {overtimeCaps.notice && <p className="text-body-xs text-neutral-500 dark:text-neutral-400">{overtimeCaps.notice}</p>}

          {cededRule && commissionProfile?.kind === 'external' && (
            <div>
              <label htmlFor={`${fieldId}-ceded-origin`} className={styles.label}>Remuneração do órgão de origem</label>
              <input
                id={`${fieldId}-ceded-origin`}
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                className={styles.input}
                value={commissionProfile.overtimeOriginRemuneration ?? ''}
                onChange={(e) => updateCommissionProfile?.({
                  ...commissionProfile,
                  overtimeOriginRemuneration: e.target.value === '' ? undefined : Number(e.target.value),
                })}
              />
              <p className="mt-1 text-body-xs text-neutral-600 dark:text-neutral-300">
                Informe o valor do contracheque de origem, sem férias e 13º. Ele entra só na base das horas extras ({cededRule.reference}).
              </p>
            </div>
          )}

          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <div className="flex flex-col gap-1">
              <label className={styles.checkboxLabel}>
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={usarSubstituicaoFuncao}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    updateEntry(entry.id, {
                      usarSubstituicaoFuncao: checked,
                      qtd50: checked ? 0 : entry.qtd50,
                      qtd100: checked ? 0 : entry.qtd100,
                      horasPorFuncao: entry.horasPorFuncao || {},
                    });
                  }}
                />
                <span>Calcular horas extras durante substituição de função</span>
              </label>
              {usarSubstituicaoFuncao && (
                <p className="pl-6 text-body-xs text-neutral-500 dark:text-neutral-400">
                  Informe as horas correspondentes a cada função ou cargo substituído.
                </p>
              )}
            </div>
          </div>

          {!usarSubstituicaoFuncao ? (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor={`${fieldId}-field-4`} className={styles.label}>Qtd. Horas (50%)</label>
                  <input
                    id={`${fieldId}-field-4`}
                    type="number"
                    className={styles.input}
                    min={0}
                    value={entry.qtd50 || ''}
                    onChange={(e) => updateEntry(entry.id, { qtd50: Math.max(0, Number(e.target.value) || 0) })}
                  />
                </div>
                <div>
                  <label htmlFor={`${fieldId}-field-5`} className={styles.label}>Qtd. Horas (100%)</label>
                  <input
                    id={`${fieldId}-field-5`}
                    type="number"
                    className={styles.input}
                    min={0}
                    value={entry.qtd100 || ''}
                    onChange={(e) => updateEntry(entry.id, { qtd100: Math.max(0, Number(e.target.value) || 0) })}
                  />
                </div>
              </div>

              {nightOvertimeSection}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-200 pt-3 dark:border-neutral-700">
                <span className="text-body-xs text-neutral-600 dark:text-neutral-400">Subtotal bruto</span>
                <output aria-label="Subtotal bruto de horas extras" className="font-mono text-body font-semibold text-neutral-900 dark:text-neutral-100">
                  {calculationReady ? grossTotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Atualizando…'}
                </output>
              </div>
            </div>
          ) : (
            <OvertimeSubstitutionSection
              fieldId={fieldId}
              entry={entry}
              functionKeys={functionKeys}
              eligibleFunctionKeys={eligibleFunctionKeys}
              functionDetails={functionDetails}
              calculationReady={calculationReady}
              functionToAdd={functionToAdd}
              setFunctionToAdd={setFunctionToAdd}
              functionSelectRef={functionSelectRef}
              firstHoursRefs={firstHoursRefs}
              canAddFunction={canAddFunction}
              selectedFunctions={selectedFunctions}
              availableFunctions={availableFunctions}
              addFunction={addFunction}
              removeFunction={removeFunction}
              updateEntry={updateEntry}
              nightOvertimeSection={nightOvertimeSection}
              gratEspecificaTipo={gratEspecificaTipo}
              styles={styles}
            />
          )}

          <TaxAdjustmentPanel open={taxOpen} onToggle={setTaxOpen} summary={IR_SUMMARY[irRegime]}>
            <TaxChoices
              title="Imposto de Renda (IR)"
              name={`${fieldId}-tributacao`}
              value={irRegime}
              options={IR_OPTIONS}
              onChange={(value) =>
                updateEntry(entry.id, {
                  isEA: value === 'rra',
                  excluirIR: value === 'excluir',
                  competenciasEA: value === 'rra' && !entry.competenciasEA?.length
                    ? [getDefaultEaCompetencia(competenciaReferencia)]
                    : entry.competenciasEA,
                })
              }
            />
            {irRegime === 'rra' && (
              <IrEaCompetencias
                compact
                tipo="horas_extras"
                value={entry.competenciasEA}
                onChange={(competenciasEA) => updateEntry(entry.id, { competenciasEA })}
                styles={styles}
                competenciaReferencia={competenciaReferencia}
              />
            )}
          </TaxAdjustmentPanel>
          <div className="flex justify-end border-t border-neutral-200 pt-4 dark:border-neutral-700">
            <button
              type="button"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-neutral-300 px-4 py-2 text-body font-semibold dark:border-neutral-600"
              onClick={() => setDraft(structuredClone(savedEntry))}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />Personalizar cálculo
            </button>
          </div>
        </>
      )}

      {draft && (
        <OvertimeCustomizePanel
          fieldId={fieldId}
          draft={draft}
          selectedOption={selectedOption}
          currentDivisor={currentDivisor}
          defaultDivisor={defaultDivisor}
          overtimeCaps={overtimeCaps}
          baseItems={baseItems}
          handleJornadaChange={handleJornadaChange}
          handleDivisorChange={handleDivisorChange}
          handleCustomJornadaChange={handleCustomJornadaChange}
          onToggleBasePart={(key, checked) =>
            setDraft((current) =>
              current ? { ...current, composicaoBase: { ...current.composicaoBase, [key]: checked } } : current
            )
          }
          onCancel={() => setDraft(null)}
          onApply={() => {
            saveEntry(savedEntry.id, {
              composicaoBase: draft.composicaoBase,
              jornadaPersonalizada: draft.jornadaPersonalizada,
              jornadaSemanal: draft.jornadaSemanal,
              divisor: draft.divisor,
            });
            setDraft(null);
          }}
          styles={styles}
        />
      )}
    </div>
  );
};
