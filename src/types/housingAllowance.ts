export type HousingAllowanceModality = 'integral' | 'hibrido';

export interface HousingAllowanceRuleVersion {
  valid_from: string;
  valid_to: string | null;
  source: string;
  sourceUrl?: string;
  rateOnCommissionCargo: number;
  eligibleCargoCodes: string[];
  hybridEnabled: boolean;
  defaultBusinessDays: number;
  minimumGuaranteedCap?: number;
  hybridFormulaLabel?: string;
  nonAccumulationNotice?: string;
  documentationNotice?: string;
  incidences: {
    ir: boolean;
    pss: boolean;
    funpresp: boolean;
    ceiling: boolean;
  };
}

export interface HousingAllowanceConfig {
  enabled: boolean;
  versions: HousingAllowanceRuleVersion[];
}

export interface HousingAllowanceInput {
  modalidade: HousingAllowanceModality;
  cargoReferencia?: string;
  despesaComprovada: number;
  diasPresenciais: number;
  /** Sem valor informado, vale o padrão cadastrado na regra. */
  diasUteisMes?: number;
  semImovelOuAcumulacao: boolean;
}

export interface HousingAllowanceMemory {
  status: 'inactive' | 'ready' | 'pending';
  competence: string;
  modalidade: HousingAllowanceModality;
  cargoCode: string;
  cargoEligible: boolean;
  cargoIntegralAmount: number;
  rateOnCommissionCargo: number;
  fullMonthlyCap: number;
  effectiveMonthlyCap: number;
  confirmedExpense: number;
  presencialDays: number;
  businessDays: number;
  amount: number;
  limitedByExpense: boolean;
  excessExpenseOverCap: number;
  ruleSource: string;
  ruleSourceUrl?: string;
  warnings: string[];
  reason?: string;
}
