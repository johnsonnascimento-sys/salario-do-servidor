import type { ThirteenthPayrollInput, ThirteenthCalculationMemory } from './types/thirteenth';
export type SecondThirteenthMode = 'excluir' | 'automatico' | 'manual';
import type { IrEaContext, IrEaMemory, IrTableMetadata, CalculatedOvertimeEntry, CalculatedSubstitutionEntry } from './types/irEa';
import type { PensionParticipation, PensionRetroEntry, PensionMemory } from './types/pension';
import type { TransportIndemnityConfig, TransportIndemnityMemory } from './types/transportIndemnity';
import type { AnalystC13SalaryConfig, CjfOccupationalConfig, FederalOccupationalConfig, OccupationalPayEntry, OccupationalPayInput, OccupationalPayMemory, OccupationalPeriod } from './types/occupationalPay';
import type { GeccConfig, GeccEntry, GeccMemory, FederalMaxBasicSalaryReference } from './types/gecc';
export type { GeccConfig, GeccEntry, GeccMemory, GeccEntryMemory, GeccRuleVersion, FederalMaxBasicSalaryReference } from './types/gecc';
import type { NightShiftConfig, NightShiftEntry, CalculatedNightShiftEntry } from './types/nightShift';
export type { NightShiftConfig, NightShiftEntry, CalculatedNightShiftEntry, NightShiftResult } from './types/nightShift';
import type { GaactaRulesConfig } from './types/gaacta';
import type { AbateTetoActivation, AbateTetoMemory, AbateTetoRules, ConstitutionalCeilingReference } from './types/constitutionalCeiling';
import type { LicencaComposicaoBase } from './types/licenca';
import type { CommissionConfig, RgpsConfig } from './types/commissionConfig';
import type { CommissionPayMemory, ExternalCommissionProfile, RgpsCalculationMemory } from './types/commissionProfile';
import type { CommissionIncomeTaxMemory } from './services/agency/engine/modules/commissionCalculations';
export type { GaactaRulesConfig } from './types/gaacta';
export type { TransportIndemnityConfig, TransportIndemnityMemory } from './types/transportIndemnity';
export interface SalaryTable {
  [cargo: string]: {
    [padrao: string]: number;
  };
}

export interface FuncoesTable {
  [key: string]: number;
}

export interface TaxTable {
  teto_rgps: number;
  faixas: { min: number; max: number; rate: number }[];
}

export interface IRBracket {
  min: number;
  max: number;
  rate: number;
  deduction: number;
}

export interface DailiesNormativeInfo {
  generalRuleLabel?: string;
  branchRuleLabel?: string;
  localRuleLabel?: string;
  notes?: string[];
}

export interface DailiesConfig {
  branchId?: string;
  orgSlug?: string;
  rates: Record<string, number>;
  embarkationAdditional: {
    completo: number;
    metade: number;
  };
  embarkationLabel?: string;
  embarkationDescription?: string;
  derivedFromMinister?: {
    enabled: boolean;
    ministerPerDiem: number;
    ratesPercentages: Record<string, number>;
    embarkationPercentageFull: number;
    embarkationPercentageHalf?: number;
    assistancePercentage?: number;
    fullTimeAccompanimentPercentage?: number;
  };
  externalGloss: {
    hospedagem: number;
    alimentacao: number;
    transporte: number;
  };
  ldoCap?: {
    enabled: boolean;
    perDiemLimit: number;
  };
  discountRules?: {
    foodDivisor: number;
    transportDivisor: number;
    excludeWeekendsAndHolidays: boolean;
    holidays: string[];
    halfDailyOnBusinessReturnDay?: boolean;
    halfDiscountOnBusinessReturnDay?: boolean;
    holidayCalendarLabel?: string;
    holidayCalendarReference?: string;
    holidayCalendarVersion?: string;
  };
  normativeInfo?: DailiesNormativeInfo;
}

export interface PayrollRulesConfig {
  atsPercentageLimit?: number;
  specificGratificationPssDefaults?: Partial<Record<'gae' | 'gas', boolean>>;
  gajRate: number;
  specificGratificationRate: number;
  vrRateOnCj1: number;
  monthDayDivisor: number;
  overtimeMonthHours: number;
  transportWorkdays: number;
  transportDiscountRate: number;
  irrfTopRate: number;
}

