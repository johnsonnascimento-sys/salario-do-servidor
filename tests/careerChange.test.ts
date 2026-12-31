import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveCareerChange } from '../src/services/compare/careerChange';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { deepMergeMultiple } from '../src/services/config/mergeConfig';
import type { EffectiveConfig } from '../src/services/config/types';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { INITIAL_STATE } from '../src/types/initialState';

const frozen = JSON.parse(readFileSync('tests/fixtures/pju-config-2026-12-29.json', 'utf8'));
const mpuSeed = readFileSync('supabase/migrations/20261214200000_register_mpu_beta_power_and_org_config.sql', 'utf8')
  .split('$mpu_power$')[1];
const mpu = Object.fromEntries([...mpuSeed.matchAll(/\('([a-z_]+)', \$json\$([\s\S]*?)\$json\$::jsonb\)/g)]
  .map(([, key, value]) => [key, JSON.parse(value)]));
// Status das parcelas após a migration 20261224120000, sem alterar datas ou percentuais.
for (const period of ['2', '3']) {
  mpu.adjustment_schedule[period].status = 'promulgated';
  mpu.adjustment_schedule[period].vetoed = false;
}
mpu.remuneration_model.round_base_before_gratification = true;

const dates = ['2026-07-01', '2027-07-01', '2028-07-01'];
for (const [branch, slug, power, origin, destination, firstPeriod] of [
  ['pju', 'pju-geral', frozen.power_config, 'A5', 'B6', 1],
  ['mpu', 'mpu', mpu, 'A3', 'B4', 0],
] as const) {
  const sheet = JSON.parse(readFileSync(`supabase/catalogs/${branch}/${slug}.json`, 'utf8'));
  const config = mapEffectiveConfigToCourtConfig(deepMergeMultiple(
    frozen.global_config, power, sheet.configuration,
    { org_slug: slug, org_name: sheet.org_name, power_name: sheet.power_name },
  ) as EffectiveConfig);

  for (const regimePrev of ['antigo', 'rpc'] as const) {
    const input = {
      competence: '2026-06', cargo: 'tecnico', origin, destination, adjustmentDate: '',
      mode: 'progression' as const, regimePrev, dependentes: 1,
    };
    const officialNet = async (periodo: number, padrao: string) => {
      const params = mapStateToAgencyParams({
        ...INITIAL_STATE, anoRef: 2026, mesRef: 'JUNHO', tabelaPSS: '2026', tabelaIR: '2026_jan',
        periodo, cargo: 'tecnico', padrao, funcao: config.careerCatalog?.noFunctionCode ?? '0',
        regimePrev, dependentes: 1,
      }, slug, config);
      const result = await new AgencyCalculationEngine().calculateTotal(params);
      return Math.round(result.netSalary * 100);
    };

    const check = async (change: ReturnType<typeof resolveCareerChange>['change'], before: number, after: number) => {
      assert.ok(change);
      const actual = await change.calculate();
      assert.equal(Math.round(actual.before * 100), before);
      assert.equal(Math.round(actual.after * 100), after);
      assert.equal(Math.round(actual.difference * 100), after - before);
      assert.ok(actual.difference > 0);
    };

    const progression = resolveCareerChange(config, input);
    assert.deepEqual(progression.adjustments.map(pair => pair.after.date), dates);
    assert.equal(progression.destinations[0]?.value, destination);
    await check(progression.change, await officialNet(firstPeriod, origin), await officialNet(firstPeriod, destination));
    assert.equal(resolveCareerChange(config, { ...input, origin: 'C13' }).destinations.length, 0);
    assert.equal(resolveCareerChange(config, { ...input, origin: 'C13' }).change, undefined);
    assert.equal(resolveCareerChange(config, { ...input, destination: 'A1' }).change, undefined);
    const futureProgression = resolveCareerChange(config, { ...input, competence: '2027-07' });
    assert.equal(futureProgression.usesFallbackTaxTables, true);
    assert.ok(futureProgression.change);
    await check(futureProgression.change, await officialNet(firstPeriod + 2, origin), await officialNet(firstPeriod + 2, destination));
    const futureAdjustment = resolveCareerChange(config, { ...input, mode: 'adjustment', competence: '2027-07', adjustmentDate: dates[2] });
    assert.equal(futureAdjustment.usesFallbackTaxTables, true);
    assert.ok(futureAdjustment.change);
    await check(futureAdjustment.change, await officialNet(firstPeriod + 2, origin), await officialNet(firstPeriod + 3, origin));
    for (const outOfBounds of ['2024-12', '2029-07']) {
      const blocked = resolveCareerChange(config, { ...input, competence: outOfBounds });
      assert.equal(blocked.change, undefined, outOfBounds);
      assert.ok(blocked.reason, outOfBounds);
    }

    for (const [index, date] of dates.entries()) {
      const before = firstPeriod + index;
      const change = resolveCareerChange(config, { ...input, mode: 'adjustment', adjustmentDate: date }).change;
      assert.equal(change?.before.period, before);
      assert.equal(change?.after.period, before + 1);
      await check(change, await officialNet(before, origin), await officialNet(before + 1, origin));
    }
    assert.equal(resolveCareerChange(config, { ...input, mode: 'adjustment', adjustmentDate: '2029-07-01' }).change, undefined);

    for (const status of ['projected', 'vetoed'] as const) {
      const unconfirmed = {
        ...config, adjustment_schedule: config.adjustment_schedule?.map(entry => entry.date === dates[1]
          ? { ...entry, status } : entry),
      };
      assert.deepEqual(resolveCareerChange(unconfirmed, input).adjustments.map(pair => pair.after.date), dates.slice(0, 1));
      assert.equal(resolveCareerChange(unconfirmed, { ...input, mode: 'adjustment', adjustmentDate: dates[2] }).change, undefined);
    }
  }
}
