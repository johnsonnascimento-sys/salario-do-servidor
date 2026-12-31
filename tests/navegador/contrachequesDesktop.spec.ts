import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { abrirComHolerites } from './apoio/calculadora';

const salvo = JSON.parse(readFileSync(new URL('../fixtures/holerite-sem-confirmacao.json', import.meta.url), 'utf8'));

test.beforeEach(() => {
    test.skip(test.info().project.name !== 'computador', 'só no computador');
});

for (const largura of [1024, 1280]) {
    test(`Meus Contracheques no desktop (${largura}×720): todos os botões visíveis sem corte e redirecionamento legado`, async ({ page }) => {
        test.skip(Boolean(process.env.E2E_BASE_URL), 'usa um contracheque fictício');
        await page.setViewportSize({ width: largura, height: 720 });
        const longo = {
            ...salvo,
            id: '14000000-0000-4000-8000-0000000000bb',
            title: 'Contracheque FEVEREIRO/2027 - Simulação completa com título extenso',
            agency_name: 'Justiça Militar da União',
            notes: 'HE 100%: 13/12/2026 HE recesso 28 HE recesso 29 substituição de função prolongada',
            month_ref: 'FEVEREIRO',
            year_ref: 2027,
            liquido: 24467.59,
            calculator_state: { ...salvo.calculator_state, regimePrev: 'antigo' },
        };
        await abrirComHolerites(page, '/minha-area/holerites', [longo]);
        await expect(page).toHaveURL(/\/minha-area\/contracheques$/);
        const tabela = page.getByRole('table');
        await expect(tabela).toBeVisible();
        const linha = tabela.getByRole('row').filter({ hasText: longo.title });
        await expect(linha).toContainText('Sem teto do INSS (não confirmado)');
        const cartao = await tabela.locator('xpath=ancestor::div[contains(@class,"overflow-hidden")][1]').boundingBox();
        expect(cartao).not.toBeNull();
        for (const acao of ['Detalhes', 'PDF', 'Excel', 'Duplicar', 'Editar', 'Excluir']) {
            const botao = linha.getByRole('button', { name: new RegExp(acao, 'i') });
            await expect(botao).toBeVisible();
            await expect(botao).toBeInViewport({ ratio: 1 });
            const caixa = await botao.boundingBox();
            expect(caixa).not.toBeNull();
            expect(caixa!.x + caixa!.width).toBeLessThanOrEqual(cartao!.x + cartao!.width + 1);
        }
    });
}