export interface PrevidenciaComplementarConfig {
  enabled: boolean;
  scope: 'patrocinado' | string;
  sponsoredRate: {
    min: number;
    max: number;
    step: number;
    defaultRpc: number;
  };
  facultativeRate: {
    minIfPositive: number;
    max?: number;
    step?: number;
    default: number;
  };
  linkedRate?: { min: number; max: number; step: number };
  minimumUrpUnits?: number;
  urpByCompetence?: Record<string, number>;
  urpSourcesByCompetence?: Record<string, string>;
  incidenceRules?: { fc: boolean; gas: boolean; gae: boolean; aqTreino: boolean };
  baseRule: string;
  includeThirteenth: boolean;
  historicalRules?: PensionHistoricalRule[];
  rubricCatalog?: PensionRubricRule[];
  costingDisclosure?: {
    loadingNormal?: number;
    loadingFacultative?: number;
    fcbeShareOfNormal?: number;
    adminRemidoAssistido?: number;
    effectiveFrom?: string;
  };
  references?: {
    regulamentoVersion?: string;
    planoCusteioRef?: string;
  };
}

export interface PensionRubricRule {
  id: string;
  label: string;
  classification: 'obrigatoria' | 'facultativa' | 'excluida' | 'pendente';
  validFrom: string;
  validTo?: string | null;
  source: string;
}

/** Explicit, sourced historical rules; never inferred from the current configuration. */
export interface PensionHistoricalRule {
  id: string;
  validFrom: string;
  validTo?: string | null;
  source: string;
  tabelaPSS: string;
  configuration: Omit<PrevidenciaComplementarConfig, 'historicalRules'>;
}

export interface CareerCatalogConfig {
  noFunctionCode: string;
  noFunctionLabel: string;
  cargoLabels: Record<string, string>;
}

export interface AdjustmentScheduleEntry {
  period: number;
  percentage: number;
  label?: string;
  date?: string;
  status?: 'promulgated' | 'vetoed' | 'projected';
  status_source?: string;
  vetoed?: boolean;
  veto_reference?: string;
}

export interface CourtConfig {
  commission?: CommissionConfig;
  rgps?: RgpsConfig;
  constitutionalCeilingReference?: ConstitutionalCeilingReference;
  abateTetoRules?: AbateTetoRules;
  abateTetoActivation?: AbateTetoActivation;
  orgSlug?: string;
  orgName?: string;
  powerName?: string;
  adjustment_schedule?: AdjustmentScheduleEntry[];
  bases: {
    salario: SalaryTable;
    funcoes: FuncoesTable;
  };
  historico_pss: Record<string, TaxTable>;
  historico_ir: Record<string, number>;
  historico_ir_brackets: Record<string, IRBracket[]>;
  historico_ir_metadata?: Record<string, IrTableMetadata>;
  values: {
    food_allowance?: number;
    pre_school?: number;
    deducao_dep?: number;
    cj1_integral_base?: number;
    adjustment_schedule?: AdjustmentScheduleEntry[];
    reajustes?: Array<{ period: number; percentage: number; label?: string; date?: string }>;
  };
  menus?: {
    food_allowance?: Array<{ label: string; value: number }>;
    preschool_allowance?: Array<{ label: string; value: number }>;
  };
  dailies?: DailiesConfig;
  transportIndemnity?: TransportIndemnityConfig;
  gecc?: GeccConfig;
  federalOccupationalPay?: FederalOccupationalConfig;
  federalDangerPay?: FederalOccupationalConfig<'danger'>;
  dangerPayEnabled?: boolean;
  federalHardshipPay?: FederalOccupationalConfig<'hardship'>;
  hardshipPayEnabled?: boolean;
  nightShift?: NightShiftConfig;
  cjfOccupationalPay?: CjfOccupationalConfig;
  analystC13Salary?: AnalystC13SalaryConfig;
  pjuOccupationalCeiling?: { versions: OccupationalPeriod[] };
  federalMaxBasicSalaryReference?: FederalMaxBasicSalaryReference;
  compensatoryLeaveRules?: import('./types/licenca').CompensatoryLeaveRules;
  gaactaRules?: GaactaRulesConfig;
  payrollRules?: PayrollRulesConfig;
  previdenciaComplementar?: PrevidenciaComplementarConfig;
  careerCatalog?: CareerCatalogConfig;
}

export interface RubricaTaxDetail {
  ir: number;
  irMarginal?: number;
  pss: number;
  funpresp: number;
  totalDescontos: number;
  liquido: number;
}

export interface Rubrica {
  incideINSS?: boolean;
  vantagemPessoal?: 'VPNI' | 'ATS' | null;
  atsPercentual?: number;
  pensionOptionConfirmedValue?: number;
  competenciasEA?: string[];
  fundamentoDeducaoEA?: string;
  id: string;
  descricao: string;
  valor: number;
  tipo: 'C' | 'D';
  incideIR: boolean;
  incidePSS: boolean;
  isEA: boolean;
  pssCompetenciaSeparada: boolean;
  incideFunpresp?: boolean;
  funprespCompetenciaSeparada?: boolean;
  pensionRubricId?: string;
  pensionOptionDate?: string;
  pensionOptionReference?: string;
  pensionOptionAmountConfirmed?: boolean;
}

