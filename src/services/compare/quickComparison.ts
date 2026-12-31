import type { CalculatorState, CourtConfig } from '../../types';
import { INITIAL_STATE } from '../../types/initialState';
import type { AbateTetoMemory } from '../../types/constitutionalCeiling';
import { buildCalculatorResultRows } from '../../utils/calculatorResultRows';
import {
  getGratificationSelectionPatch, getSpecificGratificationOptionLabel, isGratificationOutsideBases,
} from '../../utils/gratificationSelection';
import { mapCalculationResult } from '../../utils/mapCalculationResult';
import { getPayrollPresentation } from '../../utils/payrollPresentation';
import {
  compareReferencePoints, getCompetenceBounds, parseReferencePointFromKey,
  pickBestKeyByReference, pickBestMenuOptionByReference, pickPeriodFromScheduleByReference,
} from '../../utils/referenceDateUtils';
import { mapStateToAgencyParams } from '../agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../agency/engine/AgencyCalculationEngine';
import { configService } from '../config/ConfigService';
import { mapEffectiveConfigToCourtConfig } from '../config/mapEffectiveConfig';
import { hasConfirmedMonthlyIncomeTaxTable } from '../config/monthlyIncomeTaxTable';
import { resolveMonth, validCompetence } from '../config/monthlyRule';
import { listRawPublicOrgCatalog } from '../config/orgCatalogService';
import { isSpecificGratificationAllowedForCareer, resolveOrgCapabilities } from '../config/orgCapabilities';
import { isGeneralRuleOrgSlug } from '../config/catalogCalculatorGroups';
import { buildComparisonState, resolveFederalComparisonSelection, type ComparisonPremises, type ComparisonSelection } from './careerComparison';

export async function listQuickSimulationOrgs() {
  const catalog = await listRawPublicOrgCatalog();
  return catalog
    .filter(item => isQuickSimulationOrg(item.branch, item.status) && !item.is_hub && !isGeneralRuleOrgSlug(item.org_slug, item.branch))
    .map(item => ({
      slug: item.org_slug,
      name: item.org_name,
      status: item.status,
      generalRule: false,
    }));
}

export const isQuickSimulationOrg = (branch?: string, status?: string) =>
  (branch === 'pju' || branch === 'mpu') && (status === 'active' || status === 'beta');

export async function loadQuickSimulationConfig(slug: string): Promise<CourtConfig> {
  return mapEffectiveConfigToCourtConfig(await configService.getEffectiveConfig(slug));
}

export type QuickSimulationOrg = Awaited<ReturnType<typeof listQuickSimulationOrgs>>[number];

/** A competência começa no dia 1, como na seleção salarial do simulador completo. */
export function resolveQuickMonth(config: CourtConfig, competence: string) {
  if (!validCompetence(competence)) return { message: 'Informe um mês e um ano válidos.' };
  const [year, month] = competence.split('-').map(Number);
  const date = `${competence}-01`;
  const schedule = (config.adjustment_schedule ?? []).filter(entry =>
    entry.date && entry.date <= date && !entry.vetoed && entry.status !== 'vetoed' && entry.status !== 'projected'
  );
  const period = pickPeriodFromScheduleByReference(schedule, year, month);

  // O comparador admite a tabela mais próxima. Aqui só entram tabelas que cobrem o mês.
  const pensionTables = Object.entries(config.historico_pss ?? {}).flatMap(([key, table]) =>
    table.validFrom ? [{ key, valid_from: table.validFrom, valid_to: table.validTo ?? null, source: key }] : []
  );
  const pension = resolveMonth(pensionTables, competence);
  const incomeTax = Object.keys(config.historico_ir ?? {}).filter(key =>
    hasConfirmedMonthlyIncomeTaxTable(config, key, competence)
  );
  const foodMenu = config.menus?.food_allowance ?? [];
  const food = pickBestMenuOptionByReference(foodMenu, year, month);
  const foodStart = food && parseReferencePointFromKey(food.label);
  const hasFood = Boolean(food && Number.isFinite(food.value) && food.value >= 0 && foodStart &&
    (foodStart.year < year || (foodStart.year === year && foodStart.month <= month)));
  const missing = [
    period === null && 'salário',
    !pension && 'previdência',
    incomeTax.length !== 1 && 'Imposto de Renda',
    !hasFood && 'auxílio-alimentação',
  ].filter(Boolean);
  if (period === null || !pension || incomeTax.length !== 1 || !hasFood) {
    return { message: `Não há tabela disponível para este mês (${missing.join(', ')}).` };
  }
  return { date, period, tabelaPSS: pension.key, tabelaIR: incomeTax[0] };
}

