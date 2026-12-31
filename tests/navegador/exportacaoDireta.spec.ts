import { expect, test, type Page } from '@playwright/test';
import { abrirCalculadora, esperarLiquido, irPara } from './apoio/calculadora';

const pedidoPix = (page: Page) => page.getByRole('dialog', { name: 'Apoie o projeto via Pix' });
const resultado = (page: Page) => page.getByRole('region', { name: 'Resultado estimado' });

async function abrirResultado(page: Page) {
    await abrirCalculadora(page);
    await esperarLiquido(page, 9004.21);
    await irPara(page, 'Resultado');
}

for (const [formato, extensao, outroFormato, outraExtensao] of [
    ['PDF', 'pdf', 'Excel', 'xlsx'],
    ['Excel', 'xlsx', 'PDF', 'pdf'],
]) {
    test(`${formato} baixa num clique e o pedido de Pix aparece uma vez por sessão`, async ({ page }) => {
        await abrirResultado(page);
        const pix = pedidoPix(page);
        await expect(pix).toHaveCount(0);
        const [arquivo] = await Promise.all([
            page.waitForEvent('download'),
            resultado(page).getByRole('button', { name: formato, exact: true }).click(),
        ]);
        expect(arquivo.suggestedFilename()).toMatch(new RegExp(`\\.${extensao}$`));
        expect(await arquivo.failure()).toBeNull();
        await expect(pix).toContainText('Seu arquivo já foi enviado para download.');
        const capturas = process.env.ENTREGA4_CAPTURAS;
        if (capturas && formato === 'PDF') await page.screenshot({ path: `${capturas}/pix-apos-download-${test.info().project.name}.png`, animations: 'disabled' });
        await pix.getByRole('button', { name: 'Concluir' }).click();

        await page.reload();
        await esperarLiquido(page, 9004.21);
        if (!(await resultado(page).isVisible())) await irPara(page, 'Resultado');
        const [outroArquivo] = await Promise.all([
            page.waitForEvent('download'),
            resultado(page).getByRole('button', { name: outroFormato, exact: true }).click(),
        ]);
        expect(outroArquivo.suggestedFilename()).toMatch(new RegExp(`\\.${outraExtensao}$`));
        expect(await outroArquivo.failure()).toBeNull();
        await expect(pix).toHaveCount(0);
    });
}

test('resultado e downloads são contados uma vez, só com o órgão e a etapa', async ({ page }) => {
    test.skip(Boolean(process.env.E2E_BASE_URL), 'Não conta acessos no site publicado');
    await abrirCalculadora(page);
    await esperarLiquido(page, 9004.21);
    // Faz as vezes do script da Vercel, que só roda no site publicado.
    await page.evaluate(async () => {
        const { publicAnalyticsUrl } = await import(/* @vite-ignore */ `${location.origin}/src/utils/analyticsPrivacy.ts`);
        const enviados: unknown[] = [];
        Object.assign(window, {
            enviados, vai: true,
            va: (tipo: string) => { enviados.push([tipo, new URL(publicAnalyticsUrl(location.href)).pathname]); },
        });
    });
    const enviados = () => page.evaluate(() => (window as unknown as { enviados: unknown[] }).enviados);
    const baixar = (formato: string) => Promise.all([
        page.waitForEvent('download'),
        resultado(page).getByRole('button', { name: formato, exact: true }).click(),
    ]);
    await irPara(page, 'Resultado');
    await expect.poll(enviados).toEqual([['pageview', '/simulador/tst/resultado']]);
    await baixar('PDF');
    await pedidoPix(page).getByRole('button', { name: 'Concluir' }).click();
    await baixar('PDF');
    await baixar('Excel');
    await irPara(page, 'Dados básicos');
    await irPara(page, 'Resultado');
    expect(await enviados()).toEqual([
        ['pageview', '/simulador/tst/resultado'], ['pageview', '/simulador/tst/pdf'], ['pageview', '/simulador/tst/excel'],
    ]);
});

test('falha ao gerar arquivo mostra uma nova tentativa, sem perder os valores', async ({ page }) => {
    await abrirResultado(page);
    await page.evaluate(() => {
        const create = URL.createObjectURL.bind(URL);
        URL.createObjectURL = () => {
            URL.createObjectURL = create;
            throw new Error('Falha de geração simulada');
        };
    });
    await resultado(page).getByRole('button', { name: 'PDF', exact: true }).click();
    const aviso = page.getByRole('status').filter({ hasText: 'Não foi possível gerar o arquivo em PDF. Seus dados foram mantidos.' });
    await expect(aviso).toBeInViewport();
    await expect(aviso).toBeFocused();
    await expect(pedidoPix(page)).toHaveCount(0);
    await esperarLiquido(page, 9004.21);
    const [arquivo] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Tentar baixar PDF de novo' }).click(),
    ]);
    expect(await arquivo.failure()).toBeNull();
    expect(arquivo.suggestedFilename()).toMatch(/\.pdf$/);
    await expect(pedidoPix(page)).toBeVisible();
    await expect(page.getByText('Não foi possível gerar o arquivo em PDF. Seus dados foram mantidos.')).toHaveCount(0);
});

test('entrada inválida ainda impede o download e leva ao campo', async ({ page }) => {
    await abrirCalculadora(page);
    await irPara(page, 'Vantagens pessoais');
    const campo = page.getByRole('group', { name: 'Lançamento de VPNI 1' }).getByRole('textbox', { name: 'Valor (R$)' });
    await campo.fill('abc');
    const barraCelular = page.locator('[data-calculator-results-bar]').filter({ visible: true }).first();
    const abrirAcoes = barraCelular.getByRole('button', { name: 'Ações', exact: true });
    if (await abrirAcoes.isVisible()) await abrirAcoes.click();
    const pdf = page.getByRole('button', { name: /^(PDF|PDF \/ Contracheque)$/ }).filter({ visible: true }).first();
    if (!(await pdf.isVisible())) await page.locator('summary').filter({ hasText: /^Exportar$/ }).filter({ visible: true }).click();
    let baixou = false;
    page.on('download', () => { baixou = true; });
    await pdf.click();
    await expect(campo).toBeFocused();
    await expect(pedidoPix(page)).toHaveCount(0);
    expect(baixou).toBe(false);
});
