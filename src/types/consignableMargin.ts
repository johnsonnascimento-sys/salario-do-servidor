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

/** Cada tipo consome a sua fatia do teto facultativo. Sem tipo, é empréstimo. */
export type ConsignableLoanKind = 'loan' | 'credit_card' | 'benefit_card';

export interface ConsignableLoanEntry {
  id: string;
  descricao: string;
  valor: number;
  tipo?: ConsignableLoanKind;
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
  obrigatorioFunpresp?: boolean;
  obrigatorioCotaTransporte?: boolean;
  rubricasDebitoObrigatorias?: Record<string, boolean>;
  outrosDescontosObrigatorios?: number;

  // Bloco 3: Outros descontos facultativos
  facultativoPlanoSaude?: FacultativeDiscountMode;
  facultativoPensaoVoluntaria?: FacultativeDiscountMode;
  facultativoFunprespVoluntaria?: FacultativeDiscountMode;
  rubricasDebitoFacultativas?: Record<string, FacultativeDiscountMode>;
  outrosDescontosFacultativos?: number;
}

/** Créditos tributados no mês e fora da base por padrão. */
export type ConsignableTaxedCredit = 'abono' | 'horaExtra' | 'substituicao' | 'adicionalNoturno' | 'adicionalOcupacional' | 'gecc';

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
  /** IRRF mensal atribuído a cada crédito que pode ficar fora da base. */
  irrfPorCredito?: Partial<Record<ConsignableTaxedCredit, number>>;
  previdencia: number;
  /** Parte mensal da pensão judicial. */
  pensao: number;
  /** Parte mensal da pensão sem decisão judicial. */
  pensaoVoluntaria: number;
  abateTeto: number;
  planoSaude: number;
  /** Contribuição normal à previdência complementar. */
  funpresp: number;
  /** Contribuição facultativa e aportes descontados em folha. */
  funprespVoluntaria: number;
  cotaTransporte: number;
}

/** Uso de uma fatia do teto facultativo. */
export interface ConsignableSliceUsage {
  rate: number;
  limit: number;
  used: number;
  available: number;
}

export interface ConsignableMarginSummary {
  base: number;
  facultativeRate: number;
  defaultFacultativeRate: number;
  globalCapRate: number;
  facultativeLimit: number;
  globalLimit: number;
  /** Empréstimos e cartões somados. */
  loansTotal: number;
  /** Empréstimos e demais facultativos, sem as reservas dos cartões. */
  loansSlice: ConsignableSliceUsage;
  creditCardSlice: ConsignableSliceUsage;
  benefitCardSlice: ConsignableSliceUsage;
  otherFacultative45: number;
  otherFacultativeGlobalOnly: number;
  facultativeUsed: number;
  mandatoryTotal: number;
  globalUsed: number;
  facultativeAvailable: number;
  globalAvailable: number;
  /** Parcela de empréstimo que ainda cabe: a menor folga entre a fatia, o teto facultativo e a trava global. */
  effectiveAvailable: number;
  exceedsFacultative: boolean;
  exceedsGlobal: boolean;
  /** A lei veda novas consignações já ao alcançar a trava. */
  reachesGlobal: boolean;
  /** Créditos fora da base cujo imposto conta na trava global. */
  offBaseTaxedCredits?: string[];
  /** Descontos avulsos que a pessoa ainda não classificou e que ficaram fora da conta. */
  unclassifiedDebits: { count: number; total: number };
  limitingFactor: 'facultative' | 'global';
  /** Percentual do limite que define `effectiveAvailable`. */
  limitingRate: number;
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