/** Resolução da competência na simulação rápida, alinhada com a calculadora avançada. */
export function resolveQuickSimulationMonth(config: CourtConfig, competence: string) {
  if (!validCompetence(competence)) return { message: 'Informe um mês e um ano válidos.' };
  const [year, month] = competence.split('-').map(Number);
  const bounds = getCompetenceBounds(config);
  if (
    (bounds.min && compareReferencePoints({ year, month }, bounds.min) < 0) ||
    (bounds.max && compareReferencePoints({ year, month }, bounds.max) > 0)
  ) {
    return { message: 'Não há tabela disponível para este mês.' };
  }
  const date = `${competence}-01`;
  const schedule = (config.adjustment_schedule ?? []).filter(entry =>
    entry.date && entry.date <= date && !entry.vetoed && entry.status !== 'vetoed' && entry.status !== 'projected'
  );
  const period = pickPeriodFromScheduleByReference(schedule, year, month);
  const pssOptions = Object.keys(config.historico_pss ?? {});
  const tabelaPSS = pickBestKeyByReference(pssOptions, year, month);
  const pensionTables = Object.entries(config.historico_pss ?? {}).flatMap(([key, table]) =>
    table.validFrom ? [{ key, valid_from: table.validFrom, valid_to: table.validTo ?? null, source: key }] : []
  );
  const confirmedPension = resolveMonth(pensionTables, competence);
  const irOptions = Object.keys(config.historico_ir ?? {});
  const confirmedIr = irOptions.filter(key => hasConfirmedMonthlyIncomeTaxTable(config, key, competence));
  const tabelaIR = confirmedIr.length === 1
    ? confirmedIr[0]
    : pickBestKeyByReference(irOptions, year, month);
  const foodMenu = config.menus?.food_allowance ?? [];
  const food = pickBestMenuOptionByReference(foodMenu, year, month);
  const foodStart = food && parseReferencePointFromKey(food.label);
  const hasFood = Boolean(food && Number.isFinite(food.value) && food.value >= 0 && foodStart &&
    (foodStart.year < year || (foodStart.year === year && foodStart.month <= month)));
  const missing = [
    period === null && 'salário',
    !tabelaPSS && 'previdência',
    !tabelaIR && 'Imposto de Renda',
    !hasFood && 'auxílio-alimentação',
  ].filter(Boolean);
  if (period === null || !tabelaPSS || !tabelaIR || !hasFood) {
    return { message: `Não há tabela disponível para este mês (${missing.join(', ')}).` };
  }
  const usesFallbackTaxTables = !confirmedPension || confirmedIr.length !== 1;
  return { date, period, tabelaPSS, tabelaIR, usesFallbackTaxTables };
}

type QuickMonth = Extract<ReturnType<typeof resolveQuickMonth>, { date: string }>;
export const isResolvedQuickMonth = (month?: ReturnType<typeof resolveQuickMonth>): month is QuickMonth =>
  typeof month?.date === 'string';

export const QUICK_ACTIVITY_GRATIFICATIONS = ['gae', 'gas', 'gas_pesquisa'] as const;
type QuickActivityGratification = typeof QUICK_ACTIVITY_GRATIFICATIONS[number];

export type QuickSelection = Pick<ComparisonSelection, 'cargo' | 'padrao' | 'funcao' | 'aqTitle' | 'aqTraining'> & {
  gratEspecificaTipo: '0' | QuickActivityGratification;
  incidirPSSGrat: boolean;
};

