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

export interface HealthPlanNetBaseComposition {
  incideVencimento?: boolean;
  incideGAJ?: boolean;
  incideFuncao?: boolean;
  incideOrigem?: boolean;
  incideAQTitulo?: boolean;
  incideAQTreino?: boolean;
  incideGrat?: boolean;
  incideVPNI?: boolean;
  incideATS?: boolean;
  incideAbono?: boolean;
  incideHoraExtra?: boolean;
  incideSubstituicao?: boolean;
  incideNoturno?: boolean;
  incideOcupacional?: boolean;
  incideGecc?: boolean;
  incide13?: boolean;
  incideFerias?: boolean;
  rubricasCreditoInclusas?: Record<string, boolean>;
  outrasParcelas?: number;
  deduzirIRRF?: boolean;
  deduzirPrevidencia?: boolean;
  deduzirFunpresp?: boolean;
  deduzirPensao?: boolean;
  deduzirAbateTeto?: boolean;
  rubricasDescontoInclusas?: Record<string, boolean>;
  outrosAbatimentos?: number;
}

export interface HealthPlanNetBaseComponents {
  vencimento: number;
  gaj: number;
  funcao: number;
  origem: number;
  aqTitulo: number;
  aqTreino: number;
  gratEspecifica: number;
  vpni: number;
  ats: number;
  abono: number;
  horaExtra: number;
  substituicao: number;
  adicionalNoturno: number;
  adicionalOcupacional: number;
  gecc: number;
  decimoTerceiro: number;
  ferias: number;
  irrf: number;
  previdencia: number;
  funpresp: number;
  pensao: number;
  abateTeto: number;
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
  composicaoRemuneracaoLiquida?: HealthPlanNetBaseComposition;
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
  netBaseSource?: 'calculated' | 'manual';
  netBaseGross?: number;
  netBaseDeductions?: number;
  netBaseComponents?: HealthPlanNetBaseComponents;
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
