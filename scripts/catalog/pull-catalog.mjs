import path from 'node:path';
import {
  DEFAULT_CATALOGS_DIR,
  createCatalogSupabaseClient,
  mapDbRowToCatalogSheet,
  parseCliArgs,
  resolveSupabaseCredentials,
  writeCatalogSheet,
} from './catalogIo.mjs';
import { validateCatalogSheet } from './catalogSchema.mjs';

async function main() {
  const options = parseCliArgs();
  const catalogsDir = options.dir ? path.resolve(options.dir) : DEFAULT_CATALOGS_DIR;
  const credentials = resolveSupabaseCredentials({ requireServiceRole: false });

  if (!credentials) {
    console.error(
      '❌ Credenciais ausentes: configure SUPABASE_URL (ou VITE_SUPABASE_URL) e SUPABASE_SERVICE_ROLE_KEY (ou VITE_SUPABASE_ANON_KEY).'
    );
    process.exit(1);
  }

  const supabase = await createCatalogSupabaseClient(credentials);
  let query = supabase
    .from('org_config')
    .select(
      'org_slug, org_name, short_name, power_name, sphere, branch, status, description, display_order, configuration'
    )
    .order('display_order', { ascending: true })
    .order('org_slug', { ascending: true });

  if (options.slug) {
    query = query.eq('org_slug', options.slug);
  }
  if (options.branch) {
    query = query.eq('branch', options.branch);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Erro ao buscar org_config no Supabase: ${error.message}`);
  }

  const rows = data || [];
  if (rows.length === 0) {
    console.log('ℹ️ Nenhum registro encontrado para os filtros informados.');
    return;
  }

  const written = [];
  for (const row of rows) {
    const sheet = mapDbRowToCatalogSheet(row);
    const errors = validateCatalogSheet(sheet, {
      filePath: `${sheet.branch}/${sheet.org_slug}.json`,
      expectedBranch: sheet.branch,
      expectedSlug: sheet.org_slug,
    });

    if (errors.length > 0) {
      throw new Error(`Registro invalido ao exportar "${sheet.org_slug}":\n  - ${errors.join('\n  - ')}`);
    }

    if (options.dryRun) {
      written.push(`${sheet.branch}/${sheet.org_slug}.json`);
    } else {
      const targetFile = writeCatalogSheet(catalogsDir, sheet);
      written.push(path.relative(catalogsDir, targetFile).replace(/\\/g, '/'));
    }
  }

  const prefix = options.dryRun ? '🧪 [dry-run]' : '✅ [pull]';
  console.log(`${prefix} ${written.length} ficha(s) ${options.dryRun ? 'seriam gravadas' : 'gravada(s)'}:`);
  for (const rel of written) {
    console.log(`   - ${rel}`);
  }
}

main().catch((err) => {
  console.error(`❌ ${err.message}`);
  process.exit(1);
});
