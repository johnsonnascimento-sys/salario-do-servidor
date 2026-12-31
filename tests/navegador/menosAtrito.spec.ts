import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { abrirCalculadora, abrirComHolerites, botoesCobertos, esperarLiquido, irPara, mockDatabase, semRolagemLateral } from './apoio/calculadora';

const capturas = process.env.ENTREGA4_CAPTURAS;
const capturar = async (page: Page, tela: string) => {
    if (capturas) await page.screenshot({ path: `${capturas}/${tela}-${test.info().project.name}.png`, animations: 'disabled' });
};
const dezembro = new Date('2026-12-29T12:00:00-03:00');
const buscaHome = (page: Page) => page.getByRole('combobox', { name: 'Onde você trabalha?' });

async function buscarNaCalculadora(page: Page, texto: string) {
    const abrirBusca = page.getByRole('button', { name: 'Buscar na calculadora', exact: true });
    if (await abrirBusca.isVisible()) await abrirBusca.click();
    const busca = page.getByRole('combobox', { name: 'Buscar na calculadora' }).filter({ visible: true });
    await busca.fill(texto);
    await expect(page.getByRole('option').first()).toBeVisible();
    await busca.press('Enter');
}

for (const [query, target, result] of [
    ['São Paulo', 'tse', 'Justiça Eleitoral'],
    ['2ª CJM', 'jmu', '2ª Circunscrição Judiciária Militar (CJM): São Paulo'],
    ['Juiz de Fora', 'jmu', '4ª Circunscrição Judiciária Militar (CJM)'],
    ['TRT15 Campinas', 'tst', 'Justiça do Trabalho'],
    ['agente de segurança', 'tst', 'Agente de Polícia Judicial'],
]) {
    test(`Home encontra ${query}`, async ({ page }) => {
        if (!process.env.E2E_BASE_URL) await mockDatabase(page, target, [], { catalogoCompleto: true });
        await page.clock.setFixedTime(dezembro);
        await page.goto('/');
        await buscaHome(page).fill(query);
        const list = page.getByRole('listbox', { name: 'Opções encontradas' });
        await expect(list).toContainText(result);
        if (query === 'São Paulo') {
            for (const regiao of ['2ª Circunscrição Judiciária Militar (CJM)', 'TRF-3', 'TRT-2 e TRT-15', 'TRE-SP', 'Ministério Público da União']) {
                await expect(list).toContainText(regiao);
            }
        }
        if (query === 'agente de segurança') {
            await expect(list).toContainText('Agente de Polícia Institucional');
            await expect(list).toContainText('Ministério Público da União');
        }
        await semRolagemLateral(page);
        expect(await botoesCobertos(page, 'form[role="search"]')).toEqual([]);
        if (query === 'São Paulo') await capturar(page, 'busca');
        await list.getByRole('option').filter({ hasText: query === 'agente de segurança' ? 'Justiça do Trabalho' : result }).click();
        await expect(page).toHaveURL(new RegExp(`/simulacao-rapida\\?orgao=${target}(?:&|$)`));
        await expect(page.getByRole('combobox', { name: 'Órgão', exact: true })).toHaveValue(target);
        if (query === 'agente de segurança') {
            await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('tecnico');
            await expect(page.getByText(/Recebe Gratificação de Atividade de Segurança \(GAS\)/)).toBeVisible();
            await expect(page.getByLabel('Gratificação de atividade', { exact: true })).toHaveValue('0');
        }
    });
}

for (const [query, notice] of [
    ['juiz', 'O site simula salários de servidores'],
    ['procurador', 'O site simula salários de servidores'],
    ['promotor', 'O site simula salários de servidores'],
    ['magistrado', 'O site simula salários de servidores'],
    ['Sorocaba', 'Se buscou uma cidade, tente o estado.'],
    ['Polícia Federal', 'A Polícia Federal está fora da cobertura'],
]) {
    test(`Home explica a cobertura para ${query}`, async ({ page }) => {
        if (!process.env.E2E_BASE_URL) await mockDatabase(page, 'tst', [], { catalogoCompleto: true });
        await page.goto('/');
        await buscaHome(page).fill(query);
        await expect(page.getByRole('search').getByRole('status')).toContainText(notice);
        await expect(page.getByRole('listbox')).toHaveCount(0);
    });
}

