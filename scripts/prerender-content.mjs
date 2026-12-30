import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const defaultRoot = fileURLToPath(new URL('../', import.meta.url));
const SITE_ORIGIN = 'https://www.salariodoservidor.com.br';

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function escapeXml(value) {
  return escapeHtml(value);
}

function formatBRL(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);
}

function formatPercent(rate) {
  if (typeof rate !== 'number' || !Number.isFinite(rate)) return '—';
  const normalized = rate > 1 ? rate / 100 : rate;
  return new Intl.NumberFormat('pt-BR', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  }).format(normalized);
}

function pickLatestKey(keys) {
  if (!keys.length) return undefined;
  return [...keys].sort((a, b) => {
    const aNum = Number(a.replace(/[^\d.]/g, ''));
    const bNum = Number(b.replace(/[^\d.]/g, ''));
    if (Number.isFinite(aNum) && Number.isFinite(bNum) && aNum !== bNum) return bNum - aNum;
    return b.localeCompare(a);
  })[0];
}

function readJsonDir(dirPath) {
  if (!existsSync(dirPath)) return [];
  return readdirSync(dirPath)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((fileName) => JSON.parse(readFileSync(join(dirPath, fileName), 'utf8')));
}

async function fetchPublicSnapshot(rootDir) {
  const envPath = join(rootDir, '.env');
  if (existsSync(envPath)) dotenv.config({ path: envPath });

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey || typeof fetch !== 'function') {
    return { globalConfig: null, powerConfigs: {} };
  }

  const headers = {
    apikey: supabaseKey,
    Authorization: `Bearer ${supabaseKey}`,
  };

  try {
    const [globalRes, powerRes] = await Promise.all([
      fetch(`${supabaseUrl}/rest/v1/global_config?select=config_key,config_value&valid_to=is.null`, { headers }),
      fetch(`${supabaseUrl}/rest/v1/power_config?select=power_name,config_key,config_value&valid_to=is.null`, { headers }),
    ]);

    const globalConfig = {};
    if (globalRes.ok) {
      const rows = await globalRes.json();
      rows.forEach((row) => {
        globalConfig[row.config_key] = row.config_value;
      });
    }

    const powerConfigs = {};
    if (powerRes.ok) {
      const rows = await powerRes.json();
      rows.forEach((row) => {
        if (!powerConfigs[row.power_name]) powerConfigs[row.power_name] = {};
        powerConfigs[row.power_name][row.config_key] = row.config_value;
      });
    }

    return {
      globalConfig: Object.keys(globalConfig).length ? globalConfig : null,
      powerConfigs,
    };
  } catch {
    return { globalConfig: null, powerConfigs: {} };
  }
}

