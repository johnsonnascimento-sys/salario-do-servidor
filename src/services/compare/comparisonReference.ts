import type { CourtConfig } from '../../types/config';
import { mapStateToAgencyParams } from '../agency/adapters/stateToParams';
import { calculateOvertime } from '../agency/engine/modules/overtimeCalculations';
import { getGaactaVersions, isGaactaCommission, resolveGaactaRule } from '../agency/engine/modules/gaactaCalculations';
import { resolveTransportIndemnity } from '../agency/engine/modules/transportIndemnityCalculations';
import { resolveFederalMaxBasicSalary, resolveGeccRule } from '../agency/engine/modules/geccCalculations';
import { calculateThirteenth } from '../agency/engine/modules/thirteenthCalculations';
import { calculateVacation } from '../agency/engine/modules/vacationCalculations';
import { isDailiesEnabled, resolveOrgCapabilities } from '../config/orgCapabilities';
import { resolveAbroadDailyRate } from '../../utils/dailiesAbroad';
import {
  resolveDailiesDailyRate,
  resolveDailiesEmbarkationAdditional,
  resolveDailiesPerDiemLimit,
} from '../../utils/dailiesRules';
import { formatBRL } from '../../components/Content/formatters';
import {
  buildComparisonState,
  type ComparisonPremises,
  type ComparisonSelection,
} from './careerComparison';

export interface ReferenceMoneyValue {
  amount: number | null;
  currency?: 'BRL' | 'USD';
  note?: string;
}

export interface ReferenceTextValue {
  label: string | null;
  note?: string;
}

