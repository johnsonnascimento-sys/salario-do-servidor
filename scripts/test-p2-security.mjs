import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { unzipSync, strFromU8 } from 'fflate';
import { createServer } from 'vite';
import { parseDailySeedArgs } from './daily_seed.mjs';
import { assertDatabaseTargetHost } from './lib/pg-client.mjs';

const ROOT = process.cwd();

function listFiles(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listFiles(full);
    return [full];
  });
}

// 1. Validacao do gerador OOXML (xlsxWriter) via Vite SSR
const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const { buildXlsxBytes } = await server.ssrLoadModule('/src/utils/xlsxWriter.ts');
  const xlsxBytes = buildXlsxBytes([
    {
      name: 'Holerite: Teste/2026 [1]*?',
      colWidths: [12, 30],
      rows: [
        ['SERVIDOR & ÓRGÃO <JMU>', 1234.56, null, undefined, ''],
        ['AÇÃO "PREVIDÊNCIA" \'RPPS\'', -50, Number.NaN],
      ],
    },
    {
      name: 'Aba Muito Longa Que Passa Dos Trinta E Um Caracteres',
      rows: [['Linha', 1]],
    },
    {
      name: 'Aba Muito Longa Que Passa Dos Trinta E Um Caracteres',
      rows: [['Duplicada', 2]],
    },
  ]);

  const entries = unzipSync(xlsxBytes);
  assert(entries['[Content_Types].xml']);
  assert(entries['_rels/.rels']);
  assert(entries['xl/workbook.xml']);
  assert(entries['xl/_rels/workbook.xml.rels']);
  assert(entries['xl/styles.xml']);
  assert(entries['xl/worksheets/sheet1.xml']);
  assert(entries['xl/worksheets/sheet2.xml']);
  assert(entries['xl/worksheets/sheet3.xml']);

  const workbookXml = strFromU8(entries['xl/workbook.xml']);
  assert(workbookXml.includes('Holerite  Teste 2026  1'));
  assert(!workbookXml.includes('[1]'));
  assert(workbookXml.includes('(2)'));

  const sheet1Xml = strFromU8(entries['xl/worksheets/sheet1.xml']);
  assert(sheet1Xml.includes('SERVIDOR &amp; ÓRGÃO &lt;JMU&gt;'));
  assert(sheet1Xml.includes('AÇÃO &quot;PREVIDÊNCIA&quot; &apos;RPPS&apos;'));
  assert(sheet1Xml.includes('<c r="B1" t="n"><v>1234.56</v></c>'));
  assert(!sheet1Xml.includes('NaN'));
} finally {
  await server.close();
}

// 2. vite.config.ts sem definicao de chaves privadas para o cliente
const viteConfig = fs.readFileSync(path.join(ROOT, 'vite.config.ts'), 'utf8');
assert(!viteConfig.includes('GEMINI_API_KEY'), 'vite.config.ts não pode expor GEMINI_API_KEY.');
assert(!viteConfig.includes('process.env.API_KEY'), 'vite.config.ts não pode definir process.env.API_KEY.');
assert(viteConfig.includes('validatePublicSupabaseConfig'), 'vite.config.ts deve manter validação de config pública.');