export interface OvertimeEntry {
  composicaoBase?: Record<string, boolean>;
  competenciasEA?: string[];
  id: string;
  qtd50: number;
  qtd100: number;
  isEA: boolean;
  excluirIR: boolean;
  usarSubstituicaoFuncao?: boolean;
  competenciaRef?: string;
  valorBrutoManual?: number; // Para retrocompatibilidade/dados importados
  horasPorFuncao?: Record<string, { qtd50: number; qtd100: number; qtd50Noturna?: number; qtd100Noturna?: number }>;
  divisor?: number;
  jornadaSemanal?: number;
  jornadaPersonalizada?: boolean;
  emRecesso?: boolean;
  incluirNoturno?: boolean;
  qtd50Noturna?: number;
  qtd100Noturna?: number;
  horasNoturnasJaConvertidas?: boolean;
}

export interface CalendarDayRange {
  dataInicio: string;
  dataFim: string;
}

export interface CalendarDaySelection {
  modo: 'dias' | 'datas' | 'avulsos';
  dataInicio?: string;
  dataFim?: string;
  intervalos?: CalendarDayRange[];
  diasAvulsos?: string[];
}

export type SubstitutionPeriod = CalendarDaySelection;

export interface SubstitutionEntry {
  competenciasEA?: string[];
  valorBrutoManual?: number;
  id: string;
  dias: Record<string, number>;
  periodosPorFuncao?: Record<string, SubstitutionPeriod>;
  isEA: boolean;
  excluirIR?: boolean;
  pssIsEA: boolean;
}

export interface CalculatorState {
  abateTetoVersion?: 1;
  abateTetoComposicao?: Record<string, boolean>;
  /** Undefined uses the default estimate when eligible. False disables it for this simulation. */
  abateTetoSubstitutionEstimate?: boolean;
  abateTetoMemory?: AbateTetoMemory;
  commissionProfile?: ExternalCommissionProfile;
  commissionMemory?: CommissionPayMemory;
  rgpsMemory?: RgpsCalculationMemory;
  rgpsThirteenthMemory?: RgpsCalculationMemory;
  commissionIncomeTax?: CommissionIncomeTaxMemory[];
  originRemuneration?: number;
  inssMensal?: number;
  inss13?: number;
  commissionVacationWithholding?: number;
  commissionFoodAllowance?: number;
  diariasValorUnitario?: number;
  irEaContext?: IrEaContext;
  irEaMemory?: IrEaMemory;
  irEaEntryTax?: Record<string, number>;
  irEaCurrentYearKeys?: string[];
  overtimeCalculatedEntries?: CalculatedOvertimeEntry[];
  nightShiftCalculatedEntries?: CalculatedNightShiftEntry[];
  substitutionCalculatedEntries?: CalculatedSubstitutionEntry[];
  // Rubricas Dinâmicas
  rubricasExtras: Rubrica[];
  overtimeEntries: OvertimeEntry[];
  nightShiftEntries?: NightShiftEntry[];
  adicionalNoturnoTotal?: number;
  adicionalNoturnoIr?: number;
  adicionalNoturnoIrMensal?: number;
  adicionalNoturnoIrEA?: number;
  substitutionEntries: SubstitutionEntry[];

  // Dados de Impressão (UI)
  dadosBancarios: {
    banco: string;
    agencia: string;
    conta: string;
  };
  lotacao: string;
  observacoes: string;

  // Global
  nome: string;
  periodo: number; // 0 to 4
  mesRef: string;
  anoRef: number;
  tipoCalculo: 'comum' | 'jan' | 'jun' | 'nov';
  simularDerrubadaVeto?: boolean;

  // Fixed Income
  cargo: string;
  padrao: string;
  funcao: string; // '0' for none, or key like 'fc1'
  funcaoValor?: number;
  vencimento: number;
  gaj: number;
  vpni_lei: number;
  vpni_decisao: number;
  ats: number;
  recebeAbono: boolean;
  abonoPermanencia: number;
  abonoPerm13?: number;
  gratEspecificaTipo: '0' | 'gae' | 'gas';
  gratEspecificaValor: number;
  incidirPSSGrat: boolean;

  // AQ
  aqTituloPerc: number; // For 2025 rule (percent)
  aqTreinoPerc: number; // For 2025 rule (percent)
  aqTituloVR: number;   // For 2026+ rule (qty of VRs)
  aqTreinoVR: number;   // For 2026+ rule (qty of VRs)
  aqTituloValor: number;
  aqTreinoValor: number;

