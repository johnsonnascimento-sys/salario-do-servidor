import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
const seo = JSON.parse(readFileSync(new URL('../../src/content/page-seo.json', import.meta.url), 'utf8')) as Record<string, { title: string; description: string }>;
import { mockDatabase } from './apoio/calculadora';

test('metadados acompanham cada página e não vazam para a página inicial', async ({ page }) => {
  test.setTimeout(120_000);
  if (!process.env.E2E_BASE_URL || process.env.SEO_BUILD_CHECK) await mockDatabase(page, 'tst', [], { catalogoCompleto: true });
  for (const [slug, dados] of Object.entries(seo)) {
    const path = slug === 'comparar' ? '/comparar' : `/simulador/${slug}`;
    await page.goto(`${path}?cargo=teste#resultado`, { waitUntil: 'domcontentloaded' });
    await expect(page).toHaveTitle(dados.title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', dados.description);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://www.salariodoservidor.com.br${path}`);
  }
  await page.goto('/simulador/tst', { waitUntil: 'domcontentloaded' });
  await expect(page).toHaveTitle(seo.tst.title);
  const menu = page.getByRole('button', { name: 'Menu do site' });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole('link', { name: /início/i }).filter({ visible: true }).first().click();
  await expect(page).not.toHaveTitle(seo.tst.title);
  await expect(page.locator('meta[name="description"]')).not.toHaveAttribute('content', seo.tst.description);
  await expect(page.locator('link[rel="canonical"][href$="/simulador/tst"]')).toHaveCount(0);
});
