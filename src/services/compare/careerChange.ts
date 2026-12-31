import type { AdjustmentScheduleEntry, CourtConfig } from '../../types';
import { toCurrencyCents } from '../../utils/calculations';
import type { PensionRegimeGroup } from '../../utils/pensionRegimeStatus';
import {
  getCompetenceBounds,
  parseReferencePointFromKey,
  pickBestKeyByReference,
  pickBestMenuOptionByReference,
} from '../../utils/referenceDateUtils';
import { brazilianDate, formatPercentRate } from '../../components/Content/formatters';
import {
  resolveFederalComparisonSelection,
  type ComparisonActivityGratification,
} from './careerComparison';
import {
  buildQuickSimulationState,
  calculateQuickSimulation,
  isResolvedQuickMonth,
  resolveQuickSimulationMonth,
  resolveQuickSimulationSelection,
} from './quickComparison';

type DatedPeriod = AdjustmentScheduleEntry & { date: string };

export interface CareerProgressionInput {
  cargo: string;
  padrao: string;
  /** Mês anual (1 a 12) em que ocorre a progressão ou promoção. */
  progressionMonth: number;
  funcao?: string;
  aqTitle?: number;
  aqTraining?: number;
  gratEspecificaTipo?: ComparisonActivityGratification;
  incidirPSSGrat?: boolean;
  regimePrev: PensionRegimeGroup;
  dependentes: number;
  today?: string;
}

export interface CareerTimelineStep {
  competence: string;
  label: string;
  eventLabel: string;
  padrao: string;
  padraoLabel: string;
  period: number;
  isPromotion: boolean;
  isAdjustment: boolean;
}

export interface CareerTimelineRow extends CareerTimelineStep {
  bruto: number;
  descontos: number;
  liquido: number;
  diffFromCurrent: number;
  usesFallbackTaxTables: boolean;
}

function registeredPeriods(config: CourtConfig) {
  const periods: DatedPeriod[] = [];
  for (const entry of [...(config.adjustment_schedule ?? [])].sort((a, b) => a.period - b.period)) {
    const date = entry.date;
    const timestamp = date && Date.parse(date);
    if (
      entry.status !== 'promulgated' ||
      entry.vetoed ||
      !Number.isFinite(entry.percentage) ||
      !Number.isFinite(entry.period) ||
      typeof timestamp !== 'number' ||
      !Number.isFinite(timestamp) ||
      !date ||
      new Date(timestamp).toISOString().slice(0, 10) !== date ||
      periods.some((period) => period.period === entry.period || period.date >= date)
    ) break;
    periods.push({ ...entry, date });
  }
  return periods;
}

const classPrefix = (code: string) => code.match(/^[A-Z]+/i)?.[0].toUpperCase() ?? '';
const formatCompetenceLabel = (competence: string) => {
  const [year, month] = competence.split('-');
  return `${month}/${year}`;
};

/**
 * Resolve as tabelas de tributos/benefícios para um mês da linha do tempo.
 * Para meses futuros além de `bounds.max`, reaproveita as últimas tabelas cadastradas.
 */
function resolveTimelineMonth(config: CourtConfig, competence: string, period: number) {
  const resolved = resolveQuickSimulationMonth(config, competence);
  if (isResolvedQuickMonth(resolved)) {
    return {
      date: resolved.date,
      period,
      tabelaPSS: resolved.tabelaPSS,
      tabelaIR: resolved.tabelaIR,
      usesFallbackTaxTables: Boolean('usesFallbackTaxTables' in resolved && resolved.usesFallbackTaxTables),
    };
  }
  const [year, month] = competence.split('-').map(Number);
  const bounds = getCompetenceBounds(config);
  if (bounds.min && (year < bounds.min.year || (year === bounds.min.year && month < bounds.min.month))) {
    return undefined;
  }
  const tabelaPSS = pickBestKeyByReference(Object.keys(config.historico_pss ?? {}), year, month);
  const tabelaIR = pickBestKeyByReference(Object.keys(config.historico_ir ?? {}), year, month);
  const food = pickBestMenuOptionByReference(config.menus?.food_allowance ?? [], year, month);
  const foodStart = food && parseReferencePointFromKey(food.label);
  const hasFood = Boolean(food && Number.isFinite(food.value) && food.value >= 0 && foodStart);
  if (!tabelaPSS || !tabelaIR || !hasFood) return undefined;
  return {
    date: `${competence}-01`,
    period,
    tabelaPSS,
    tabelaIR,
    usesFallbackTaxTables: true,
  };
}

