import { expect, test, type Page } from '@playwright/test';
import { mockDatabase } from './apoio/calculadora';

async function openCareer(page: Page) {
  if (!process.env.E2E_BASE_URL) await mockDatabase(page, 'pju-geral', [], { catalogoCompleto: true });
  await page.clock.setFixedTime(new Date('2026-12-29T12:00:00-03:00'));
  await page.goto('/comparar');
  await page.getByLabel('Modo do comparador').selectOption('carreira');
  return page.getByRole('region', { name: 'Simular progressão ou reajuste' });
}

test('progressão do PJU atravessa a classe com a mesma referência', async ({ page }) => {
  const panel = await openCareer(page);
  await panel.getByLabel('Órgão da carreira').selectOption('pju-geral');
  await panel.getByLabel('Cargo efetivo').selectOption('tecnico');
  await panel.getByLabel('Classe e padrão de origem').selectOption('A5');
  await panel.getByLabel('Classe e padrão de destino').selectOption('B6');
  await expect(panel.getByText('Líquido antes', { exact: true })).toBeVisible();
  await expect(panel.getByText('Líquido depois', { exact: true })).toBeVisible();
  await expect(panel.getByRole('status')).toContainText(/Diferença mensal\s*R\$.*a mais/);
  await expect(panel.getByRole('status')).toContainText('Mês de referência dos dois cálculos 12/2026');
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);

  await page.reload();
  await expect(panel.getByLabel('Classe e padrão de origem')).toHaveValue('A5');
  await expect(panel.getByLabel('Classe e padrão de destino')).toHaveValue('B6');
  await expect(panel.getByText('Diferença mensal', { exact: true })).toBeVisible();

  await panel.getByLabel('Classe e padrão de origem').selectOption('C13');
  await expect(panel.getByLabel('Classe e padrão de destino')).toBeDisabled();
  await expect(panel.getByRole('status')).toContainText('Este já é o último padrão');
  await expect(panel.getByText('Líquido antes', { exact: true })).toHaveCount(0);
  await page.getByLabel('Modo do comparador').selectOption('cargos');
  await expect(page.getByRole('heading', { name: 'Comparar cargos' })).toBeVisible();
  await expect(page.getByLabel('Vigência da tabela salarial')).toBeVisible();
});

test('parcela futura do PJU usa exclusivamente o mês de referência escolhido', async ({ page }) => {
  const panel = await openCareer(page);
  await panel.getByLabel('O que simular').selectOption('reajuste');
  await panel.getByLabel('Órgão da carreira').selectOption('pju-geral');
  await panel.getByLabel('Cargo efetivo').selectOption('analista');
  await panel.getByRole('combobox', { name: 'Classe e padrão', exact: true }).selectOption('A1');
  await panel.getByLabel('Regime previdenciário da carreira').selectOption('rpc');
  await panel.getByLabel('Parcela de reajuste').selectOption('2028-07-01');
  await expect(panel.getByRole('status')).toContainText('Tabela de 01/07/2027');
  await expect(panel.getByRole('status')).toContainText('Tabela de 01/07/2028');
  await expect(panel.getByRole('status')).toContainText('Mês de referência dos dois cálculos 12/2026');
  await expect(panel.getByRole('status')).toContainText('Regime: limitado ao teto do INSS');
  await panel.getByLabel('Mês de referência dos dois cálculos').fill('2024-12');
  await expect(panel.getByRole('status')).toContainText('Não há tabela disponível para este mês');
  await expect(panel.getByText('Diferença mensal', { exact: true })).toHaveCount(0);
});

test('MPU usa os padrões próprios da carreira e o reajuste cadastrado', async ({ page }) => {
  const panel = await openCareer(page);
  await panel.getByLabel('O que simular').selectOption('reajuste');
  await panel.getByLabel('Órgão da carreira').selectOption('mpu');
  await panel.getByLabel('Cargo efetivo').selectOption('tecnico');
  const standard = panel.getByRole('combobox', { name: 'Classe e padrão', exact: true });
  await expect(standard.locator('option[value="A5"]')).toHaveCount(0);
  await standard.selectOption('B4');
  await panel.getByLabel('Parcela de reajuste').selectOption('2026-07-01');
  await expect(panel.getByRole('status')).toContainText('Tabela de 01/02/2025');
  await expect(panel.getByRole('status')).toContainText('Tabela de 01/07/2026');
  await expect(panel.getByRole('status')).toContainText(/Diferença mensal\s*R\$.*a mais/);
});
