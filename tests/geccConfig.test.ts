import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateFederalSalaryReference, preserveFederalSalaryReferenceHistory } from '../src/services/admin/federalSalaryReferenceValidation';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';

const migration = readFileSync(new URL('../supabase/migrations/20261201010000_gecc_jmu.sql', import.meta.url), 'utf8');
const reference = JSON.parse(migration.split('$reference$')[1]);
const rule = JSON.parse(migration.split('$rule$')[1]);
const seed = JSON.parse(readFileSync(new URL('../supabase/seeds/gecc_jmu_2026.json', import.meta.url), 'utf8'));
assert.deepEqual(seed, { reference, rule });
validateFederalSalaryReference(reference);
assert.equal(reference.versions[0].valid_from, '2026-04-01');
assert.equal(reference.versions[0].amount, 32504.91);
assert.equal(rule.versions[0].activities.length, 18);
assert.deepEqual(rule.versions[0].activities.find((a: any) => a.id === 'instrutoria_presencial').rates,
  { medio: 1.6, superior: 1.9, especializacao: 2, mestrado: 2.1, doutorado: 2.2 });
assert.deepEqual(rule.versions[0].incidences, { ir: true, pss: false, funpresp: false, ceiling: false });
const court = mapEffectiveConfigToCourtConfig({ org_slug: 'jmu', org_name: 'JMU', power_name: 'PJU',
  ir_deduction: {}, pss_tables: {}, dependent_deduction: 0,
  federal_max_basic_salary_reference: reference, gecc_rules: rule });
assert.deepEqual(court.gecc, rule);
assert.deepEqual(court.federalMaxBasicSalaryReference, reference);
const next = { versions: [{ ...reference.versions[0], valid_to: '2026-12-31' },
  { ...reference.versions[0], valid_from: '2027-01-01', amount: 33000 }] };
preserveFederalSalaryReferenceHistory(reference, next);
assert.throws(() => preserveFederalSalaryReferenceHistory(reference,
  { versions: [{ ...reference.versions[0], amount: 1 }] }));
assert.throws(() => preserveFederalSalaryReferenceHistory(next, reference));
assert.throws(() => validateFederalSalaryReference({ versions: [reference.versions[0], reference.versions[0]] }));
assert.throws(() => validateFederalSalaryReference({ versions: [{ ...reference.versions[0], valid_from: '2026-02-30' }] }));
console.log('GECC configuration, mapping and reference history validated.');
