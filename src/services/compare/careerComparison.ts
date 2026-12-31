import type { CourtConfig } from '../../types/config';
import type { CalculatorState } from '../../types/calculatorState';
import type { MilitaryExtraDuty, MilitaryHazardDegree, MilitaryMealShiftCounts } from '../../types/militaryPayroll';
import {
  militaryCompetence,
  militaryFunctions,
  militaryRankGroupsForPeriod,
  resolveMilitaryRankPresentation,
  withMilitaryDefaults,
} from '../agency/adapters/militaryStateToParams';
import { mapStateToAgencyParams } from '../agency/adapters/stateToParams';
import { resolveMonth } from '../config/monthlyRule';
import { isSpecificGratificationAllowedForCareer, resolveOrgCapabilities } from '../config/orgCapabilities';
import {
  getGratificationSelectionPatch,
  getSpecificGratificationOptionLabel,
  isGratificationOutsideBases,
} from '../../utils/gratificationSelection';
import { AgencyCalculationEngine } from '../agency/engine/AgencyCalculationEngine';
import { getPeriodData } from '../agency/engine/modules/baseCalculations';
import { brazilianDate, formatBRL } from '../../components/Content/formatters';
import { buildExampleCalculatorState } from '../../components/Content/liveExampleState';
import {
  qualificationState, resolveMilitaryFoodOptions, resolveMilitaryFoodSelection, resolveQualificationOptions,
  type MilitaryFoodOptions, type QualificationOptions,
} from './comparisonExtras';
import { functionLabel, spellOut, standardLabel } from './comparisonLabels';
import { buildStateCivilComparisonState, calculateStateCivilComparison, resolveStateCivilSelection } from './stateCivilComparison';
import type { StateCivilTitle, StateCivilWorkplaceId } from '../../types/stateCivilPayroll';

export type ComparisonActivityGratification = '0' | 'gae' | 'gas' | 'gas_pesquisa';

export interface ComparisonActivityGratificationOptions {
  options: Array<{ value: Exclude<ComparisonActivityGratification, '0'>; label: string }>;
  isMpuNorm: boolean;
  pssAvailable: boolean;
  pssDefaultRegistered: boolean;
}

const ACTIVITY_GRATIFICATIONS: Array<Exclude<ComparisonActivityGratification, '0'>> = ['gae', 'gas', 'gas_pesquisa'];

export interface ComparisonSelection {
  cargo: string;
  padrao: string;
  funcao: string;
  /** Só na folha federal: adicional de qualificação por título e por treinamento. */
  aqTitle?: number;
  aqTraining?: number;
  /** Só na folha federal: gratificação de atividade (GAE/GAS) e opção de PSS. */
  gratEspecificaTipo?: ComparisonActivityGratification;
  incidirPSSGrat?: boolean;
  /** Só na folha militar: quinquênios reconhecidos, grau de insalubridade e alimentação. */
  servicePeriods?: number;
  hazardDegree?: MilitaryHazardDegree;
  foodDays?: number;
  mealShifts?: MilitaryMealShiftCounts;
  /** Só na folha civil estadual: lotação, título do adicional, idade e dias do mês. Em branco, o auxílio não entra. */
  lotacao?: StateCivilWorkplaceId;
  title?: StateCivilTitle;
  age?: number;
  workedDays?: number;
  presentialDays?: number;
}

/** Premissas comuns a todas as colunas, para que a comparação seja homogênea. */
export interface ComparisonPremises {
  regimePrev: CalculatorState['regimePrev'];
  dependentes: number;
  /** Data de um reajuste futuro cadastrado; vazio usa a tabela vigente. */
  vigencia?: string;
}

export interface ComparisonOption {
  value: string;
  label: string;
  /** Valor na vigência escolhida; ausente quando a opção não tem um valor próprio. */
  amount?: number;
}

