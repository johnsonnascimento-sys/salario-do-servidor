import type { CourtConfig } from '../../../types';
import type {
  RemunerationModelMemory,
  ResolvedRemunerationModel,
} from '../../../types/remunerationModel';
import type { IAgencyCalculationParams } from './types';

export interface SecondaryGratificationCalculation {
  amount: number;
  model: ResolvedRemunerationModel;
  pointsApplied?: number;
  pointValue?: number;
}

/**
 * Resolves the active remuneration model from declarative config.
 * Defaults to `activity_gratification` (backward-compatible PJU/MPU behavior).
 */
export function resolveRemunerationModel(config?: CourtConfig): ResolvedRemunerationModel {
  const raw = config?.remunerationModel;
  const type = raw?.type ?? 'activity_gratification';

  if (type === 'subsidy') {
    return {
      type: 'subsidy',
      baseLabel: raw?.baseLabel?.trim() || 'Subsídio',
      gratificationLabel: '',
      hasSecondaryGratification: false,
      secondaryIncidesOnPss: false,
    };
  }

  if (type === 'performance_points') {
    const pts = raw?.performancePoints;
    const label =
      raw?.gratificationLabel?.trim() ||
      pts?.shortLabel?.trim() ||
      pts?.label?.trim() ||
      'Gratificação de Desempenho';
    return {
      type: 'performance_points',
      baseLabel: raw?.baseLabel?.trim() || 'Vencimento Básico',
      gratificationLabel: label,
      hasSecondaryGratification: true,
      secondaryIncidesOnPss: pts?.incidesOnPss !== false,
      performancePoints: pts,
    };
  }

  return {
    type: 'activity_gratification',
    baseLabel: raw?.baseLabel?.trim() || 'Vencimento Básico',
    gratificationLabel: raw?.gratificationLabel?.trim() || 'GAJ',
    hasSecondaryGratification: true,
    secondaryIncidesOnPss: true,
    activityGratificationRate: raw?.activityGratificationRate,
    roundBaseBeforeGratification: raw?.roundBaseBeforeGratification ?? (config?.payrollRules?.gajRate != null),
  };
}

function resolveRawPointValue(
  pointValuesByCargo: Record<string, number | Record<string, number>> | undefined,
  defaultPointValue: number | undefined,
  cargo: string,
  padrao: string,
): number {
  if (pointValuesByCargo) {
    const cargoEntry = pointValuesByCargo[cargo];
    if (typeof cargoEntry === 'number' && Number.isFinite(cargoEntry)) {
      return cargoEntry;
    }
    if (cargoEntry && typeof cargoEntry === 'object') {
      const padraoVal = cargoEntry[padrao];
      if (typeof padraoVal === 'number' && Number.isFinite(padraoVal)) {
        return padraoVal;
      }
    }
  }
  return typeof defaultPointValue === 'number' && Number.isFinite(defaultPointValue)
    ? defaultPointValue
    : 0;
}

/**
 * Computes the secondary gratification component (GAJ, 0 for subsidy, or points * pointValue)
 * without any hardcoded agency slug checks.
 */
export function calculateSecondaryGratification(
  params: Pick<IAgencyCalculationParams, 'cargo' | 'padrao' | 'performancePoints'>,
  baseVencimento: number,
  config?: CourtConfig,
  options?: {
    fallbackGajRate?: number;
    applyCorrections?: (value: number) => number;
  },
): SecondaryGratificationCalculation {
  const model = resolveRemunerationModel(config);

  if (model.type === 'subsidy') {
    return { amount: 0, model };
  }

  if (model.type === 'performance_points') {
    const ptsRule = model.performancePoints;
    if (!ptsRule) {
      return { amount: 0, model, pointsApplied: 0, pointValue: 0 };
    }
    const rawPointValue = resolveRawPointValue(
      ptsRule.pointValuesByCargo,
      ptsRule.pointValue,
      params.cargo,
      params.padrao,
    );
    const shouldAdjust = ptsRule.applyAdjustmentSchedule !== false && Boolean(options?.applyCorrections);
    const adjustedPointValue = shouldAdjust ? options!.applyCorrections!(rawPointValue) : rawPointValue;

    const minPts = typeof ptsRule.minPoints === 'number' && Number.isFinite(ptsRule.minPoints) ? ptsRule.minPoints : 0;
    const maxPts = Number.isFinite(ptsRule.maxPoints) ? ptsRule.maxPoints : ptsRule.defaultPoints;
    const requestedPts =
      typeof params.performancePoints === 'number' && Number.isFinite(params.performancePoints)
        ? params.performancePoints
        : ptsRule.defaultPoints;
    const clampedPoints = Math.min(maxPts, Math.max(minPts, requestedPts));
    const amount = Math.round(clampedPoints * adjustedPointValue * 100) / 100;

    return {
      amount,
      model,
      pointsApplied: clampedPoints,
      pointValue: adjustedPointValue,
    };
  }

  const rate =
    model.activityGratificationRate ??
    config?.payrollRules?.gajRate ??
    options?.fallbackGajRate ??
    0;
  const rawAmount = baseVencimento * rate;
  return {
    amount: model.roundBaseBeforeGratification ? Math.round((rawAmount + Number.EPSILON) * 100) / 100 : rawAmount,
    model,
  };
}

export function toRemunerationModelMemory(
  calc: SecondaryGratificationCalculation,
): RemunerationModelMemory {
  return {
    type: calc.model.type,
    baseLabel: calc.model.baseLabel,
    gratificationLabel: calc.model.gratificationLabel,
    ...(calc.model.type === 'performance_points' ? { secondaryIncidesOnPss: calc.model.secondaryIncidesOnPss } : {}),
    ...(calc.pointsApplied !== undefined ? { pointsApplied: calc.pointsApplied } : {}),
    ...(calc.pointValue !== undefined ? { pointValue: calc.pointValue } : {}),
  };
}