for (const [slug, target] of [['trt2', 'tst'], ['cnj', 'pju-geral']]) {
    test(`/simulador/${slug} abre /simulador/${target} com a etapa do link`, async ({ page }) => {
        if (!process.env.E2E_BASE_URL) await mockDatabase(page, target, [], { catalogoCompleto: true });
        await page.clock.setFixedTime(dezembro);
        await page.goto(`/simulador/${slug}?cargo=Analista%20Judici%C3%A1rio#resultado`);
        await expect(page).toHaveURL(new RegExp(`/simulador/${target}\\?cargo=.*#resultado$`));
        await expect(page.getByRole('heading', { name: 'Resultado', level: 2, exact: true })).toBeVisible();
        await irPara(page, 'Dados básicos');
        await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue('analista');
    });
}

for (const [query, stage, target] of [
    ['décimo terceiro', 'Créditos Eventuais', 'Adicionar 13º salário'],
    ['plano de saúde', 'Descontos', 'Adicionar PLAS/JMU'],
    ['consignado', 'Descontos', '#add-payroll-discount'],
    ['sindicato', 'Descontos', '#add-payroll-discount'],
    ['quintos', 'Vantagens pessoais', '#vantagem-vpni'],
    ['pós-graduação', 'Adicional de Qualificação (AQ)', ''],
    ['INSS', 'Previdência e abono', '#regime-previdenciario'],
]) {
    test(`a busca da calculadora encontra ${query}`, async ({ page }) => {
        if (query === 'plano de saúde' && !process.env.E2E_BASE_URL) {
            await mockDatabase(page, 'jmu', [], { regrasDoOrgao: { health_plan_rules: { enabled: true, versions: [] } } });
            await page.clock.setFixedTime(dezembro);
            await page.goto('/simulador/jmu');
            await expect(page.getByLabel('Mês da folha')).toBeVisible();
        } else {
            await abrirCalculadora(page, query === 'plano de saúde' ? 'jmu' : 'tst');
        }
        await buscarNaCalculadora(page, query);
        if (target.startsWith('#')) {
            await expect.poll(() => page.locator(target).evaluate(element => element.contains(document.activeElement))).toBe(true);
        } else if (target) {
            await expect(page.getByRole('dialog').getByRole('button', { name: target, exact: true })).toBeFocused();
        } else {
            await expect(page.getByRole('heading', { name: stage, level: 2, exact: true })).toBeFocused();
        }
        await semRolagemLateral(page);
    });
}

test('férias entram ao adicionar e usam o abatimento existente se o adicional já foi pago', async ({ page }) => {
    await abrirCalculadora(page);
    await esperarLiquido(page, 9004.21);
    await buscarNaCalculadora(page, 'férias');
    await page.getByRole('dialog').getByRole('button', { name: 'Adicionar Férias', exact: true }).click();
    await expect(page.getByRole('checkbox', { name: 'Receber adicional no mês' })).toBeChecked();
    await esperarLiquido(page, 12263.11);
    await page.getByRole('checkbox', { name: 'Já recebi o adicional de férias antes' }).check();
    await esperarLiquido(page, 9004.21);
    const explicacao = page.getByText('O líquido do adicional está zerado porque já foi pago e abatido por inteiro nesta folha.');
    await expect(explicacao).toBeVisible();
    await explicacao.scrollIntoViewIfNeeded();
    await capturar(page, 'ferias');
    await semRolagemLateral(page);
});

test('13º separa adiantamento abatido da parcela que entra neste mês', async ({ page }) => {
    await abrirCalculadora(page);
    await buscarNaCalculadora(page, 'décimo terceiro');
    await page.getByRole('dialog').getByRole('button', { name: 'Adicionar 13º salário', exact: true }).click();
    await expect(page.getByText('O 13º está zerado porque nenhuma parcela foi marcada para este mês.')).toBeVisible();
    await page.getByRole('checkbox', { name: 'Receber 1ª parcela neste mês' }).check();
    await esperarLiquido(page, 13892.56);
    await page.getByRole('checkbox', { name: 'Receber 2ª parcela neste mês' }).check();
    await esperarLiquido(page, 11259.56);
    const resumo = page.getByLabel('Totais do 13º por parcela');
    await expect(resumo).toContainText('Já recebido e abatido nesta folha');
    await expect(resumo).toContainText('4.888,35');
    await expect(resumo).toContainText('2ª parcela a receber neste mês');
    await expect(resumo).not.toContainText('1ª parcela a receber neste mês');
    await resumo.scrollIntoViewIfNeeded();
    await capturar(page, 'decimo-terceiro');
    await semRolagemLateral(page);
});

