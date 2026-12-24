import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const migration = read('supabase/migrations/20261224140000_register_pm_sp_power_and_org.sql');
const power = Object.fromEntries([...migration.matchAll(/\('(\w+)', \$json\$([\s\S]*?)\$json\$::jsonb\)/g)]
  .map(([, key, json]) => [key, JSON.parse(json)]));
const sheet = JSON.parse(read('supabase/catalogs/estadual/pm-sp.json'));

// Lei nº 18.441/2026, Anexo III (vigência 01/04/2026).
const april2026 = {
  oficial: {
    'Comandante-Geral': 11524.04, Coronel: 9495.92, 'Tenente-Coronel': 8892.20, Major: 8370.88,
    'Capitão': 7911.55, '1º Tenente': 7332.73, '2º Tenente': 4975.71,
  },
  praca_especial: {
    'Aspirante a Oficial': 4766.58, 'Aluno-Oficial 4º ano': 2757.47, 'Aluno-Oficial 3º ano': 2662.21,
    'Aluno-Oficial 2º ano': 2452.34, 'Aluno-Oficial 1º ano': 2337.49,
  },
  praca: {
    Subtenente: 4050.13, '1º Sargento': 3507.49, '2º Sargento': 3158.78, '3º Sargento': 2772.19,
    Cabo: 2686.30, Soldado: 2486.11, 'Aluno-Soldado': 2348.42,
  },
};

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});

try {
  const { mapEffectiveConfigToCourtConfig } = await server.ssrLoadModule('/src/services/config/mapEffectiveConfig.ts');
  const { getPeriodData, resolveSecondaryGratificationForParams } =
    await server.ssrLoadModule('/src/services/agency/engine/modules/baseCalculations.ts');
  const { resolveEffectiveConstitutionalCeiling } =
    await server.ssrLoadModule('/src/services/config/constitutionalCeiling.ts');
  const { validateDeclarativePayrollConfig } =
    await server.ssrLoadModule('/src/services/admin/remunerationConfigValidation.ts');

  for (const key of ['remuneration_model', 'constitutional_ceiling_subcap']) {
    validateDeclarativePayrollConfig(key, power[key]);
  }
  const config = mapEffectiveConfigToCourtConfig({
    ...power, org_slug: sheet.org_slug, org_name: sheet.org_name, power_name: sheet.power_name,
  });

  assert.deepEqual(getPeriodData(1, config).salario, april2026);
  assert.equal(getPeriodData(0, config).salario.praca.Soldado, 2260.10);
  assert.equal(getPeriodData(0, config).salario.oficial.Coronel, 8632.65);
  assert.equal(resolveSecondaryGratificationForParams({ periodo: 1 }, 2348.42, config).amount, 2348.42);

  const federal = { versions: [{ valid_from: '2025-01-01', valid_to: null, amount: 46366.19, source: 'https://example.org' }] };
  for (const [year, month] of [[2025, 7], [2026, 12], [2027, 1]]) {
    const ceiling = resolveEffectiveConstitutionalCeiling(federal, power.constitutional_ceiling_subcap, year, month);
    assert.equal(ceiling.amount, 36301.53, `${month}/${year}`);
    assert.equal(ceiling.isSubcap, true);
  }
  console.log('PM-SP: padrões, RETP e subteto conferidos.');
} finally {
  await server.close();
}
