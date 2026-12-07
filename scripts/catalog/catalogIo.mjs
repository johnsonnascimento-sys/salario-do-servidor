import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BRANCH_TO_EXPECTED_POWER,
  isPlainObject,
  serializeCatalogSheet,
  validateCatalogSheet,
} from './catalogSchema.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PROJECT_ROOT = path.resolve(__dirname, '../..');
export const DEFAULT_CATALOGS_DIR = path.join(PROJECT_ROOT, 'supabase', 'catalogs');

const METADATA_FIELDS = [
  'org_name',
  'short_name',
  'power_name',
  'sphere',
  'branch',
  'description',
  'display_order',
];

export function parseCliArgs(argv = process.argv.slice(2)) {
  const options = {
    dryRun: false,
    forceActive: false,
    slug: null,
    branch: null,
    dir: null,
  };

  for (const arg of argv) {
    if (arg === '--dry-run') {
      options.dryRun = true;
    } else if (arg === '--force-active') {
      options.forceActive = true;
    } else if (arg.startsWith('--slug=')) {
      options.slug = arg.slice('--slug='.length).trim().toLowerCase() || null;
    } else if (arg.startsWith('--branch=')) {
      options.branch = arg.slice('--branch='.length).trim().toLowerCase() || null;
    } else if (arg.startsWith('--dir=')) {
      options.dir = arg.slice('--dir='.length).trim() || null;
    }
  }

  return options;
}

export function loadCatalogEntries(catalogsDir = DEFAULT_CATALOGS_DIR, filters = {}) {
  if (!fs.existsSync(catalogsDir)) {
    return [];
  }

  const branchDirs = fs
    .readdirSync(catalogsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  const entries = [];

  for (const branchDir of branchDirs) {
    if (filters.branch && branchDir !== filters.branch) {
      continue;
    }
    const fullBranchPath = path.join(catalogsDir, branchDir);
    const files = fs
      .readdirSync(fullBranchPath, { withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name.endsWith('.json'))
      .map((entry) => entry.name)
      .sort((a, b) => a.localeCompare(b));

    for (const fileName of files) {
      const expectedSlug = fileName.replace(/\.json$/i, '');
      if (filters.slug && expectedSlug !== filters.slug) {
        continue;
      }

      const filePath = path.join(fullBranchPath, fileName);
      const relPath = path.relative(catalogsDir, filePath).replace(/\\/g, '/');
      let parsed = null;
      let parseError = null;

      try {
        parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      } catch (err) {
        parseError = `JSON invalido em ${relPath}: ${err.message}`;
      }

      entries.push({
        filePath,
        relPath,
        expectedBranch: branchDir,
        expectedSlug,
        sheet: parsed,
        parseError,
      });
    }
  }

  return entries;
}

export function validateCatalogDirectory(catalogsDir = DEFAULT_CATALOGS_DIR, filters = {}) {
  const entries = loadCatalogEntries(catalogsDir, filters);
  const errors = [];
  const seenSlugs = new Map();

  if (entries.length === 0) {
    errors.push(`Nenhuma ficha de catalogo encontrada em ${catalogsDir}`);
  }

  for (const entry of entries) {
    if (entry.parseError) {
      errors.push(entry.parseError);
      continue;
    }

    const sheetErrors = validateCatalogSheet(entry.sheet, {
      filePath: entry.relPath,
      expectedBranch: entry.expectedBranch,
      expectedSlug: entry.expectedSlug,
    });
    errors.push(...sheetErrors);

    const slug = entry.sheet?.org_slug;
    if (typeof slug === 'string' && slug.trim()) {
      if (seenSlugs.has(slug)) {
        errors.push(
          `org_slug duplicado "${slug}": ${seenSlugs.get(slug)} e ${entry.relPath}`
        );
      } else {
        seenSlugs.set(slug, entry.relPath);
      }
    }
  }

  return {
    valid: errors.length === 0,
    total: entries.length,
    errors,
    entries,
  };
}

function normalizeJsonValue(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeJsonValue);
  }
  if (isPlainObject(value)) {
    const out = {};
    for (const key of Object.keys(value).sort()) {
      if (value[key] !== undefined) {
        out[key] = normalizeJsonValue(value[key]);
      }
    }
    return out;
  }
  return value;
}

function stableEqual(a, b) {
  return JSON.stringify(normalizeJsonValue(a)) === JSON.stringify(normalizeJsonValue(b));
}

