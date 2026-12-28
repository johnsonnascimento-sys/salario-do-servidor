export interface FederalMaxBasicSalaryReference {
  versions: Array<{
    valid_from: string;
    valid_to: string | null;
    amount: number;
    source: string;
    publication_date?: string;
  }>;
}

export interface GeccRuleVersion {
  valid_from: string;
  valid_to: string | null;
  source: string;
  minutesPerHour: number;
  planningMaxPercent: number;
  annualHoursLimit: number;
  exceptionalHoursLimit: number;
  requireExceptionalAuthorization?: boolean;
  hoursMode?: 'certified';
  educationLevels: Array<{ id: string; label: string }>;
  activities: Array<{
    id: string;
    label: string;
    kind: 'course' | 'exam';
    allowPlanning: boolean;
    hoursBasisNote?: string;
    simultaneousHourPercent?: number;
    /** Human-readable percentage: 1.6 means 1.6%, not a factor of 1.6. */
    rates?: Record<string, number>;
    /** Valor da hora por formação, quando a norma traz tabela em reais no lugar do percentual. Na atividade por unidade, multiplica `hoursPerUnit`. */
    hourValues?: Record<string, number>;
    unitLabel?: string;
    unitSingularLabel?: string;
    hoursPerUnit?: number;
    maxUnitsPerEntry?: number;
    maxUnitsPerContest?: number;
    wholeUnits?: boolean;
  }>;
  incidences: { ir: boolean; pss: boolean; funpresp: boolean; ceiling: boolean };
}

export interface GeccConfig {
  enabled: boolean;
  versions: GeccRuleVersion[];
}

export interface GeccEntry {
  id: string;
  activityId: string;
  educationLevelId: string;
  /** Legacy snapshots may contain this field; calculations use the payroll competence. */
  competence?: string;
  hours: number;
  planningPercent: number;
  contestReference?: string;
  exceptionalAuthorizationConfirmed?: boolean;
  simultaneousInstruction?: boolean;
  isEA?: boolean;
  competenciasEA?: string[];
}

export interface GeccEntryMemory extends GeccEntry {
  status: 'ready' | 'pending';
  reason?: string;
  activityLabel: string;
  educationLevelLabel: string;
  planningHours: number;
  payableHours: number;
  percent: number;
  hourValue: number;
  hourValuePercent?: number;
  amount: number;
  referenceAmount: number;
  ruleSource: string;
  referenceSource: string;
  unitLabel?: string;
  annualLimitHours?: number;
  irMensal?: number;
  irEA?: number;
  ir?: number;
  netAmount?: number;
}

export interface GeccMemory {
  status: 'inactive' | 'ready' | 'pending';
  amount: number;
  entries: GeccEntryMemory[];
  warnings: string[];
  reason?: string;
  mensalAmount?: number;
  eaAmount?: number;
  irMensal?: number;
  irEA?: number;
}
