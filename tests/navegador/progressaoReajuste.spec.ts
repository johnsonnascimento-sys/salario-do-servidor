import { expect, test, type Page } from '@playwright/test';
import { mockDatabase } from './apoio/calculadora';

async function openCareer(page: Page) {
  if (!process.env.E2E_BASE_URL) await mockDatabase(page, 'tst', [], { catalogoCompleto: true });
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00-03:00'));
  await page.goto('/comparar');
  await page.getByLabel('Modo do comparador').selectOption('carreira');
  return page.getByRole('region', { name: 'Progressão/Promoção' });
}

test('Progressão/Promoção do PJU mostra evolução ano a ano até o topo da carreira', async ({ page }) => {
  const panel = await openCareer(page);
  await panel.getByLabel('Órgão da carreira').selectOption('tst');
  await panel.getByLabel('Cargo efetivo').selectOption('tecnico');
  await panel.getByLabel('Classe e padrão atual').selectOption('A5');
  await panel.getByLabel('Mês de progressão/promoção').selectOption('7');
  await expect(panel.getByText('Líquido atual', { exact: true })).toBeVisible();
  await expect(panel.getByText('Líquido no topo', { exact: true })).toBeVisible();
  await expect(panel.getByRole('status')).toContainText(/Ganho mensal acumulado\s*R\$.*a mais/);
  await expect(panel.getByRole('cell', { name: 'Promoção', exact: true })).toBeVisible();
  await expect(panel.getByRole('cell', { name: /^Promoção \+ Reajuste/ })).toBeVisible();
  await expect(panel.getByRole('cell', { name: /Reajuste/ }).first()).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.reload();
  await expect(panel.getByLabel('Classe e padrão atual')).toHaveValue('A5');
  await expect(panel.getByText('Líquido no topo', { exact: true })).toBeVisible();

  await page.getByLabel('Modo do comparador').selectOption('cargos');
  await expect(page.getByRole('heading', { name: 'Comparar cargos' })).toBeVisible();
});

test('MPU aceita função e gratificação de atividade em Progressão/Promoção', async ({ page }) => {
  const panel = await openCareer(page);
  await panel.getByLabel('Órgão da carreira').selectOption('mpu');
  await panel.getByLabel('Cargo efetivo').selectOption('tecnico');
  await panel.getByLabel('Classe e padrão atual').selectOption('B4');
  await panel.getByLabel('Gratificação de atividade').selectOption('gas');
  await expect(panel.getByText('Líquido atual', { exact: true })).toBeVisible();
  await expect(panel.getByText('Líquido no topo', { exact: true })).toBeVisible();
});
