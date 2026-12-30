import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { validateContent } from './validate-content.mjs';
import { prerenderContent } from './prerender-content.mjs';

test('validateContent aprova o acervo real de guias e tabelas sem hardcode', () => {
  const result = validateContent();
  assert.equal(result.ok, true, result.errors.join('\n'));
  assert.equal(result.counts.guides >= 5, true);
  assert.equal(result.counts.tables >= 4, true);
});

test('todo guia e toda tabela do acervo estão no registro usado pelas páginas', () => {
  const registry = readFileSync('src/content/registry.ts', 'utf8');
  for (const folder of ['guias', 'tabelas']) {
    const list = registry.match(folder === 'guias' ? /GUIDES: GuideEntry\[\] = \[([^]*?)\]/ : /TABLES: TableEntry\[\] = \[([^]*?)\]/)[1];
    for (const fileName of readdirSync(`src/content/${folder}`).filter((name) => name.endsWith('.json'))) {
      const imported = registry.match(new RegExp(`import (\\w+) from '\\./${folder}/${fileName.replace('.', '\\.')}'`))?.[1];
      assert.ok(imported, `${folder}/${fileName}: falta importar em src/content/registry.ts`);
      assert.match(list, new RegExp(`\\b${imported}\\b`), `${folder}/${fileName}: falta incluir na lista do registro`);
    }
  }
});

test('conteúdo arquivado fica fora do site e o endereço antigo redireciona', async () => {
  const { redirects } = JSON.parse(readFileSync('vercel.json', 'utf8'));
  const app = readFileSync('src/App.tsx', 'utf8');
  const tempDist = mkdtempSync(join(tmpdir(), 'sds-arquivo-'));
  try {
    writeFileSync(join(tempDist, 'index.html'), '<html><head><title>x</title></head><body><div id="root"></div></body></html>');
    await prerenderContent({ distDir: tempDist, skipNetwork: true });
    const sitemap = readFileSync(join(tempDist, 'sitemap.xml'), 'utf8');
    for (const folder of ['guias', 'tabelas']) {
      for (const fileName of readdirSync(`src/content/arquivo/${folder}`)) {
        const source = `/${folder}/${fileName.replace('.json', '')}`;
        assert.deepEqual(redirects.find((item) => item.source === source), { source, destination: `/${folder}`, permanent: false });
        assert.ok(app.includes(`<Route path="${source}" element={<Navigate to="/${folder}" replace />} />`), source);
        assert.equal(sitemap.includes(source), false, source);
        assert.equal(existsSync(join(tempDist, source)), false, source);
      }
    }
  } finally {
    rmSync(tempDist, { recursive: true, force: true });
  }
});

test('validateContent rejeita valor monetário hardcoded, alíquota hardcoded e link quebrado', () => {
  const tempRoot = mkdtempSync(join(tmpdir(), 'sds-content-val-'));
  try {
    mkdirSync(join(tempRoot, 'src/content/guias'), { recursive: true });
    mkdirSync(join(tempRoot, 'src/content/tabelas'), { recursive: true });

    const invalidGuide = {
      kind: 'guide',
      slug: 'guia-teste',
      title: 'Guia de teste',
      shortTitle: 'Teste',
      description: 'Desc',
      seoTitle: 'Guia de teste | Salário do Servidor',
      seoDescription: 'Descrição de teste.',
      category: 'impostos',
      readingTimeMinutes: 3,
      updatedAt: '2026-12-23',
      configKeys: ['global.ir_deduction'],
      legalBasis: [{ act: 'Lei teste', summary: 'Resumo' }],
      relatedTables: ['tabela-inexistente'],
      faq: [],
      blocks: [
        { type: 'paragraph', text: 'A alíquota é 27,5% e a dedução é R$ 896,00.' },
      ],
    };

    writeFileSync(
      join(tempRoot, 'src/content/guias/guia-teste.json'),
      JSON.stringify(invalidGuide, null, 2),
      'utf8'
    );

    const result = validateContent(tempRoot);
    assert.equal(result.ok, false);
    assert.equal(result.errors.some((e) => e.includes('R$')), true);
    assert.equal(result.errors.some((e) => e.includes('alíquota')), true);
    assert.equal(result.errors.some((e) => e.includes('tabela-inexistente')), true);
  } finally {
    rmSync(tempRoot, { recursive: true, force: true });
  }
});