export function resolveQuickSimulationSelection(config: CourtConfig, wanted: Partial<QuickSelection>, month: QuickMonth) {
  const { options, selection } = resolveFederalComparisonSelection(config, wanted, month.period);
  const { specificGratification: capabilities } = resolveOrgCapabilities(config);
  const allowed = QUICK_ACTIVITY_GRATIFICATIONS.filter(type =>
    capabilities.options.includes(type) && isSpecificGratificationAllowedForCareer(capabilities.normativeProfile, selection.cargo, type)
  );
  const gratEspecificaTipo: QuickSelection['gratEspecificaTipo'] = allowed.find(type => type === wanted.gratEspecificaTipo) ?? '0';
  const pssDefault = getGratificationSelectionPatch(gratEspecificaTipo, config).incidirPSSGrat;
  const pssAvailable = gratEspecificaTipo !== '0' && !isGratificationOutsideBases(gratEspecificaTipo, config);
  const incidirPSSGrat = gratEspecificaTipo === '0'
    ? INITIAL_STATE.incidirPSSGrat
    : pssAvailable && (wanted.incidirPSSGrat ?? pssDefault ?? INITIAL_STATE.incidirPSSGrat);
  return {
    options,
    selection: {
      ...selection,
      gratEspecificaTipo,
      incidirPSSGrat,
    },
    activityGratification: {
      options: allowed.map(type => ({ value: type, label: getSpecificGratificationOptionLabel(type) })),
      isMpuNorm: capabilities.normativeProfile === 'mpu',
      pssAvailable,
      pssDefaultRegistered: typeof pssDefault === 'boolean',
    },
  };
}

export type QuickActivityGratificationOptions = ReturnType<typeof resolveQuickSimulationSelection>['activityGratification'];

type QuickPremises = Omit<ComparisonPremises, 'vigencia'> & Pick<CalculatorState, 'regimePrevConfirmacao'>;

export function buildQuickSimulationState(config: CourtConfig, selection: QuickSelection, premises: QuickPremises, month: QuickMonth) {
  return {
    ...buildComparisonState(config, selection, premises, month.date, month.period),
    ...getGratificationSelectionPatch(selection.gratEspecificaTipo, config),
    incidirPSSGrat: selection.incidirPSSGrat,
    tabelaPSS: month.tabelaPSS,
    tabelaIR: month.tabelaIR,
    regimePrevConfirmacao: premises.regimePrevConfirmacao,
  };
}

export async function calculateQuickSimulation(orgSlug: string, config: CourtConfig, state: CalculatorState) {
  const result = await new AgencyCalculationEngine().calculateTotal(mapStateToAgencyParams(state, orgSlug, config));
  const { breakdown } = result;
  const ceiling = typeof breakdown.abateTeto === 'object' ? breakdown.abateTeto as AbateTetoMemory : undefined;
  const pending = [breakdown.occupationalPayMemory, breakdown.geccMemory, breakdown.birthAllowanceMemory,
    breakdown.healthPlanMemory, breakdown.housingAllowanceMemory, ceiling].find(memory => memory?.status === 'pending');
  if (pending || ceiling?.blocksDefinitiveResult) {
    throw new Error(pending?.reason || ceiling?.reason || 'A folha deste mês precisa de mais dados para fechar.');
  }
  if (!((result.totalGross ?? 0) > 0) || ![result.totalGross, result.totalDeductions, result.netSalary].every(Number.isFinite)) {
    throw new Error('A folha deste mês precisa de mais dados para fechar.');
  }

  const calculated = { ...state, ...mapCalculationResult(result, ceiling) };
  const { resultRows, dailiesResultRows } = buildCalculatorResultRows(calculated, config, orgSlug);
  return {
    ...getPayrollPresentation(calculated, resultRows, dailiesResultRows),
    // Base do salvamento e da exportação, como no simulador completo.
    calculated,
    resultRows,
    dailiesResultRows,
  };
}

export type QuickSimulationResult = Awaited<ReturnType<typeof calculateQuickSimulation>>;
