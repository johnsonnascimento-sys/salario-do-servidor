import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { strFromU8, unzipSync } from 'fflate';
import { abrirComHolerites, esperarLiquido, irPara } from './apoio/calculadora';

const salvo = JSON.parse(readFileSync(new URL('../fixtures/holerite-sem-confirmacao.json', import.meta.url), 'utf8'));
const config = JSON.parse(readFileSync(new URL(
    '../../supabase/migrations/20270101210000_global_config_consignable_margin.sql', import.meta.url,
), 'utf8').split('$json$')[1]);

test('restaura a margem do contracheque salvo e exporta o mesmo líquido com a memória atualizada', async ({ page }) => {
    test.skip(Boolean(process.env.E2E_BASE_URL), 'usa um contracheque fictício e configuração congelada');

    const parcela = 500;
    const desconto = 75;
    const liquido = Math.round((salvo.liquido - parcela - desconto) * 100) / 100;
    const contracheque = {
        ...salvo,
        liquido,
        total_descontos: salvo.total_descontos + parcela + desconto,
        calculator_state: {
            ...salvo.calculator_state,
            emprestimosConsignadosAtivo: true,
            emprestimosConsignadosLista: [{ id: 'parcela-salva', descricao: 'Banco teste', valor: parcela }],
            margemConsignavelPercentual: 8,
            rubricasExtras: [{ id: 'desconto-salvo', descricao: 'Desconto teste', tipo: 'D', valor: desconto }],
        },
        result_rows: [
            ...salvo.result_rows,
            { label: 'EMPRÉSTIMO CONSIGNADO — BANCO TESTE', type: 'D', value: parcela },
            { label: 'DESCONTO TESTE', type: 'D', value: desconto },
        ],
    };
    await abrirComHolerites(page, `/simulador/tst?editPayslipId=${salvo.id}`, [contracheque], 'tst', {
        regrasGlobais: { consignable_margin: config },
    });
    await esperarLiquido(page, liquido);
    await irPara(page, 'Descontos');

    const percentual = page.getByLabel('Margem facultativa total (%)');
    if (!(await percentual.isVisible())) {
        await page.getByRole('button', { name: 'Editar Empréstimos', exact: true }).click();
    }
    await expect(percentual).toHaveValue('8');
    await expect(page.getByRole('alert').filter({ hasText: 'pelo menos 10%' })).toBeVisible();
    await page.getByRole('button', { name: 'Restaurar 45%' }).click();
    await expect(percentual).toHaveValue('45');
    await expect(page.getByText('Ainda cabe de parcela de empréstimo', { exact: false })).toBeVisible();
    await expect(page.getByText(/O limite para empréstimos e demais facultativos determina a margem/)).toBeVisible();

    await page.getByRole('button', { name: 'Classificar descontos avulsos' }).click();
    const classificacao = page.getByRole('combobox', { name: 'Como considerar Desconto teste' });
    await expect(classificacao).toBeFocused();
    await classificacao.selectOption('both');
    await page.getByRole('button', { name: 'Aplicar' }).click();
    await expect(page.getByRole('button', { name: 'Classificar descontos avulsos' })).toHaveCount(0);
    await esperarLiquido(page, liquido);

    await page.getByRole('dialog', { name: /Empréstimos/ }).getByRole('button', { name: 'Fechar', exact: true }).click();
    await irPara(page, 'Resultado');
    const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('region', { name: 'Resultado estimado' }).getByRole('button', { name: 'Excel', exact: true }).click(),
    ]);
    const arquivo = unzipSync(readFileSync((await download.path())!));
    expect(strFromU8(arquivo['xl/workbook.xml'])).toContain('Memória Margem Consignável');
    const folha = strFromU8(arquivo['xl/worksheets/sheet1.xml']);
    expect(folha).toContain('EMPRÉSTIMO CONSIGNADO — BANCO TESTE');
    const linhaLiquido = folha.match(/<row\b[^>]*>(?:(?!<\/row>)[\s\S])*?>LÍQUIDO<(?:(?!<\/row>)[\s\S])*?<\/row>/)?.[0];
    expect(linhaLiquido).toContain(`<v>${liquido}</v>`);

    const memoria = Object.entries(arquivo)
        .filter(([name]) => name.startsWith('xl/worksheets/sheet'))
        .map(([, bytes]) => strFromU8(bytes))
        .find(xml => xml.includes('Percentual facultativo aplicado'));
    expect(memoria).toContain('Teto facultativo (45%)');
    expect(memoria).toContain('Outros facultativos nos 45%');
    expect(memoria).not.toContain('ficou fora desta conta');
});
