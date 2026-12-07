import path from 'node:path';
import {
  DEFAULT_CATALOGS_DIR,
  buildPushPlan,
  createCatalogSupabaseClient,
  parseCliArgs,
  resolveSupabaseCredentials,
  validateCatalogDirectory,
} from './catalogIo.mjs';

async function fetchExistingRows(supabase, slugs) {
  const { data, error } = await supabase
    .from('org_config')
    .select(
      'org_slug, org_name, short_name, power_name, sphere, branch, status, description, display_order, configuration'
    )
    .in('org_slug', slugs);

  if (error) {
    throw new Error(`Erro ao consultar org_config no Supabase: ${error.message}`);
  }

  return new Map((data || []).map((row) => [String(row.org_slug).toLowerCase(), row]));
}

async function applyPlanItem(supabase, item) {
  if (item.action === 'insert') {
    const { error } = await supabase.from('org_config').insert(item.payload);
    if (error) {
      throw new Error(`Falha ao inserir "${item.org_slug}": ${error.message}`);
    }
    return;
  }

  if (item.action === 'update' || item.action === 'update_metadata_only') {
    const { error } = await supabase
      .from('org_config')
      .update(item.payload)
      .eq('org_slug', item.org_slug);
    if (error) {
      throw new Error(`Falha ao atualizar "${item.org_slug}": ${error.message}`);
    }
  }
}

function printPlanSummary(plan, dryRun, offlineMode) {
  const counts = {};
  for (const item of plan) {
    counts[item.action] = (counts[item.action] || 0) + 1;
  }

  const prefix = dryRun
    ? offlineMode
      ? '🧪 [offline dry-run]'
      : '🧪 [dry-run]'
    : '✅ [push]';

  console.log(`${prefix} Plano para ${plan.length} ficha(s):`);
  console.log(
    `   Resumo: ${Object.entries(counts)
      .map(([action, count]) => `${action}=${count}`)
      .join(', ')}`
  );

  for (const item of plan) {
    if (item.action === 'noop') continue;
    const reason = item.reason ? ` (${item.reason})` : '';
    console.log(`   - ${item.action}: ${item.org_slug}${reason}`);
  }
}

async function main() {
  const options = parseCliArgs();
  const catalogsDir = options.dir ? path.resolve(options.dir) : DEFAULT_CATALOGS_DIR;
  const validation = validateCatalogDirectory(catalogsDir, {
    slug: options.slug,
    branch: options.branch,
  });

  if (!validation.valid) {
    console.error('❌ Validacao falhou. Corrija os erros antes do push:');
    for (const err of validation.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  const credentials = resolveSupabaseCredentials({ requireServiceRole: !options.dryRun });

  if (!credentials && !options.dryRun) {
    console.error(
      '❌ Credenciais ausentes: configure SUPABASE_URL (ou VITE_SUPABASE_URL) e SUPABASE_SERVICE_ROLE_KEY para executar catalog:push sem --dry-run.'
    );
    process.exit(1);
  }

  let existingBySlug = new Map();
  let offlineMode = false;
  let supabase = null;

  if (credentials) {
    supabase = await createCatalogSupabaseClient(credentials);
    const slugs = validation.entries.map((entry) => entry.sheet.org_slug);
    existingBySlug = await fetchExistingRows(supabase, slugs);
  } else {
    offlineMode = true;
  }

  const plan = buildPushPlan(validation.entries, existingBySlug, {
    forceActive: options.forceActive,
  });

  printPlanSummary(plan, options.dryRun, offlineMode);

  if (options.dryRun) {
    return;
  }

  for (const item of plan) {
    if (item.action === 'insert' || item.action === 'update' || item.action === 'update_metadata_only') {
      await applyPlanItem(supabase, item);
    }
  }

  console.log('✅ Sincronizacao concluida com sucesso em public.org_config.');
}

main().catch((err) => {
  console.error(`❌ ${err.message}`);
  process.exit(1);
});