export interface ComparisonOptions {
  cargos: Array<{ value: string; label: string }>;
  padroes: ComparisonOption[];
  funcoes: ComparisonOption[];
  noFunctionCode: string;
  noFunctionLabel: string;
  /** Presente só na folha federal. */
  qualification?: QualificationOptions;
  /** Presente só na folha federal: gratificações de atividade permitidas ao cargo. */
  activityGratification?: ComparisonActivityGratificationOptions;
  /** Presente só na folha militar, com as escolhas que mudam o valor de cada posto. */
  military?: {
    hasServiceTime: boolean;
    hazardLabel: string;
    hazardDegrees: Array<{ value: MilitaryHazardDegree; label: string; amount: number }>;
    food: MilitaryFoodOptions;
  };
  /** Presente só na folha civil estadual. */
  stateCivil?: {
    workplaces: Array<{ value: StateCivilWorkplaceId; label: string }>;
    titles: Array<{ value: StateCivilTitle; label: string }>;
    hasServiceTime: boolean;
    maxDays: number;
  };
}

export interface ComparisonFigures {
  vencimento: number;
  gratificacao: number;
  gratificacaoAtividade?: number;
  quinquenios: number;
  sextaParte: number;
  insalubridade: number;
  aqTitulo: number;
  aqTreino: number;
  funcao: number;
  /** `null` na folha militar e na civil estadual enquanto os dias ou turnos não são informados. */
  alimentacao: number | null;
  diariaAlimentacao: number;
  /** Linhas da folha civil estadual. */
  parcelaFixa?: number;
  diferencaGabinete?: number;
  retej?: number;
  auxilioTransporte?: number | null;
  auxilioSaude?: number | null;
  /** Créditos do motor sem linha própria; mantém a soma das linhas igual ao bruto. */
  outrosCreditos: number;
  bruto: number;
  previdencia: number;
  funpresp: number;
  assistenciaMedica: number;
  irrf: number;
  abateTeto: number;
  /** Descontos do motor sem linha própria. */
  outrosDescontos: number;
  descontos: number;
  liquido: number;
  /** Ressalva sobre uma escolha desta opção. */
  alert?: string;
  /** Nome que a carreira dá à parcela, quando difere do nome da linha. */
  labels: Partial<Record<'vencimento' | 'gratificacao' | 'gratificacaoAtividade' | 'funcao' | 'previdencia' | 'assistenciaMedica', string>>;
}

const SCENARIO = { title: '', subtitle: '', stateOverrides: {} };

/** Reajustes futuros não vetados, na ordem em que passam a produzir efeitos. */
const futureAdjustments = (config: CourtConfig, today: string) =>
  // A folha civil estadual segue a competência, sem reajuste programado.
  (config.stateCivilPayroll ? [] : config.adjustment_schedule ?? []).filter(
    (entry) => entry.date > today && entry.percentage !== 0 && !entry.vetoed && entry.status !== 'vetoed'
  );

export function listComparisonVigencias(configs: CourtConfig[], today: string = brazilianDate()): string[] {
  return [...new Set(configs.flatMap((config) => futureAdjustments(config, today).map((entry) => entry.date)))].sort();
}

/** Indica se a vigência escolhida depende de reajuste ainda não promulgado neste órgão. */
export function hasPendingAdjustment(config: CourtConfig, vigencia: string | undefined, today: string = brazilianDate()) {
  return Boolean(vigencia) && futureAdjustments(config, today).some(
    (entry) => entry.date <= vigencia! && entry.status === 'projected'
  );
}

/** Indica que o órgão não tem reajuste até a vigência escolhida e, por isso, mantém os valores atuais. */
export function lacksFutureAdjustment(config: CourtConfig, vigencia: string | undefined, today: string = brazilianDate()) {
  return Boolean(vigencia) && !futureAdjustments(config, today).some((entry) => entry.date <= vigencia!);
}

/** Só os vencimentos seguem a vigência futura; competência, tributos e benefícios permanecem os atuais. */
const baseState = (config: CourtConfig, today: string = brazilianDate(), vigencia?: string, periodOverride?: number) => {
  const applied = vigencia ? futureAdjustments(config, today).filter((entry) => entry.date <= vigencia) : [];
  return buildExampleCalculatorState(
    { ...SCENARIO, orgSlug: config.orgSlug ?? '' }, config, today, periodOverride ?? applied[applied.length - 1]?.period
  );
};

const HAZARD_DEGREES: Array<{ value: Exclude<MilitaryHazardDegree, 'none'>; label: string }> = [
  { value: 'minimo', label: 'Grau mínimo' },
  { value: 'medio', label: 'Grau médio' },
  { value: 'maximo', label: 'Grau máximo' },
];

