import path from 'node:path';
import {
  DEFAULT_CATALOGS_DIR,
  parseCliArgs,
  validateCatalogDirectory,
} from './catalogIo.mjs';

const options = parseCliArgs();
const catalogsDir = options.dir ? path.resolve(options.dir) : DEFAULT_CATALOGS_DIR;
const result = validateCatalogDirectory(catalogsDir, {
  slug: options.slug,
  branch: options.branch,
});

if (!result.valid) {
  console.error(`❌ Falha na validacao do catalogo (${result.errors.length} erro(s)):`);
  for (const error of result.errors) {
    console.error(`  - ${error}`);
  }
  process.exit(1);
}

const byBranch = {};
const byStatus = {};

for (const entry of result.entries) {
  const { branch, status } = entry.sheet;
  byBranch[branch] = (byBranch[branch] || 0) + 1;
  byStatus[status] = (byStatus[status] || 0) + 1;
}

console.log(`✅ Catalogo valido: ${result.total} ficha(s) verificada(s).`);
console.log(
  `   Por ramo: ${Object.entries(byBranch)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ')}`
);
console.log(
  `   Por status: ${Object.entries(byStatus)
    .map(([k, v]) => `${k}=${v}`)
    .join(', ')}`
);
