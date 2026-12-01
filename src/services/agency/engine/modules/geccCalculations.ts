import type { FederalMaxBasicSalaryReference, GeccConfig, GeccEntry, GeccEntryMemory, GeccMemory, GeccRuleVersion } from '../../../../types/gecc';
import type { IAgencyCalculationParams } from '../types';

type Period = { valid_from: string; valid_to: string | null; source: string };
const validCompetence = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
const validDate = (value: unknown): value is string => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
};
const finiteNonnegative = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

/** Requires one complete, unambiguous monthly period; never extends a known value into uncovered time. */
function resolveMonth<T extends Period>(versions: T[] | undefined, competence: string): T | undefined {
  if (!validCompetence(competence) || !Array.isArray(versions) || !versions.length) return undefined;
  if (versions.some(version => !version || !validDate(version.valid_from) ||
    (version.valid_to !== null && (!validDate(version.valid_to) || version.valid_to < version.valid_from)) || !version.source?.trim())) return undefined;
  const [year, month] = competence.split('-').map(Number);
  const start = `${competence}-01`;
  const end = `${competence}-${new Date(Date.UTC(year, month, 0)).getUTCDate()}`;
  const intersecting = versions.filter(version => version.valid_from <= end && (version.valid_to === null || version.valid_to >= start));
  return intersecting.length === 1 && intersecting[0].valid_from <= start &&
    (intersecting[0].valid_to === null || intersecting[0].valid_to >= end) ? intersecting[0] : undefined;
}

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
  const ids = new Set<string>();
  const annual = new Map<string, { hours: number; ordinary: number; maximum: number }>();
  const warnings = new Set<string>();
  const memories = entries.map(entry => {
    const competence = params.competencia;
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
    const rule = resolveGeccRule(params.agencyConfig?.gecc, competence);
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
    const percent = activity.rates?.[entry.educationLevelId];
    if (!finiteNonnegative(percent) || percent === 0) return pending('Percentual não cadastrado para a atividade e a formação selecionadas.');
    if (entry.planningPercent > rule.planningMaxPercent) return pending(`O adicional de planejamento excede o limite configurado de ${rule.planningMaxPercent}%.`);
    if (entry.planningPercent > 0 && (activity.kind !== 'course' || !activity.allowPlanning)) return pending('Esta atividade não admite adicional de planejamento.');
    const simultaneousPercent = activity.simultaneousHourPercent;
    if (entry.simultaneousInstruction === true &&
      (!finiteNonnegative(simultaneousPercent) || simultaneousPercent <= 0 || simultaneousPercent > 100)) {
      return pending('Esta atividade não admite o ajuste por instrutoria simultânea.');
    }
    const reference = resolveFederalMaxBasicSalary(params.agencyConfig?.federalMaxBasicSalaryReference, competence);
    if (!reference) return pending('Não há maior vencimento básico federal confirmado e único que cubra toda a competência da folha.');
    const planningHours = entry.hours * entry.planningPercent / 100;
    const payableHours = entry.hours + planningHours;
    const hourValuePercent = entry.simultaneousInstruction === true ? simultaneousPercent : undefined;
    const hourValue = (reference.amount * percent / 100) * ((hourValuePercent ?? 100) / 100);
    const rawAmount = hourValue * payableHours;
    if (!Number.isFinite(rawAmount)) return pending('O valor calculado excede o intervalo numérico permitido.');
    const years = entry.isEA ? [...new Set(entry.competenciasEA!.map(month => month.slice(0, 4)))] : [competence.slice(0, 4)];
    if (years.length === 1) {
      const year = years[0];
      const running = annual.get(year) ?? { hours: 0, ordinary: rule.annualHoursLimit, maximum: rule.annualHoursLimit + rule.exceptionalHoursLimit };
      running.hours += payableHours;
      running.ordinary = Math.min(running.ordinary, rule.annualHoursLimit);
      running.maximum = Math.min(running.maximum, rule.annualHoursLimit + rule.exceptionalHoursLimit);
      annual.set(year, running);
    } else {
      warnings.add(`A atividade ${activity.label} abrange mais de um exercício. Confira a distribuição das horas e o limite anual em cada ano com o órgão responsável.`);
    }
    return { ...memory, status: 'ready' as const, activityLabel: activity.label, educationLevelLabel: levels[0].label,
      planningHours, payableHours, percent, hourValue, hourValuePercent, amount: round(rawAmount), referenceAmount: reference.amount,
      ruleSource: rule.source, referenceSource: reference.source };
  });
  for (const [year, limits] of annual) {
    warnings.add(`${year}: confira o limite anual considerando também atividades em outros órgãos; os lançamentos desta simulação somam ${limits.hours.toLocaleString('pt-BR')} horas remuneráveis.`);
    if (limits.hours > limits.ordinary) warnings.add(`${year}: excedido o limite ordinário de ${limits.ordinary} horas; o acréscimo depende de autorização excepcional prévia e não é presumido pela simulação.`);
    if (limits.hours > limits.maximum) return { status: 'pending', amount: 0, entries: memories, warnings: [...warnings],
      reason: `Os lançamentos de ${year} excedem o limite anual máximo configurado de ${limits.maximum} horas.` };
  }
  const failed = memories.find(entry => entry.status === 'pending');
  return { status: failed ? 'pending' : 'ready', amount: failed ? 0 : round(memories.reduce((sum, entry) => sum + entry.amount, 0)),
    entries: memories, warnings: [...warnings], reason: failed?.reason };
}
