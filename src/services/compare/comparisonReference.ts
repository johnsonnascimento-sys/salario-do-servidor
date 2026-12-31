import type { CourtConfig } from '../../types/config';
import { mapStateToAgencyParams } from '../agency/adapters/stateToParams';
import { calculateOvertime } from '../agency/engine/modules/overtimeCalculations';
import { getGaactaVersions, isGaactaCommission, resolveGaactaRule } from '../agency/engine/modules/gaactaCalculations';
import { isDailiesEnabled, resolveOrgCapabilities } from '../config/orgCapabilities';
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
  note?: string;
}

export interface ReferenceTextValue {
  label: string | null;
  note?: string;
}

export interface ComparisonReferenceValues {
  overtime50: ReferenceMoneyValue;
  overtime100: ReferenceMoneyValue;
  dailyRate: ReferenceMoneyValue;
  embarkationAdditional: ReferenceMoneyValue;
  healthAssistance: ReferenceTextValue;
  gaacta: ReferenceTextValue;
}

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

/**
 * Calcula valores e regras locais de referência (fora do bruto e do líquido) usando o motor oficial.
 * Retorna `null` para folhas estaduais (militar e civil).
 */
export async function calculateComparisonReference(
  orgSlug: string,
  config: CourtConfig,
  selection: ComparisonSelection,
  premises: ComparisonPremises,
  options?: { generalRule?: boolean; today?: string }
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

  let dailyRate: ReferenceMoneyValue;
  let embarkationAdditional: ReferenceMoneyValue;
  if (!isDailiesEnabled(config)) {
    const missingNote = options?.generalRule ? 'Varia por tribunal' : undefined;
    dailyRate = { amount: null, note: missingNote };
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

  const healthAssistance = resolveHealthAssistance(config, options?.generalRule);
  const gaacta = resolveGaactaReference(config, params.competencia || '', selection.funcao, options?.generalRule);

  return {
    overtime50,
    overtime100,
    dailyRate,
    embarkationAdditional,
    healthAssistance,
    gaacta,
  };
}