/** Postos na ordem e com os nomes do simulador; pro labore, insalubridade e tempo de serviço vêm da configuração. */
function resolveMilitarySelection(
  config: CourtConfig,
  state: CalculatorState,
  wanted: Partial<ComparisonSelection>
): { options: ComparisonOptions; selection: ComparisonSelection } {
  const rules = config.militaryPayroll!;
  const competence = militaryCompetence(state);
  const groups = militaryRankGroupsForPeriod(config, state.periodo, competence);
  // Como no simulador, o ponto de partida é o menor posto.
  const group = groups.find((item) => item.cargo === wanted.cargo) ?? groups[groups.length - 1];
  const ranks = group?.padroes ?? [];
  const [padrao, salary] = ranks.find(([name]) => name === wanted.padrao) ?? ranks[ranks.length - 1] ?? ['', 0];
  const funcoes = militaryFunctions(rules, group?.cargo ?? '', competence);
  const noFunctionCode = config.careerCatalog?.noFunctionCode ?? '0';

  const hazardRule = resolveMonth(rules.hazard_pay.versions, competence);
  const hazardDegrees = [
    { value: 'none' as MilitaryHazardDegree, label: 'Não recebe', amount: 0 },
    ...HAZARD_DEGREES.flatMap(({ value, label }) => {
      const amount = hazardRule?.degrees?.[value] ?? (value === 'maximo' ? hazardRule?.amount : undefined);
      return amount === undefined ? [] : [{ value, label, amount }];
    }),
  ];
  const food = resolveMilitaryFoodOptions(rules, competence);
  const defaultDegree = rules.hazard_pay.default_enabled ? hazardRule?.default_degree ?? 'maximo' : 'none';

  return {
    options: {
      cargos: groups.map((item) => ({ value: item.cargo, label: spellOut(item.label) })),
      padroes: ranks.map(([value, amount]) => ({
        value, amount, label: spellOut(resolveMilitaryRankPresentation(config, value, competence).label),
      })),
      funcoes: funcoes.map((item) => ({
        value: item.code, label: spellOut(item.label), amount: Math.round(salary * item.rate * 100) / 100,
      })),
      noFunctionCode,
      noFunctionLabel: config.careerCatalog?.noFunctionLabel ?? 'Sem função',
      military: { hasServiceTime: Boolean(rules.service_time), hazardLabel: rules.hazard_pay.label, hazardDegrees, food },
    },
    selection: {
      cargo: group?.cargo ?? '',
      padrao,
      funcao: funcoes.some((item) => item.code === wanted.funcao) ? wanted.funcao! : noFunctionCode,
      servicePeriods: rules.service_time ? Math.max(0, Math.floor(wanted.servicePeriods ?? 0) || 0) : 0,
      hazardDegree: hazardDegrees.some((item) => item.value === wanted.hazardDegree) ? wanted.hazardDegree : defaultDegree,
      ...resolveMilitaryFoodSelection(food, wanted.foodDays, wanted.mealShifts),
    },
  };
}

/** Opções disponíveis no órgão; ajusta a seleção para valores que existam nele. */
export function resolveComparisonSelection(
  config: CourtConfig,
  wanted: Partial<ComparisonSelection>,
  today?: string,
  vigencia?: string
): { options: ComparisonOptions; selection: ComparisonSelection } {
  if (config.stateCivilPayroll) return resolveStateCivilSelection(config, wanted, today);
  const state = baseState(config, today, vigencia);
  if (config.militaryPayroll) return resolveMilitarySelection(config, state, wanted);

  return resolveFederalComparisonSelection(config, wanted, state.periodo);
}