// 3. vercel.json com rewrites SPA e cabecalhos de seguranca
const vercelConfig = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
assert(
  vercelConfig.rewrites?.some((r) => r.source === '/(.*)' && r.destination === '/index.html'),
  'vercel.json deve preservar o rewrite SPA.'
);
assert.deepEqual(
  vercelConfig.git?.deploymentEnabled,
  { '**': false, main: true },
  'vercel.json deve publicar só a main: a conta tem limite diário de publicações.'
);
assert(
  fs.readFileSync(path.join(ROOT, '.github/workflows/calculator_modules.yml'), 'utf8').includes('run: npm run build'),
  'Sem prévia da Vercel, o PR deve montar o site no GitHub.'
);
const headerRule = vercelConfig.headers?.find((h) => h.source === '/(.*)');
assert(headerRule, 'vercel.json deve definir headers globais.');
const headerMap = new Map(headerRule.headers.map((h) => [h.key, h.value]));
assert.match(headerMap.get('Strict-Transport-Security') ?? '', /max-age=63072000/);
assert.equal(headerMap.get('X-Content-Type-Options'), 'nosniff');
assert.equal(headerMap.get('X-Frame-Options'), 'DENY');
assert.equal(headerMap.get('Referrer-Policy'), 'strict-origin-when-cross-origin');
assert.ok(headerMap.get('Permissions-Policy')?.includes('camera=()'));
const csp = headerMap.get('Content-Security-Policy') ?? '';
assert(csp.includes("default-src 'self'"));
assert(csp.includes("frame-ancestors 'none'"));
assert(csp.includes("object-src 'none'"));
assert(csp.includes("base-uri 'self'"));
assert(csp.includes("script-src 'self'"));
assert(csp.includes('https://*.supabase.co'));
assert(csp.includes('wss://*.supabase.co'));
assert(!headerMap.has('Content-Security-Policy-Report-Only'), 'CSP efetiva deve substituir Report-Only.');

// 4. Nenhum rejectUnauthorized: false nem JWT literal em scripts/ e sem xlsx em package.json
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
assert(!pkg.dependencies?.xlsx, 'xlsx deve ser removido das dependencies.');
assert(pkg.dependencies?.fflate, 'fflate deve estar nas dependencies.');

for (const file of listFiles(path.join(ROOT, 'scripts'))) {
  if (file.endsWith('test-p2-security.mjs') || file.endsWith('scan-secrets.mjs')) continue;
  const content = fs.readFileSync(file, 'utf8');
  assert(!/rejectUnauthorized\s*:\s*false/.test(content), `TLS inseguro encontrado em ${file}`);
  assert(!/eyJhbGci/.test(content), `JWT literal encontrado em ${file}`);
}

// 5. Validacao estrita de daily_seed e host de destino
assert.deepEqual(parseDailySeedArgs(['--n', '10'], {}), { onlyClean: false, nRecords: 10 });
assert.deepEqual(parseDailySeedArgs(['--only-clean'], {}), { onlyClean: true, nRecords: 0 });
assert.deepEqual(parseDailySeedArgs([], { N_RECORDS: '3', ONLY_CLEAN: 'false' }), { onlyClean: false, nRecords: 3 });

for (const badArgs of [['--n', '0'], ['--n', '-1'], ['--n', '21'], ['--n', '5;rm -rf /'], ['--n', 'abc']]) {
  assert.throws(() => parseDailySeedArgs(badArgs, {}), `Deveria rejeitar args: ${badArgs.join(' ')}`);
}
assert.throws(() => parseDailySeedArgs([], { ONLY_CLEAN: 'maybe' }));
assert.throws(() => assertDatabaseTargetHost('wrong.supabase.co', 'db.expected.supabase.co'));

// 6. Workflows endurecidos
const dailyWorkflow = fs.readFileSync(path.join(ROOT, '.github/workflows/daily_seed.yml'), 'utf8');
assert(!/\n\s*schedule:\s*\n/m.test(dailyWorkflow), 'Cron automático de daily_seed.yml deve estar suspenso.');
assert(!/\$\{\{\s*github\.event\.inputs\./.test(dailyWorkflow), 'Não interpolar github.event.inputs no shell.');
assert(dailyWorkflow.includes('permissions:\n  contents: read') || dailyWorkflow.includes('permissions:\r\n  contents: read'));
assert(dailyWorkflow.includes('npm ci --ignore-scripts'));
const usesMatches = [...dailyWorkflow.matchAll(/uses:\s*([^\s#]+)/g)].map((m) => m[1]);
assert(usesMatches.length >= 2);
for (const actionRef of usesMatches) {
  assert.match(actionRef, /@[0-9a-f]{40}$/, `Action sem SHA fixado: ${actionRef}`);
}

console.log('P2 security tests passed.');
