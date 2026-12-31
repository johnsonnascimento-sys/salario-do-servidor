import type { AdjustmentScheduleEntry, CourtConfig } from '../../types';
import { toCurrencyCents } from '../../utils/calculations';
import type { PensionRegimeGroup } from '../../utils/pensionRegimeStatus';
import { resolveFederalComparisonSelection } from './careerComparison';
import {
  buildQuickSimulationState,
  calculateQuickSimulation,
  isResolvedQuickMonth,
  resolveQuickSimulationMonth,
} from './quickComparison';

type DatedPeriod = AdjustmentScheduleEntry & { date: string };

interface CareerChangeInput {
  competence: string;
  cargo: string;
  origin: string;
  destination: string;
  adjustmentDate: string;
  mode: 'progression' | 'adjustment';
  regimePrev: PensionRegimeGroup;
  dependentes: number;
}

function registeredPeriods(config: CourtConfig) {
  const periods: DatedPeriod[] = [];
  for (const entry of [...(config.adjustment_schedule ?? [])].sort((a, b) => a.period - b.period)) {
    // O motor aplica o cronograma cumulativamente pelo período. Depois de uma
    // parcela incerta, avançar poderia incorporá-la ao líquido.
    const date = entry.date;
    const timestamp = date && Date.parse(date);
    if (entry.status !== 'promulgated' || entry.vetoed || !Number.isFinite(entry.percentage) ||
        !Number.isFinite(entry.period) || typeof timestamp !== 'number' || !Number.isFinite(timestamp) ||
        !date || new Date(timestamp).toISOString().slice(0, 10) !== date ||
        periods.some(period => period.period === entry.period || period.date >= date)) break;
    periods.push({ ...entry, date });
  }
  return periods;
}

export function resolveCareerChange(config: CourtConfig, input: CareerChangeInput) {
  const periods = registeredPeriods(config);
  const adjustments = periods.flatMap((after, index) => index > 0 && after.percentage !== 0
    ? [{ before: periods[index - 1], after }]
    : []);
  const adjustment = adjustments.find(({ after }) => after.date === input.adjustmentDate);
  const resolvedMonth = resolveQuickSimulationMonth(config, input.competence);
  const month = isResolvedQuickMonth(resolvedMonth) ? resolvedMonth : undefined;
  const usesFallbackTaxTables = Boolean(
    'usesFallbackTaxTables' in resolvedMonth && resolvedMonth.usesFallbackTaxTables
  );
  const reference = month ? periods.find(entry => entry.period === month.period) : undefined;
  const reason = resolvedMonth.message ?? (!reference ? 'O período salarial deste mês precisa ser confirmado no cadastro.' : undefined);
  const [before, after] = input.mode === 'adjustment'
    ? [adjustment?.before, adjustment?.after]
    : [reference, reference];
  const period = before?.period ?? reference?.period ?? periods[0]?.period;
  const options = period === undefined ? undefined : resolveFederalComparisonSelection(config, { cargo: input.cargo }, period).options;
  const cargos = options?.cargos ?? [];
  const standards = options?.cargos.some(cargo => cargo.value === input.cargo)
    ? [...options.padroes].sort((a, b) => a.value.localeCompare(b.value, 'pt-BR', { numeric: true }))
    : [];
  const originIndex = standards.findIndex(standard => standard.value === input.origin);
  const destinations = originIndex < 0 ? [] : standards.slice(originIndex + 1);
  const destination = input.mode === 'adjustment' ? standards[originIndex]
    : destinations.find(standard => standard.value === input.destination);

  const change = !reason && month && options && before && after && originIndex >= 0 && destination ? {
    before, after, origin: standards[originIndex], destination,
    calculate: async () => {
      const calculate = (period: number, padrao: string) => calculateQuickSimulation(
        config.orgSlug ?? '', config, buildQuickSimulationState(config, {
          cargo: input.cargo, padrao, funcao: options.noFunctionCode, aqTitle: 0, aqTraining: 0,
          gratEspecificaTipo: '0', incidirPSSGrat: false,
        }, { regimePrev: input.regimePrev, dependentes: input.dependentes }, { ...month, period })
      );
      const [previous, next] = await Promise.all([
        calculate(before.period, input.origin), calculate(after.period, destination.value),
      ]);
      return {
        before: previous.payrollNet,
        after: next.payrollNet,
        difference: (toCurrencyCents(next.payrollNet) - toCurrencyCents(previous.payrollNet)) / 100,
      };
    },
  } : undefined;

  return { cargos, standards, destinations, adjustments, reason, usesFallbackTaxTables, change };
}