  // Variables & HE
  heBase: number;
  manualBaseHE: boolean; // Checkbox to lock HE base
  heQtd50: number;
  heQtd100: number;
  heVal50: number;
  heVal100: number;
  heTotal: number;
  heIsEA: boolean;
  hePssIsEA: boolean;
  heExcluirIR: boolean;

  // Substitution (New Grid System)
  substDias: Record<string, number>; // Map like { 'fc1': 0, 'cj2': 5 }
  substTotal: number;
  substIsEA: boolean;
  substPssIsEA: boolean;

  // License & Aids
  licencaModalidade?: string;
  licencaDiasElegiveis?: number;
  licencaResidenciaConfirmada?: boolean;
  licencaComplementoBase?: number;
  licencaDias: number;
  baseLicenca: string; // 'auto', 'cj4', 'cj3'...
  incluirAbonoLicenca: boolean;
  licencaComposicaoBase?: LicencaComposicaoBase;
  licencaValor: number;
  licencaBage?: import('./types/licenca').LicencaBageState;
  licencaBageValor?: number;
  transporteIndenizacaoAtivo: boolean;
  transporteIndenizacaoDias: number;
  transporteIndenizacaoSelecao?: CalendarDaySelection;
  transporteIndenizacaoValor: number;
  transporteIndenizacaoMemory?: TransportIndemnityMemory;
  geccEntries?: GeccEntry[];
  occupationalPay?: OccupationalPayInput;
  occupationalPayEntries?: OccupationalPayEntry[];
  occupationalPayMemory?: OccupationalPayMemory;
  occupationalPayMemories?: OccupationalPayMemory[];
  geccValor?: number;
  geccMemory?: GeccMemory;
  // GAACTA (Resolução STM nº 397/2026)
  gaactaAtivo: boolean;
  gaactaValor: number;
  gaactaBaseCalculo: number;
  gaactaPercentual: number;
  gaactaRecesso: boolean;
  gaactaIncideVencimento: boolean;
  gaactaIncideGAJ: boolean;
  gaactaIncideFuncao: boolean;
  gaactaIncideAQTitulo: boolean;
  gaactaIncideAQTreino: boolean;
  gaactaIncideATS: boolean;
  gaactaIncideVPNI: boolean;
  gaactaIncideAbono: boolean;
  gaactaIncideGrat: boolean;
  gaactaOutrasParcelas: number;
  gaactaManualBase: boolean;
  gaactaBaseManualValor: number;
  gaactaRubricasInclusas?: Record<string, boolean>;
  rubricasTax?: Record<string, RubricaTaxDetail>;

  auxAlimentacao: number;
  auxAlimentacaoProporcional: boolean;
  auxAlimentacaoDetalhe: string;
  auxPreEscolarQtd: number;
  cotaPreEscolar: number;
  auxPreEscolarValor: number;
  auxTransporteGasto: number;
  auxTransporteValor: number; // Credit
  auxTransporteDesc: number; // Debit

  // Discounts
  tabelaPSS: string;
  tabelaIR: string;
  dependentes: number;
  regimePrev: 'antigo' | 'migrado' | 'novo_antigo' | 'rpc';
  funprespParticipacao: PensionParticipation;
  funprespRevisarOpcoes?: boolean;
  funprespBaseIntegral?: number;
  funprespVinculadaInicio?: string;
  funprespIncluirFC?: boolean;
  funprespIncluirGAS?: boolean;
  funprespIncluirGAE?: boolean;
  funprespIncluirAQTreino?: boolean;
  funprespFaculValor?: number;
  funprespFaculForma?: 'folha' | 'externo';
  pensionRetroEntries?: PensionRetroEntry[];
  funprespAliq: number;
  funprespFacul: number;

  // PSS Configuration Flags
  pssSobreFC: boolean;
  pssSobreAQTreino: boolean;

  // Manual Inputs
  emprestimos: number;
  planoSaude: number;
  pensao: number;

  // 13th and Vacation
  ferias1: number; // Placeholder/Deprecated?
  ferias1_3: number;
  feriasDesc: number; // Debit for advanced vacation
  feriasDescManual: boolean;
  manualFerias: boolean; // Checkbox to not auto-calc/zero vacation
  feriasAntecipadas: boolean;
  ir13?: number;
  pss13?: number;
  gratNatalinaTotal?: number;
  debitoPrimeiraParcela13: number;

  // 13th Breakdown (Manual Calculation Support)
  adiant13Venc: number; // Adiantamento Ativo EC (Base) - Used for JAN/JUN logic
  adiant13FC: number;   // Adiantamento FC/CJ (Funcao) - Used for JAN/JUN logic
  segunda13Venc: number; // Segunda parcela do 13o (Base)
  segunda13FC: number;   // Segunda parcela do 13o (FC/CJ)
  segunda13ModoVenc?: SecondThirteenthMode;
  segunda13ModoFC?: SecondThirteenthMode;
  thirteenthPayroll?: ThirteenthPayrollInput;
  thirteenthMemory?: ThirteenthCalculationMemory;
  manualAdiant13: boolean; // Checkbox to not auto-calc 13th (JAN/JUN)

