import type { CourtConfig } from '../../types/config';
import type { CalculatorState } from '../../types/calculatorState';
import type {
  StateCivilInputs, StateCivilPayrollMemory, StateCivilPosition, StateCivilSituation, StateCivilTitle, StateCivilWorkplaceId,
} from '../../types/stateCivilPayroll';
import {
  formatCompetence, mapStateCivilStateToParams, stateCivilCompetence, stateCivilCompetences, stateCivilPositionOptions, stateCivilSteps,
} from '../agency/adapters/stateCivilStateToParams';
import { stateCivilEstimatedTables } from '../agency/engine/modules/stateCivilDiscounts';
import { AgencyCalculationEngine } from '../agency/engine/AgencyCalculationEngine';
import { isTitleAboveRequirement } from '../agency/engine/modules/stateCivilQualification';
import { resolveStateReferences } from '../agency/engine/modules/stateRuleVersions';
import { resolveMonth } from '../config/monthlyRule';
import { brazilianDate } from '../../components/Content/formatters';
import { buildExampleCalculatorState } from '../../components/Content/liveExampleState';
import type { ComparisonFigures, ComparisonOptions, ComparisonPremises, ComparisonSelection } from './careerComparison';
import { spellOut } from './comparisonLabels';
import { STATE_CIVIL_BETA_NOTICE } from '../../utils/stateCivilPayslip';

/** Folha civil estadual no comparador: cargos, escolhas e linhas próprias, sempre pelo motor. */

const NO_COMMISSION = '0';
const WORKPLACE_LABELS: Record<StateCivilWorkplaceId, string> = { geral: 'Lotação geral', gabinete: 'Gabinete' };
const TITLE_LABELS: Record<StateCivilTitle, string> = {
  graduacao: 'Graduação', especializacao: 'Especialização', mestrado: 'Mestrado', doutorado: 'Doutorado',
};
/** Idade em branco: só o desconto do IAMSPE é calculado, pela alíquota de quem não chegou à idade maior. */
const YOUNGEST_ASSUMED_AGE = 30;

const whole = (value: number | undefined, max: number) =>
  value === undefined || !Number.isFinite(value) ? undefined : Math.min(max, Math.max(0, Math.floor(value)));

const daysIn = (competence: string) => {
  const [year, month] = competence.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
};

/** O mês de hoje, se tiver todas as tabelas; senão, o último completo antes dele (ou o primeiro oferecido). */
function comparisonCompetence(config: CourtConfig, today: string) {
  const current = today.slice(0, 7);
  const { available } = stateCivilCompetences(config, Number(today.slice(0, 4)));
  // O comparador não usa tabela estimada: os órgãos são comparados com o que está publicado.
  const published = available.filter((item) => stateCivilEstimatedTables(config, config.stateCivilPayroll!.rules, item).length === 0);
  const competence = [...published].reverse().find((item) => item <= current) ?? published[0] ?? current;
  return { competence, current };
}

/** Simulação vazia na competência de `comparisonCompetence`; serve também aos exemplos dos guias. */
export function stateCivilBaseState(config: CourtConfig, today: string): CalculatorState {
  const { competence } = comparisonCompetence(config, today);
  const state = buildExampleCalculatorState(
    { title: '', subtitle: '', stateOverrides: {}, orgSlug: config.orgSlug ?? '' }, config, `${competence}-01`,
  );
  const { periodo, tabelaIR } = resolveStateReferences(config, competence);
  return { ...state, ...(periodo !== undefined && { periodo }), ...(tabelaIR && { tabelaIR }) };
}

const positionsOf = (config: CourtConfig, competence: string, situation: StateCivilSituation) =>
  stateCivilPositionOptions(config, competence, situation);

const commissionCode = (positionId: string, level: string) => `${positionId}:${level}`;

