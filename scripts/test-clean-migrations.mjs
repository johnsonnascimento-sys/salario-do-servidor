import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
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
await database.exec(read('supabase/tests/baseline_install.sql'));
for (const [file, sql] of pending) {
  try {
    await database.exec(sql);
  } catch (error) {
    console.error(`Clean install failed at ${file}: ${error.message}`);
    process.exit(1);
  }
}
console.log(`Clean install: baseline (${tables} tables) + ${pending.length} newer migration(s) applied.`);
await database.exec(read('supabase/tests/config_versioning.sql'));
console.log('Config versioning: indexes, RPC guards and rollback verified.');
await database.close();
