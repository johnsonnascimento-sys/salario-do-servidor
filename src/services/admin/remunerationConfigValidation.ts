import type { JsonObject } from '../../types/admin';
import { isStateCivilConfigKey, validateStateCivilConfig } from './stateCivilConfigValidation';

export const DECLARATIVE_PAYROLL_KEYS = ['remuneration_model', 'constitutional_ceiling_subcap'] as const;
export type DeclarativePayrollKey = typeof DECLARATIVE_PAYROLL_KEYS[number];

export const isDeclarativePayrollKey = (key: string): key is DeclarativePayrollKey =>
  key === 'remuneration_model' || key === 'constitutional_ceiling_subcap';

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown): value is string => typeof value === 'string' && Boolean(value.trim());
const isNonnegative = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0;
const isPositive = (value: unknown): value is number => isNonnegative(value) && value > 0;
const isDate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;
const isHttps = (value: unknown): boolean => {
  if (typeof value !== 'string' || !/^https:\/\/\S+$/i.test(value)) return false;
  try { return new URL(value).protocol === 'https:'; } catch { return false; }
};
const pick = (value: JsonObject, key: string, alias: string) =>
  value[key] === undefined ? value[alias] : value[key];
const validOptional = (value: unknown, check: (candidate: unknown) => boolean) =>
  value === undefined || check(value);
const validPointValues = (value: unknown) => isObject(value) && Object.keys(value).length > 0 &&
  Object.entries(value).every(([cargo, entry]) => isText(cargo) && (
    isNonnegative(entry) || (isObject(entry) && Object.keys(entry).length > 0 &&
      Object.entries(entry).every(([padrao, amount]) => isText(padrao) && isNonnegative(amount)))
  ));

function validatePoints(value: unknown) {
  if (!isObject(value)) throw new Error('Informe performance_points para o modelo de desempenho.');
  const configuredMin = pick(value, 'min_points', 'minPoints');
  const min = configuredMin === undefined ? 0 : configuredMin;
  const max = pick(value, 'max_points', 'maxPoints');
  const defaultPoints = pick(value, 'default_points', 'defaultPoints');
  if (!isNonnegative(min) || !isNonnegative(defaultPoints) || !isNonnegative(max) ||
      min > defaultPoints || defaultPoints > max) {
    throw new Error('Em performance_points, informe números com 0 ≤ min_points ≤ default_points ≤ max_points.');
  }
  const pointValue = pick(value, 'point_value', 'pointValue');
  const pointValuesByCargo = pick(value, 'point_values_by_cargo', 'pointValuesByCargo');
  if ((pointValue === undefined && pointValuesByCargo === undefined) ||
      !validOptional(pointValue, isNonnegative) || !validOptional(pointValuesByCargo, validPointValues)) {
    throw new Error('Em performance_points, informe point_value ou point_values_by_cargo com valores não negativos.');
  }
  if (!validOptional(value.label, isText) || !validOptional(pick(value, 'short_label', 'shortLabel'), isText) ||
      !validOptional(pick(value, 'apply_adjustment_schedule', 'applyAdjustmentSchedule'), flag => typeof flag === 'boolean') ||
      !validOptional(pick(value, 'incides_on_pss', 'incidesOnPss'), flag => typeof flag === 'boolean')) {
    throw new Error('Confira os rótulos e os campos booleanos em performance_points.');
  }
}

function validateModel(value: JsonObject) {
  if (value.type !== 'activity_gratification' && value.type !== 'subsidy' && value.type !== 'performance_points') {
    throw new Error('remuneration_model.type deve ser activity_gratification, subsidy ou performance_points.');
  }
  if (!validOptional(pick(value, 'base_label', 'baseLabel'), isText) ||
      !validOptional(pick(value, 'gratification_label', 'gratificationLabel'), isText) ||
      !validOptional(pick(value, 'activity_gratification_rate', 'activityGratificationRate'), isNonnegative)) {
    throw new Error('Confira os rótulos e o percentual não negativo em remuneration_model.');
  }
  const points = pick(value, 'performance_points', 'performancePoints');
  if (value.type === 'performance_points' || points !== undefined) validatePoints(points);
}

function validateSubcap(value: JsonObject) {
  const validSphere = ['federal', 'estadual', 'distrital', 'municipal'];
  const validScope = ['executivo', 'legislativo', 'judiciario', 'ministerio_publico', 'defensoria', 'tribunal_contas', 'unico'];
  if (!validOptional(value.sphere, item => typeof item === 'string' && validSphere.includes(item)) ||
      !validOptional(value.power_scope, item => typeof item === 'string' && validScope.includes(item))) {
    throw new Error('Confira sphere e power_scope em constitutional_ceiling_subcap.');
  }
  if (!Array.isArray(value.versions) || !value.versions.length) {
    throw new Error('Cadastre ao menos uma vigência em constitutional_ceiling_subcap.versions.');
  }
  const periods: { from: string; to: string | null }[] = [];
  for (const [index, version] of value.versions.entries()) {
    const field = `constitutional_ceiling_subcap.versions[${index}]`;
    if (!isObject(version) || !isDate(version.valid_from) || !version.valid_from.endsWith('-01') ||
        (version.valid_to !== null && (!isDate(version.valid_to) || version.valid_to < version.valid_from)) ||
        !isText(version.label) || !isHttps(version.source)) {
      throw new Error(`Confira vigência (início no dia 01), rótulo e fonte HTTPS em ${field}.`);
    }
    if (!validOptional(version.pending_check, isText)) {
      throw new Error(`Informe o motivo da conferência pendente em ${field}.pending_check.`);
    }
    const amount = version.amount;
    const percentage = version.percentage_of_federal;
    const hasAmount = isPositive(amount) && percentage === undefined;
    const hasPercentage = amount === undefined && isPositive(percentage) && percentage <= 1;
    if (!hasAmount && !hasPercentage) {
      throw new Error(`Informe somente amount positivo ou percentage_of_federal entre 0 (exclusivo) e 1 em ${field}.`);
    }
    periods.push({ from: version.valid_from, to: typeof version.valid_to === 'string' ? version.valid_to : null });
  }
  periods.sort((first, second) => first.from.localeCompare(second.from));
  for (let index = 1; index < periods.length; index++) {
    const previous = periods[index - 1].to;
    if (previous === null || previous >= periods[index].from) {
      throw new Error('As vigências de constitutional_ceiling_subcap não podem se sobrepor.');
    }
  }
}

export function validateDeclarativePayrollConfig(key: string, value: unknown) {
  if (isStateCivilConfigKey(key)) return validateStateCivilConfig(key, value);
  if (!isDeclarativePayrollKey(key)) return;
  if (!isObject(value)) throw new Error(`${key} deve ser um objeto JSON.`);
  if (key === 'remuneration_model') validateModel(value);
  else validateSubcap(value);
}
