import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { DEFAULT_CATALOGS_DIR, validateCatalogDirectory } from './catalog/catalogIo.mjs';
import { installationMigrations } from './prepare-supabase-install.mjs';

// Clean-install rehearsal: test bootstrap (auth/storage/roles) + public schema baseline
// + every migration newer than the baseline. In-memory PostgreSQL only: no remote client.
// Older migrations are history of the live database: they depend on data seeded by hand
// and are intentionally NOT replayed (see supabase/baseline/README.md).
const moduleIndex = process.argv.indexOf('--pglite');
const moduleName = moduleIndex < 0 ? '@electric-sql/pglite' : pathToFileURL(resolve(process.argv[moduleIndex + 1])).href;
const { PGlite } = await import(moduleName);
const { pgcrypto } = await import('@electric-sql/pglite/contrib/pgcrypto');
const { uuid_ossp } = await import('@electric-sql/pglite/contrib/uuid_ossp');

const read = path => readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
const database = new PGlite({ extensions: { pgcrypto, uuid_ossp } });
await database.exec(read('tests/fixtures/supabase-bootstrap.sql'));
const [[baselineName, baselineSql], ...pending] = installationMigrations();
try {
  await database.exec(`BEGIN;\n${baselineSql}\nCOMMIT;`);
} catch (error) {
  console.error(`Clean install failed at ${baselineName}: ${error.message}`);
  process.exit(1);
}

const count = async sql => (await database.query(sql)).rows[0].n;
const tables = await count("SELECT count(*)::int AS n FROM pg_tables WHERE schemaname = 'public'");
// Drift canary: counts captured from the production catalog on 2026-12-10.
const expected = {
  tables: [tables, 18],
  functions: [await count("SELECT count(*)::int AS n FROM pg_proc p JOIN pg_namespace s ON s.oid = p.pronamespace WHERE s.nspname = 'public' AND p.prokind = 'f' AND NOT EXISTS (SELECT 1 FROM pg_depend d WHERE d.objid = p.oid AND d.deptype = 'e')"), 21],
  indexes: [await count("SELECT count(*)::int AS n FROM pg_indexes WHERE schemaname = 'public'"), 43],
  policies: [await count("SELECT count(*)::int AS n FROM pg_policies WHERE schemaname = 'public'"), 29],
  triggers: [await count("SELECT count(*)::int AS n FROM pg_trigger t JOIN pg_class c ON c.oid = t.tgrelid JOIN pg_namespace s ON s.oid = c.relnamespace WHERE s.nspname = 'public' AND NOT t.tgisinternal"), 7],
};
for (const [name, [actual, wanted]] of Object.entries(expected)) {
  if (actual !== wanted) throw new Error(`Baseline has ${actual} ${name}; production had ${wanted}.`);
}
const withoutRls = await database.query("SELECT relname FROM pg_class c JOIN pg_namespace s ON s.oid = c.relnamespace WHERE s.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity");
if (withoutRls.rows.length) throw new Error(`Tables without RLS: ${withoutRls.rows.map(row => row.relname).join(', ')}`);
const anonWrites = await database.query("SELECT table_name, privilege_type FROM information_schema.role_table_grants WHERE table_schema = 'public' AND grantee = 'anon' AND privilege_type IN ('INSERT', 'UPDATE', 'DELETE', 'TRUNCATE')");
if (anonWrites.rows.length) throw new Error(`anon has write privileges: ${JSON.stringify(anonWrites.rows)}`);
for (const [file, sql] of pending) {
  try {
    await database.exec(sql);
  } catch (error) {
    console.error(`Clean install failed at ${file}: ${error.message}`);
    process.exit(1);
  }
}
await database.exec(read('supabase/tests/baseline_install.sql'));
console.log(`Clean install: baseline (${tables} tables) + ${pending.length} newer migration(s) applied.`);
// Arquivamento, com os 108 órgãos de produção: a instalação limpa não traz os que vêm do catalog:push.
const archiveSql = pending.find(([file]) => file.includes('archive_orgs_outside_pju_mpu'))[1];
const rollbackSql = archiveSql.match(/^-- {3}(?:UPDATE|SET|WHERE).*$/gm).map(line => line.slice(3)).join('\n');
const orgRows = async () => JSON.stringify((await database.query('SELECT * FROM public.org_config ORDER BY org_slug')).rows);
await database.exec(rollbackSql);
for (const { sheet } of validateCatalogDirectory(DEFAULT_CATALOGS_DIR).entries) {
  await database.query(`INSERT INTO public.org_config (org_slug, org_name, short_name, power_name, sphere, branch, status, display_order, configuration)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) ON CONFLICT (org_slug) DO NOTHING`,
  [sheet.org_slug, sheet.org_name, sheet.short_name, sheet.power_name, sheet.sphere, sheet.branch,
    sheet.status === 'archived' ? 'coming_soon' : sheet.status, sheet.display_order, JSON.stringify(sheet.configuration)]);
}
const before = await orgRows();
const states = await database.query('SELECT status, count(*)::int AS n FROM public.org_config GROUP BY 1 ORDER BY 1');
if (JSON.stringify(states.rows.map(row => [row.status, row.n])) !== '[["active",3],["beta",3],["coming_soon",102]]') {
  throw new Error(`Unexpected statuses before archiving: ${JSON.stringify(states.rows)}`);
}
await database.exec(archiveSql);
const archived = await orgRows();
const changed = JSON.parse(archived).filter((row, index) => JSON.stringify(row) !== JSON.stringify(JSON.parse(before)[index]));
if (changed.length !== 35 || changed.some(row => row.status !== 'archived')) throw new Error(`Expected 35 archived orgs, got ${changed.length}.`);
if (await count('SELECT count(*)::int AS n FROM public.public_org_catalog') !== 73) throw new Error('The public catalog must list the 73 PJU and MPU orgs.');
await database.exec(archiveSql);
if (await orgRows() !== archived) throw new Error('Reapplying the archive migration changed org_config.');
await database.exec(rollbackSql);
if (await orgRows() !== before) throw new Error('The documented rollback did not restore org_config.');
console.log('Archived orgs: reapply and documented rollback verified.');
await database.exec(read('supabase/tests/config_versioning.sql'));
console.log('Config versioning: indexes, RPC guards and rollback verified.');
await database.close();