export interface ComparisonReferenceValues {
  annualNetEstimate: ReferenceMoneyValue;
  overtime50: ReferenceMoneyValue;
  overtime100: ReferenceMoneyValue;
  overtimeMonthlyCap: ReferenceTextValue;
  dailyRate: ReferenceMoneyValue;
  abroadDailyRate: ReferenceMoneyValue;
  embarkationAdditional: ReferenceMoneyValue;
  ownVehiclePerKm: ReferenceMoneyValue;
  transportIndemnity: ReferenceMoneyValue;
  geccHourRate: ReferenceMoneyValue;
  healthAssistance: ReferenceTextValue;
  gaacta: ReferenceTextValue;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

const formatPtPercent = (ratio: number): string => {
  const value = Math.round(ratio * 10000) / 100;
  return `${value.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
};

const resolveHealthAssistance = (
  config: CourtConfig,
  generalRule?: boolean
): ReferenceTextValue => {
  const ha = resolveOrgCapabilities(config).healthAssistance;
  const name = ha.selfManagementName?.trim();
  const note = ha.note?.trim() || undefined;

  if (ha.hasSelfManagement && ha.hasHealthAllowance) {
    return {
      label: name ? `Autogestão (${name}) e auxílio-saúde` : 'Autogestão e auxílio-saúde',
      note,
    };
  }
  if (ha.hasSelfManagement) {
    return {
      label: name ? `Autogestão (${name})` : 'Autogestão',
      note,
    };
  }
  if (ha.hasHealthAllowance) {
    return {
      label: 'Auxílio-saúde',
      note,
    };
  }
  return {
    label: null,
    note: note ?? (generalRule ? 'Varia por tribunal' : undefined),
  };
};

const resolveGaactaReference = (
  config: CourtConfig,
  competence: string,
  funcao: string,
  generalRule?: boolean
): ReferenceTextValue => {
  if (generalRule) {
    return { label: null, note: 'Varia por tribunal' };
  }
  const caps = resolveOrgCapabilities(config);
  if (!caps.specialCompensation.gaactaAvailable) {
    return { label: 'Não prevista' };
  }
  const versions = getGaactaVersions(config, competence);
  if (versions.length === 0) {
    return { label: 'Prevista para CJ' };
  }

  const percentages = new Set<number>();
  for (const version of versions) {
    if (typeof version.percentage === 'number' && Number.isFinite(version.percentage) && version.percentage > 0) {
      percentages.add(version.percentage);
    }
    for (const value of Object.values(version.percentages ?? {})) {
      if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
        percentages.add(value);
      }
    }
  }
  const sorted = [...percentages].sort((a, b) => a - b);
  let rangeText = '';
  if (sorted.length === 1) {
    rangeText = config.gaactaRules?.percentageEditable
      ? `até ${formatPtPercent(sorted[0])}`
      : formatPtPercent(sorted[0]);
  } else if (sorted.length > 1) {
    rangeText = `${formatPtPercent(sorted[0])} a ${formatPtPercent(sorted[sorted.length - 1])}`;
  }

  let note: string | undefined;
  if (isGaactaCommission(funcao)) {
    const resolved = resolveGaactaRule(config, competence, funcao);
    if (resolved) {
      const code = funcao.toUpperCase().replace(/^([A-Z]+)(\d+)$/, '$1-$2');
      note = `Para ${code}: ${formatPtPercent(resolved.percentage)}`;
    }
  }

  return {
    label: rangeText ? `Prevista para CJ (${rangeText})` : 'Prevista para CJ',
    note,
  };
};

const resolveGeccReference = (
  config: CourtConfig,
  competence: string,
  generalRule?: boolean
): ReferenceMoneyValue => {
  if (generalRule) {
    return { amount: null, note: 'Varia por tribunal' };
  }
  const rule = resolveGeccRule(config.gecc, competence);
  if (!rule || !rule.activities.length || !rule.educationLevels.length) {
    return { amount: null };
  }
  const activity = rule.activities.find((item) => item.kind === 'course') ?? rule.activities[0];
  const level = rule.educationLevels.find((item) => item.id === 'graduacao' || item.id === 'superior')
    ?? rule.educationLevels[0];
  const hoursPerUnit = typeof activity.hoursPerUnit === 'number' && Number.isFinite(activity.hoursPerUnit) && activity.hoursPerUnit > 0
    ? activity.hoursPerUnit
    : 1;
  const fixedValue = activity.hourValues?.[level.id];
  let hourValue = 0;
  if (typeof fixedValue === 'number' && Number.isFinite(fixedValue) && fixedValue > 0) {
    hourValue = round2(fixedValue * hoursPerUnit);
  } else {
    const rate = activity.rates?.[level.id] ?? 0;
    const reference = resolveFederalMaxBasicSalary(config.federalMaxBasicSalaryReference, competence);
    if (reference && rate > 0) {
      hourValue = round2((reference.amount * rate) / 100);
    }
  }
  return {
    amount: hourValue > 0 ? hourValue : null,
    note: hourValue > 0 ? `${activity.label} (${level.label})` : undefined,
  };
};

/**
 * Calcula valores e regras locais de referência (fora do bruto e do líquido) usando o motor oficial.
 * Retorna `null` para folhas estaduais (militar e civil).
 */
export async function calculateComparisonReference(
  orgSlug: string,
  config: CourtConfig,
  selection: ComparisonSelection,
  premises: ComparisonPremises,
  options?: { generalRule?: boolean; today?: string; monthlyNet?: number | null }
): Promise<ComparisonReferenceValues | null> {
  if (config.militaryPayroll || config.stateCivilPayroll) return null;

  const state = buildComparisonState(config, selection, premises, options?.today);
  const params = mapStateToAgencyParams(state, orgSlug, config);
  if (premises.vigencia) params.periodo = state.periodo;

  const caps = resolveOrgCapabilities(config);
  const divisor = caps.overtime.defaultDivisor;
  const weekly = caps.overtime.defaultWeeklyHours;
  const overtimeNote = divisor > 0
    ? (weekly > 0 ? `Divisor ${divisor} (${weekly}h/sem)` : `Divisor ${divisor}`)
    : (options?.generalRule ? 'Varia por tribunal' : undefined);

  let overtime50: ReferenceMoneyValue = { amount: null, note: overtimeNote };
  let overtime100: ReferenceMoneyValue = { amount: null, note: overtimeNote };

  if (divisor > 0) {
    const otResult = await calculateOvertime({
      ...params,
      overtimeEntries: [{ id: 'compare-ref', qtd50: 1, qtd100: 1, divisor, isEA: false, excluirIR: false }],
    });
    const entry = otResult.entries[0];
    overtime50 = {
      amount: typeof entry?.valorHora50 === 'number' ? entry.valorHora50 : null,
      note: overtimeNote,
    };
    overtime100 = {
      amount: typeof entry?.valorHora100 === 'number' ? entry.valorHora100 : null,
      note: overtimeNote,
    };
  }

  const overtimeMonthlyCap: ReferenceTextValue = options?.generalRule
    ? { label: null, note: 'Varia por tribunal' }
    : (caps.overtime.monthlyHourCap && caps.overtime.monthlyHourCap > 0
        ? {
            label: `${caps.overtime.monthlyHourCap}h/mês`,
            note: caps.overtime.recessMonthlyHourCap ? `${caps.overtime.recessMonthlyHourCap}h/mês no recesso` : undefined,
          }
        : (divisor > 0 ? { label: 'Sem limite mensal fixo' } : { label: null }));

  let dailyRate: ReferenceMoneyValue;
  let abroadDailyRate: ReferenceMoneyValue;
  let embarkationAdditional: ReferenceMoneyValue;
  if (!isDailiesEnabled(config)) {
    const missingNote = options?.generalRule ? 'Varia por tribunal' : undefined;
    dailyRate = { amount: null, note: missingNote };
    abroadDailyRate = { amount: null, currency: 'USD', note: missingNote };
    embarkationAdditional = { amount: null, note: missingNote };
  } else {
    const rate = resolveDailiesDailyRate({
      dailiesConfig: config.dailies,
      cargo: selection.cargo,
      funcao: selection.funcao,
    });
    const limit = resolveDailiesPerDiemLimit(config.dailies, params.competencia);
    const dailyNote = limit > 0
      ? (rate > limit ? `Limitada a ${formatBRL(limit)}/dia` : `Teto LDO: ${formatBRL(limit)}/dia`)
      : undefined;
    dailyRate = { amount: rate > 0 ? rate : null, note: dailyNote };

    if (!config.dailies?.abroad) {
      abroadDailyRate = { amount: null, currency: 'USD', note: options?.generalRule ? 'Varia por tribunal' : undefined };
    } else {
      const usd = resolveAbroadDailyRate(config.dailies, {
        cargo: selection.cargo,
        funcao: selection.funcao,
        hasCommissionRole: /^(cj|cc)/i.test(selection.funcao) || /^cne$/i.test(selection.funcao),
      });
      abroadDailyRate = { amount: usd > 0 ? usd : null, currency: 'USD' };
    }

    const embarkAmount = resolveDailiesEmbarkationAdditional({
      dailiesConfig: config.dailies,
      embarkationType: 'completo',
    });
    const embarkLabel = config.dailies?.embarkationLabel?.trim();
    embarkationAdditional = {
      amount: embarkAmount >= 0 && config.dailies?.embarkationAdditional ? embarkAmount : null,
      note: embarkLabel || undefined,
    };
  }

  const ov = config.dailies?.ownVehicle;
  const ownVehiclePerKm: ReferenceMoneyValue = isDailiesEnabled(config) && ov?.enabled && ov.ratePerKm > 0
    ? {
        amount: ov.ratePerKm,
        note: ov.maxKmPerTrip ? `Até ${ov.maxKmPerTrip.toLocaleString('pt-BR')} km por viagem` : undefined,
      }
    : { amount: null, note: options?.generalRule ? 'Varia por tribunal' : 'Não previsto' };

  const transportIndemnity: ReferenceMoneyValue = options?.generalRule
    ? { amount: null, note: 'Varia por tribunal' }
    : (() => {
        const memory = resolveTransportIndemnity(config.transportIndemnity, params.competencia || '');
        if (!(memory.fullAmount > 0)) return { amount: null };
        return {
          amount: memory.fullAmount,
          note: memory.divisor > 0 ? `Integral (divisor ${memory.divisor})` : 'Valor mensal integral',
        };
      })();

  const geccHourRate = resolveGeccReference(config, params.competencia || '', options?.generalRule);

  let annualNetEstimate: ReferenceMoneyValue = { amount: null };
  if (typeof options?.monthlyNet === 'number' && Number.isFinite(options.monthlyNet)) {
    const vacation = await calculateVacation({ ...params, tipoCalculo: 'jan', manualFerias: false });
    const netVacation = round2(vacation.value - vacation.irFerias);
    const thirteenth = await calculateThirteenth({
      ...params,
      tipoCalculo: 'nov',
      manualAdiant13: false,
      thirteenthPayroll: undefined,
      segunda13ModoVenc: 'automatico',
      segunda13ModoFC: 'automatico',
    });
    const netThirteenth = round2(
      thirteenth.gratNatalinaTotal
      - thirteenth.pss13
      - (thirteenth.inss13 ?? 0)
      - thirteenth.funpresp13
      - thirteenth.ir13
    );
    annualNetEstimate = {
      amount: round2(options.monthlyNet * 12 + netThirteenth + netVacation),
      note: `12 meses + 13º (${formatBRL(netThirteenth)}) + 1/3 férias (${formatBRL(netVacation)})`,
    };
  }

  const healthAssistance = resolveHealthAssistance(config, options?.generalRule);
  const gaacta = resolveGaactaReference(config, params.competencia || '', selection.funcao, options?.generalRule);

  return {
    annualNetEstimate,
    overtime50,
    overtime100,
    overtimeMonthlyCap,
    dailyRate,
    abroadDailyRate,
    embarkationAdditional,
    ownVehiclePerKm,
    transportIndemnity,
    geccHourRate,
    healthAssistance,
    gaacta,
  };
}