  // Composição da Base da Gratificação Específica (GAE / GAS - seleção dinâmica de parcelas)
  gratIncideVencimento?: boolean;
  gratIncideGAJ?: boolean;
  gratIncideFuncao?: boolean;
  gratIncideAQTitulo?: boolean;
  gratIncideAQTreino?: boolean;
  gratIncideATS?: boolean;
  gratIncideVPNI?: boolean;
  gratIncideAbono?: boolean;
  gratOutrasParcelas?: number;
  gratRubricasInclusas?: Record<string, boolean>;

  // Composição da Base de Férias (1/3 Constitucional - seleção dinâmica de parcelas)
  feriasIncideVencimento?: boolean;
  feriasIncideGAJ?: boolean;
  feriasIncideFuncao?: boolean;
  feriasIncideAQTitulo?: boolean;
  feriasIncideAQTreino?: boolean;
  feriasIncideATS?: boolean;
  feriasIncideVPNI?: boolean;
  feriasIncideAbono?: boolean;
  feriasIncideGrat?: boolean;
  feriasOutrasParcelas?: number;
  feriasRubricasInclusas?: Record<string, boolean>;

  // Composição da Base do 13º Salário (seleção dinâmica de parcelas)
  decimoIncideVencimento?: boolean;
  decimoIncideGAJ?: boolean;
  decimoIncideFuncao?: boolean;
  decimoIncideAQTitulo?: boolean;
  decimoIncideAQTreino?: boolean;
  decimoIncideATS?: boolean;
  decimoIncideVPNI?: boolean;
  decimoIncideAbono?: boolean;
  decimoIncideGrat?: boolean;
  decimoOutrasParcelas?: number;
  decimoRubricasInclusas?: Record<string, boolean>;

  // Composição da Base e Cálculo da Pensão Alimentícia
  pensaoAlimenticiaAtiva?: boolean;
  pensaoTipo?: 'percentual' | 'fixo';
  pensaoPercentual?: number;
  pensaoValorFixo?: number;
  pensaoBaseBruta?: number;
  pensaoTotalDeducoes?: number;
  pensaoBaseCalculo?: number;

  // Parcelas de crédito incidentes na base da pensão
  pensaoIncideVencimento?: boolean;
  pensaoIncideGAJ?: boolean;
  pensaoIncideFuncao?: boolean;
  pensaoIncideAQTitulo?: boolean;
  pensaoIncideAQTreino?: boolean;
  pensaoIncideGrat?: boolean;
  pensaoIncideGAACTA?: boolean;
  pensaoGAACTAEscolhaExplicita?: boolean;
  pensaoIncideVPNI?: boolean;
  pensaoIncideATS?: boolean;
  pensaoIncideAbono?: boolean;
  pensaoIncide13?: boolean;
  pensaoIncideFerias?: boolean;
  pensaoIncideHoraExtra?: boolean;
  pensaoIncideSubstituicao?: boolean;
  pensaoRubricasCreditoInclusas?: Record<string, boolean>;
  pensaoOutrasParcelas?: number;

  // Deduções da base da pensão (cálculo sobre o líquido)
  pensaoDeduzirIRRF?: boolean;
  pensaoDeduzirPSS?: boolean;
  pensaoDeduzirFunpresp?: boolean;
  pensaoRubricasDescontoInclusas?: Record<string, boolean>;
  pensaoOutrosDescontosDedutiveis?: number;

  // Specific for November Override (Debit Correction)
  manualDecimoTerceiroNov: boolean;
  decimoTerceiroNovVenc: number;
  decimoTerceiroNovFC: number;

  integral13: number;   // Calculated automatically for Nov

  // Computed Results
  pssMensal: number;
  pssEA: number;
  irMensal: number;
  irEA: number;
  aqIr: number;
  aqPss: number;
  gratIr: number;
  gratPss: number;
  vantagensIr: number;
  vantagensPss: number;
  abonoIr: number;
  heIr: number;
  heIrMensal: number;
  heIrEA: number;
  hePss: number;
  substIr: number;
  substIrMensal: number;
  substIrEA: number;
  substPss: number;
  irFerias: number;
  valFunpresp: number;
  valFunpresp13?: number;
  valFunprespEA?: number;
  valFunprespNormal?: number;
  valFunprespFacultativa?: number;
  pensionMemory?: PensionMemory;
  totalBruto: number;
  totalDescontos: number;
  liquido: number;

