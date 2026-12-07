import assert from 'node:assert/strict';
import test from 'node:test';
import { AdminService } from '../src/services/admin/AdminService';
import { validateDeclarativePayrollConfig } from '../src/services/admin/remunerationConfigValidation';

const performanceRule = {
  default_points: 60, min_points: 30, max_points: 100,
  point_values_by_cargo: { tecnico: 5, analista: { A1: 9, C13: 12 } },
  incides_on_pss: false,
};
const remunerationModel = {
  type: 'performance_points',
  gratification_label: 'GDPGPE',
  performance_points: performanceRule,
};
const subcapVersion = {
  valid_from: '2026-01-01', valid_to: null, label: 'Subteto de teste',
  source: 'https://example.org/subteto', percentage_of_federal: 0.9,
};

test('admin accepts the three remuneration profiles and rejects an inconsistent point rule', () => {
  const validate = (value: unknown) => validateDeclarativePayrollConfig('remuneration_model', value);
  validate({ type: 'activity_gratification', activity_gratification_rate: 1.4 });
  validate({ type: 'subsidy', base_label: 'Subsídio' });
  validate(remunerationModel);
  validate({ type: 'performance_points', performancePoints: { defaultPoints: 0, maxPoints: 100, pointValue: 12 } });
  assert.throws(() => validate({ type: 'unknown' }), /remuneration_model.type/);
  assert.throws(() => validate({ ...remunerationModel, performance_points: { ...performanceRule, default_points: 101 } }), /min_points/);
  assert.throws(() => validate({ ...remunerationModel, performance_points: { ...performanceRule, min_points: null } }), /min_points/);
  assert.throws(() => validate({ ...remunerationModel, performance_points: { ...performanceRule, point_values_by_cargo: { analista: { A1: -1 } } } }), /point_value/);
});

test('admin validates subcap shape, legal source and date coverage without overlap', () => {
  const validate = (...versions: unknown[]) =>
    validateDeclarativePayrollConfig('constitutional_ceiling_subcap', { sphere: 'estadual', versions });
  const earlier = { ...subcapVersion, valid_to: '2026-06-30' };
  const later = { ...subcapVersion, valid_from: '2026-07-01', percentage_of_federal: undefined, amount: 12000 };
  validate(later, earlier);
  assert.throws(() => validate(subcapVersion, later), /sobrepor/);
  assert.throws(() => validate({ ...subcapVersion, valid_from: '2026-01-02' }), /dia 01/);
  assert.throws(() => validate({ ...subcapVersion, valid_to: '2026-02-30' }), /vigência/);
  assert.throws(() => validate({ ...subcapVersion, source: 'http://example.org' }), /fonte HTTPS/);
  assert.throws(() => validate({ ...subcapVersion, percentage_of_federal: 1.01 }), /percentage_of_federal/);
  assert.throws(() => validate({ ...subcapVersion, amount: 12000 }), /somente amount/);
});

test('admin write entry points reject malformed declarative configuration before using Supabase', async () => {
  const power = {
    power_name: 'Executivo', config_key: 'remuneration_model',
    config_value: { type: 'performance_points' },
    valid_from: '2026-01-01', valid_to: null,
  };
  await assert.rejects(AdminService.upsertPowerConfig(power), /Informe performance_points/);
  await assert.rejects(AdminService.versionPowerConfig({ ...power, previous_id: 'row-id' }), /Informe performance_points/);
  await assert.rejects(AdminService.upsertOrgConfig({
    org_slug: 'orgao-teste', org_name: 'Órgão de teste', power_name: 'Executivo',
    configuration: { constitutional_ceiling_subcap: { versions: [] } },
  }), /ao menos uma vigência/);
});
