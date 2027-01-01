import type { ThirteenthCalculationMemory, ThirteenthPayrollInput } from './thirteenth';
import type { CalculatedOvertimeEntry, CalculatedSubstitutionEntry, IrEaContext, IrEaMemory } from './irEa';
import type { PensionMemory, PensionParticipation, PensionRetroEntry } from './pension';
import type { IncomeTaxMemory } from './incomeTax';
import type { TransportIndemnityMemory } from './transportIndemnity';
import type { OccupationalPayEntry, OccupationalPayInput, OccupationalPayMemory } from './occupationalPay';
import type { GeccEntry, GeccMemory } from './gecc';
import type { BirthAllowanceMemory } from './birthAllowance';
import type { HealthPlanInput, HealthPlanMemory } from './healthPlan';
import type { HousingAllowanceInput, HousingAllowanceMemory } from './housingAllowance';
import type { ConsignableLoanEntry, ConsignableMarginComposition, ConsignableMarginMemory } from './consignableMargin';
import type { CalculatedNightShiftEntry, NightShiftEntry } from './nightShift';
import type { MilitaryInputs, MilitaryPayrollMemory } from './militaryPayroll';
import type { StateCivilInputs, StateCivilPayrollMemory } from './stateCivilPayroll';
import type { PayrollTableUse } from './payrollTables';
import type { AbateTetoMemory } from './constitutionalCeiling';
import type { LicencaBageState, LicencaComposicaoBase } from './licenca';
import type { CommissionPayMemory, ExternalCommissionProfile, RgpsCalculationMemory } from './commissionProfile';
import type { CommissionIncomeTaxMemory } from '../services/agency/engine/modules/commissionCalculations';
import type { CalendarDaySelection, OvertimeEntry, Rubrica, RubricaTaxDetail, SecondThirteenthMode, SubstitutionEntry } from './rubrics';
import type { AlimonyCalculatorState, DailiesCalculatorState, GaactaCalculatorState } from './calculatorSubstates';
import type { RemunerationModelMemory } from './remunerationModel';
import type { BenefitValueMode } from '../services/config/benefitReference';

export type SpecificGratificationType = '0' | 'gae' | 'gas' | 'gas_pesquisa' | 'pericia' | 'projeto';
export type ActiveSpecificGratificationType = Exclude<SpecificGratificationType, '0'>;

export interface CalculatorState extends GaactaCalculatorState, AlimonyCalculatorState, DailiesCalculatorState {
  /** Só na folha militar: escolhas e memória do cálculo. */
  military?: MilitaryInputs;
  militaryMemory?: MilitaryPayrollMemory;
  /** Tabelas de previdência e de IR usadas no cálculo, com a vigência; vale para todas as folhas. */
  tablesUsed?: PayrollTableUse[];
  /** Só na folha de servidor civil estadual: respostas e memória do cálculo. */
  stateCivil?: StateCivilInputs;
  stateCivilMemory?: StateCivilPayrollMemory;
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
  performancePoints?: number;
  remunerationModel?: RemunerationModelMemory;
  vencimento: number;
  gaj: number;
  vpni_lei: number;
  vpni_decisao: number;
  ats: number;
  recebeAbono: boolean;
  abonoPermanencia: number;
  abonoPerm13?: number;
  gratEspecificaTipo: SpecificGratificationType;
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
  licencaBage?: LicencaBageState;
  licencaBageValor?: number;
  transporteIndenizacaoAtivo: boolean;
  transporteIndenizacaoDias: number;
  transporteIndenizacaoSelecao?: CalendarDaySelection;
  transporteIndenizacaoValor: number;
  transporteIndenizacaoMemory?: TransportIndemnityMemory;
  auxilioNatalidadeAtivo: boolean;
  auxilioNatalidadeQtd: number;
  auxilioNatalidade: number;
  birthAllowanceMemory?: BirthAllowanceMemory;
  planoSaudeAtivo: boolean;
  planoSaudeInput?: HealthPlanInput;
  planoSaudeValor: number;
  healthPlanMemory?: HealthPlanMemory;
  auxilioMoradiaAtivo: boolean;
  auxilioMoradiaInput?: HousingAllowanceInput;
  auxilioMoradia: number;
  housingAllowanceMemory?: HousingAllowanceMemory;
  geccEntries?: GeccEntry[];
  occupationalPay?: OccupationalPayInput;
  occupationalPayEntries?: OccupationalPayEntry[];
  occupationalPayMemory?: OccupationalPayMemory;
  occupationalPayMemories?: OccupationalPayMemory[];
  geccValor?: number;
  geccMemory?: GeccMemory;
  rubricasTax?: Record<string, RubricaTaxDetail>;

  auxAlimentacao: number;
  auxAlimentacaoModo?: BenefitValueMode;
  auxAlimentacaoValor?: number;
  auxAlimentacaoRotulo?: string;
  auxAlimentacaoProporcional: boolean;
  auxAlimentacaoDetalhe: string;
  auxPreEscolarQtd: number;
  cotaPreEscolar: number;
  cotaPreEscolarModo?: BenefitValueMode;
  auxPreEscolarTotalSalvo?: number;
  cotaPreEscolarAplicada?: number;
  auxPreEscolarValor: number;
  auxTransporteGasto: number;
  auxTransportePresencial?: { gastoDiario: number; dias: number };
  auxTransporteValor: number; // Credit
  auxTransporteDesc: number; // Debit

  // Discounts
  tabelaPSS: string;
  tabelaIR: string;
  dependentes: number;
  regimePrev: 'antigo' | 'migrado' | 'novo_antigo' | 'rpc';
  /** Resposta sobre o regime. Ausente: não confirmado, como nos holerites salvos antes da pergunta. Não entra no cálculo. */
  regimePrevConfirmacao?: 'confirmado' | 'nao_sei';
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
  emprestimosConsignadosAtivo?: boolean;
  emprestimosConsignadosLista?: ConsignableLoanEntry[];
  margemConsignavelPercentual?: number;
  margemConsignavelComposicao?: ConsignableMarginComposition;
  emprestimosConsignadosTotal?: number;
  consignableMarginMemory?: ConsignableMarginMemory;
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
  /** IR alterado pela pessoa em "Personalizar cálculo" das férias. */
  feriasIncidencias?: import('./creditIncidence').CreditIncidenceChoices;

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
  /** IR e previdência alterados pela pessoa em "Personalizar cálculo" do 13º. */
  decimoIncidencias?: import('./creditIncidence').CreditIncidenceChoices;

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
  incomeTaxMemory?: IncomeTaxMemory;
  totalBruto: number;
  totalDescontos: number;
  liquido: number;
}