test('GAE e GAS ficam de fora até a pessoa escolher a gratificação', async ({ page }) => {
    await abrirCalculadora(page);
    await page.goto('/simulador/tst?cargo=Oficial%20de%20Justi%C3%A7a');
    await expect(page.getByLabel('Mês da folha')).toBeVisible();
    await irPara(page, 'Dados básicos');
    await expect(page.getByText(/Recebe Gratificação de Atividade Externa \(GAE\)/)).toBeVisible();
    await page.getByRole('button', { name: 'Conferir gratificação' }).click();
    const gae = page.getByRole('radio', { name: /Gratificação de Atividade Externa \(GAE\).*oficial de justiça/i });
    const gas = page.getByRole('radio', { name: /Gratificação de Atividade de Segurança \(GAS\).*atua na segurança/i });
    await expect(gae).not.toBeChecked();
    await expect(gas).not.toBeChecked();
    await esperarLiquido(page, 12865.08);
    await gae.check();
    await expect(page.getByRole('radio', { name: /Gratificação de Atividade Externa \(GAE\)/ })).toBeChecked();
    await expect(page.getByText('Líquido do contracheque', { exact: true }).filter({ visible: true }).first()
        .locator('xpath=following-sibling::*[1]')).not.toContainText('12.865,08');
});

test('etapa opcional e licença de Bagé no padrão dos demais cards, com acesso pela busca', async ({ page }) => {
    await abrirCalculadora(page, 'jmu');
    await irPara(page, 'Gratificações e licenças específicas');
    await expect(page.getByText(/Etapa 6 de 12 · Opcional/)).toBeVisible();
    const bage = page.locator('#licenca-bage-card');
    await expect(bage).toBeVisible();
    await expect(bage.getByRole('checkbox', { name: 'Incluir licença de Bagé' })).toBeVisible();
    await expect(bage.getByRole('checkbox', { name: 'Incluir licença de Bagé' })).not.toBeChecked();
    await buscarNaCalculadora(page, 'licença compensatória de Bagé');
    await expect(bage).toBeVisible();
    await expect(bage.getByRole('checkbox', { name: 'Incluir licença de Bagé' })).not.toBeChecked();
});

const salvo = JSON.parse(readFileSync(new URL('../fixtures/holerite-sem-confirmacao.json', import.meta.url), 'utf8'));

test('abrir contracheque salvo com férias e 13º conserva o líquido e as linhas da folha', async ({ page }) => {
    test.skip(Boolean(process.env.E2E_BASE_URL), 'usa um contracheque fictício');
    const ferias = { label: 'ADICIONAL 1/3 FÉRIAS', value: 3258.9, type: 'C' };
    const decimo = { label: 'GRATIFICACAO NATALINA-ADIANT. 1a PARCELA ATIVO EC', value: 4888.35, type: 'C' };
    const documento = {
        ...salvo,
        result_rows: [
            { label: 'VENCIMENTO-ATIVO EC', value: 4073.63, type: 'C' },
            { label: 'GRAT. ATIV. JUD. (GAJ)', value: 5703.08, type: 'C' },
            { label: 'AUXILIO-ALIMENTACAO', value: 1860.51, type: 'C' },
            ferias, { ...decimo, displayGroup: 'thirteenth-credit' },
            { label: 'CONTRIBUIÇÃO RPPS (PSS)', value: 1176.75, type: 'D' },
            { label: 'IMPOSTO DE RENDA-EC (DEMAIS RUBRICAS)', value: 1456.26, type: 'D' },
        ],
        total_bruto: 19784.47,
        total_descontos: 2633.01,
        liquido: 17151.46,
        calculator_state: {
            ...salvo.calculator_state, cargo: 'tecnico', padrao: 'A1', funcao: '0', dependentes: 0,
            regimePrev: 'antigo', ferias1_3: 1, adiant13Venc: 1,
        },
    };
    await abrirComHolerites(page, `/simulador/tst?editPayslipId=${salvo.id}`, [documento]);
    await esperarLiquido(page, documento.liquido);
    await irPara(page, 'Créditos Eventuais');
    await expect(page.locator('[data-preset-id="ferias"]')).toBeVisible();
    await expect(page.locator('[data-preset-id="decimo"]')).toBeVisible();
    await irPara(page, 'Resultado');
    for (const valor of ['4.073,63', '5.703,08', '1.860,51', '3.258,90', '4.888,35', '1.176,75', '1.456,26']) {
        await expect(page.locator('#detalhamento')).toContainText(valor);
    }
    await expect(page.getByRole('region', { name: 'Resultado estimado' })).toContainText('19.784,47');
    await expect(page.getByRole('region', { name: 'Resultado estimado' })).toContainText('2.633,01');
    await esperarLiquido(page, documento.liquido);
});
