import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { abrirCalculadora, abrirComHolerites, botoesCobertos, irPara, semRolagemLateral } from './apoio/calculadora';

const salvo = JSON.parse(readFileSync(new URL('../fixtures/holerite-sem-confirmacao.json', import.meta.url), 'utf8'));

/** Larguras do plano, tela deitada e altura que sobra com o teclado aberto. */
const TELAS = [
    { nome: '320', width: 320, height: 640 },
    { nome: '360', width: 360, height: 740 },
    { nome: '390', width: 390, height: 844 },
    { nome: '412', width: 412, height: 915 },
    { nome: '768', width: 768, height: 1024 },
    { nome: 'deitada', width: 740, height: 360 },
    { nome: 'teclado aberto', width: 360, height: 400 },
];

test.beforeEach(() => { test.skip(test.info().project.name !== 'celular', 'só no celular'); });

const alturaDaLinha = (page: Page, seletor: string) => page.locator(seletor).filter({ visible: true }).first().evaluate(item => item.getBoundingClientRect());

for (const { nome, ...tela } of TELAS) {
    test(`calculadora, tela ${nome}: nenhum botão coberto nem rolagem lateral`, async ({ page }) => {
        await page.setViewportSize(tela);
        await abrirCalculadora(page);
        for (const etapa of ['Competência', 'Dados básicos', 'Previdência e abono', 'Resultado']) {
            if (etapa !== 'Competência') await irPara(page, etapa);
            await semRolagemLateral(page);
            expect(await botoesCobertos(page), etapa).toEqual([]);
        }
        await irPara(page, 'Dados básicos');
        await page.getByRole('button', { name: 'Ações', exact: true }).click();
        expect(await botoesCobertos(page), 'ações abertas').toEqual([]);

        const texto = await alturaDaLinha(page, '[data-calculator-results-bar] [data-regime-previdenciario] p');
        const confirmar = await page.getByRole('button', { name: 'Confirmar regime previdenciário' }).filter({ visible: true }).first().boundingBox();
        // Em 320 pixels o texto pode ocupar duas linhas, sempre com "Confirmar" ao lado.
        expect(texto.height).toBeLessThan(tela.width < 360 ? 44 : 24);
        expect(confirmar!.y).toBeLessThan(texto.bottom);
        expect(confirmar!.y + confirmar!.height).toBeGreaterThan(texto.top);
    });

    test(`busca da página inicial, tela ${nome}: as sugestões não cobrem "Simular"`, async ({ page }) => {
        await page.setViewportSize(tela);
        await abrirCalculadora(page);
        await page.goto('/');
        await page.getByRole('combobox', { name: 'Onde você trabalha?' }).fill('t');
        await expect(page.getByRole('option').first()).toBeVisible();
        expect(await botoesCobertos(page, 'form[role="search"]')).toEqual([]);
        await semRolagemLateral(page);
    });

    test(`Meus Contracheques, tela ${nome}: cartões com todos os botões à vista`, async ({ page }) => {
        test.skip(Boolean(process.env.E2E_BASE_URL), 'usa um contracheque fictício');
        await page.setViewportSize(tela);
        await abrirComHolerites(page, '/minha-area/contracheques', [salvo, { ...salvo, id: '14000000-0000-4000-8000-0000000000aa', title: 'Segundo contracheque' }]);
        const cartao = page.getByRole('listitem').filter({ hasText: salvo.title }).filter({ visible: true });
        await expect(cartao).toContainText('Com teto do INSS (não confirmado)');
        await expect(page.getByRole('table')).toBeHidden();
        for (const acao of ['Detalhes', 'PDF', 'Excel', 'Duplicar', 'Editar', 'Excluir']) {
            const botao = cartao.getByText(acao, { exact: true });
            await botao.scrollIntoViewIfNeeded();
            await expect(botao).toBeInViewport({ ratio: 1 });
        }
        expect(await botoesCobertos(page)).toEqual([]);
        await semRolagemLateral(page);
        await page.getByLabel('Ordenar por', { exact: true }).selectOption('Maior líquido');
        await expect(page.getByLabel('Ordenar por', { exact: true })).toHaveValue('liquido:desc');
        await expect(cartao).toBeVisible();
    });
}

test('com um cartão removido, o aviso "Desfazer" não cobre o fim da etapa', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await abrirCalculadora(page);
    await irPara(page, 'Dados básicos');
    // O aviso é igual em todas as etapas; aqui basta o espaço que ele reserva.
    await page.locator('.calculator-shell').evaluate(casca => {
        const aviso = document.createElement('div');
        aviso.dataset.removedCard = '';
        aviso.style.cssText = 'position:fixed;left:16px;right:16px;height:60px;z-index:40;bottom:calc(var(--calculator-bar-height) + 1rem)';
        casca.append(aviso);
    });
    expect(await botoesCobertos(page, '[data-calculator-step-actions]')).toEqual([]);
});

test('o botão da calculadora de campo some quando o campo sai da tela', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 500 });
    await abrirCalculadora(page);
    await irPara(page, 'Vantagens pessoais');
    const campo = page.getByRole('group', { name: 'Lançamento de VPNI 1' }).getByRole('textbox', { name: 'Valor (R$)' });
    await campo.focus();
    const flutuante = page.getByRole('button', { name: 'Mostrar calculadora' });
    await expect(flutuante).toBeVisible();
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await campo.evaluate(item => window.scrollBy({ top: item.getBoundingClientRect().bottom + 40, behavior: 'instant' }));
    await expect(campo).not.toBeInViewport();
    await expect(flutuante).toHaveCount(0);
});

test('o botão da calculadora de campo some quando a barra de resultados cobre o campo', async ({ page }) => {
    await abrirCalculadora(page);
    await irPara(page, 'Vantagens pessoais');
    const campo = page.getByRole('group', { name: 'Lançamento de VPNI 1' }).getByRole('textbox', { name: 'Valor (R$)' });
    const flutuante = page.getByRole('button', { name: 'Mostrar calculadora' });
    await campo.focus();
    await campo.evaluate(item => item.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(flutuante).toBeVisible();
    await campo.evaluate(item => {
        const barra = document.querySelector('[data-calculator-results-bar]')!.getBoundingClientRect();
        window.scrollBy({ top: item.getBoundingClientRect().top - barra.top - 10, behavior: 'instant' });
    });
    await expect(campo).toBeInViewport();
    await expect(flutuante).toHaveCount(0);
});

test('etapas pelo teclado: abre, prende o foco, fecha com Escape e devolve o foco', async ({ page }) => {
    await abrirCalculadora(page);
    const etapas = page.getByRole('button', { name: 'Etapas', exact: true });
    await etapas.focus();
    await page.keyboard.press('Enter');
    const lista = page.getByRole('dialog', { name: 'Etapas da simulação' });
    await expect(lista).toBeVisible();
    await expect(lista.getByRole('button', { name: 'Fechar menu de etapas' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    expect(await lista.evaluate(item => item.contains(document.activeElement))).toBe(true);
    await page.keyboard.press('Escape');
    await expect(lista).toHaveCount(0);
    await expect(etapas).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(page.getByRole('button', { name: 'Avançar' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Dados básicos', level: 2, exact: true })).toBeFocused();
});
