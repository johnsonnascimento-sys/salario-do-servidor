import type { FederalMaxBasicSalaryReference, GeccConfig, GeccEntry, GeccEntryMemory, GeccMemory, GeccRuleVersion } from '../../../../types/gecc';
import { resolveMonth, validCompetence } from '../../../config/monthlyRule';
import type { IAgencyCalculationParams } from '../types';

const finiteNonnegative = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

export function resolveGeccRule(config: GeccConfig | undefined, competence: string): GeccRuleVersion | undefined {
  if (!config?.enabled) return undefined;
  return resolveMonth(config.versions, competence);
}

export function resolveFederalMaxBasicSalary(reference: FederalMaxBasicSalaryReference | undefined, competence: string) {
  const version = resolveMonth(reference?.versions, competence);
  return version && typeof version.amount === 'number' && Number.isFinite(version.amount) && version.amount > 0 ? version : undefined;
}

const emptyEntry = (entry: GeccEntry): GeccEntryMemory => ({ ...entry, status: 'pending', activityLabel: '', educationLevelLabel: '',
  planningHours: 0, payableHours: 0, percent: 0, hourValue: 0, amount: 0, referenceAmount: 0, ruleSource: '', referenceSource: '' });

/** Data-driven GECC, including the independent validity of the federal monetary reference. */
export function calculateGecc(params: IAgencyCalculationParams): GeccMemory {
  const entries = params.geccEntries ?? [];
  if (!entries.length) return { status: 'inactive', amount: 0, entries: [], warnings: [] };
  const competence = params.competencia;
  const rule = validCompetence(competence) ? resolveGeccRule(params.agencyConfig?.gecc, competence) : undefined;
  const ids = new Set<string>();
  const annual = new Map<string, { hours: number; ordinary: number; maximum: number; authorized: boolean }>();
  const contestUnits = new Map<string, number>();
  const warnings = new Set<string>();
  const memories = entries.map(entry => {
    const memory = emptyEntry({ ...entry, competence });
    const pending = (reason: string) => ({ ...memory, reason });
    if (!entry.id?.trim() || ids.has(entry.id)) return pending('Identificação ausente ou duplicada no lançamento de GECC.');
    ids.add(entry.id);
    if (!validCompetence(competence)) return pending('Informe uma competência válida para a folha.');
    if (entry.isEA && (!Array.isArray(entry.competenciasEA) || entry.competenciasEA.length === 0 ||
      entry.competenciasEA.some(month => !validCompetence(month)))) {
      return pending('Informe competências válidas e completas para a tributação de exercícios anteriores da GECC.');
    }
    if (!finiteNonnegative(entry.hours) || entry.hours === 0 || !finiteNonnegative(entry.planningPercent)) return pending('Informe horas maiores que zero e percentual de planejamento não negativo.');
    if (!rule) return pending('Não há uma regra de GECC confirmada e única que cubra toda a competência da folha.');
    if (!Number.isFinite(rule.minutesPerHour) || rule.minutesPerHour <= 0 || !finiteNonnegative(rule.planningMaxPercent) ||
      !Number.isFinite(rule.annualHoursLimit) || rule.annualHoursLimit <= 0 || !finiteNonnegative(rule.exceptionalHoursLimit) ||
      !Array.isArray(rule.activities) || !Array.isArray(rule.educationLevels) ||
      rule.incidences?.ir !== true || rule.incidences.pss !== false || rule.incidences.funpresp !== false || rule.incidences.ceiling !== false) {
      return pending('Parâmetros ou incidências de GECC precisam de conferência na configuração.');
    }
    const activities = rule.activities.filter(activity => activity.id === entry.activityId);
    const levels = rule.educationLevels.filter(level => level.id === entry.educationLevelId);
    if (activities.length !== 1 || levels.length !== 1) return pending('Selecione uma atividade e uma formação cadastradas para esta competência.');
    const activity = activities[0];
    const tableValue = activity.hourValues?.[entry.educationLevelId];
    if (activity.hourValues && (!finiteNonnegative(tableValue) || tableValue === 0)) return pending('Valor da hora não cadastrado para a atividade e a formação selecionadas.');
    const percent = tableValue === undefined ? activity.rates?.[entry.educationLevelId] : 0;
    if (tableValue === undefined && (!finiteNonnegative(percent) || percent === 0)) return pending('Percentual não cadastrado para a atividade e a formação selecionadas.');
    if (entry.planningPercent > rule.planningMaxPercent) return pending(`O adicional de planejamento excede o limite configurado de ${rule.planningMaxPercent}%.`);
    if (entry.planningPercent > 0 && (activity.kind !== 'course' || !activity.allowPlanning)) return pending('Esta atividade não admite adicional de planejamento.');
    const simultaneousPercent = activity.simultaneousHourPercent;
    if (entry.simultaneousInstruction === true &&
      (!finiteNonnegative(simultaneousPercent) || simultaneousPercent <= 0 || simultaneousPercent > 100)) {
      return pending('Esta atividade não admite o ajuste por instrutoria simultânea.');
    }
    if (typeof activity.maxUnitsPerEntry === 'number' && Number.isFinite(activity.maxUnitsPerEntry) && activity.maxUnitsPerEntry > 0 && entry.hours > activity.maxUnitsPerEntry) {
      return pending(`A atividade "${activity.label}" possui limite máximo de ${activity.maxUnitsPerEntry} ${activity.unitLabel ?? 'horas'} por lançamento/seleção.`);
    }
    if (activity.wholeUnits && !Number.isInteger(entry.hours)) return pending('Informe uma quantidade inteira de questões.');
    if (activity.maxUnitsPerContest !== undefined) {
      const contest = entry.contestReference?.trim().replace(/\s+/g, ' ').toLocaleLowerCase('pt-BR');
      if (!contest) return pending('Informe a referência do concurso ou da seleção para conferir o limite da atividade.');
      const key = JSON.stringify([contest, activity.id]);
      const units = (contestUnits.get(key) ?? 0) + entry.hours;
      if (units > activity.maxUnitsPerContest) {
        return pending(`A atividade "${activity.label}" possui limite máximo de ${activity.maxUnitsPerContest} ${activity.unitLabel ?? 'horas'} por concurso ou seleção.`);
      }
      contestUnits.set(key, units);
    }
    const reference = resolveFederalMaxBasicSalary(params.agencyConfig?.federalMaxBasicSalaryReference, competence);
    if (!reference && tableValue === undefined) return pending('Não há maior vencimento básico federal confirmado e único que cubra toda a competência da folha.');
    const planningHours = entry.hours * entry.planningPercent / 100;
    const payableHours = entry.hours + planningHours;
    const hoursPerUnit = typeof activity.hoursPerUnit === 'number' && Number.isFinite(activity.hoursPerUnit) && activity.hoursPerUnit > 0 ? activity.hoursPerUnit : 1;
    const annualLimitHours = payableHours * hoursPerUnit;
    const hourValuePercent = entry.simultaneousInstruction === true ? simultaneousPercent : undefined;
    const hourValue = (tableValue !== undefined ? tableValue * hoursPerUnit : reference!.amount * (percent ?? 0) / 100) * ((hourValuePercent ?? 100) / 100);
    const rawAmount = hourValue * payableHours;
    if (!Number.isFinite(rawAmount)) return pending('O valor calculado excede o intervalo numérico permitido.');
    const years = entry.isEA ? [...new Set(entry.competenciasEA!.map(month => month.slice(0, 4)))] : [competence.slice(0, 4)];
    if (years.length === 1) {
      const year = years[0];
      const running = annual.get(year) ?? { hours: 0, ordinary: rule.annualHoursLimit,
        maximum: rule.annualHoursLimit + rule.exceptionalHoursLimit, authorized: false };
      running.hours += annualLimitHours;
      running.ordinary = Math.min(running.ordinary, rule.annualHoursLimit);
      running.maximum = Math.min(running.maximum, rule.annualHoursLimit + rule.exceptionalHoursLimit);
      running.authorized ||= entry.exceptionalAuthorizationConfirmed === true;
      annual.set(year, running);
    } else {
      if (rule.requireExceptionalAuthorization) return pending('Separe as horas por exercício para verificar o limite anual da GECC.');
      warnings.add(`A atividade ${activity.label} abrange mais de um exercício. Confira a distribuição das horas e o limite anual em cada ano com o órgão responsável.`);
    }
    return { ...memory, status: 'ready' as const, activityLabel: activity.label, educationLevelLabel: levels[0].label,
      planningHours, payableHours, percent: percent ?? 0, hourValue, hourValuePercent, amount: round(rawAmount), referenceAmount: tableValue === undefined ? reference!.amount : 0,
      ruleSource: rule.source, referenceSource: tableValue === undefined ? reference!.source : rule.source,
      ...(activity.unitLabel ? { unitLabel: activity.unitLabel } : {}),
      annualLimitHours };
  });
  for (const [year, limits] of annual) {
    warnings.add(`${year}: confira o limite anual considerando também atividades em outros órgãos; os lançamentos desta simulação somam ${limits.hours.toLocaleString('pt-BR')} horas remuneráveis.`);
    if (limits.hours > limits.maximum) return { status: 'pending', amount: 0, entries: memories, warnings: [...warnings],
      reason: `Os lançamentos de ${year} excedem o limite anual máximo configurado de ${limits.maximum} horas.` };
    if (limits.hours > limits.ordinary) {
      if (rule?.requireExceptionalAuthorization && !limits.authorized) {
        return { status: 'pending', amount: 0, entries: memories, warnings: [...warnings],
          reason: `Confirme a autorização excepcional prévia e justificada de ${year} para simular acima de ${limits.ordinary} horas.` };
      }
      warnings.add(`${year}: acima do limite ordinário de ${limits.ordinary} horas. O acréscimo depende de autorização excepcional prévia e justificada.`);
    }
  }
  const failed = memories.find(entry => entry.status === 'pending');
  return { status: failed ? 'pending' : 'ready', amount: failed ? 0 : round(memories.reduce((sum, entry) => sum + entry.amount, 0)),
    entries: memories, warnings: [...warnings], reason: failed?.reason };
}