export function mapDbRowToCatalogSheet(row) {
  const orgSlug = String(row.org_slug).trim().toLowerCase();
  const branch = String(row.branch || row.power_name || 'pju')
    .trim()
    .toLowerCase();
  const powerName = String(
    row.power_name || BRANCH_TO_EXPECTED_POWER[branch] || branch.toUpperCase()
  ).trim();
  const shortName =
    typeof row.short_name === 'string' && row.short_name.trim()
      ? row.short_name.trim()
      : orgSlug.toUpperCase();

  return {
    org_slug: orgSlug,
    org_name: String(row.org_name || shortName).trim(),
    short_name: shortName,
    power_name: powerName,
    sphere: row.sphere || 'federal',
    branch,
    status: row.status || 'coming_soon',
    description:
      typeof row.description === 'string' && row.description.trim()
        ? row.description.trim()
        : null,
    display_order:
      typeof row.display_order === 'number' && Number.isInteger(row.display_order)
        ? row.display_order
        : 1000,
    configuration: isPlainObject(row.configuration) ? row.configuration : {},
  };
}

export function writeCatalogSheet(catalogsDir, sheet) {
  const targetDir = path.join(catalogsDir, sheet.branch);
  fs.mkdirSync(targetDir, { recursive: true });
  const targetFile = path.join(targetDir, `${sheet.org_slug}.json`);
  const content = serializeCatalogSheet(sheet);
  fs.writeFileSync(targetFile, content, 'utf8');
  return targetFile;
}

function extractMetadataPayload(sheet) {
  const payload = {};
  for (const field of METADATA_FIELDS) {
    payload[field] = sheet[field];
  }
  return payload;
}

function isMetadataEqual(sheet, existing) {
  return METADATA_FIELDS.every((field) => {
    const a = sheet[field] ?? null;
    const b = existing[field] ?? null;
    return a === b;
  });
}

export function buildPushPlan(entries, existingBySlug, options = {}) {
  const forceActive = Boolean(options.forceActive);
  const plan = [];

  for (const entry of entries) {
    const sheet = entry.sheet;
    const existing = existingBySlug.get(sheet.org_slug);

    if (!existing) {
      plan.push({
        action: 'insert',
        org_slug: sheet.org_slug,
        status: sheet.status,
        payload: { ...sheet },
      });
      continue;
    }

    if (existing.status === 'active' && !forceActive) {
      if (isMetadataEqual(sheet, existing)) {
        plan.push({
          action: 'skip_protected_active',
          org_slug: sheet.org_slug,
          status: existing.status,
          reason: 'Orgao active protegido contra sobrescrita (use --force-active para sobrescrever configuration)',
        });
      } else {
        plan.push({
          action: 'update_metadata_only',
          org_slug: sheet.org_slug,
          status: existing.status,
          payload: extractMetadataPayload(sheet),
          reason: 'Metadados de catalogo atualizados preservando configuration/status do orgao active',
        });
      }
      continue;
    }

    const sameMeta = isMetadataEqual(sheet, existing);
    const sameStatus = sheet.status === existing.status;
    const sameConfig = stableEqual(
      sheet.configuration || {},
      isPlainObject(existing.configuration) ? existing.configuration : {}
    );

    if (sameMeta && sameStatus && sameConfig) {
      plan.push({
        action: 'noop',
        org_slug: sheet.org_slug,
        status: sheet.status,
      });
    } else {
      plan.push({
        action: 'update',
        org_slug: sheet.org_slug,
        status: sheet.status,
        payload: { ...sheet },
      });
    }
  }

  return plan;
}

export function loadCatalogEnv(rootDir = PROJECT_ROOT) {
  for (const fileName of ['.env.local', '.env']) {
    const envPath = path.join(rootDir, fileName);
    if (!fs.existsSync(envPath)) continue;
    const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line || line.startsWith('#')) continue;
      const eqIndex = line.indexOf('=');
      if (eqIndex <= 0) continue;
      const key = line.slice(0, eqIndex).trim();
      let value = line.slice(eqIndex + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
}

export function resolveSupabaseCredentials({ requireServiceRole = false } = {}) {
  loadCatalogEnv();
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || '';
  const key = requireServiceRole ? serviceKey : serviceKey || anonKey;

  if (!url || !key) {
    return null;
  }

  return {
    url,
    key,
    hasServiceRole: Boolean(serviceKey),
  };
}

export async function createCatalogSupabaseClient(credentials) {
  const { createClient } = await import('@supabase/supabase-js');
  return createClient(credentials.url, credentials.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
