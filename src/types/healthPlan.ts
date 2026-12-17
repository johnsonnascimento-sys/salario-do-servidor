export type HealthPlanAgeBandId =
  | '00_18'
  | '19_23'
  | '24_28'
  | '29_33'
  | '34_38'
  | '39_43'
  | '44_48'
  | '49_53'
  | '54_58'
  | '59_plus';

export interface HealthPlanAgeBandRate {
  id: HealthPlanAgeBandId;
  label: string;
  holderAndDependent: number;
  specialBeneficiary: number;
}

export interface HealthPlanPayrollCapRule {
  rate: number;
  basis: 'holder_net_pay';
  label: string;
}

export interface HealthPlanCoparticipationLimits {
  valid_from: string;
  valid_to: string | null;
  source: string;
  general: number;
  specified: number;
}

export interface HealthPlanCoparticipationEntry {
  mesAtendimento: string;
  limiteEspecial: boolean;
  valorSujeitoAoLimite: number;
  valorForaDoLimite: number;
  acumuladoBimestre: number;
}

export interface HealthPlanRuleVersion {
  valid_from: string;
  valid_to: string | null;
  source: string;
  sourceUrl?: string;
  guarantorFundMonthly: number;
  coparticipationBimonthlyLimitGeneral: number;
  coparticipationBimonthlyLimitSpecial: number;
  coparticipationLimitsEffectiveFrom?: string;
  coparticipationBimonthlyLimits?: HealthPlanCoparticipationLimits[];
  monthlyPayrollCap: HealthPlanPayrollCapRule;
  ageBands: HealthPlanAgeBandRate[];
}

export interface HealthPlanConfig {
  enabled: boolean;
  planName?: string;
  versions: HealthPlanRuleVersion[];
}

export interface HealthPlanInput {
  incluirTitular: boolean;
  faixaTitular: HealthPlanAgeBandId;
  dependentesPorFaixa: Partial<Record<HealthPlanAgeBandId, number>>;
  especiaisPorFaixa: Partial<Record<HealthPlanAgeBandId, number>>;
  coparticipacaoMensal: number;
  descontoCoparticipacaoExtrato?: number;
  modoCoparticipacao?: 'estimativa' | 'extrato';
  remuneracaoLiquidaTitular?: number;
  coparticipacaoPorBeneficiario?: HealthPlanCoparticipationEntry[];
}

export interface HealthPlanBandBreakdownItem {
  bandId: HealthPlanAgeBandId;
  label: string;
  role: 'titular' | 'dependente' | 'especial';
  quantity: number;
  unitAmount: number;
  subtotal: number;
}

export interface HealthPlanMemory {
  status: 'inactive' | 'ready' | 'pending';
  planName: string;
  competence: string;
  titularAmount: number;
  dependentsCount: number;
  dependentsAmount: number;
  specialCount: number;
  specialAmount: number;
  guarantorFundAmount: number;
  coparticipationAmount: number;
  totalGrossCharges: number;
  monthlyPayrollCap: number;
  monthlyPayrollCapLabel: string;
  referenceSalaryAmount: number;
  capApplied: boolean;
  payrollDiscount: number;
  excessOverCap: number;
  bimonthlyReduction?: number;
  coparticipationBimonthlyLimitGeneral: number;
  coparticipationBimonthlyLimitSpecial: number;
  coparticipationLimitsEffectiveFrom?: string;
  items: HealthPlanBandBreakdownItem[];
  ruleSource: string;
  ruleSourceUrl?: string;
  warnings: string[];
  reason?: string;
}