export function resolveFederalComparisonSelection(
  config: CourtConfig,
  wanted: Partial<ComparisonSelection>,
  period: number
): { options: ComparisonOptions; selection: ComparisonSelection } {
  const tables = getPeriodData(period, config);
  const cargoKeys = Object.keys(tables.salario);
  const cargo = wanted.cargo && cargoKeys.includes(wanted.cargo) ? wanted.cargo : cargoKeys[0] ?? '';
  const padroes = Object.entries(tables.salario[cargo] ?? {})
    .map(([value, amount]) => ({ value, label: standardLabel(value), amount: Number(amount) }));
  const funcoes = Object.entries(tables.funcoes)
    .map(([value, amount]) => ({ value, label: functionLabel(value), amount: Number(amount) }));
  const noFunctionCode = config.careerCatalog?.noFunctionCode ?? '0';
  const padrao = padroes.some((item) => item.value === wanted.padrao) ? wanted.padrao! : padroes[0]?.value ?? '';
  const qualification = resolveQualificationOptions(config, period, cargo, padrao);
  const { specificGratification: gratCaps } = resolveOrgCapabilities(config);
  const allowedGrats = ACTIVITY_GRATIFICATIONS.filter((type) =>
    gratCaps.options.includes(type) && isSpecificGratificationAllowedForCareer(gratCaps.normativeProfile, cargo, type)
  );
  const gratEspecificaTipo: ComparisonActivityGratification = allowedGrats.find((type) => type === wanted.gratEspecificaTipo) ?? '0';
  const pssDefault = getGratificationSelectionPatch(gratEspecificaTipo, config).incidirPSSGrat;
  const pssAvailable = gratEspecificaTipo !== '0' && !isGratificationOutsideBases(gratEspecificaTipo, config);
  const incidirPSSGrat = gratEspecificaTipo !== '0' && pssAvailable
    ? (wanted.incidirPSSGrat ?? pssDefault ?? false)
    : undefined;

  return {
    options: {
      cargos: cargoKeys.map((value) => ({
        value,
        label: spellOut(config.careerCatalog?.cargoLabels?.[value] ?? value.toUpperCase()),
      })),
      padroes,
      funcoes,
      noFunctionCode,
      noFunctionLabel: config.careerCatalog?.noFunctionLabel ?? 'Sem função',
      qualification,
      activityGratification: {
        options: allowedGrats.map((type) => ({ value: type, label: getSpecificGratificationOptionLabel(type) })),
        isMpuNorm: gratCaps.normativeProfile === 'mpu',
        pssAvailable,
        pssDefaultRegistered: typeof pssDefault === 'boolean',
      },
    },
    selection: {
      cargo,
      padrao,
      funcao: funcoes.some((item) => item.value === wanted.funcao) ? wanted.funcao! : noFunctionCode,
      aqTitle: qualification.titles.some((item) => item.value === wanted.aqTitle) ? wanted.aqTitle : 0,
      aqTraining: qualification.training.some((item) => item.value === wanted.aqTraining) ? wanted.aqTraining : 0,
      ...(gratEspecificaTipo !== '0' ? { gratEspecificaTipo, ...(pssAvailable ? { incidirPSSGrat } : {}) } : {}),
    },
  };
}

export function buildComparisonState(
  config: CourtConfig,
  selection: ComparisonSelection,
  premises: ComparisonPremises,
  today?: string,
  periodOverride?: number
): CalculatorState {
  if (config.stateCivilPayroll) return buildStateCivilComparisonState(config, selection, premises, today);
  const { vigencia, ...common } = premises;
  const { cargo, padrao, funcao, servicePeriods = 0, hazardDegree, foodDays = 0, mealShifts = {} } = selection;
  const state = { ...baseState(config, today, vigencia, periodOverride), cargo, padrao, ...common };
  if (!config.militaryPayroll) {
    const gratType = selection.gratEspecificaTipo ?? '0';
    return {
      ...state,
      funcao,
      ...qualificationState(config, state.periodo, selection.aqTitle, selection.aqTraining),
      ...getGratificationSelectionPatch(gratType, config),
      ...(gratType !== '0' && selection.incidirPSSGrat !== undefined ? { incidirPSSGrat: selection.incidirPSSGrat } : {}),
    };
  }

  const military = withMilitaryDefaults(state, config).military!;
  return {
    ...state,
    military: {
      ...military,
      servicePeriods,
      functionCode: funcao === (config.careerCatalog?.noFunctionCode ?? '0') ? '' : funcao,
      ...(hazardDegree ? { hazardDegree, hazardPay: hazardDegree !== 'none' } : {}),
      foodAllowanceDays: foodDays,
      mealShiftCounts: mealShifts,
    },
  };
}