  // Diarias
  diariasQtd: number;
  diariasMeiaQtd: number;
  diariasEmbarque: 'nenhum' | 'metade' | 'completo';
  diariasTrechosTransporte?: string[];
  diariasModoDesconto: 'periodo' | 'manual';
  diariasDataInicio: string;
  diariasDataFim: string;
  diariasFeriados: string[];
  diariasDiasDescontoAlimentacao: number;
  diariasDiasDescontoTransporte: number;
  diariasDiasDescontoAlimentacaoCalc: number;
  diariasDiasDescontoTransporteCalc: number;
  diariasMotivo: string;
  diariasDescontarAlimentacao: boolean;
  diariasDescontarTransporte: boolean;
  diariasValorTotal: number;
  diariasBruto: number;
  diariasGlosa: number;
  diariasCorteLdo: number;
  diariasDescAlim: number;
  diariasDescTransp: number;
  diariasDescTranspRetorno: number;
  diariasExtHospedagem: boolean;
  diariasExtAlimentacao: boolean;
  diariasExtTransporte: boolean;
  diariasAssessoramentoMagistrado: boolean;
  diariasAcompanhamentoIntegral: boolean;
  diariasAutoridadeAssistida: 'ministro_cjf' | 'ministro_stm' | 'desembargador_trf' | 'juiz_federal' | 'juiz_militar';
  diariasEquipeTrabalho: boolean;
  diariasEquipeTrabalhoMaiorCargo: string;
}

export type CalculatedPayrollState = Pick<
  CalculatorState,
  | 'vencimento'
  | 'gaj'
  | 'funcaoValor'
  | 'commissionMemory'
  | 'rgpsMemory'
  | 'rgpsThirteenthMemory'
  | 'commissionIncomeTax'
  | 'originRemuneration'
  | 'inssMensal'
  | 'inss13'
  | 'commissionVacationWithholding'
  | 'commissionFoodAllowance'
  | 'diariasValorUnitario'
  | 'aqTituloValor'
  | 'aqTreinoValor'
  | 'gratEspecificaValor'
  | 'pssMensal'
  | 'pssEA'
  | 'valFunpresp'
  | 'valFunpresp13'
  | 'valFunprespEA'
  | 'valFunprespNormal'
  | 'valFunprespFacultativa'
  | 'pensionMemory'
  | 'abateTetoMemory'
  | 'thirteenthMemory'
  | 'irEaMemory'
  | 'irEaEntryTax'
  | 'irEaCurrentYearKeys'
  | 'overtimeCalculatedEntries'
  | 'nightShiftCalculatedEntries'
  | 'adicionalNoturnoTotal'
  | 'adicionalNoturnoIr'
  | 'adicionalNoturnoIrMensal'
  | 'adicionalNoturnoIrEA'
  | 'substitutionCalculatedEntries'
  | 'irMensal'
  | 'irEA'
  | 'aqIr'
  | 'aqPss'
  | 'gratIr'
  | 'gratPss'
  | 'vantagensIr'
  | 'vantagensPss'
  | 'abonoIr'
  | 'abonoPermanencia'
  | 'auxPreEscolarValor'
  | 'auxTransporteValor'
  | 'auxTransporteDesc'
  | 'ferias1_3'
  | 'feriasDesc'
  | 'irFerias'
  | 'gratNatalinaTotal'
  | 'abonoPerm13'
  | 'pss13'
  | 'ir13'
  | 'debitoPrimeiraParcela13'
  | 'adiant13Venc'
  | 'adiant13FC'
  | 'segunda13Venc'
  | 'segunda13FC'
  | 'heVal50'
  | 'heVal100'
  | 'heTotal'
  | 'heIr'
  | 'heIrMensal'
  | 'heIrEA'
  | 'hePss'
  | 'substTotal'
  | 'substIr'
  | 'substIrMensal'
  | 'substIrEA'
  | 'substPss'
  | 'diariasValorTotal'
  | 'diariasBruto'
  | 'diariasGlosa'
  | 'diariasCorteLdo'
  | 'diariasDescAlim'
  | 'diariasDescTransp'
  | 'diariasDescTranspRetorno'
  | 'diariasDiasDescontoAlimentacaoCalc'
  | 'diariasDiasDescontoTransporteCalc'
  | 'licencaValor'
  | 'licencaBageValor'
  | 'transporteIndenizacaoValor'
  | 'transporteIndenizacaoMemory'
  | 'geccValor'
  | 'geccMemory'
  | 'occupationalPayMemory'
  | 'occupationalPayMemories'
  | 'gaactaValor'
  | 'gaactaBaseCalculo'
  | 'rubricasTax'
  | 'totalBruto'
  | 'totalDescontos'
  | 'liquido'
>;

