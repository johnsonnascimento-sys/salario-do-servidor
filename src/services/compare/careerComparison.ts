import type { CourtConfig } from '../../types/config';
import type { CalculatorState } from '../../types/calculatorState';
import { mapStateToAgencyParams } from '../agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../agency/engine/AgencyCalculationEngine';
import { getPeriodData } from '../agency/engine/modules/baseCalculations';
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

const baseState = (config: CourtConfig, today?: string) =>
  buildExampleCalculatorState({ ...SCENARIO, orgSlug: config.orgSlug ?? '' }, config, today);

/** Opções disponíveis no órgão; ajusta a seleção para valores que existam nele. */
export function resolveComparisonSelection(
  config: CourtConfig,
  wanted: Partial<ComparisonSelection>,
  today?: string
): { options: ComparisonOptions; selection: ComparisonSelection } {
  const tables = getPeriodData(baseState(config, today).periodo, config);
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
  return { ...baseState(config, today), ...selection, ...premises };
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
