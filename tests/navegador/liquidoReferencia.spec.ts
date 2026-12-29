import { expect, test } from '@playwright/test';
import { NET_BASELINE } from '../fixtures/tstNetBaseline';
import { abrirCalculadora, esperarLiquido, irPara } from './apoio/calculadora';

for (const { nome, cargo, padrao, liquido } of NET_BASELINE) {
    test(`${nome}: a tela mostra o líquido de referência nos dois regimes`, async ({ page }) => {
        await abrirCalculadora(page);
        await irPara(page, 'Dados básicos');
        await page.getByLabel('Cargo', { exact: true }).selectOption(cargo);
        await page.getByLabel('Classe/Padrão').selectOption(padrao);
        await esperarLiquido(page, liquido.antigo);

        await irPara(page, 'Previdência e abono');
        await page.getByRole('combobox', { name: 'Base de cálculo da contribuição' }).selectOption('rpc');
        await esperarLiquido(page, liquido.rpc);
    });
}

test('a página cabe na largura da tela, sem rolagem lateral', async ({ page }) => {
    await abrirCalculadora(page);
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(sobra).toBeLessThanOrEqual(0);
});

test('o navegador do teste está em português e lê a vírgula como decimal', async ({ page }) => {
    await page.setContent('<input type="number" step="any">');
    await page.locator('input').pressSequentially('1,5');
    expect(await page.evaluate(() => navigator.language)).toBe('pt-BR');
    expect(await page.locator('input').inputValue()).toBe('1.5');
});
