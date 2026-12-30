import { expect, test } from '@playwright/test';
import { mockDatabase } from './apoio/calculadora';

test('HTML estático abre a calculadora, o comparador e a simulação rápida', async ({ page }) => {
  test.skip(!process.env.SEO_BUILD_CHECK, 'Conferência separada do build');
  // A barra final faz o Vite Preview servir o index.html do diretório pré-renderizado.
  for (const slug of ['tst', 'mpu']) {
    await mockDatabase(page, slug, [], { catalogoCompleto: true });
    const response = await page.goto(`/simulador/${slug}/`);
    expect(await response!.text()).toContain('<main><h1>Simulador');
    await expect(page.getByLabel('Mês da folha')).toBeVisible();
    await page.unrouteAll({ behavior: 'wait' });
  }
  await mockDatabase(page, 'tst', [], { catalogoCompleto: true });
  const response = await page.goto('/comparar/');
  expect(await response!.text()).toContain('<main><h1>Comparar');
  await expect(page.getByRole('heading', { name: /comparar/i }).first()).toBeVisible();
  await expect(page.locator('select').first()).toBeVisible();
  const quick = await page.goto('/simulacao-rapida/');
  expect(await quick!.text()).toContain('<main><h1>Simulação rápida</h1>');
  await expect(page.getByRole('combobox', { name: 'Órgão', exact: true })).toBeEnabled();
});
