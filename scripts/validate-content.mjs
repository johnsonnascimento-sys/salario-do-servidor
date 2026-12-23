import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const defaultRoot = fileURLToPath(new URL('../', import.meta.url));
const KEBAB_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HARDCODED_CURRENCY_RE = /R\$\s*\d/;
const HARDCODED_DECIMAL_PERCENT_RE = /\b\d+[.,]\d+\s*%/;
const HARDCODED_TAX_PERCENT_RE = /\b(?:7,5|15|22,5|27,5|7\.5|22\.5|27\.5|11|14|16,5|19|22)\s*%/;

const ALLOWED_BLOCK_TYPES = new Set([
  'heading',
  'paragraph',
  'list',
  'callout',
  'live_tax_table',
  'live_career_table',
  'live_calculated_example',
  'legal_basis',
  'faq',
  'simulator_cta',
]);

const ALLOWED_CATEGORIES = new Set([
  'impostos',
  'previdencia',
  'carreiras',
  'remuneracao',
  'beneficios',
]);

function readJsonDir(dirPath) {
  if (!existsSync(dirPath)) return [];
  return readdirSync(dirPath)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((fileName) => {
      const fullPath = join(dirPath, fileName);
      const data = JSON.parse(readFileSync(fullPath, 'utf8'));
      return { fileName, fullPath, data };
    });
}

function checkNoHardcodedNumbers(text, context, errors) {
  if (typeof text !== 'string') return;
  if (HARDCODED_CURRENCY_RE.test(text)) {
    errors.push(`${context}: valor monetário (R$) hardcoded encontrado no texto editorial ("${text.slice(0, 80)}...")`);
  }
  if (HARDCODED_DECIMAL_PERCENT_RE.test(text) || HARDCODED_TAX_PERCENT_RE.test(text)) {
    errors.push(`${context}: alíquota/percentual hardcoded encontrado no texto editorial ("${text.slice(0, 80)}...")`);
  }
}

export function validateContent(rootDir = defaultRoot) {
  const errors = [];
  const guides = readJsonDir(join(rootDir, 'src/content/guias'));
  const tables = readJsonDir(join(rootDir, 'src/content/tabelas'));

  const guideSlugs = new Set();
  const tableSlugs = new Set();

  const validateEntry = ({ fileName, data }, expectedKind, slugSet) => {
    const label = `src/content/${expectedKind === 'guide' ? 'guias' : 'tabelas'}/${fileName}`;
    if (data.kind !== expectedKind) {
      errors.push(`${label}: campo "kind" deve ser "${expectedKind}"`);
    }
    if (typeof data.slug !== 'string' || !KEBAB_SLUG_RE.test(data.slug)) {
      errors.push(`${label}: slug inválido "${data.slug}" (use kebab-case)`);
    } else if (slugSet.has(data.slug)) {
      errors.push(`${label}: slug duplicado "${data.slug}"`);
    } else {
      slugSet.add(data.slug);
    }

    if (typeof data.slug === 'string' && `${data.slug}.json` !== fileName) {
      errors.push(`${label}: nome do arquivo deve corresponder ao slug ("${data.slug}.json")`);
    }

    for (const field of ['title', 'shortTitle', 'description', 'seoTitle', 'seoDescription', 'updatedAt']) {
      if (typeof data[field] !== 'string' || data[field].trim().length === 0) {
        errors.push(`${label}: campo obrigatório "${field}" ausente ou vazio`);
      }
    }

    if (typeof data.seoTitle === 'string' && data.seoTitle.length > 70) {
      errors.push(`${label}: seoTitle excede 70 caracteres (${data.seoTitle.length})`);
    }
    if (typeof data.seoDescription === 'string' && data.seoDescription.length > 165) {
      errors.push(`${label}: seoDescription excede 165 caracteres (${data.seoDescription.length})`);
    }

    if (!ALLOWED_CATEGORIES.has(data.category)) {
      errors.push(`${label}: categoria inválida "${data.category}"`);
    }

    if (!Array.isArray(data.configKeys) || data.configKeys.length === 0) {
      errors.push(`${label}: "configKeys" deve listar ao menos uma chave de configuração`);
    }

    if (!Array.isArray(data.legalBasis) || data.legalBasis.length === 0) {
      errors.push(`${label}: "legalBasis" deve conter ao menos uma referência normativa`);
    }

    if (!Array.isArray(data.blocks) || data.blocks.length === 0) {
      errors.push(`${label}: "blocks" deve conter ao menos um bloco`);
    } else {
      data.blocks.forEach((block, idx) => {
        if (!block || !ALLOWED_BLOCK_TYPES.has(block.type)) {
          errors.push(`${label} [bloco ${idx}]: tipo inválido "${block?.type}"`);
          return;
        }
        if (block.type === 'paragraph') {
          checkNoHardcodedNumbers(block.text, `${label} [paragraph ${idx}]`, errors);
        } else if (block.type === 'list' && Array.isArray(block.items)) {
          block.items.forEach((item, itemIdx) =>
            checkNoHardcodedNumbers(item, `${label} [list ${idx}.${itemIdx}]`, errors)
          );
        } else if (block.type === 'callout') {
          checkNoHardcodedNumbers(block.title, `${label} [callout ${idx}.title]`, errors);
          checkNoHardcodedNumbers(block.text, `${label} [callout ${idx}.text]`, errors);
        }
      });
    }

    if (Array.isArray(data.faq)) {
      data.faq.forEach((item, idx) => {
        if (!item?.question || !item?.answer) {
          errors.push(`${label} [faq ${idx}]: "question" e "answer" são obrigatórios`);
          return;
        }
        checkNoHardcodedNumbers(item.question, `${label} [faq ${idx}.question]`, errors);
        checkNoHardcodedNumbers(item.answer, `${label} [faq ${idx}.answer]`, errors);
      });
    }
  };

  guides.forEach((entry) => validateEntry(entry, 'guide', guideSlugs));
  tables.forEach((entry) => validateEntry(entry, 'table', tableSlugs));

  const checkRelations = (entries, kindLabel) => {
    entries.forEach(({ fileName, data }) => {
      const label = `src/content/${kindLabel}/${fileName}`;
      (data.relatedGuides ?? []).forEach((slug) => {
        if (!guideSlugs.has(slug)) {
          errors.push(`${label}: relatedGuides aponta para slug inexistente "${slug}"`);
        }
      });
      (data.relatedTables ?? []).forEach((slug) => {
        if (!tableSlugs.has(slug)) {
          errors.push(`${label}: relatedTables aponta para slug inexistente "${slug}"`);
        }
      });
    });
  };

  checkRelations(guides, 'guias');
  checkRelations(tables, 'tabelas');

  return {
    ok: errors.length === 0,
    errors,
    counts: { guides: guides.length, tables: tables.length },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = validateContent(defaultRoot);
  if (!result.ok) {
    console.error('Falha na validação de conteúdo (/guias e /tabelas):');
    result.errors.forEach((err) => console.error(`  - ${err}`));
    process.exit(1);
  }
  console.log(
    `Conteúdo válido: ${result.counts.guides} guias e ${result.counts.tables} tabelas verificados sem hardcode.`
  );
}