function renderStaticTaxTable(table, snapshot) {
  const g = snapshot?.globalConfig;
  if (!g) return '';
  if (table === 'irrf' && g.ir_deduction) {
    const key = pickLatestKey(Object.keys(g.ir_deduction));
    const entry = key ? g.ir_deduction[key] : null;
    if (!entry) return '';
    const rows = (entry.brackets ?? [])
      .map((b, idx) => {
        const range =
          b.max === null || !Number.isFinite(b.max)
            ? `A partir de ${formatBRL(b.min)}`
            : idx === 0 && b.min <= 0.01
              ? `Até ${formatBRL(b.max)}`
              : `De ${formatBRL(b.min)} até ${formatBRL(b.max)}`;
        return `<tr><td>${escapeHtml(range)}</td><td>${b.rate === 0 ? 'Isento' : escapeHtml(formatPercent(b.rate))}</td><td>${b.deduction === 0 ? '—' : escapeHtml(formatBRL(b.deduction))}</td></tr>`;
      })
      .join('');
    return `<table><thead><tr><th>Base de cálculo mensal</th><th>Alíquota</th><th>Parcela a deduzir</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  if (table === 'pss' && g.pss_tables) {
    const key = pickLatestKey(Object.keys(g.pss_tables));
    const entry = key ? g.pss_tables[key] : null;
    if (!entry) return '';
    const rows = (entry.rates ?? [])
      .map((r, idx, rates) => {
        const range =
          r.max === null || !Number.isFinite(r.max) || (idx === rates.length - 1 && r.max === 999999999)
            ? `A partir de ${formatBRL(r.min)}`
            : idx === 0 && r.min <= 0.01
              ? `Até ${formatBRL(r.max)}`
              : `De ${formatBRL(r.min)} até ${formatBRL(r.max)}`;
        return `<tr><td>${escapeHtml(range)}</td><td>${escapeHtml(formatPercent(r.rate))}</td></tr>`;
      })
      .join('');
    return `<table><thead><tr><th>Faixa da base</th><th>Alíquota nominal</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  return '';
}

function renderEntryBody(entry, snapshot) {
  const blocksHtml = (entry.blocks ?? [])
    .map((block) => {
      switch (block.type) {
        case 'heading':
          return `<h${block.level} id="${escapeHtml(block.id)}">${escapeHtml(block.text)}</h${block.level}>`;
        case 'paragraph':
          return `<p>${escapeHtml(block.text)}</p>`;
        case 'list': {
          const tag = block.ordered ? 'ol' : 'ul';
          return `<${tag}>${(block.items ?? []).map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</${tag}>`;
        }
        case 'callout':
          return `<aside><h4>${escapeHtml(block.title)}</h4><p>${escapeHtml(block.text)}</p></aside>`;
        case 'live_tax_table':
          return `<section>${block.title ? `<h3>${escapeHtml(block.title)}</h3>` : ''}${renderStaticTaxTable(block.table, snapshot)}</section>`;
        case 'legal_basis':
          return entry.legalBasis?.length
            ? `<section><h2>${escapeHtml(block.title ?? 'Base legal')}</h2><ul>${entry.legalBasis
                .map((r) => {
                  const act = escapeHtml(r.act);
                  const title = /^https:\/\//i.test(r.url ?? '')
                    ? `<a href="${escapeHtml(r.url)}">${act}</a>`
                    : act;
                  const provision = r.provision ? ` (${escapeHtml(r.provision)})` : '';
                  return `<li><strong>${title}${provision}</strong> — ${escapeHtml(r.summary)}</li>`;
                })
                .join('')}</ul></section>`
            : '';
        case 'faq':
          return entry.faq?.length
            ? `<section><h2>${escapeHtml(block.title ?? 'Perguntas frequentes')}</h2>${entry.faq
                .map((f) => `<article><h3>${escapeHtml(f.question)}</h3><p>${escapeHtml(f.answer)}</p></article>`)
                .join('')}</section>`
            : '';
        default:
          return '';
      }
    })
    .join('\n');

  return `<main><article><h1>${escapeHtml(entry.title)}</h1><p>${escapeHtml(entry.description)}</p>${blocksHtml}</article></main>`;
}

function injectPageMeta(template, { title, description, canonicalUrl, ogType, jsonLd, bodyHtml }) {
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  html = html.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${escapeHtml(ogType)}" />`
  );

  const headExtras = [
    `  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    `  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    `  <script type="application/ld+json" data-seo-jsonld="true">${JSON.stringify(jsonLd)}</script>`,
  ].join('\n');

  html = html.replace('</head>', `${headExtras}\n</head>`);
  html = html.replace('<div id="root"></div>', `<div id="root">${bodyHtml}</div>`);
  return html;
}

function writeRouteFile(distDir, routePath, html) {
  const clean = routePath.replace(/^\/+|\/+$/g, '');
  const target = clean ? join(distDir, clean, 'index.html') : join(distDir, 'index.html');
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, html, 'utf8');
}