export function resolveStateCivilSelection(
  config: CourtConfig,
  wanted: Partial<ComparisonSelection>,
  today: string = brazilianDate(),
): { options: ComparisonOptions; selection: ComparisonSelection } {
  const { rules } = config.stateCivilPayroll!;
  const { competence } = comparisonCompetence(config, today);
  const own = positionsOf(config, competence, 'efetivo');
  const commissions = positionsOf(config, competence, 'so_comissao');
  const all = [...own, ...commissions];
  const position: StateCivilPosition | undefined = all.find((item) => item.id === wanted.cargo) ?? own[0] ?? all[0];
  const onlyCommission = position?.kind === 'comissao';
  const steps = stateCivilSteps(config, competence, position?.reference);
  const padrao = steps.some(([step]) => step === wanted.padrao) ? wanted.padrao! : steps[0]?.[0] ?? '';

  // Só o efetivo pode ser nomeado: quem está só em comissão já escolheu o cargo dela.
  const funcoes = onlyCommission ? [] : commissions.flatMap((item) => stateCivilSteps(config, competence, item.reference)
    .map(([level]) => ({ value: commissionCode(item.id, level), label: `${item.label}, nível ${level}` })));
  const funcao = funcoes.some((item) => item.value === wanted.funcao) ? wanted.funcao! : NO_COMMISSION;
  const commission = commissions.find((item) => item.id === funcao.split(':')[0]);

  const exercise = commission ?? position;
  const workplaces = (Object.keys(exercise?.workplaces ?? {}) as StateCivilWorkplaceId[])
    .map((value) => ({ value, label: WORKPLACE_LABELS[value] }));
  const lotacao = workplaces.some((item) => item.value === wanted.lotacao) ? wanted.lotacao! : 'geral';

  const version = resolveMonth(rules.qualification.versions, competence);
  const titles = (Object.keys(TITLE_LABELS) as StateCivilTitle[])
    .filter((title) => version?.rates[title] !== undefined
      && [position, commission].every((item) => !item || isTitleAboveRequirement(title, item)))
    .map((value) => ({ value, label: TITLE_LABELS[value] }));

  const workedDays = whole(wanted.workedDays, daysIn(competence));
  const presentialDays = whole(wanted.presentialDays, workedDays ?? 0);
  const age = wanted.age && wanted.age > 0 ? Math.floor(wanted.age) : undefined;

  return {
    options: {
      cargos: all.map((item) => ({
        value: item.id, label: item.kind === 'comissao' ? `${item.label} (só o cargo em comissão)` : item.label,
      })),
      padroes: steps.map(([value, amount]) => ({ value, amount, label: onlyCommission ? `Nível ${value}` : `Grau ${value}` })),
      funcoes,
      noFunctionCode: NO_COMMISSION,
      noFunctionLabel: 'Sem cargo em comissão',
      stateCivil: {
        workplaces, titles, maxDays: daysIn(competence),
        hasServiceTime: Boolean(resolveMonth(rules.service_time.versions, competence)),
      },
    },
    selection: {
      cargo: position?.id ?? '',
      padrao,
      funcao,
      lotacao,
      title: titles.some((item) => item.value === wanted.title) ? wanted.title : undefined,
      servicePeriods: Math.max(0, Math.floor(wanted.servicePeriods ?? 0) || 0),
      workedDays,
      presentialDays: workedDays === undefined ? undefined : presentialDays,
      age,
    },
  };
}

export function buildStateCivilComparisonState(
  config: CourtConfig,
  selection: ComparisonSelection,
  premises: ComparisonPremises,
  today: string = brazilianDate(),
): CalculatorState {
  const { competence } = comparisonCompetence(config, today);
  const { cargo, padrao, funcao, lotacao = 'geral', title, servicePeriods, workedDays, presentialDays, age } = selection;
  const [commissionId, level] = funcao === NO_COMMISSION ? [] : funcao.split(':');
  const onlyCommission = positionsOf(config, competence, 'so_comissao').some((item) => item.id === cargo);
  const situation: StateCivilSituation = onlyCommission ? 'so_comissao' : commissionId ? 'efetivo_em_comissao' : 'efetivo';
  const benefits = {
    ...(workedDays !== undefined && { workedDays }),
    ...(presentialDays !== undefined && { presentialDays }),
    ...(age !== undefined && { healthAge: age }),
  };
  const stateCivil: StateCivilInputs = {
    situation,
    positionId: cargo,
    workplace: commissionId ? 'geral' : lotacao,
    step: padrao,
    ...(commissionId && { commission: { positionId: commissionId, workplace: lotacao, step: level } }),
    ...(!onlyCommission && { limitedToRgpsCeiling: premises.regimePrev === 'rpc' }),
    healthContributes: true,
    age: age ?? null,
    ...(servicePeriods && { serviceTime: { mode: 'periods', periods: servicePeriods } }),
    ...(title && { qualification: { title } }),
    ...(Object.keys(benefits).length > 0 && { benefits }),
  };
  return { ...stateCivilBaseState(config, today), dependentes: premises.dependentes, stateCivil };
}

