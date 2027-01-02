import { expect, test, type Locator, type Page } from '@playwright/test';
import { NET_BASELINE } from '../fixtures/tstNetBaseline';
import { abrirCalculadora, esperarLiquido, irPara } from './apoio/calculadora';

/** Tabela de entradas do plano. O número é o que chega à simulação; o texto, o que a pessoa lê. */
const REAIS = [
    { digitado: '1.234,56', valor: '1234.56', lido: 'R$ 1.234,56' },
    { digitado: '1234,56', valor: '1234.56', lido: 'R$ 1.234,56' },
    { digitado: '1234.56', valor: '1234.56', lido: 'R$ 1.234,56' },
    { digitado: '1.234', valor: '1234', lido: 'R$ 1.234,00' },
];
const HORAS = [
    { digitado: '1:30', valor: '1.5', lido: '1h30' },
    { digitado: '1,5', valor: '1.5', lido: '1h30' },
    { digitado: '1.5', valor: '1.5', lido: '1h30' },
    { digitado: '02:45', valor: '2.75', lido: '2h45' },
    { digitado: '130', valor: '130', lido: '130 horas' },
];

const visivel = (locator: Locator) => locator.filter({ visible: true }).first();
const painel = (page: Page) => page.locator('dialog[open]');

/** Tecla por tecla: preencher de uma vez esconde os erros de leitura. */
async function digitar(page: Page, campo: Locator, texto: string) {
    await campo.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await campo.pressSequentially(texto);
}

async function conferirTabela(page: Page, campo: Locator, tabela: typeof REAIS) {
    const descricao = campo.locator('xpath=following-sibling::*[1]');
    for (const { digitado, valor, lido } of tabela) {
        await digitar(page, campo, digitado);
        await expect(campo, digitado).toHaveValue(digitado);
        await expect(campo, digitado).toHaveAttribute('data-numeric-value', valor);
        await expect(descricao, digitado).toContainText(`Entendido: ${lido}`);
        await campo.blur();
        await expect(campo, digitado).toHaveAttribute('data-numeric-value', valor);
    }
}

async function abrirVerba(page: Page, etapa: string, botao: string, slug?: string) {
    await abrirCalculadora(page, slug);
    await irPara(page, etapa);
    await visivel(page.getByRole('button', { name: botao, exact: true })).click();
    await expect(painel(page)).toBeVisible();
}

test('o idioma do navegador é o do projeto', async ({ page }, info) => {
    expect(await page.evaluate(() => navigator.language)).toBe(info.project.name.endsWith('ingles') ? 'en-US' : 'pt-BR');
});

test.describe('reais', () => {
    test('VPNI e ATS', async ({ page }) => {
        await abrirCalculadora(page);
        await irPara(page, 'Vantagens pessoais');
        const vpni = page.getByRole('group', { name: 'Lançamento de VPNI 1' }).getByRole('textbox', { name: 'Valor (R$)' });
        await conferirTabela(page, vpni, REAIS);
        await expect(vpni).toHaveValue('1.234,00');
        await expect(page.getByText('Total da VPNI').locator('..')).toContainText('R$ 1.234,00');
        await conferirTabela(page, page.getByRole('group', { name: 'Adicional por Tempo de Serviço' }).getByRole('textbox', { name: 'Valor (R$)' }), REAIS);
    });

    test('crédito avulso', async ({ page }) => {
        await abrirVerba(page, 'Créditos Eventuais', 'Adicionar crédito avulso');
        await conferirTabela(page, painel(page).getByRole('textbox', { name: 'Valor (R$)' }), REAIS);
    });

    test('desconto avulso chega ao líquido', async ({ page }) => {
        await abrirVerba(page, 'Descontos', 'Adicionar desconto avulso');
        const valor = painel(page).getByRole('textbox', { name: 'Valor (R$)' });
        await conferirTabela(page, valor, REAIS);
        await digitar(page, valor, '1.234,56');
        await page.getByRole('button', { name: 'Fechar', exact: true }).click();
        await expect(painel(page)).toHaveCount(0);
        await esperarLiquido(page, Number((NET_BASELINE[0].liquido.antigo - 1234.56).toFixed(2)));
    });

    test('transporte', async ({ page }) => {
        await abrirCalculadora(page);
        await irPara(page, 'Benefícios');
        await conferirTabela(page, page.getByRole('textbox', { name: 'Gasto mensal de transporte (R$)' }), REAIS);
    });
});

