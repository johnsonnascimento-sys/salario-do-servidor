export type RemunerationModelType = 'activity_gratification' | 'subsidy' | 'performance_points';

export interface PerformancePointsRule {
  defaultPoints: number;
  maxPoints: number;
  minPoints?: number;
  pointValue?: number;
  pointValuesByCargo?: Record<string, number | Record<string, number>>;
  applyAdjustmentSchedule?: boolean;
  incidesOnPss?: boolean;
  label?: string;
  shortLabel?: string;
}

export interface RemunerationModelConfig {
  type: RemunerationModelType;
  baseLabel?: string;
  gratificationLabel?: string;
  activityGratificationRate?: number;
  roundBaseBeforeGratification?: boolean;
  performancePoints?: PerformancePointsRule;
}

export interface ResolvedRemunerationModel {
  type: RemunerationModelType;
  baseLabel: string;
  gratificationLabel: string;
  hasSecondaryGratification: boolean;
  secondaryIncidesOnPss: boolean;
  activityGratificationRate?: number;
  roundBaseBeforeGratification?: boolean;
  performancePoints?: PerformancePointsRule;
}

export interface RemunerationModelMemory {
  type: RemunerationModelType;
  baseLabel: string;
  gratificationLabel: string;
  secondaryIncidesOnPss?: boolean;
  pointsApplied?: number;
  pointValue?: number;
}