export const INITIAL_STATE: CalculatorState = {
  abateTetoVersion: 1,
  irEaContext: {},
  irEaMemory: undefined,
  irEaEntryTax: {},
  irEaCurrentYearKeys: [],
  overtimeCalculatedEntries: [],
  substitutionCalculatedEntries: [],
  rubricasExtras: [],
  occupationalPayEntries: [],
  overtimeEntries: [],
  nightShiftEntries: [],
  adicionalNoturnoTotal: 0,
  adicionalNoturnoIr: 0,
  adicionalNoturnoIrMensal: 0,
  adicionalNoturnoIrEA: 0,
  substitutionEntries: [],
  dadosBancarios: { banco: '', agencia: '', conta: '' },
  lotacao: 'Xa AUD Xa CJM',
  observacoes: '',

  nome: "",
  periodo: 0,
  mesRef: ["JANEIRO", "FEVEREIRO", "MARÇO", "ABRIL", "MAIO", "JUNHO", "JULHO", "AGOSTO", "SETEMBRO", "OUTUBRO", "NOVEMBRO", "DEZEMBRO"][new Date().getMonth()],
  anoRef: new Date().getFullYear(),
  tipoCalculo: 'comum',
  simularDerrubadaVeto: false,
  cargo: '',
  padrao: '',
  funcao: '',
  funcaoValor: 0,
  vencimento: 0,
  gaj: 0,
  vpni_lei: 0,
  vpni_decisao: 0,
  ats: 0,
  recebeAbono: false,
  abonoPermanencia: 0,
  abonoPerm13: 0,
  gratEspecificaTipo: '0',
  gratEspecificaValor: 0,
  incidirPSSGrat: true,

  aqTituloPerc: 0,
  aqTreinoPerc: 0,
  aqTituloVR: 0,
  aqTreinoVR: 0,
  aqTituloValor: 0,
  aqTreinoValor: 0,

  heBase: 0,
  manualBaseHE: false,
  heQtd50: 0,
  heQtd100: 0,
  heVal50: 0,
  heVal100: 0,
  heTotal: 0,
  heIsEA: false,
  hePssIsEA: false,
  heExcluirIR: false,

  substDias: {},
  substTotal: 0,
  substIsEA: false,
  substPssIsEA: false,

  licencaDias: 0,
  baseLicenca: 'auto',
  incluirAbonoLicenca: true,
  licencaValor: 0,
  licencaBageValor: 0,
  transporteIndenizacaoAtivo: false,
  transporteIndenizacaoDias: 0,
  transporteIndenizacaoValor: 0,
  transporteIndenizacaoMemory: undefined,
  gaactaAtivo: false,
  gaactaValor: 0,
  gaactaBaseCalculo: 0,
  gaactaPercentual: 0,
  gaactaRecesso: false,
  gaactaIncideVencimento: true,
  gaactaIncideGAJ: true,
  gaactaIncideFuncao: true,
  gaactaIncideAQTitulo: true,
  gaactaIncideAQTreino: true,
  gaactaIncideATS: true,
  gaactaIncideVPNI: true,
  gaactaIncideAbono: true,
  gaactaIncideGrat: false,
  gaactaOutrasParcelas: 0,
  gaactaManualBase: false,
  gaactaBaseManualValor: 0,
  gaactaRubricasInclusas: {},
  rubricasTax: {},

  auxAlimentacao: 0,
  auxAlimentacaoProporcional: false,
  auxAlimentacaoDetalhe: '',
  auxPreEscolarQtd: 0,
  cotaPreEscolar: 0,
  auxPreEscolarValor: 0,
  auxTransporteGasto: 0,
  auxTransporteValor: 0,
  auxTransporteDesc: 0,

  tabelaPSS: '',
  tabelaIR: '',
  dependentes: 0,
  regimePrev: 'antigo',
  funprespParticipacao: 'nao',
  funprespRevisarOpcoes: false,
  funprespBaseIntegral: 0,
  funprespVinculadaInicio: '',
  funprespIncluirFC: false,
  funprespIncluirGAS: false,
  funprespIncluirGAE: false,
  funprespIncluirAQTreino: false,
  funprespFaculValor: 0,
  funprespFaculForma: 'folha',
  pensionRetroEntries: [],
  funprespAliq: 0,
  funprespFacul: 0,

  pssSobreFC: false,
  pssSobreAQTreino: false,

  emprestimos: 0,
  planoSaude: 0,
  pensao: 0,

  ferias1: 0,
  ferias1_3: 0,
  feriasDesc: 0,
  feriasDescManual: false,
  manualFerias: false,
  feriasAntecipadas: false,
  ir13: 0,
  pss13: 0,
  gratNatalinaTotal: 0,
  debitoPrimeiraParcela13: 0,

  adiant13Venc: 0,
  adiant13FC: 0,
  segunda13Venc: 0,
  segunda13FC: 0,
  manualAdiant13: false,

  gratIncideVencimento: true,
  gratIncideGAJ: false,
  gratIncideFuncao: false,
  gratIncideAQTitulo: false,
  gratIncideAQTreino: false,
  gratIncideATS: false,
  gratIncideVPNI: false,
  gratIncideAbono: false,
  gratOutrasParcelas: 0,
  gratRubricasInclusas: {},

  feriasIncideVencimento: true,
  feriasIncideGAJ: true,
  feriasIncideFuncao: true,
  feriasIncideAQTitulo: true,
  feriasIncideAQTreino: true,
  feriasIncideATS: true,
  feriasIncideVPNI: true,
  feriasIncideAbono: true,
  feriasIncideGrat: true,
  feriasOutrasParcelas: 0,
  feriasRubricasInclusas: {},

  decimoIncideVencimento: true,
  decimoIncideGAJ: true,
  decimoIncideFuncao: true,
  decimoIncideAQTitulo: true,
  decimoIncideAQTreino: true,
  decimoIncideATS: true,
  decimoIncideVPNI: true,
  decimoIncideAbono: true,
  decimoIncideGrat: true,
  decimoOutrasParcelas: 0,
  decimoRubricasInclusas: {},

  pensaoAlimenticiaAtiva: false,
  pensaoTipo: 'percentual',
  pensaoPercentual: 30,
  pensaoValorFixo: 0,
  pensaoBaseBruta: 0,
  pensaoTotalDeducoes: 0,
  pensaoBaseCalculo: 0,
  pensaoIncideVencimento: true,
  pensaoIncideGAJ: true,
  pensaoIncideFuncao: true,
  pensaoIncideAQTitulo: true,
  pensaoIncideAQTreino: true,
  pensaoIncideGrat: true,
  pensaoIncideGAACTA: false,
  pensaoGAACTAEscolhaExplicita: false,
  pensaoIncideVPNI: true,
  pensaoIncideATS: true,
  pensaoIncideAbono: true,
  pensaoIncide13: true,
  pensaoIncideFerias: true,
  pensaoIncideHoraExtra: true,
  pensaoIncideSubstituicao: true,
  pensaoRubricasCreditoInclusas: {},
  pensaoOutrasParcelas: 0,
  pensaoDeduzirIRRF: true,
  pensaoDeduzirPSS: true,
  pensaoDeduzirFunpresp: false,
  pensaoRubricasDescontoInclusas: {},
  pensaoOutrosDescontosDedutiveis: 0,

  manualDecimoTerceiroNov: false,
  decimoTerceiroNovVenc: 0,
  decimoTerceiroNovFC: 0,

  integral13: 0,

  pssMensal: 0,
  pssEA: 0,
  irMensal: 0,
  irEA: 0,
  aqIr: 0,
  aqPss: 0,
  gratIr: 0,
  gratPss: 0,
  vantagensIr: 0,
  vantagensPss: 0,
  abonoIr: 0,
  heIr: 0,
  heIrMensal: 0,
  heIrEA: 0,
  hePss: 0,
  substIr: 0,
  substIrMensal: 0,
  substIrEA: 0,
  substPss: 0,
  irFerias: 0,
  valFunpresp: 0,
  valFunpresp13: 0,
  valFunprespEA: 0,
  valFunprespNormal: 0,
  valFunprespFacultativa: 0,
  totalBruto: 0,
  totalDescontos: 0,
  liquido: 0,

  diariasQtd: 0,
  diariasMeiaQtd: 0,
  diariasEmbarque: 'nenhum',
  diariasTrechosTransporte: [],
  diariasModoDesconto: 'manual',
  diariasDataInicio: '',
  diariasDataFim: '',
  diariasFeriados: [],
  diariasDiasDescontoAlimentacao: 0,
  diariasDiasDescontoTransporte: 0,
  diariasDiasDescontoAlimentacaoCalc: 0,
  diariasDiasDescontoTransporteCalc: 0,
  diariasMotivo: '',
  diariasDescontarAlimentacao: true,
  diariasDescontarTransporte: true,
  diariasValorTotal: 0,
  diariasBruto: 0,
  diariasGlosa: 0,
  diariasCorteLdo: 0,
  diariasDescAlim: 0,
  diariasDescTransp: 0,
  diariasDescTranspRetorno: 0,
  diariasExtHospedagem: false,
  diariasExtAlimentacao: false,
  diariasExtTransporte: false,
  diariasAssessoramentoMagistrado: false,
  diariasAcompanhamentoIntegral: false,
  diariasAutoridadeAssistida: 'desembargador_trf',
  diariasEquipeTrabalho: false,
  diariasEquipeTrabalhoMaiorCargo: ''
};

