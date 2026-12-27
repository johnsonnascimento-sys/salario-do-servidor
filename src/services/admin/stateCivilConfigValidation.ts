import type { JsonObject } from '../../types/admin';

export const STATE_CIVIL_CONFIG_KEYS = ['state_civil_positions', 'state_civil_payroll_rules'] as const;
export type StateCivilConfigKey = typeof STATE_CIVIL_CONFIG_KEYS[number];
export const isStateCivilConfigKey = (key: string): key is StateCivilConfigKey =>
  (STATE_CIVIL_CONFIG_KEYS as readonly string[]).includes(key);

const BASES = ['qualification', 'service_time', 'sixth_part', 'spprev', 'iamspe', 'irrf', 'thirteenth', 'vacation', 'ceiling'];
const INCIDENCES = ['yes', 'no', 'option_off', 'average', 'undecided', 'pending'];
const NATURES = ['permanente', 'incorporada', 'nao_incorporada', 'indenizatoria'];
const EDUCATION = ['fundamental', 'medio', 'superior'];
const WORKPLACES = ['geral', 'gabinete'];
const TITLES = ['graduacao', 'especializacao', 'mestrado', 'doutorado'];
const VERSIONED_BLOCKS = ['qualification', 'service_time', 'gratifications', 'representation', 'hazard_pay', 'pension',
  'complementary_pension', 'health_contribution', 'thirteenth', 'vacation', 'substitution', 'permanence_allowance',
  'leave_cash', 'warrant_reimbursement', 'reference_unit'];
const BENEFITS = ['food', 'transport', 'health', 'childcare'];

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isList = (value: unknown): value is unknown[] => Array.isArray(value) && value.length > 0;
const isText = (value: unknown): value is string => typeof value === 'string' && Boolean(value.trim());
const isAmount = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const isDate = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;

