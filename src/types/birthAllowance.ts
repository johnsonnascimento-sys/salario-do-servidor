export interface FederalSalaryReferenceVersion {
  valid_from: string;
  valid_to: string | null;
  amount: number;
  source: string;
  publication_date?: string;
}

export interface FederalMinBasicSalaryReference {
  versions: FederalSalaryReferenceVersion[];
}

export interface BirthAllowanceRuleVersion {
  valid_from: string;
  valid_to: string | null;
  source: string;
  additionalChildPercent: number;
  incidences: {
    ir: boolean;
    pss: boolean;
    funpresp: boolean;
    ceiling: boolean;
  };
}

export interface BirthAllowanceConfig {
  enabled: boolean;
  versions: BirthAllowanceRuleVersion[];
}

export interface BirthAllowanceMemory {
  status: 'inactive' | 'ready' | 'pending';
  childrenCount: number;
  referenceAmount: number;
  additionalChildPercent: number;
  multiplier: number;
  amount: number;
  competence: string;
  ruleSource: string;
  referenceSource: string;
  warnings: string[];
  reason?: string;
}