test('prerenderContent gera HTMLs, sitemap.xml e JSON-LD sem script inline executável', async () => {
  const tempDist = mkdtempSync(join(tmpdir(), 'sds-ssg-'));
  try {
    const template = `<!DOCTYPE html><html lang="pt-BR"><head><title>Base</title><meta name="description" content="Base" /><meta property="og:title" content="Base" /><meta property="og:description" content="Base" /><meta property="og:type" content="website" /></head><body><div id="root"></div><script type="module" src="/assets/app.js"></script></body></html>`;
    writeFileSync(join(tempDist, 'index.html'), template, 'utf8');

    const res = await prerenderContent({ distDir: tempDist, skipNetwork: true });
    assert.equal(res.pagesGenerated >= 11, true);
    assert.equal(existsSync(join(tempDist, 'sitemap.xml')), true);
    assert.equal(existsSync(join(tempDist, 'guias/index.html')), true);
    assert.equal(existsSync(join(tempDist, 'guias/imposto-de-renda-servidor-publico/index.html')), true);
    assert.equal(existsSync(join(tempDist, 'tabelas/irrf/index.html')), true);

    const irGuideHtml = readFileSync(
      join(tempDist, 'guias/imposto-de-renda-servidor-publico/index.html'),
      'utf8'
    );
    assert.match(irGuideHtml, /<link rel="canonical" href="https:\/\/www\.salariodoservidor\.com\.br\/guias\/imposto-de-renda-servidor-publico" \/>/);
    assert.match(irGuideHtml, /<script type="application\/ld\+json" data-seo-jsonld="true">/);
    assert.match(irGuideHtml, /<h1>Como funciona o Imposto de Renda/);
    // Garante que não há script inline executável (compatibilidade com CSP script-src 'self')
    const scriptTags = irGuideHtml.match(/<script\b[^>]*>/gi) ?? [];
    for (const tag of scriptTags) {
      const isExternal = /\bsrc=/i.test(tag);
      const isJsonLd = /type="application\/ld\+json"/i.test(tag);
      assert.equal(isExternal || isJsonLd, true, `Script inline não permitido: ${tag}`);
    }

    const sitemap = readFileSync(join(tempDist, 'sitemap.xml'), 'utf8');
    assert.match(sitemap, /https:\/\/www\.salariodoservidor\.com\.br\/guias\/como-e-calculado-salario-pju/);
    assert.match(sitemap, /https:\/\/www\.salariodoservidor\.com\.br\/tabelas\/pju/);
  } finally {
    rmSync(tempDist, { recursive: true, force: true });
  }
});

test('cenários de live_calculated_example usam regimePrev válido', () => {
  const allowedRegimes = new Set(['antigo', 'novo_antigo', 'migrado', 'rpc']);
  for (const folder of ['src/content/guias', 'src/content/tabelas']) {
    for (const fileName of readdirSync(folder).filter((name) => name.endsWith('.json'))) {
      const entry = JSON.parse(readFileSync(join(folder, fileName), 'utf8'));
      for (const block of entry.blocks ?? []) {
        if (block.type !== 'live_calculated_example') continue;
        const regime = block.scenario?.stateOverrides?.regimePrev;
        if (regime !== undefined) {
          assert.equal(
            allowedRegimes.has(regime),
            true,
            `${folder}/${fileName}: regimePrev inválido "${regime}"`
          );
        }
      }
    }
  }
});

test('SEO estático cobre exatamente os órgãos ativos ou beta do PJU e MPU', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'sds-seo-'));
  try {
    writeFileSync(join(dir, 'index.html'), readFileSync('index.html'));
    await prerenderContent({ distDir: dir, skipNetwork: true });
    const seo = JSON.parse(readFileSync('src/content/page-seo.json', 'utf8'));
    const catalog = ['pju', 'mpu'].flatMap(branch => readdirSync(`supabase/catalogs/${branch}`).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(`supabase/catalogs/${branch}/${f}`, 'utf8'))));
    const active = catalog.filter(o => ['active', 'beta'].includes(o.status));
    const sitemap = readFileSync(join(dir, 'sitemap.xml'), 'utf8');
    // O Google costuma cortar títulos perto de 60 caracteres e descrições perto de 160.
    for (const [slug, page] of Object.entries(seo)) {
      assert.ok(page.title.length <= 60, `${slug}: título com ${page.title.length} caracteres`);
      assert.ok(page.description.length <= 160, `${slug}: descrição com ${page.description.length} caracteres`);
    }
    for (const org of active) assert.equal(/beta/i.test(seo[org.org_slug].description), org.status === 'beta', org.org_slug);
    const paths = [...sitemap.matchAll(/<loc>https:\/\/www\.salariodoservidor\.com\.br(\/simulador\/[^<]+)<\/loc>/g)].map(m => m[1]).sort();
    assert.deepEqual(paths, active.map(o => `/simulador/${o.org_slug}`).sort());
    const standalonePages = ['comparar', 'simulacao-rapida'];
    for (const slug of standalonePages) assert.ok(sitemap.includes(`/${slug}</loc>`));
    const unique = { title: new Set(), description: new Set(), canonical: new Set() };
    for (const slug of [...active.map(o => o.org_slug), ...standalonePages]) {
      const path = standalonePages.includes(slug) ? `/${slug}` : `/simulador/${slug}`;
      const html = readFileSync(join(dir, path, 'index.html'), 'utf8');
      const title = html.match(/<title>(.*?)<\/title>/g) ?? [];
      const description = html.match(/<meta name="description" content="([^"]*)" \/>/g) ?? [];
      const canonical = html.match(/<link rel="canonical" href="([^"]*)" \/>/g) ?? [];
      assert.equal(title.length, 1); assert.equal(description.length, 1); assert.equal(canonical.length, 1);
      assert.ok(title[0].includes(seo[slug].title));
      assert.ok(description[0].includes(seo[slug].description));
      assert.ok(canonical[0].includes(`https://www.salariodoservidor.com.br${path}`));
      assert.ok(html.includes(seo[slug].heading));
      for (const field of ['og:title', 'og:description', 'og:url', 'og:type']) assert.ok(html.includes(`property="${field}"`));
      unique.title.add(title[0]); unique.description.add(description[0]); unique.canonical.add(canonical[0]);
    }
    for (const values of Object.values(unique)) assert.equal(values.size, active.length + standalonePages.length);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