export function resolveCareerProgression(config: CourtConfig, input: CareerProgressionInput) {
  const today = input.today ?? brazilianDate();
  const todayCompetence = today.slice(0, 7);
  const [currentYear, currentMonth] = todayCompetence.split('-').map(Number);
  const periods = registeredPeriods(config);
  const currentPeriodEntry = [...periods].reverse().find((entry) => entry.date <= today) ?? periods[0];
  const currentPeriod = currentPeriodEntry?.period;
  const fallbackMonth = currentPeriod === undefined ? undefined : resolveTimelineMonth(config, todayCompetence, currentPeriod);

  const quickFields = fallbackMonth
    ? resolveQuickSimulationSelection(config, {
        cargo: input.cargo,
        padrao: input.padrao,
        funcao: input.funcao,
        aqTitle: input.aqTitle,
        aqTraining: input.aqTraining,
        gratEspecificaTipo: input.gratEspecificaTipo,
        incidirPSSGrat: input.incidirPSSGrat,
      }, fallbackMonth)
    : undefined;
  const federal = currentPeriod === undefined
    ? undefined
    : resolveFederalComparisonSelection(config, {
        cargo: input.cargo,
        padrao: input.padrao,
        funcao: input.funcao,
        aqTitle: input.aqTitle,
        aqTraining: input.aqTraining,
        gratEspecificaTipo: input.gratEspecificaTipo,
        incidirPSSGrat: input.incidirPSSGrat,
      }, currentPeriod);

  const options = quickFields?.options ?? federal?.options;
  const selection = quickFields?.selection ?? federal?.selection;
  const activityGratification = quickFields?.activityGratification;
  const standards = options
    ? [...options.padroes].sort((a, b) => a.value.localeCompare(b.value, 'pt-BR', { numeric: true }))
    : [];
  const startIndex = selection ? standards.findIndex((item) => item.value === selection.padrao) : -1;
  const progMonth = Math.min(12, Math.max(1, Math.floor(Number(input.progressionMonth) || currentMonth)));

  const reason = currentPeriod === undefined
    ? 'Não há cronograma salarial promulgado cadastrado para este órgão.'
    : !fallbackMonth
      ? 'Não há tabelas disponíveis para calcular a situação atual deste órgão.'
      : startIndex < 0
        ? 'Escolha o cargo e o padrão atual.'
        : undefined;

  const steps: CareerTimelineStep[] = [];
  if (!reason && selection && currentPeriod !== undefined && startIndex >= 0) {
    type EventEntry = {
      competence: string;
      padrao?: string;
      period?: number;
      adjustmentPct?: number;
      isPromotion?: boolean;
    };
    const eventMap = new Map<string, EventEntry>();
    const upsert = (competence: string) => {
      const existing = eventMap.get(competence) ?? { competence };
      eventMap.set(competence, existing);
      return existing;
    };

    for (const adj of periods) {
      if (adj.date <= today || adj.percentage === 0) continue;
      const comp = adj.date.slice(0, 7);
      const entry = upsert(comp);
      entry.period = adj.period;
      entry.adjustmentPct = adj.percentage;
    }

    let nextYear = progMonth > currentMonth ? currentYear : currentYear + 1;
    for (let idx = startIndex + 1; idx < standards.length; idx += 1) {
      const comp = `${nextYear}-${String(progMonth).padStart(2, '0')}`;
      const prevCode = standards[idx - 1].value;
      const nextCode = standards[idx].value;
      const entry = upsert(comp);
      entry.padrao = nextCode;
      entry.isPromotion = classPrefix(prevCode) !== classPrefix(nextCode);
      nextYear += 1;
    }

    let activePadrao = standards[startIndex].value;
    let activePeriod = currentPeriod;
    steps.push({
      competence: todayCompetence,
      label: formatCompetenceLabel(todayCompetence),
      eventLabel: 'Situação atual',
      padrao: activePadrao,
      padraoLabel: standards[startIndex].label,
      period: activePeriod,
      isPromotion: false,
      isAdjustment: false,
    });

    const sortedEvents = [...eventMap.values()].sort((a, b) => a.competence.localeCompare(b.competence));
    for (const event of sortedEvents) {
      const labels: string[] = [];
      if (event.padrao) {
        activePadrao = event.padrao;
        labels.push(event.isPromotion ? 'Promoção' : 'Progressão');
      }
      if (event.period !== undefined && event.adjustmentPct !== undefined) {
        activePeriod = event.period;
        labels.push(`Reajuste (${formatPercentRate(event.adjustmentPct, 'ratio')})`);
      }
      const stdLabel = standards.find((item) => item.value === activePadrao)?.label ?? activePadrao;
      steps.push({
        competence: event.competence,
        label: formatCompetenceLabel(event.competence),
        eventLabel: labels.join(' + '),
        padrao: activePadrao,
        padraoLabel: stdLabel,
        period: activePeriod,
        isPromotion: Boolean(event.isPromotion),
        isAdjustment: event.adjustmentPct !== undefined,
      });
    }
  }

  const calculateTimeline = !reason && selection && options && steps.length > 0
    ? async (): Promise<CareerTimelineRow[]> => {
        const rows: CareerTimelineRow[] = [];
        let baseNetCents = 0;
        for (const [index, step] of steps.entries()) {
          const month = resolveTimelineMonth(config, step.competence, step.period);
          if (!month) {
            throw new Error(`Não há tabelas disponíveis para calcular ${step.label}.`);
          }
          const state = buildQuickSimulationState(
            config,
            {
              cargo: selection.cargo,
              padrao: step.padrao,
              funcao: selection.funcao,
              aqTitle: selection.aqTitle ?? 0,
              aqTraining: selection.aqTraining ?? 0,
              gratEspecificaTipo: selection.gratEspecificaTipo ?? '0',
              incidirPSSGrat: Boolean(selection.incidirPSSGrat),
            },
            { regimePrev: input.regimePrev, dependentes: input.dependentes },
            month
          );
          const result = await calculateQuickSimulation(config.orgSlug ?? '', config, state);
          const netCents = toCurrencyCents(result.payrollNet);
          if (index === 0) baseNetCents = netCents;
          rows.push({
            ...step,
            bruto: result.payrollCredits,
            descontos: result.payrollDebits,
            liquido: result.payrollNet,
            diffFromCurrent: (netCents - baseNetCents) / 100,
            usesFallbackTaxTables: month.usesFallbackTaxTables,
          });
        }
        return rows;
      }
    : undefined;

  return {
    options,
    selection,
    activityGratification,
    standards,
    steps,
    reason,
    calculateTimeline,
  };
}
