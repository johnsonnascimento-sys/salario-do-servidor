import { expect, test, type Page } from '@playwright/test';
import { botoesCobertos, mockDatabase, semRolagemLateral } from './apoio/calculadora';

async function openComparison(page: Page) {
  if (!process.env.E2E_BASE_URL) await mockDatabase(page, 'pju-geral', [], { catalogoCompleto: true });
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00-03:00'));
  await page.goto('/comparar');
  const first = page.getByRole('group', { name: 'Opção 1' });
  const second = page.getByRole('group', { name: 'Opção 2' });
  for (const [option, cargo, padrao] of [[first, 'tecnico', 'A1'], [second, 'analista', 'C13']] as const) {
    await option.getByLabel('Órgão').selectOption('pju-geral');
    await option.getByLabel('Cargo', { exact: true }).selectOption(cargo);
    await option.getByLabel('Classe/Padrão').selectOption(padrao);
  }
  return page.getByRole('region', { name: 'Diferença mensal no líquido' });
}

const bar = (page: Page) => page.getByRole('button', { name: 'Ver resultado' });
/** Valores da linha de base do TST em dezembro de 2026. */
const DIFFERENCE = /R\$\s8\.730,70 a mais/;

test('a barra leva ao quadro da diferença mensal e some quando ele aparece', async ({ page }) => {
  const summary = await openComparison(page);
  await expect(summary).toContainText(DIFFERENCE);
  await expect(summary).toContainText('Regime: sem limite do teto do INSS.');
  await expect(bar(page)).toBeInViewport();
  await expect(bar(page).locator('..')).toContainText(DIFFERENCE);

  await bar(page).click();
  await expect(summary).toBeFocused();
  await expect(summary.getByRole('heading')).toBeInViewport();
  await expect(bar(page)).toBeHidden();
  await semRolagemLateral(page);
});

test('os nomes das opções continuam à vista no fim da tabela', async ({ page }, info) => {
  await openComparison(page);
  await page.getByRole('rowheader', { name: 'Líquido estimado' }).evaluate(row => row.scrollIntoView({ block: 'center' }));
  const header = page.getByRole('table', { name: /Comparação de remuneração/ }).getByRole('columnheader', { name: /Opção 2/ });
  await expect(header).toBeInViewport();
  await expect(header).toContainText(info.project.name.startsWith('celular') ? 'C13' : 'Classe C, padrão 13');
  const site = await page.locator('header').boundingBox();
  const names = await header.boundingBox();
  expect(Math.abs(names!.y - (site!.y + site!.height))).toBeLessThanOrEqual(2);
});

test('três opções em tela estreita, sem cobrir botões nem o rodapé', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const summary = await openComparison(page);
  await page.getByRole('button', { name: 'Adicionar opção' }).click();
  await expect(summary).toContainText('Opção 3');
  await expect(bar(page).locator('..')).toContainText('Diferença mensal');
  await semRolagemLateral(page);
  expect(await botoesCobertos(page)).toEqual([]);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(bar(page)).not.toBeInViewport();
});