/** Soma zero para que uma sobra negativa de ponto flutuante não vire `-0`. */
const roundCents = (value: number) => Math.round(value * 100) / 100 + 0;

/** Retorna `null` quando o motor não consegue fechar o cálculo sem dados adicionais. */
export async function calculateComparison(
  orgSlug: string,
  config: CourtConfig,
  selection: ComparisonSelection,
  premises: ComparisonPremises,
  today?: string
): Promise<ComparisonFigures | null> {
  if (config.stateCivilPayroll) return calculateStateCivilComparison(orgSlug, config, selection, premises, today);
  const state = buildComparisonState(config, selection, premises, today);
  const params = mapStateToAgencyParams(state, orgSlug, config);
  // Informar dias declara a renda anterior dentro do limite; o simulador, aberto depois, pede o valor.
  const food = config.militaryPayroll && resolveMilitaryFoodOptions(config.militaryPayroll, militaryCompetence(state)).allowance;
  if (food && selection.foodDays) params.militaryFoodAllowancePriorMonthGross = food.incomeLimit;
  // A folha militar deduz a tabela pela competência; a vigência futura escolhida prevalece.
  if (premises.vigencia) params.periodo = state.periodo;
  const result = await new AgencyCalculationEngine().calculateTotal(params);
  if (result.totalGross === undefined) return null;

  const breakdown = result.breakdown ?? {};
  const rules = config.militaryPayroll;
  const amount = (value: unknown) => Number(value ?? 0);
  const duty: MilitaryExtraDuty | undefined = breakdown.militaryPayrollMemory?.duty;
  const foodCredit = amount(duty?.foodAllowance?.credit);
  const mealCredit = amount(duty?.mealSummary?.byTier.reduce((total, tier) => total + tier.credit, 0));
  const credits = {
    vencimento: amount(breakdown.vencimento),
    gratificacao: amount(breakdown.gaj),
    gratificacaoAtividade: amount(breakdown.gratEspecifica),
    quinquenios: amount(breakdown.quinquenios),
    sextaParte: amount(breakdown.sextaParte),
    insalubridade: amount(breakdown.insalubridade),
    aqTitulo: amount(breakdown.aqTitulo),
    aqTreino: amount(breakdown.aqTreino),
    funcao: amount(breakdown.funcaoValor) + amount(breakdown.proLabore),
    alimentacao: rules ? foodCredit || null : amount(breakdown.auxAlimentacao),
    diariaAlimentacao: mealCredit,
  };
  const debits = {
    previdencia: amount(breakdown.pss) + amount(breakdown.inss),
    funpresp: amount(breakdown.funpresp),
    assistenciaMedica: amount(breakdown.cbpm),
    irrf: amount(breakdown.irrf),
    abateTeto: amount(breakdown.abateTeto),
  };
  const sum = (values: Array<number | null>) => values.reduce<number>((total, value) => total + (value ?? 0), 0);
  const bruto = Number(result.totalGross);
  const descontos = amount(result.totalDeductions);
  const liquido = amount(result.netSalary);

  return {
    ...credits,
    outrosCreditos: roundCents(bruto - sum(Object.values(credits))),
    bruto,
    ...debits,
    outrosDescontos: roundCents(descontos - sum(Object.values(debits))),
    descontos,
    liquido,
    ...(food && foodCredit > 0 && bruto - foodCredit - mealCredit > food.incomeLimit
      ? { alert: `Confira o auxílio-alimentação: ele é só para quem recebeu até ${formatBRL(food.incomeLimit)} no mês anterior.` } : {}),
    labels: {
      vencimento: breakdown.remunerationModel?.baseLabel,
      gratificacao: spellOut(breakdown.remunerationModel?.gratificationLabel ?? ''),
      ...(selection.gratEspecificaTipo && selection.gratEspecificaTipo !== '0'
        ? { gratificacaoAtividade: spellOut(getSpecificGratificationOptionLabel(selection.gratEspecificaTipo)) }
        : {}),
      previdencia: spellOut(rules?.pension.label ?? 'PSS'),
      ...(rules ? { funcao: rules.pro_labore?.label, assistenciaMedica: spellOut(rules.medical_assistance.label) } : {}),
    },
  };
}
