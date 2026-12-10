import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

// In-memory PostgreSQL only: no remote client, no credentials.
const moduleIndex = process.argv.indexOf('--pglite');
const moduleName = moduleIndex < 0 ? '@electric-sql/pglite' : pathToFileURL(resolve(process.argv[moduleIndex + 1])).href;
const { PGlite } = await import(moduleName);
const { pgcrypto } = await import('@electric-sql/pglite/contrib/pgcrypto');

const read = path => readFileSync(path, 'utf8').replace(/^\uFEFF/, '');
const database = new PGlite({ extensions: { pgcrypto } });
await database.exec('CREATE EXTENSION IF NOT EXISTS pgcrypto');
await database.exec(read('tests/fixtures/supabase-bootstrap.sql'));

// Seeds that were historically applied by hand between migrations (see supabase/seeds/).
const seedsAfter = { '20260402_admin_config_versioning_rpc.sql': ['supabase/seeds/001_seed_pju_data.sql', 'supabase/seeds/002_update_pju_aq_rules.sql', 'tests/fixtures/clean-install-preconditions.sql'] };
const files = readdirSync('supabase/migrations').filter(name => name.endsWith('.sql')).sort();
const failures = [];
for (const file of files) {
  try {
    await database.exec(read(`supabase/migrations/${file}`));
    for (const seed of seedsAfter[file] ?? []) await database.exec(read(seed));
  } catch (error) {
    failures.push(`${file}: ${error.message}`);
    break;
  }
}
if (failures.length) {
  console.error(`Clean install failed:\n${failures.join('\n')}`);
  process.exit(1);
}
console.log(`Clean install applied ${files.length}/${files.length} migrations.`);