function ensure(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

/** Exige datas válidas, fonte HTTPS e períodos sem sobreposição. */
function versions(value: unknown, path: string): JsonObject[] {
  ensure(isList(value) && value.every(isObject), `${path}: informe ao menos uma versão.`);
  const list = [...value as JsonObject[]].sort((a, b) => String(a.valid_from).localeCompare(String(b.valid_from)));
  list.forEach((version, index) => {
    const { valid_from: from, valid_to: to, source } = version;
    ensure(isDate(from) && (to === null || (isDate(to) && to >= from)), `${path}: vigência inválida.`);
    ensure(isText(source) && /^https:\/\/\S+$/i.test(source), `${path}: cada versão precisa de fonte HTTPS.`);
    const next = list[index + 1];
    ensure(!next || (to !== null && String(to) < String(next.valid_from)), `${path}: vigências sobrepostas.`);
  });
  return list;
}

/** Todo número do bloco precisa ser finito e não negativo. */
function amounts(value: unknown, path: string) {
  if (typeof value === 'number') ensure(isAmount(value), `${path}: valor negativo ou inválido.`);
  else if (Array.isArray(value)) value.forEach((item, index) => amounts(item, `${path}[${index}]`));
  else if (isObject(value)) Object.entries(value).forEach(([key, item]) => amounts(item, `${path}.${key}`));
}

function validatePositions(value: JsonObject) {
  for (const version of versions(value.versions, 'state_civil_positions')) {
    ensure(isList(version.positions), 'state_civil_positions: informe os cargos.');
    const seen = new Set<string>();
    for (const position of version.positions as unknown[]) {
      ensure(isObject(position) && isText(position.id) && isText(position.label), 'Cargo sem identificador ou nome.');
      const path = `Cargo ${position.id}`;
      ensure(!seen.has(position.id as string), `${path}: identificador repetido.`);
      seen.add(position.id as string);
      ensure(position.kind === 'efetivo' || position.kind === 'comissao', `${path}: tipo inválido.`);
      ensure(isText(position.reference) && isAmount(position.weekly_hours) && position.weekly_hours > 0,
        `${path}: informe referência e jornada.`);
      ensure(position.required_education === null || EDUCATION.includes(position.required_education as string),
        `${path}: escolaridade inválida.`);
      const { prior_requirement: prior } = position;
      ensure(prior === undefined || (isObject(prior) && EDUCATION.includes(prior.education as string) && isDate(prior.replaced_on)
        && isText(prior.source) && /^https:\/\/\S+$/i.test(prior.source)), `${path}: escolaridade anterior inválida.`);
      ensure(position.extinction_source === undefined || (isText(position.extinction_source) && /^https:\/\/\S+$/i.test(position.extinction_source)),
        `${path}: fonte da extinção inválida.`);
      ensure(isObject(position.workplaces) && Object.keys(position.workplaces).length > 0, `${path}: sem lotação.`);
      for (const [workplace, parcels] of Object.entries(position.workplaces as JsonObject)) {
        ensure(WORKPLACES.includes(workplace) && isObject(parcels) && isAmount(parcels.gj_percent) &&
          isAmount(parcels.fixed_percent) && isAmount(parcels.official_total_a), `${path}: lotação ${workplace} incompleta.`);
      }
      amounts(position, path);
    }
  }
}

function validateRules(value: JsonObject) {
  ensure(typeof value.first_competence === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(value.first_competence),
    'first_competence deve ser AAAA-MM.');
  ensure(isList(value.pendencies) && value.pendencies.every(item => isObject(item) && isText(item.id) && isText(item.message)),
    'pendencies: informe código e aviso.');
  const known = new Set((value.pendencies as JsonObject[]).map(item => item.id as string));
  const checkPending = (node: unknown) => {
    if (Array.isArray(node)) node.forEach(checkPending);
    else if (isObject(node)) {
      if (node.pending_id !== undefined) ensure(known.has(node.pending_id as string), `Pendência desconhecida: ${node.pending_id}.`);
      Object.values(node).forEach(checkPending);
    }
  };
  checkPending(value);

  ensure(isList(value.rubrics), 'rubrics: informe as parcelas.');
  for (const rubric of value.rubrics as unknown[]) {
    ensure(isObject(rubric) && isText(rubric.id) && isText(rubric.label) && NATURES.includes(rubric.nature as string) &&
      Array.isArray(rubric.code), 'rubrics: parcela incompleta.');
    const bases = rubric.bases;
    ensure(isObject(bases) && BASES.every(base => INCIDENCES.includes((bases as JsonObject)[base] as string)),
      `Parcela ${rubric.id}: informe a incidência em todas as bases.`);
    ensure(rubric.pending === undefined || (isObject(rubric.pending) &&
      Object.entries(rubric.pending).every(([base, id]) => BASES.includes(base) && known.has(id as string))),
      `Parcela ${rubric.id}: pendência inválida.`);
  }

  const benefits = value.benefits;
  ensure(isObject(benefits), 'benefits é obrigatório.');
  for (const key of VERSIONED_BLOCKS) {
    const block = value[key];
    ensure(isObject(block), `${key} é obrigatório.`);
    versions((block as JsonObject).versions, key);
    amounts(block, key);
  }
  for (const key of BENEFITS) {
    const block = (benefits as JsonObject)[key];
    ensure(isObject(block), `benefits.${key} é obrigatório.`);
    versions((block as JsonObject).versions, `benefits.${key}`);
    amounts(block, `benefits.${key}`);
  }

  for (const version of ((benefits as JsonObject).health as JsonObject).versions as JsonObject[]) {
    ensure(isList(version.age_bands), 'benefits.health: informe as faixas de idade.');
    let previous = 0;
    (version.age_bands as JsonObject[]).forEach((band, index, all) => {
      const last = index === all.length - 1;
      ensure(isAmount(band.amount) && (last ? band.max_age === null : isAmount(band.max_age) && band.max_age > previous),
        'benefits.health: faixas devem ser crescentes, com a última sem limite.');
      previous = Number(band.max_age);
    });
  }

  const { notices } = value.warrant_reimbursement as JsonObject;
  if (notices !== undefined) {
    ensure(Array.isArray(notices) && notices.every(item => isObject(item) && /^\d{4}-(0[1-9]|1[0-2])$/.test(String(item.month)) &&
      Number(item.quota_value) > 0 && Number(item.advance_amount) >= 0 && isText(item.source) && /^https:\/\/\S+$/i.test(item.source)),
      'warrant_reimbursement.notices: informe mês, cota, antecipação e fonte HTTPS.');
    ensure(new Set((notices as JsonObject[]).map(item => item.month)).size === (notices as JsonObject[]).length,
      'warrant_reimbursement.notices: mês repetido.');
    amounts(notices, 'warrant_reimbursement.notices');
  }

  for (const version of (value.qualification as JsonObject).versions as JsonObject[]) {
    ensure(isObject(version.rates) && TITLES.every(title => isAmount((version.rates as JsonObject)[title])),
      'qualification: informe o percentual de cada título.');
  }
  for (const version of (value.service_time as JsonObject).versions as JsonObject[]) {
    ensure(['quinquennium_years', 'quinquennium_percent', 'sixth_part_years', 'sixth_part_divisor'].every(field => Number(version[field]) > 0),
      'service_time: anos, percentual e divisor devem ser maiores que zero.');
  }
  for (const version of (value.substitution as JsonObject).versions as JsonObject[]) {
    ensure(Number(version.month_day_divisor) > 0, 'substitution: o divisor deve ser maior que zero.');
  }
  for (const version of (value.thirteenth as JsonObject).versions as JsonObject[]) {
    ensure(Number(version.advance_percent) > 0 && Number(version.advance_percent) <= 100 && Number(version.min_days_per_month) > 0,
      'thirteenth: informe o percentual da antecipação e o mínimo de dias por mês.');
  }
  const complementary = (value.thirteenth as JsonObject).complementary_pension;
  ensure(complementary === undefined || (isObject(complementary) && typeof complementary.default === 'boolean' && isText(complementary.pending_id)),
    'thirteenth.complementary_pension: informe o padrão e a pendência.');
  const optionalPositive = (version: JsonObject, field: string) => version[field] === undefined || Number(version[field]) > 0;
  for (const version of (value.vacation as JsonObject).versions as JsonObject[]) {
    ensure(['third_divisor', 'max_periods', 'min_period_days'].every(field => Number(version[field]) > 0)
      && ['month_day_divisor', 'entitlement_days', 'reduced_entitlement_days'].every(field => optionalPositive(version, field)),
      'vacation: divisores, períodos e dias devem ser maiores que zero.');
  }
  for (const version of (value.permanence_allowance as JsonObject).versions as JsonObject[]) {
    ensure(Array.isArray(version.restricted_position_ids) && optionalPositive(version, 'contribution_percent') && Number(version.contribution_percent ?? 0) <= 100,
      'permanence_allowance: informe os cargos com restrição e um percentual de até 100.');
  }
  const rubricIds = new Set((value.rubrics as JsonObject[]).map(rubric => rubric.id));
  const leaveCash = value.leave_cash as JsonObject;
  ensure((leaveCash.versions as JsonObject[]).every(version => Number(version.month_day_divisor) > 0), 'leave_cash: o divisor deve ser maior que zero.');
  ensure(leaveCash.optional_rubrics === undefined || (Array.isArray(leaveCash.optional_rubrics) && leaveCash.optional_rubrics.every(id => rubricIds.has(id))),
    'leave_cash.optional_rubrics: informe só parcelas cadastradas.');
  const { alimony } = value;
  if (alimony !== undefined) {
    ensure(isObject(alimony) && isText(alimony.label), 'alimony: informe o nome do desconto.');
    ensure(versions(alimony.versions, 'alimony').every(version => isObject(version.included_default)
      && Object.values(version.included_default).every(item => typeof item === 'boolean')), 'alimony: informe o que começa na base, com verdadeiro ou falso.');
  }
  for (const version of (value.pension as JsonObject).versions as JsonObject[]) {
    ensure(isList(version.brackets), 'pension: informe as faixas.');
    let previous = 0;
    (version.brackets as JsonObject[]).forEach((bracket, index, all) => {
      const last = index === all.length - 1;
      ensure(isAmount(bracket.rate) && (last ? bracket.up_to === null : isAmount(bracket.up_to) && bracket.up_to > previous),
        'pension: faixas devem ser crescentes, com a última sem limite.');
      previous = Number(bracket.up_to);
    });
  }
}

export function validateStateCivilConfig(key: StateCivilConfigKey, value: unknown) {
  ensure(isObject(value), `${key} deve ser um objeto JSON.`);
  if (key === 'state_civil_positions') validatePositions(value as JsonObject);
  else validateRules(value as JsonObject);
}