export async function prerenderContent({
  rootDir = defaultRoot,
  distDir = join(rootDir, 'dist'),
  skipNetwork = false,
} = {}) {
  const templatePath = join(distDir, 'index.html');
  if (!existsSync(templatePath)) {
    throw new Error(`Template não encontrado em ${templatePath}. Execute vite build antes.`);
  }
  const template = readFileSync(templatePath, 'utf8');
  const guides = readJsonDir(join(rootDir, 'src/content/guias'));
  const tables = readJsonDir(join(rootDir, 'src/content/tabelas'));
  const seo = JSON.parse(readFileSync(join(rootDir, 'src/content/page-seo.json'), 'utf8'));
  const catalog = ['pju', 'mpu'].flatMap((branch) => readJsonDir(join(rootDir, 'supabase/catalogs', branch)));
  const available = catalog.filter((org) => ['active', 'beta'].includes(org.status));
  const standalonePages = ['comparar', 'simulacao-rapida'];
  const seoSlugs = Object.keys(seo).filter((slug) => slug !== 'pju' && !standalonePages.includes(slug));
  if (available.length !== seoSlugs.length || available.some((org) => !seoSlugs.includes(org.org_slug))) {
    throw new Error('Atualize page-seo.json para corresponder aos órgãos active e beta do catálogo PJU/MPU.');
  }
  const snapshot = skipNetwork ? { globalConfig: null, powerConfigs: {} } : await fetchPublicSnapshot(rootDir);

  const sitemapUrls = [
    { loc: `${SITE_ORIGIN}/`, lastmod: new Date().toISOString().slice(0, 10) },
    { loc: `${SITE_ORIGIN}/guias`, lastmod: new Date().toISOString().slice(0, 10) },
    { loc: `${SITE_ORIGIN}/tabelas`, lastmod: new Date().toISOString().slice(0, 10) },
  ];

  for (const slug of [...available.map((org) => org.org_slug), ...standalonePages]) {
    const page = seo[slug];
    const routePath = standalonePages.includes(slug) ? `/${slug}` : `/simulador/${slug}`;
    const canonicalUrl = `${SITE_ORIGIN}${routePath}`;
    writeRouteFile(distDir, routePath, injectPageMeta(template, {
      title: page.title, description: page.description, canonicalUrl, ogType: 'website',
      jsonLd: { '@context': 'https://schema.org', '@type': 'WebPage', name: page.title, description: page.description, url: canonicalUrl, inLanguage: 'pt-BR' },
      bodyHtml: `<main><h1>${escapeHtml(page.heading)}</h1><p>${escapeHtml(page.description)}</p></main>`,
    }));
    sitemapUrls.push({ loc: canonicalUrl, lastmod: new Date().toISOString().slice(0, 10) });
  }

  // /guias
  writeRouteFile(
    distDir,
    '/guias',
    injectPageMeta(template, {
      title: 'Guias para Servidores Públicos | Salário do Servidor',
      description:
        'Guias para entender o contracheque, com exemplos e fontes oficiais sobre remuneração, previdência, imposto de renda, férias e décimo terceiro.',
      canonicalUrl: `${SITE_ORIGIN}/guias`,
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'Guias para Servidores Públicos',
            url: `${SITE_ORIGIN}/guias`,
            inLanguage: 'pt-BR',
          },
        ],
      },
      bodyHtml: `<main><h1>Guias para Servidores Públicos</h1><ul>${guides
        .map((g) => `<li><a href="/guias/${escapeHtml(g.slug)}">${escapeHtml(g.title)}</a></li>`)
        .join('')}</ul></main>`,
    })
  );

  // /tabelas
  writeRouteFile(
    distDir,
    '/tabelas',
    injectPageMeta(template, {
      title: 'Tabelas de remuneração, IRRF e PSS | Salário do Servidor',
      description:
        'Consulte tabelas progressivas de IRRF, PSS/RPPS, teto RGPS e tabelas remuneratórias de PJU e MPU.',
      canonicalUrl: `${SITE_ORIGIN}/tabelas`,
      ogType: 'website',
      jsonLd: {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'CollectionPage',
            name: 'Tabelas de remuneração e descontos',
            url: `${SITE_ORIGIN}/tabelas`,
            inLanguage: 'pt-BR',
          },
        ],
      },
      bodyHtml: `<main><h1>Tabelas de remuneração e descontos</h1><ul>${tables
        .map((t) => `<li><a href="/tabelas/${escapeHtml(t.slug)}">${escapeHtml(t.title)}</a></li>`)
        .join('')}</ul></main>`,
    })
  );

  const renderDetail = (entry, prefix, schemaType) => {
    const routePath = `/${prefix}/${entry.slug}`;
    const canonicalUrl = `${SITE_ORIGIN}${routePath}`;
    const graph = [
      {
        '@type': schemaType,
        ...(schemaType === 'Article' ? { headline: entry.seoTitle } : { name: entry.seoTitle }),
        description: entry.seoDescription,
        url: canonicalUrl,
        inLanguage: 'pt-BR',
        dateModified: entry.updatedAt,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_ORIGIN}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: prefix === 'guias' ? 'Guias' : 'Tabelas',
            item: `${SITE_ORIGIN}/${prefix}`,
          },
          { '@type': 'ListItem', position: 3, name: entry.shortTitle, item: canonicalUrl },
        ],
      },
    ];
    if (Array.isArray(entry.faq) && entry.faq.length > 0) {
      graph.push({
        '@type': 'FAQPage',
        mainEntity: entry.faq.map((f) => ({
          '@type': 'Question',
          name: f.question,
          acceptedAnswer: { '@type': 'Answer', text: f.answer },
        })),
      });
    }

    writeRouteFile(
      distDir,
      routePath,
      injectPageMeta(template, {
        title: entry.seoTitle,
        description: entry.seoDescription,
        canonicalUrl,
        ogType: schemaType === 'Article' ? 'article' : 'website',
        jsonLd: { '@context': 'https://schema.org', '@graph': graph },
        bodyHtml: renderEntryBody(entry, snapshot),
      })
    );
    sitemapUrls.push({ loc: canonicalUrl, lastmod: entry.updatedAt });
  };

  guides.forEach((g) => renderDetail(g, 'guias', 'Article'));
  tables.forEach((t) => renderDetail(t, 'tabelas', 'Dataset'));

  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemapUrls.map(
      (u) => `  <url><loc>${escapeXml(u.loc)}</loc><lastmod>${escapeXml(u.lastmod)}</lastmod></url>`
    ),
    '</urlset>',
    '',
  ].join('\n');

  writeFileSync(join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

  return {
    pagesGenerated: 3 + available.length + guides.length + tables.length,
    sitemapUrls: sitemapUrls.length,
    hasSnapshot: Boolean(snapshot.globalConfig || Object.keys(snapshot.powerConfigs).length),
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  prerenderContent()
    .then((res) => {
      console.log(
        `SSG concluído: ${res.pagesGenerated} páginas pré-renderizadas, ${res.sitemapUrls} URLs no sitemap.xml (snapshot público: ${res.hasSnapshot ? 'sim' : 'fallback sem env'}).`
      );
    })
    .catch((err) => {
      console.error('Erro ao pré-renderizar conteúdo:', err);
      process.exit(1);
    });
}
