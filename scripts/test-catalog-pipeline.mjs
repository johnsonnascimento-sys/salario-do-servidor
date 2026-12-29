import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {
  DEFAULT_CATALOGS_DIR,
  PROJECT_ROOT,
  buildPushPlan,
  loadCatalogEntries,
  mapDbRowToCatalogSheet,
  parseCliArgs,
  validateCatalogDirectory,
  writeCatalogSheet,
} from './catalog/catalogIo.mjs';
import {
  serializeCatalogSheet,
  validateCatalogSheet,
} from './catalog/catalogSchema.mjs';

function makeValidSheet(overrides = {}) {
  return {
    org_slug: 'tst',
    org_name: 'Tribunal Superior do Trabalho',
    short_name: 'TST',
    power_name: 'PJU',
    sphere: 'federal',
    branch: 'pju',
    status: 'coming_soon',
    description: 'Justica do Trabalho em preparacao',
    display_order: 130,
    configuration: {},
    ...overrides,
  };
}

test('Lote real PJU, MPU, Legislativo, Executivo e Estadual em supabase/catalogs/ passa integralmente na validacao', () => {
  const result = validateCatalogDirectory(DEFAULT_CATALOGS_DIR);
  assert.equal(result.valid, true, `Erros inesperados: ${result.errors.join(' | ')}`);
  assert.equal(result.total, 108);

  const bySlug = new Map(result.entries.map((entry) => [entry.sheet.org_slug, entry.sheet]));

  assert.equal(bySlug.get('pju-geral')?.status, 'active');
  assert.equal(bySlug.get('jmu')?.status, 'active');
  assert.equal(bySlug.get('cjf')?.status, 'active');
  assert.equal(bySlug.get('mpu')?.status, 'beta');
  assert.ok(bySlug.get('jmu')?.configuration?.org_capabilities?.dailies);
  assert.ok(bySlug.get('cjf')?.configuration?.org_capabilities?.dailies);
  assert.ok(bySlug.get('mpu')?.configuration?.org_capabilities?.aq);

  const pjuCount = result.entries.filter((e) => e.sheet.branch === 'pju').length;
  const mpuCount = result.entries.filter((e) => e.sheet.branch === 'mpu').length;
  const legCount = result.entries.filter((e) => e.sheet.branch === 'legislativo').length;
  const execCount = result.entries.filter((e) => e.sheet.branch === 'executivo').length;
  const comingSoonCount = result.entries.filter((e) => e.sheet.status === 'coming_soon').length;

  assert.equal(pjuCount, 67);
  assert.equal(mpuCount, 6);
  assert.equal(legCount, 3);
  assert.equal(execCount, 30);
  assert.equal(bySlug.get('pmesp')?.branch, 'estadual');
  assert.equal(comingSoonCount, 64);
  assert.equal(bySlug.get('tst')?.status, 'beta');
  assert.equal(bySlug.get('tse')?.status, 'beta');
  assert.equal(bySlug.get('tjdft')?.status, 'beta');
  assert.equal(bySlug.get('stj')?.status, 'beta');
  assert.equal(bySlug.get('stf')?.status, 'beta');
  // Fora do PJU e do MPU, tudo arquivado, com a mesma lista da migration.
  const archived = result.entries.filter((e) => e.sheet.status === 'archived').map((e) => e.sheet.org_slug).sort();
  assert.deepEqual(archived, result.entries.filter((e) => !['pju', 'mpu'].includes(e.sheet.branch)).map((e) => e.sheet.org_slug).sort());
  const archiveSql = fs.readFileSync('supabase/migrations/20261230190000_archive_orgs_outside_pju_mpu.sql', 'utf8');
  const archiveList = archiveSql.match(/AND org_slug IN \(([^)]*)\)/)[1];
  assert.deepEqual([...archiveList.matchAll(/'([^']+)'/g)].map((match) => match[1]).sort(), archived);
  assert.equal(bySlug.has('pm-sp'), false);
  const { redirects } = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  assert.equal(redirects.find((r) => r.source === '/simulador/pm-sp')?.destination, '/simulador/pmesp');
  assert.equal(redirects.find((r) => r.source === '/beta-access')?.destination, '/');

  for (const required of [
    'stf', 'stj', 'cnj', 'tst', 'csjt', 'tse', 'tjdft', 'trf1', 'trf6', 'trt1', 'trt24', 'tre-ac', 'tre-to',
    'mpf', 'mpt', 'mpm', 'mpdft', 'cnmp',
    'camara', 'senado', 'tcu',
    'agu', 'cgu', 'fazenda', 'mgi', 'rfb', 'pf', 'bcb', 'inss', 'anvisa', 'dnit',
  ]) {
    assert.ok(bySlug.has(required), `Slug obrigatorio ausente: ${required}`);
  }
});

