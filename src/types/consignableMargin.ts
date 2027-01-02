export type FacultativeDiscountMode = 'none' | 'global_only' | 'both';

export interface ConsignableMarginSlicesConfig {
  loans: number;
  credit_card: number;
  benefit_card: number;
}

export interface ConsignableMarginConfig {
  facultative_rate: number;
  global_cap_rate: number;
  slices?: ConsignableMarginSlicesConfig;
  default_health_plan_mode?: FacultativeDiscountMode;
  source: string;
}

export interface ConsignableLoanEntry {
  id: string;
  descricao: string;
  valor: number;
}

export interface ConsignableMarginComposition {
  // Bloco 1: Créditos na base de incidência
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
  incideGaacta?: boolean;
  incideLicenca?: boolean;
  incide13?: boolean;
  incideFerias?: boolean;
  incideAuxAlimentacao?: boolean;
  incideAuxPreEscolar?: boolean;
  incideAuxTransporte?: boolean;
  incideAuxNatalidade?: boolean;
  incideAuxMoradia?: boolean;
  incideIndenizacaoTransporte?: boolean;
  incideDiarias?: boolean;
  rubricasCreditoInclusas?: Record<string, boolean>;
  outrasParcelasCredito?: number;

  // Bloco 2: Descontos obrigatórios (entram apenas na trava global de 70%)
  obrigatorioIRRF?: boolean;
  obrigatorioPrevidencia?: boolean;
  obrigatorioPensao?: boolean;
  obrigatorioAbateTeto?: boolean;
  rubricasDebitoObrigatorias?: Record<string, boolean>;
  outrosDescontosObrigatorios?: number;

  // Bloco 3: Outros descontos facultativos
  facultativoPlanoSaude?: FacultativeDiscountMode;
  facultativoFunpresp?: FacultativeDiscountMode;
  rubricasDebitoFacultativas?: Record<string, FacultativeDiscountMode>;
  outrosDescontosFacultativos?: number;
}

export interface ConsignableMarginComponents {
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
  gaacta: number;
  licenca: number;
  decimoTerceiro: number;
  ferias: number;
  auxAlimentacao: number;
  auxPreEscolar: number;
  auxTransporte: number;
  auxNatalidade: number;
  auxMoradia: number;
  indenizacaoTransporte: number;
  diarias: number;
  // Descontos
  irrf: number;
  previdencia: number;
  pensao: number;
  abateTeto: number;
  planoSaude: number;
  funpresp: number;
}

export interface ConsignableMarginSummary {
  base: number;
  facultativeRate: number;
  defaultFacultativeRate: number;
  globalCapRate: number;
  facultativeLimit: number;
  globalLimit: number;
  loansTotal: number;
  otherFacultative45: number;
  otherFacultativeGlobalOnly: number;
  facultativeUsed: number;
  mandatoryTotal: number;
  globalUsed: number;
  facultativeAvailable: number;
  globalAvailable: number;
  effectiveAvailable: number;
  exceedsFacultative: boolean;
  exceedsGlobal: boolean;
  limitingFactor: 'facultative' | 'global';
  isCustomRate: boolean;
}

export type ConsignableMarginMemory =
  | {
      status: 'inactive';
      loansTotal: 0;
    }
  | {
      status: 'pending';
      reason: string;
      loansTotal: number;
    }
  | ({
      status: 'ready';
      loans: ConsignableLoanEntry[];
      slices?: ConsignableMarginSlicesConfig;
      ruleSource: string;
      warnings: string[];
    } & ConsignableMarginSummary);
