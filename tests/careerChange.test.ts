import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolveCareerProgression } from '../src/services/compare/careerChange';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { deepMergeMultiple } from '../src/services/config/mergeConfig';
import type { EffectiveConfig } from '../src/services/config/types';

const frozen = JSON.parse(readFileSync('tests/fixtures/pju-config-2026-12-29.json', 'utf8'));
const mpuSeed = readFileSync('supabase/migrations/20261214200000_register_mpu_beta_power_and_org_config.sql', 'utf8')
  .split('$mpu_power$')[1];
const mpu = Object.fromEntries([...mpuSeed.matchAll(/\('([a-z_]+)', \$json\$([\s\S]*?)\$json\$::jsonb\)/g)]
  .map(([, key, value]) => [key, JSON.parse(value)]));
for (const period of ['2', '3']) {
  mpu.adjustment_schedule[period].status = 'promulgated';
  mpu.adjustment_schedule[period].vetoed = false;
}
mpu.remuneration_model.round_base_before_gratification = true;

for (const [branch, slug, power, startPadrao, firstFunc, grat] of [
  ['pju', 'pju-geral', frozen.power_config, 'A5', 'fc1', 'gas'],
  ['mpu', 'mpu', mpu, 'A3', 'fc1', 'gas'],
] as const) {
  const sheet = JSON.parse(readFileSync(`supabase/catalogs/${branch}/${slug}.json`, 'utf8'));
  const config = mapEffectiveConfigToCourtConfig(deepMergeMultiple(
    frozen.global_config, power, sheet.configuration,
    { org_slug: slug, org_name: sheet.org_name, power_name: sheet.power_name },
  ) as EffectiveConfig);

  const prog = resolveCareerProgression(config, {
    cargo: 'tecnico',
    padrao: startPadrao,
    progressionMonth: 7,
    funcao: firstFunc,
    gratEspecificaTipo: grat,
    incidirPSSGrat: false,
    regimePrev: 'antigo',
    dependentes: 1,
    today: '2026-06-01',
  });

  assert.equal(prog.reason, undefined, slug);
  assert.ok(prog.calculateTimeline, slug);
  assert.equal(prog.steps[0].eventLabel, 'Situação atual');
  assert.equal(prog.steps[0].padrao, startPadrao);
  assert.ok(prog.steps.some((step) => step.isPromotion), `${slug}: deve marcar promoção ao mudar de classe`);
  assert.ok(prog.steps.some((step) => step.isAdjustment), `${slug}: deve incorporar reajustes promulgados`);
  assert.equal(prog.steps.at(-1)?.padrao, prog.standards.at(-1)?.value, `${slug}: deve chegar ao topo da carreira`);
  // Em julho/2026, progressão e reajuste caem no mesmo mês e devem ser combinados.
  const combined = prog.steps.find((step) => step.competence === '2026-07');
  assert.ok(combined && combined.isAdjustment && combined.eventLabel.includes('Reajuste'), `${slug}: 2026-07 combinado`);

  const rows = await prog.calculateTimeline!();
  assert.equal(rows.length, prog.steps.length);
  assert.equal(rows[0].diffFromCurrent, 0);
  assert.ok(rows.at(-1)!.liquido > rows[0].liquido, `${slug}: líquido no topo deve superar o atual`);
  assert.ok(rows.at(-1)!.diffFromCurrent > 0);
  assert.ok(rows.some((row) => row.usesFallbackTaxTables), `${slug}: meses futuros usam fallback de tabelas`);

  // Parcela futura projetada ou vetada não entra no cronograma.
  const unconfirmed = {
    ...config,
    adjustment_schedule: config.adjustment_schedule?.map((entry) =>
      entry.date === '2027-07-01' ? { ...entry, status: 'projected' as const } : entry
    ),
  };
  const filtered = resolveCareerProgression(unconfirmed, {
    cargo: 'tecnico', padrao: startPadrao, progressionMonth: 7, regimePrev: 'antigo', dependentes: 0, today: '2026-06-01',
  });
  assert.ok(!filtered.steps.some((step) => step.competence === '2028-07' && step.isAdjustment));
}

console.log('careerChange tests passed');
