import type { CourtConfig } from '../../types/config';
import type { CalculatorState } from '../../types/calculatorState';
import { mapStateToAgencyParams } from '../agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../agency/engine/AgencyCalculationEngine';
import { getPeriodData } from '../agency/engine/modules/baseCalculations';
import { brazilianDate } from '../../components/Content/formatters';
import { buildExampleCalculatorState } from '../../components/Content/liveExampleState';

export interface ComparisonSelection {
  cargo: string;
  padrao: string;
  funcao: string;
}

/** Premissas comuns a todas as colunas, para que a comparação seja homogênea. */
export interface ComparisonPremises {
  regimePrev: CalculatorState['regimePrev'];
  dependentes: number;
  /** Data de um reajuste futuro cadastrado; vazio usa a tabela vigente. */
  vigencia?: string;
}

export interface ComparisonOptions {
  cargos: Array<{ value: string; label: string }>;
  padroes: string[];
  /** Vencimento básico de cada padrão do cargo selecionado, na competência. */
  padraoValues: Record<string, number>;
  funcoes: string[];
  funcaoValues: Record<string, number>;
  noFunctionCode: string;
  noFunctionLabel: string;
}

export interface ComparisonFigures {
  vencimento: number;
  gratificacao: number;
  gratificacaoLabel: string;
  funcao: number;
  alimentacao: number;
  bruto: number;
  pss: number;
  funpresp: number;
  irrf: number;
  descontos: number;
  liquido: number;
}

const SCENARIO = { title: '', subtitle: '', stateOverrides: {} };

/** Reajustes futuros não vetados, na ordem em que passam a produzir efeitos. */
const futureAdjustments = (config: CourtConfig, today: string) =>
  (config.adjustment_schedule ?? []).filter(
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

/** Só os vencimentos seguem a vigência futura; competência, tributos e benefícios permanecem os atuais. */
const baseState = (config: CourtConfig, today: string = brazilianDate(), vigencia?: string) => {
  const applied = vigencia ? futureAdjustments(config, today).filter((entry) => entry.date <= vigencia) : [];
  return buildExampleCalculatorState(
    { ...SCENARIO, orgSlug: config.orgSlug ?? '' }, config, today, applied[applied.length - 1]?.period
  );
};

/** Opções disponíveis no órgão; ajusta a seleção para valores que existam nele. */
export function resolveComparisonSelection(
  config: CourtConfig,
  wanted: Partial<ComparisonSelection>,
  today?: string,
  vigencia?: string
): { options: ComparisonOptions; selection: ComparisonSelection } {
  const tables = getPeriodData(baseState(config, today, vigencia).periodo, config);
  const cargoKeys = Object.keys(tables.salario);
  const cargo = wanted.cargo && cargoKeys.includes(wanted.cargo) ? wanted.cargo : cargoKeys[0] ?? '';
  const padroes = Object.keys(tables.salario[cargo] ?? {});
  const funcoes = Object.keys(tables.funcoes);
  const noFunctionCode = config.careerCatalog?.noFunctionCode ?? '0';

  return {
    options: {
      cargos: cargoKeys.map((value) => ({
        value,
        label: config.careerCatalog?.cargoLabels?.[value] ?? value.toUpperCase(),
      })),
      padroes,
      padraoValues: tables.salario[cargo] ?? {},
      funcoes,
      funcaoValues: tables.funcoes,
      noFunctionCode,
      noFunctionLabel: config.careerCatalog?.noFunctionLabel ?? 'Sem função',
    },
    selection: {
      cargo,
      padrao: wanted.padrao && padroes.includes(wanted.padrao) ? wanted.padrao : padroes[0] ?? '',
      funcao: wanted.funcao && funcoes.includes(wanted.funcao) ? wanted.funcao : noFunctionCode,
    },
  };
}

export function buildComparisonState(
  config: CourtConfig,
  selection: ComparisonSelection,
  premises: ComparisonPremises,
  today?: string
): CalculatorState {
  const { vigencia, ...common } = premises;
  return { ...baseState(config, today, vigencia), ...selection, ...common };
}

/** Retorna `null` quando o motor não consegue fechar o cálculo sem dados adicionais. */
export async function calculateComparison(
  orgSlug: string,
  config: CourtConfig,
  selection: ComparisonSelection,
  premises: ComparisonPremises,
  today?: string
): Promise<ComparisonFigures | null> {
  const state = buildComparisonState(config, selection, premises, today);
  const result = await new AgencyCalculationEngine().calculateTotal(
    mapStateToAgencyParams(state, orgSlug, config)
  );
  const breakdown = result.breakdown ?? {};
  if (result.totalGross === undefined) return null;

  return {
    vencimento: Number(breakdown.vencimento ?? 0),
    gratificacao: Number(breakdown.gaj ?? 0),
    gratificacaoLabel: breakdown.remunerationModel?.gratificationLabel ?? '',
    funcao: Number(breakdown.funcaoValor ?? 0),
    alimentacao: Number(breakdown.auxAlimentacao ?? 0),
    bruto: Number(result.totalGross),
    pss: Number(breakdown.pss ?? 0) + Number(breakdown.inss ?? 0),
    funpresp: Number(breakdown.funpresp ?? 0),
    irrf: Number(breakdown.irrf ?? 0),
    descontos: Number(result.totalDeductions ?? 0),
    liquido: Number(result.netSalary ?? 0),
  };
}