test('validateCatalogSheet rejeita campos ausentes, enums invalidos, chaves proibidas e divergencias', () => {
  const missingField = makeValidSheet();
  delete missingField.short_name;
  assert.ok(validateCatalogSheet(missingField).some((e) => e.includes('short_name')));

  const invalidSphere = makeValidSheet({ sphere: 'planetaria' });
  assert.ok(validateCatalogSheet(invalidSphere).some((e) => e.includes('sphere invalida')));

  const invalidStatus = makeValidSheet({ status: 'fechado' });
  assert.deepEqual(validateCatalogSheet(makeValidSheet({ status: 'archived' })), []);
  assert.ok(validateCatalogSheet(invalidStatus).some((e) => e.includes('status invalido')));

  const branchMismatch = makeValidSheet({ branch: 'mpu', power_name: 'MPU' });
  assert.ok(
    validateCatalogSheet(branchMismatch, { expectedBranch: 'pju', expectedSlug: 'tst' }).some((e) =>
      e.includes('diverge da pasta')
    )
  );

  const powerMismatch = makeValidSheet({ branch: 'pju', power_name: 'MPU' });
  assert.ok(validateCatalogSheet(powerMismatch).some((e) => e.includes('incompatível com branch')));

  const forbiddenConfig = makeValidSheet({ configuration: { ir_tables: {} } });
  assert.ok(validateCatalogSheet(forbiddenConfig).some((e) => e.includes('chave proibida')));

  const invalidCapabilities = makeValidSheet({
    configuration: {
      org_capabilities: {
        unknownSection: {},
        dailies: { embarkationMode: 'invalid' },
      },
    },
  });
  const capErrors = validateCatalogSheet(invalidCapabilities);
  assert.ok(capErrors.some((e) => e.includes('secao desconhecida')));
  assert.ok(capErrors.some((e) => e.includes('embarkationMode')));

  const validEstadual = makeValidSheet({
    org_slug: 'tjsp',
    org_name: 'Tribunal de Justiça de São Paulo',
    short_name: 'TJSP',
    power_name: 'TJSP',
    sphere: 'estadual',
    branch: 'estadual',
    configuration: { remuneration_model: { type: 'subsidy' } },
  });
  assert.deepEqual(validateCatalogSheet(validEstadual, { expectedBranch: 'estadual', expectedSlug: 'tjsp' }), []);

  const invalidEstadualSphere = makeValidSheet({
    org_slug: 'sefaz-rj',
    power_name: 'EXECUTIVO_RJ',
    sphere: 'federal',
    branch: 'estadual',
  });
  assert.ok(validateCatalogSheet(invalidEstadualSphere).some((e) => e.includes('exige sphere "estadual"')));

  const invalidRemunerationModel = makeValidSheet({
    configuration: { remuneration_model: { type: 'unknown' } },
  });
  assert.ok(validateCatalogSheet(invalidRemunerationModel).some((e) => e.includes('remuneration_model.type')));
});