test.describe('horas extras', () => {
    test('horas comuns e noturnas', async ({ page }) => {
        await abrirVerba(page, 'Créditos Eventuais', 'Horas extras');
        await conferirTabela(page, page.getByLabel('Qtd. Horas (50%)'), HORAS);
        await conferirTabela(page, page.getByLabel('Qtd. Horas (100%)'), HORAS);
        await page.getByLabel(/Incluir horas extras noturnas/).check();
        await conferirTabela(page, page.getByLabel('HE 50% Noturna'), HORAS);
    });

    test('horas em substituição de função não perdem teclas durante o recálculo', async ({ page }) => {
        await abrirVerba(page, 'Créditos Eventuais', 'Horas extras');
        await page.getByLabel('Calcular horas extras durante substituição de função').check();
        await page.getByLabel('Selecione a função substituída').selectOption('cj3');
        await page.getByRole('button', { name: 'Adicionar função' }).click();
        await conferirTabela(page, page.getByLabel('CJ3 — Horas (50%)'), HORAS);
    });

    test('1:75 pede correção e 130 pede conferência', async ({ page }) => {
        await abrirVerba(page, 'Créditos Eventuais', 'Horas extras');
        const horas = page.getByLabel('Qtd. Horas (50%)');
        const subtotal = page.getByLabel('Subtotal bruto de horas extras');
        await digitar(page, horas, '1:75');
        await expect(painel(page).getByRole('alert')).toContainText('Os minutos vão de 00 a 59');
        await expect(horas).toHaveValue('1:75');
        await expect(subtotal).toHaveText(/R\$\s0,00/);
        await digitar(page, horas, '130');
        await expect(painel(page).getByRole('status').filter({ hasText: 'digite 1:30' })).toBeVisible();
        await expect(subtotal).not.toHaveText(/R\$\s0,00/);
    });

    test('o teto mensal de horas do órgão continua valendo', async ({ page }) => {
        await abrirVerba(page, 'Créditos Eventuais', 'Horas extras', 'jmu');
        const horas = page.getByLabel('Qtd. Horas (50%)');
        const aviso = painel(page).getByText(/excede o teto mensal/);
        await digitar(page, horas, '30:00');
        await expect(horas).toHaveAttribute('data-numeric-value', '30');
        await expect(aviso).toHaveCount(0);
        await digitar(page, horas, '30:30');
        await expect(aviso).toContainText('O total lançado (30h30) excede o teto mensal de 30 horas');
    });
});

test.describe('texto inválido não some em silêncio', () => {
    test('fechar o painel leva ao campo', async ({ page }) => {
        await abrirVerba(page, 'Créditos Eventuais', 'Horas extras');
        const horas = page.getByLabel('Qtd. Horas (50%)');
        const fechar = page.getByRole('button', { name: 'Fechar', exact: true });
        await digitar(page, horas, '1:');
        await fechar.click();
        await expect(painel(page).getByRole('alert')).toContainText('Complete os minutos');
        await expect(horas).toBeFocused();
        await digitar(page, horas, '1:30');
        await fechar.click();
        await expect(painel(page)).toHaveCount(0);
    });

    test('trocar de etapa leva ao campo', async ({ page }) => {
        await abrirCalculadora(page);
        await irPara(page, 'Benefícios');
        const gasto = page.getByRole('textbox', { name: 'Gasto mensal de transporte (R$)' });
        await digitar(page, gasto, '1,234.56');
        await page.getByRole('button', { name: 'Avançar' }).click();
        await expect(gasto).toBeFocused();
        await expect(page.getByRole('heading', { name: 'Benefícios', level: 2, exact: true })).toBeVisible();
        await expect(page.getByRole('alert').filter({ hasText: 'Valor não reconhecido' })).toBeVisible();

        const abrirEtapas = page.getByRole('button', { name: 'Abrir etapas da simulação' });
        if (await abrirEtapas.isVisible()) {
            await abrirEtapas.click();
            await page.getByRole('dialog').getByRole('button', { name: 'Descontos' }).click();
            await expect(page.getByRole('dialog')).toHaveCount(0);
            await expect(gasto).toBeFocused();
        }

        await digitar(page, gasto, '');
        await page.getByRole('button', { name: 'Avançar' }).click();
        await expect(page.getByRole('heading', { name: 'Benefícios', level: 2, exact: true })).toHaveCount(0);
    });

    test('limpar a simulação também limpa o campo', async ({ page }) => {
        await abrirCalculadora(page);
        await irPara(page, 'Benefícios');
        const gasto = page.getByRole('textbox', { name: 'Gasto mensal de transporte (R$)' });
        await digitar(page, gasto, 'abc');
        page.on('dialog', dialog => dialog.accept());
        const exportar = page.getByRole('button', { name: 'Ações', exact: true });
        if (await exportar.isVisible()) await exportar.click();
        await visivel(page.getByRole('button', { name: 'Limpar', exact: true })).click();
        await expect(page.locator('[data-invalid-entry]')).toHaveCount(0);
    });
});

test('percentual com vírgula é lido igual em qualquer idioma', async ({ page }) => {
    await abrirVerba(page, 'Descontos', 'Pensão Alimentícia');
    const percentual = page.getByLabel('Percentual da pensão alimentícia (%)');
    for (const texto of ['12,5', '12.5']) {
        await digitar(page, percentual, texto);
        await expect(percentual).toHaveAttribute('data-numeric-value', '12.5');
    }
});