const PARCEL_ROWS = {
  vencimento: ['padrao'],
  gratificacao: ['gj'],
  parcelaFixa: ['parcela_fixa'],
  diferencaGabinete: ['diferenca_gabinete'],
  retej: ['retej'],
  aqTitulo: ['aq_permanente', 'aq_incorporado', 'aq_nao_incorporado'],
  quinquenios: ['quinquenio_permanente', 'quinquenio_nao_incorporado'],
  sextaParte: ['sexta_permanente', 'sexta_nao_incorporada'],
  funcao: ['diferenca_comissao'],
} as const;

const DISCOUNT_ROWS = {
  previdencia: ['spprev', 'inss'],
  funpresp: ['previdencia_complementar'],
  assistenciaMedica: ['iamspe', 'iamspe_beneficiarios', 'iamspe_agregados'],
  irrf: ['irrf'],
  abateTeto: ['abate_teto'],
} as const;

const cents = (value: number) => Math.round(value * 100);
const sumById = (items: Array<{ id: string; amount: number }>, ids: readonly string[]) =>
  items.filter((item) => ids.includes(item.id)).reduce((total, item) => total + cents(item.amount), 0) / 100;

export async function calculateStateCivilComparison(
  orgSlug: string,
  config: CourtConfig,
  selection: ComparisonSelection,
  premises: ComparisonPremises,
  today: string = brazilianDate(),
): Promise<ComparisonFigures | null> {
  const state = buildStateCivilComparisonState(config, selection, premises, today);
  const stateCivil = state.stateCivil!;
  // A idade presumida só entra na conta do IAMSPE; o simulador, aberto depois, pede a idade.
  const assumed = { ...state, stateCivil: { ...stateCivil, age: stateCivil.age ?? YOUNGEST_ASSUMED_AGE } };
  const result = await new AgencyCalculationEngine().calculateTotal(mapStateCivilStateToParams(assumed, orgSlug, config));
  const memory: StateCivilPayrollMemory | undefined = result.breakdown?.stateCivilPayrollMemory;
  if (!memory || result.totalGross === undefined) return null;

  const rows = <T extends Record<string, readonly string[]>>(map: T, items: Array<{ id: string; amount: number }>) =>
    Object.fromEntries(Object.entries(map).map(([key, ids]) => [key, sumById(items, ids)])) as Record<keyof T, number>;
  const parcels = rows(PARCEL_ROWS, memory.parcels);
  const benefits = {
    alimentacao: selection.workedDays === undefined ? null : sumById(memory.parcels, ['alimentacao']),
    auxilioTransporte: selection.presentialDays === undefined ? null : sumById(memory.parcels, ['transporte']),
    auxilioSaude: selection.age === undefined ? null : sumById(memory.parcels, ['saude']),
  };
  const debits = rows(DISCOUNT_ROWS, memory.discounts);
  const sum = (values: Array<number | null>) => values.reduce<number>((total, value) => total + cents(value ?? 0), 0) / 100;
  const bruto = Number(result.totalGross);
  const descontos = Number(result.totalDeductions ?? 0);

  const { competence, current } = comparisonCompetence(config, today);
  const alerts = [
    `Versão beta. ${STATE_CIVIL_BETA_NOTICE.short}: confira com o seu.`,
    competence !== current && `Sem tabela completa de ${formatCompetence(current)}: valores de ${formatCompetence(competence)}.`,
    !memory.definitive && 'Há regras ainda não confirmadas: o líquido é uma estimativa. Veja os avisos no simulador.',
    memory.ceiling && (memory.ceiling.amount > 0 || memory.ceiling.separate.some((item) => item.amount > 0))
      && 'Passa do teto: o abate-teto é só uma estimativa e não reduz o líquido.',
  ].filter(Boolean);

  return {
    ...parcels,
    ...benefits,
    insalubridade: 0,
    aqTreino: 0,
    diariaAlimentacao: 0,
    outrosCreditos: sum([bruto, -sum(Object.values(parcels)), -sum(Object.values(benefits))]),
    bruto,
    ...debits,
    outrosDescontos: sum([descontos, -sum(Object.values(debits))]),
    descontos,
    liquido: Number(result.netSalary),
    ...(alerts.length > 0 && { alert: alerts.join(' ') }),
    labels: {
      gratificacao: 'Gratificação Judiciária',
      funcao: 'Diferença do cargo em comissão',
      previdencia: spellOut(stateCivil.situation === 'so_comissao' ? 'INSS' : 'SPPREV'),
      assistenciaMedica: spellOut('IAMSPE'),
    },
  };
}

/** Competência usada na comparação, no formato da folha; serve aos testes e à página. */
export const stateCivilComparisonCompetence = (config: CourtConfig, today: string = brazilianDate()) =>
  stateCivilCompetence(stateCivilBaseState(config, today));