test('validateCatalogDirectory detecta org_slug duplicado entre pastas', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-dup-'));
  try {
    writeCatalogSheet(tempDir, makeValidSheet({ org_slug: 'duplicado', branch: 'pju', power_name: 'PJU' }));
    writeCatalogSheet(tempDir, makeValidSheet({ org_slug: 'duplicado', branch: 'mpu', power_name: 'MPU' }));

    const result = validateCatalogDirectory(tempDir);
    assert.equal(result.valid, false);
    assert.ok(result.errors.some((e) => e.includes('org_slug duplicado "duplicado"')));
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('buildPushPlan protege orgaos active sem --force-active e permite quando explicito', () => {
  const entries = loadCatalogEntries(DEFAULT_CATALOGS_DIR).filter((e) =>
    ['jmu', 'cjf', 'stf', 'mpf'].includes(e.sheet.org_slug)
  );
  const bySlug = new Map(entries.map((e) => [e.sheet.org_slug, e.sheet]));

  const existing = new Map([
    [
      'jmu',
      {
        ...bySlug.get('jmu'),
        configuration: {
          ...bySlug.get('jmu').configuration,
          custom_admin_override: { enabled: true },
        },
      },
    ],
    [
      'cjf',
      {
        ...bySlug.get('cjf'),
        description: 'Descricao antiga editada no Admin',
      },
    ],
    [
      'stf',
      {
        ...bySlug.get('stf'),
        description: 'Descricao anterior',
      },
    ],
  ]);

  const safePlan = buildPushPlan(entries, existing, { forceActive: false });
  const safeActions = new Map(safePlan.map((item) => [item.org_slug, item]));

  assert.equal(safeActions.get('jmu')?.action, 'skip_protected_active');
  assert.equal(safeActions.get('cjf')?.action, 'update_metadata_only');
  assert.equal('configuration' in safeActions.get('cjf').payload, false);
  assert.equal('status' in safeActions.get('cjf').payload, false);
  assert.equal(safeActions.get('stf')?.action, 'update');
  assert.equal(safeActions.get('mpf')?.action, 'insert');

  const forcedPlan = buildPushPlan(entries, existing, { forceActive: true });
  const forcedActions = new Map(forcedPlan.map((item) => [item.org_slug, item]));
  assert.equal(forcedActions.get('jmu')?.action, 'update');
  assert.equal(forcedActions.get('cjf')?.action, 'update');

  const noopPlan = buildPushPlan(
    entries.filter((e) => e.sheet.org_slug === 'mpf'),
    new Map([['mpf', { ...bySlug.get('mpf') }]]),
    { forceActive: false }
  );
  assert.equal(noopPlan[0].action, 'noop');
});

test('catalog:pull serializa deterministicamente e preserva round-trip com catalog:validate', () => {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'catalog-pull-'));
  try {
    const dbRow = {
      org_slug: 'mpf',
      org_name: 'Ministério Público Federal',
      short_name: 'MPF',
      power_name: 'MPU',
      sphere: 'federal',
      branch: 'mpu',
      status: 'coming_soon',
      description: 'Ministério Público da União — ramo Federal em preparação',
      display_order: 501,
      configuration: {},
    };

    const sheet = mapDbRowToCatalogSheet(dbRow);
    const writtenPath = writeCatalogSheet(tempDir, sheet);
    const contentA = fs.readFileSync(writtenPath, 'utf8');
    const contentB = serializeCatalogSheet(JSON.parse(contentA));
    assert.equal(contentA, contentB);

    const validation = validateCatalogDirectory(tempDir);
    assert.equal(validation.valid, true);
    assert.equal(validation.total, 1);
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
});

test('CLI validate-catalog e push-catalog --dry-run executam com sucesso', () => {
  const validateOutput = execFileSync(
    process.execPath,
    [path.join(PROJECT_ROOT, 'scripts/catalog/validate-catalog.mjs')],
    { encoding: 'utf8' }
  );
  assert.match(validateOutput, /Catalogo valido: 108 ficha\(s\)/);

  const dryRunOutput = execFileSync(
    process.execPath,
    [
      path.join(PROJECT_ROOT, 'scripts/catalog/push-catalog.mjs'),
      '--dry-run',
      '--branch=mpu',
      '--slug=mpf',
    ],
    {
      encoding: 'utf8',
      // Empty values prevent the CLI from loading credentials from local .env files.
      env: {
        ...process.env,
        SUPABASE_URL: '',
        VITE_SUPABASE_URL: '',
        SUPABASE_SERVICE_ROLE_KEY: '',
        SUPABASE_ANON_KEY: '',
        VITE_SUPABASE_ANON_KEY: '',
      },
    }
  );
  assert.match(dryRunOutput, /offline dry-run\] Plano para 1 ficha\(s\)/);
  assert.match(dryRunOutput, /mpf/);

  const parsedArgs = parseCliArgs(['--dry-run', '--force-active', '--slug=JMU', '--branch=PJU']);
  assert.deepEqual(parsedArgs, {
    dryRun: true,
    forceActive: true,
    slug: 'jmu',
    branch: 'pju',
    dir: null,
  });
});

test('Migration idempotente de seed protege registros active e contem os 69 orgaos coming_soon', () => {
  const migrationPath = path.join(
    PROJECT_ROOT,
    'supabase',
    'migrations',
    '20261206140000_seed_pju_mpu_catalog_coming_soon.sql'
  );
  const sql = fs.readFileSync(migrationPath, 'utf8');

  assert.match(sql, /ON CONFLICT \(org_slug\) DO UPDATE SET/);
  assert.match(sql, /WHERE public\.org_config\.status = 'coming_soon';/);
  assert.equal(sql.includes("('jmu'"), false);
  assert.equal(sql.includes("('cjf'"), false);
  assert.ok(sql.includes("('stf'"));
  assert.ok(sql.includes("('tre-to'"));
  assert.ok(sql.includes("('cnmp'"));
});

test('Migration idempotente Onda 5 protege registros active e semeia Legislativo e Executivo', () => {
  const migrationPath = path.join(
    PROJECT_ROOT,
    'supabase',
    'migrations',
    '20261206220000_seed_legislativo_executivo_catalog_coming_soon.sql'
  );
  const sql = fs.readFileSync(migrationPath, 'utf8');

  assert.match(sql, /ON CONFLICT \(org_slug\) DO UPDATE SET/);
  assert.match(sql, /WHERE public\.org_config\.status = 'coming_soon';/);
  assert.equal(sql.includes("('jmu'"), false);
  assert.equal(sql.includes("('cjf'"), false);
  assert.ok(sql.includes("('camara'"));
  assert.ok(sql.includes("('senado'"));
  assert.ok(sql.includes("('tcu'"));
  assert.ok(sql.includes("('agu'"));
  assert.ok(sql.includes("('rfb'"));
  assert.ok(sql.includes("('dnit'"));
});
