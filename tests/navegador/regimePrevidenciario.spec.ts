import { expect, test, type Locator, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { NET_BASELINE } from '../fixtures/tstNetBaseline';
import { abrirCalculadora, abrirComHolerites, esperarLiquido, irPara, semRolagemLateral } from './apoio/calculadora';

const { cargo, padrao, liquido } = NET_BASELINE[3];
const reais = (valor: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);

/** O aviso que está à vista: barra inferior no celular, resumo ao lado no computador. */
const aviso = (page: Page) => page.locator('[data-calculator-results-bar], aside').locator('[data-regime-previdenciario]').filter({ visible: true }).first();
/** No celular a barra usa o texto curto. */
const textoDoRegime = (regime: 'antigo' | 'rpc', situacao: string, noCelular = test.info().project.name.startsWith('celular')) =>
    `${noCelular ? { antigo: 'Sem teto do INSS', rpc: 'Com teto do INSS' }[regime] : { antigo: 'sem limite do teto do INSS', rpc: 'limitado ao teto do INSS' }[regime]} (${situacao})${regime === 'rpc' && !noCelular ? '. Funpresp não incluída.' : ''}`;
const pergunta = (page: Page) => page.getByRole('group', { name: /Como é a sua contribuição para a previdência/ });
const doisLiquidos = (area: Page | Locator) => area.getByLabel('Líquido do contracheque nos dois regimes').filter({ visible: true }).first();

async function escolherAnalista(page: Page) {
    await irPara(page, 'Dados básicos');
    await page.getByLabel('Cargo', { exact: true }).selectOption(cargo);
    await page.getByLabel('Classe/Padrão').selectOption(padrao);
    await esperarLiquido(page, liquido.antigo);
}

test('o líquido avisa que o regime não foi confirmado, e "Confirmar" leva à pergunta', async ({ page }) => {
    await abrirCalculadora(page);
    await expect(aviso(page)).toContainText(textoDoRegime('antigo', 'não confirmado'));
    await semRolagemLateral(page);
    await aviso(page).getByRole('button', { name: 'Confirmar regime previdenciário' }).click();
    await expect(page.getByRole('heading', { name: 'Previdência e abono', level: 2, exact: true })).toBeVisible();
    await expect(pergunta(page)).toBeInViewport();
    for (const opcao of await pergunta(page).getByRole('radio').all()) await expect(opcao).not.toBeChecked();

    await pergunta(page).getByRole('radio', { name: 'Sem limite do teto do INSS' }).check();
    await expect(aviso(page)).toContainText(textoDoRegime('antigo', 'confirmado'));
    await expect(aviso(page).getByRole('button')).toHaveCount(0);
});

test('o card único de regime fica em Previdência e abono e atualiza o líquido', async ({ page }) => {
    await abrirCalculadora(page);
    await escolherAnalista(page);
    await expect(pergunta(page)).toBeHidden();

    await irPara(page, 'Previdência e abono');
    await pergunta(page).getByRole('radio', { name: 'Limitada ao teto do INSS' }).check();
    await esperarLiquido(page, liquido.rpc);
    await expect(aviso(page)).toContainText(textoDoRegime('rpc', 'confirmado'));

    await pergunta(page).getByRole('radio', { name: 'Não sei' }).check();
    await esperarLiquido(page, liquido.rpc);
    await expect(aviso(page)).toContainText('(não confirmado)');
    await pergunta(page).getByRole('radio', { name: 'Sem limite do teto do INSS' }).check();
    await esperarLiquido(page, liquido.antigo);
    await expect(aviso(page)).toContainText(textoDoRegime('antigo', 'confirmado'));
    await expect(pergunta(page).getByRole('radio', { name: 'Sem limite do teto do INSS' })).toBeChecked();
});

test('"Não sei" orienta e mostra os dois líquidos, na pergunta e no resultado', async ({ page }) => {
    await abrirCalculadora(page);
    await escolherAnalista(page);
    await irPara(page, 'Previdência e abono');
    await pergunta(page).getByRole('radio', { name: 'Não sei' }).check();
    for (const orientacao of ['Ingresso:', 'Vínculo anterior:', 'Migração:']) await expect(page.getByText(orientacao).filter({ visible: true })).toBeVisible();
    await expect(doisLiquidos(page)).toContainText(reais(liquido.antigo));
    await expect(doisLiquidos(page)).toContainText(reais(liquido.rpc));
    await esperarLiquido(page, liquido.antigo);

    await irPara(page, 'Resultado');
    const resultado = page.getByRole('region', { name: 'Resultado estimado' });
    await expect(resultado).toContainText('sem limite do teto do INSS (não confirmado)');
    await expect(doisLiquidos(resultado)).toContainText(reais(liquido.rpc));
    await expect(doisLiquidos(resultado)).toContainText('Funpresp não incluída');
    await semRolagemLateral(page);
});

test('quem é só comissionado vê o INSS, sem pergunta sobre o teto', async ({ page }) => {
    await abrirCalculadora(page);
    await irPara(page, 'Previdência e abono');
    await expect(pergunta(page)).toBeVisible();
    await irPara(page, 'Dados básicos');
    await page.getByLabel('Vínculo funcional').selectOption('exclusive_cj');
    await irPara(page, 'Previdência e abono');
    await expect(pergunta(page)).toBeHidden();
});

const salvo = JSON.parse(readFileSync(new URL('../fixtures/holerite-sem-confirmacao.json', import.meta.url), 'utf8'));

test('contracheque salvo antes da pergunta abre com os mesmos valores e o regime não confirmado', async ({ page }) => {
    test.skip(Boolean(process.env.E2E_BASE_URL), 'usa um contracheque fictício, que não existe no site publicado');
    expect(salvo.calculator_state).not.toHaveProperty('regimePrevConfirmacao');

    await abrirComHolerites(page, '/minha-area/contracheques', [salvo]);
    const linha = page.locator('tr, li').filter({ hasText: salvo.title }).filter({ visible: true });
    await expect(linha).toContainText(reais(salvo.liquido));
    await expect(linha).toContainText('Com teto do INSS (não confirmado)');

    await page.goto(`/minha-area/contracheques/${salvo.id}`);
    await expect(page.locator('[data-regime-previdenciario]')).toContainText('limitado ao teto do INSS (não confirmado). Funpresp não incluída.');

    await page.goto(`/simulador/tst?editPayslipId=${salvo.id}`);
    await esperarLiquido(page, salvo.liquido);
    await expect(aviso(page)).toContainText(textoDoRegime('rpc', 'não confirmado'));
    await irPara(page, 'Previdência e abono');
    for (const opcao of await pergunta(page).getByRole('radio').all()) await expect(opcao).not.toBeChecked();
    await irPara(page, 'Resultado');
    for (const { value } of salvo.result_rows) await expect(page.locator('#detalhamento')).toContainText(reais(value));
});
