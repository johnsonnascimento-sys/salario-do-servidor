/** Cadastro do TJSP em banco limpo (PGlite): só acrescenta, reaplicar não muda e o simulador não abre. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { uuid_ossp } from '@electric-sql/pglite/contrib/uuid_ossp';
import { createServer } from 'vite';
import { installationMigrations } from './prepare-supabase-install.mjs';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/^\uFEFF/, '');
const sheet = JSON.parse(read('supabase/catalogs/estadual/tjsp.json'));
const tables = JSON.parse(read('src/docs/tjsp/TABELAS_OFICIAIS.json'));
const migrations = [...installationMigrations()];
const firstTjsp = migrations.findIndex(([file]) => file.includes('tjsp'));
assert.ok(firstTjsp > 0, 'Migrations do TJSP ausentes.');
const tjspMigrations = migrations.slice(firstTjsp).filter(([file]) => file.includes('tjsp'));

const database = new PGlite({ extensions: { pgcrypto, uuid_ossp } });
await database.exec(read('tests/fixtures/supabase-bootstrap.sql'));
const [[, baseline], ...pending] = migrations;
await database.exec(`BEGIN;\n${baseline}\nCOMMIT;`);
for (const [, sql] of pending.slice(0, firstTjsp - 1)) await database.exec(sql);

const rows = async (sql, params) => (await database.query(sql, params)).rows;
const others = async () => ({
  global: await rows('SELECT config_key, config_value, valid_from, valid_to FROM global_config ORDER BY config_key, valid_from'),
  power: await rows("SELECT power_name, config_key, config_value, valid_from, valid_to FROM power_config WHERE power_name <> 'JUDICIARIO_SP' ORDER BY power_name, config_key, valid_from"),
  org: await rows("SELECT org_slug, power_name, status, configuration, display_order FROM org_config WHERE org_slug <> 'tjsp' ORDER BY org_slug"),
});
const acts = () => rows('SELECT id, revision, document FROM normative_acts ORDER BY id');
const everything = async () => ({
  ...(await others()),
  tjspPower: await rows("SELECT config_key, config_value, valid_from, valid_to FROM power_config WHERE power_name = 'JUDICIARIO_SP' ORDER BY config_key"),
  tjspOrg: await rows("SELECT * FROM org_config WHERE org_slug = 'tjsp'"),
  acts: await acts(),
});

const beforeOthers = await others();
const beforeActs = await acts();
for (const [, sql] of pending.slice(firstTjsp - 1)) await database.exec(sql);
const afterFirst = await everything();

// Nada muda nos outros órgãos.
assert.deepEqual(await others(), beforeOthers);
for (const previous of beforeActs) {
  const current = afterFirst.acts.find(act => act.id === previous.id);
  const { applications, ...document } = current.document;
  const { applications: previousApplications, ...previousDocument } = previous.document;
  assert.deepEqual(document, previousDocument);
  assert.deepEqual(applications.filter(item => item.org !== 'tjsp'), previousApplications.filter(item => item.org !== 'tjsp'));
}

// Reaplicar não muda nada.
for (const [, sql] of tjspMigrations) await database.exec(sql);
assert.deepEqual(await everything(), afterFirst);

// Órgão igual à ficha versionada.
const [org] = afterFirst.tjspOrg;
for (const [field, value] of Object.entries(sheet)) assert.deepEqual(org[field], value, `org_config.${field}`);
assert.equal(org.status, 'coming_soon');

// Padrões por referência e grau iguais à transcrição oficial.
const power = Object.fromEntries(afterFirst.tjspPower.map(row => [row.config_key, row.config_value]));
assert.deepEqual(Object.keys(power).sort(), ['adjustment_schedule', 'career_catalog', 'constitutional_ceiling_subcap',
  'payroll_rules', 'remuneration_model', 'salary_bases']);
const referenceKey = (scale, reference) => scale === 'efetivos_30h' ? `${reference}J-CE` : `${reference}-${scale === 'comissao' ? 'CC' : 'CE'}`;
const expectedBases = {};
for (const [scale, references] of Object.entries(tables.escalas)) {
  for (const [reference, grades] of Object.entries(references)) expectedBases[referenceKey(scale, reference)] = grades;
}
assert.deepEqual(power.salary_bases, expectedBases);
assert.deepEqual(Object.keys(power.career_catalog.cargo_labels).sort(), Object.keys(expectedBases).sort());
for (const position of tables.cargos_efetivos) {
  for (const [grade, parcels] of Object.entries(position.graus)) {
    assert.equal(power.salary_bases[referenceKey(position.escala, position.referencia)][grade], parcels.padrao);
  }
}
for (const position of tables.cargos_comissao) {
  for (const [level, parcels] of Object.entries(position.niveis)) {
    assert.equal(power.salary_bases[referenceKey('comissao', position.referencia)][level], parcels.padrao);
  }
}

// Fichas normativas: escopo 'tjsp' aceito pela RPC e todos os vínculos A conferir.
const [{ definition }] = await rows("SELECT pg_get_functiondef('public.admin_save_normative_act(uuid,integer,jsonb)'::regprocedure) AS definition");
assert.match(definition, /'pmesp', 'tjsp'\)/);
const links = afterFirst.acts.flatMap(act => act.document.applications.filter(item => item.org === 'tjsp'));
assert.equal(links.length, 38);
assert.equal(new Set(links.map(item => item.id)).size, links.length);
assert.ok(links.every(item => item.status === 'review' && item.evidence === ''));
const thirteenthLaw = afterFirst.acts.find(act => act.document.number === '644' && act.document.year === '1989');
assert.deepEqual([...new Set(thirteenthLaw.document.applications.map(item => item.org))].sort(), ['pmesp', 'tjsp']);

// Configuração efetiva: o simulador não abre; a camada de poder é válida para quando abrir.
const tableRows = {
  org_config: await rows('SELECT * FROM org_config'),
  global_config: await rows('SELECT * FROM global_config WHERE valid_to IS NULL'),
  power_config: await rows('SELECT * FROM power_config WHERE valid_to IS NULL'),
};
globalThis.__tjspTables = tableRows;
const server = await createServer({
  configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom',
  plugins: [{
    name: 'tjsp-supabase-stub', enforce: 'pre',
    resolveId: source => source.includes('lib/supabase') ? '\0tjsp-client' : undefined,
    load: id => id === '\0tjsp-client' ? `
      const query = (table, filters = []) => {
        const data = () => globalThis.__tjspTables[table].filter(row => filters.every(([key, value]) => row[key] === value));
        const api = {
          select: () => api,
          eq: (key, value) => query(table, [...filters, [key, value]]),
          is: (key, value) => query(table, [...filters, [key, value]]),
          maybeSingle: async () => ({ data: data()[0] ?? null, error: null }),
          then: resolve => resolve({ data: data(), error: null }),
        };
        return api;
      };
      export const supabase = { from: table => query(table) };` : undefined,
  }],
});
try {
  const { ConfigService, OrgComingSoonError } = await server.ssrLoadModule('/src/services/config/ConfigService.ts');
  await assert.rejects(new ConfigService().getEffectiveConfig('tjsp'), OrgComingSoonError);

  const { validateDeclarativePayrollConfig } = await server.ssrLoadModule('/src/services/admin/remunerationConfigValidation.ts');
  for (const key of ['remuneration_model', 'constitutional_ceiling_subcap']) validateDeclarativePayrollConfig(key, power[key]);
  const { resolveEffectiveConstitutionalCeiling } = await server.ssrLoadModule('/src/services/config/constitutionalCeiling.ts');
  const reference = { versions: [{ valid_from: '2025-01-01', valid_to: null, amount: 46366.19, source: 'https://example.org' }] };
  assert.equal(resolveEffectiveConstitutionalCeiling(reference, power.constitutional_ceiling_subcap, 2026, 12).amount, 41845.49);
  const { mapEffectiveConfigToCourtConfig } = await server.ssrLoadModule('/src/services/config/mapEffectiveConfig.ts');
  const court = mapEffectiveConfigToCourtConfig({ ...power, org_slug: 'tjsp', org_name: sheet.org_name, power_name: sheet.power_name });
  assert.equal(court.bases.salario['5-CE'].A, 1968.34);
} finally {
  delete globalThis.__tjspTables;
  await server.close();
  await database.close();
}
console.log(`Cadastro do TJSP: órgão coming_soon, ${Object.keys(expectedBases).length} referências, 38 vínculos a conferir e outros órgãos sem mudança.`);
