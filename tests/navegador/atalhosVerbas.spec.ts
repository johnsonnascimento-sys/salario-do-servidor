import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { NET_BASELINE } from '../fixtures/tstNetBaseline';
import {
    abrirCalculadora,
    abrirComHolerites,
    esperarLiquido,
    irPara,
    mockDatabase,
    semRolagemLateral,
} from './apoio/calculadora';

const tecnicoC13 = NET_BASELINE[1];
const analistaC13 = NET_BASELINE[3];
const { cargo, padrao, liquido } = analistaC13;
const holeriteSalvo = JSON.parse(readFileSync(new URL('../fixtures/holerite-sem-confirmacao.json', import.meta.url), 'utf8'));
const CAPTURAS_DIR = process.env.SHORTCUT_SCREENSHOTS;

const ATALHOS = [
    { hash: '#horas-extras', stepHeading: 'Créditos Eventuais', kind: 'preset', addLabel: 'Adicionar Horas extras' },
    { hash: '#ferias', stepHeading: 'Créditos Eventuais', kind: 'preset', addLabel: 'Adicionar Férias' },
    { hash: '#decimo-terceiro', stepHeading: 'Créditos Eventuais', kind: 'preset', addLabel: 'Adicionar 13º salário' },
    { hash: '#funcao', stepHeading: 'Dados básicos', kind: 'element', containerId: 'campo-funcao' },
    { hash: '#qualificacao', stepHeading: 'Adicional de Qualificação (AQ)', kind: 'element', containerId: 'adicional-qualificacao' },
    { hash: '#substituicao', stepHeading: 'Créditos Eventuais', kind: 'preset', addLabel: 'Adicionar Substituição de Função' },
    { hash: '#diarias', stepHeading: 'Créditos Eventuais', kind: 'preset', addLabel: 'Adicionar Diárias de Viagem' },
    { hash: '#funpresp', stepHeading: 'Previdência e abono', kind: 'element', containerId: 'funpresp-settings' },
] as const;

const semEspacoRigido = (texto: string) => texto.replace(/\u00a0/g, ' ');

async function lerLiquidoVisivel(page: Page): Promise<string> {
    let valor = '';
    await expect(async () => {
        valor = await page.getByText('Líquido do holerite', { exact: true }).filter({ visible: true }).first()
            .locator('xpath=following-sibling::*[1]').innerText();
        expect(valor).toMatch(/R\$\s*[\d.,]+/);
    }).toPass({ timeout: 15_000 });
    return semEspacoRigido(valor);
}

async function prepararOrgao(page: Page, slug: string) {
    if (!process.env.E2E_BASE_URL) await mockDatabase(page, slug);
    await page.clock.setFixedTime(new Date('2026-12-29T12:00:00-03:00'));
}

async function acionarLimpar(page: Page) {
    const exportar = page.getByRole('button', { name: 'Exportar', exact: true });
    if (await exportar.isVisible() && await exportar.getAttribute('aria-expanded') === 'false') await exportar.click();
    await page.locator('[data-calculator-results-bar], aside').getByRole('button', { name: 'Limpar', exact: true }).filter({ visible: true }).first().click();
}

test.beforeEach(() => {
    test.skip(Boolean(process.env.E2E_BASE_URL), 'usa configuração congelada e holerites fictícios');
});

for (const slug of ['tst', 'mpu'] as const) {
    test(`os 8 atalhos abrem o campo certo com foco no ${slug.toUpperCase()} sem alterar o líquido`, async ({ page }, testInfo) => {
        test.setTimeout(120_000);
        await prepararOrgao(page, slug);
        await page.goto(`/simulador/${slug}`);
        await expect(page.getByLabel('Mês da folha')).toHaveValue('DEZEMBRO');
        const liquidoInicial = await lerLiquidoVisivel(page);

        for (const atalho of ATALHOS) {
            await page.goto(`/simulador/${slug}${atalho.hash}`);
            await expect(page.getByRole('heading', { name: atalho.stepHeading, level: 2, exact: true })).toBeVisible();

            if (atalho.kind === 'preset') {
                const dialogo = page.getByRole('dialog', { name: 'Adicionar crédito' });
                await expect(dialogo).toBeVisible();
                const botaoAdicionar = dialogo.getByRole('button', { name: atalho.addLabel, exact: true });
                await expect(botaoAdicionar).toBeVisible();
                await expect(botaoAdicionar).toBeFocused();
                await expect(page.getByRole('heading', { name: 'Créditos adicionados (0)', level: 3 })).toBeVisible();
                await semRolagemLateral(page);
                if (CAPTURAS_DIR && slug === 'tst' && atalho.hash === '#horas-extras') {
                    const sufixo = testInfo.project.name.includes('celular') ? '390px' : '1280px';
                    await page.screenshot({ path: `${CAPTURAS_DIR}/atalho-horas-extras-${sufixo}.png`, fullPage: false });
                }
                await dialogo.getByRole('button', { name: 'Fechar catálogo' }).click();
            } else {
                const campo = page.locator(`#${atalho.containerId} select`).first();
                await expect(campo).toBeVisible();
                await expect(campo).toBeFocused();
                await semRolagemLateral(page);
                if (CAPTURAS_DIR && slug === 'mpu' && atalho.hash === '#funpresp') {
                    const sufixo = testInfo.project.name.includes('celular') ? '390px' : '1280px';
                    await page.screenshot({ path: `${CAPTURAS_DIR}/atalho-funpresp-mpu-${sufixo}.png`, fullPage: false });
                }
            }

            expect(await lerLiquidoVisivel(page)).toBe(liquidoInicial);
        }
    });
}

test('órgão sem o item abre normalmente com aviso curto', async ({ page }) => {
    await prepararOrgao(page, 'pju-geral');
    await page.goto('/simulador/pju-geral#diarias');
    await expect(page.getByRole('heading', { name: 'Competência', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Adicionar crédito' })).toHaveCount(0);
    await expect(page.getByRole('status').filter({ hasText: 'Diárias não está disponível para este órgão.' })).toBeVisible();
    await semRolagemLateral(page);
});

test('com rascunho existente, recupera os dados e o link prevalece sobre a etapa salva', async ({ page }) => {
    await abrirCalculadora(page, 'tst');
    await irPara(page, 'Dados básicos');
    await page.getByLabel('Cargo', { exact: true }).selectOption(cargo);
    await page.getByLabel('Classe/Padrão').selectOption(padrao);
    await page.getByRole('radio', { name: 'Limitada ao teto do INSS' }).check();
    await esperarLiquido(page, liquido.rpc);

    await page.goto('/simulador/tst#horas-extras');
    await expect(page.getByRole('heading', { name: 'Créditos Eventuais', level: 2, exact: true })).toBeVisible();
    const dialogo = page.getByRole('dialog', { name: 'Adicionar crédito' });
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('button', { name: 'Adicionar Horas extras', exact: true })).toBeFocused();
    await esperarLiquido(page, liquido.rpc);
});

test('holerite salvo mantém seus dados ao abrir com atalho', async ({ page }) => {
    await abrirComHolerites(page, `/simulador/tst?editPayslipId=${holeriteSalvo.id}#horas-extras`, [holeriteSalvo], 'tst');
    await expect(page.getByRole('heading', { name: 'Créditos Eventuais', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Créditos adicionados (0)', level: 3 })).toBeVisible();
    const dialogo = page.getByRole('dialog', { name: 'Adicionar crédito' });
    await expect(dialogo).toBeVisible();
    await dialogo.getByRole('button', { name: 'Fechar catálogo' }).click();
    await esperarLiquido(page, holeriteSalvo.liquido);
});

test('recarregar e "voltar" não repetem o atalho nem perdem dados', async ({ page }) => {
    await prepararOrgao(page, 'tst');
    await page.goto('/simulador/tst#horas-extras');
    const dialogo = page.getByRole('dialog', { name: 'Adicionar crédito' });
    await expect(dialogo).toBeVisible();
    await dialogo.getByRole('button', { name: 'Fechar catálogo' }).click();

    await irPara(page, 'Dados básicos');
    await page.getByLabel('Cargo', { exact: true }).selectOption(cargo);
    await page.getByLabel('Classe/Padrão').selectOption(padrao);
    await page.getByRole('radio', { name: 'Limitada ao teto do INSS' }).check();
    await esperarLiquido(page, liquido.rpc);

    await page.reload();
    await esperarLiquido(page, liquido.rpc);
    await expect(page.getByRole('heading', { name: 'Dados básicos', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Adicionar crédito' })).toHaveCount(0);

    await page.goto('/guias/ferias-e-decimo-terceiro-servidor-publico');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goBack();
    await esperarLiquido(page, liquido.rpc);
    await expect(page.getByRole('heading', { name: 'Dados básicos', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Adicionar crédito' })).toHaveCount(0);
});

test('links com # atuais continuam funcionando', async ({ page }) => {
    await prepararOrgao(page, 'tst');
    await page.goto('/simulador/tst#resultado');
    await expect(page.getByRole('heading', { name: 'Resultado', level: 2, exact: true })).toBeVisible();
    await page.goto('/simulador/tst#dependentes-ir');
    await expect(page.getByRole('heading', { name: 'Imposto de Renda', level: 2, exact: true })).toBeVisible();
});

test('simulação rápida exibe atalhos diretos discretos após escolher o órgão', async ({ page }, testInfo) => {
    await prepararOrgao(page, 'tst');
    await page.goto('/simulacao-rapida');
    await page.getByLabel('Órgão', { exact: true }).selectOption('tst');
    await page.getByLabel('Cargo', { exact: true }).selectOption(cargo);
    const atalhos = page.getByLabel('Atalhos diretos para o simulador avançado');
    await expect(atalhos).toBeVisible();
    await expect(atalhos.getByRole('link', { name: 'Horas extras' })).toHaveAttribute('href', '/simulador/tst#horas-extras');
    await expect(atalhos.getByRole('link', { name: 'Diárias' })).toHaveAttribute('href', '/simulador/tst#diarias');
    await expect(atalhos.getByRole('link', { name: 'Funpresp' })).toHaveAttribute('href', '/simulador/tst#funpresp');
    await semRolagemLateral(page);
    if (CAPTURAS_DIR) {
        const sufixo = testInfo.project.name.includes('celular') ? '390px' : '1280px';
        await atalhos.scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${CAPTURAS_DIR}/simulacao-rapida-atalhos-${sufixo}.png`, fullPage: false });
    }
});

test('Passo A: atalho Horas extras da rápida aplica Analista C13 em vez do rascunho Técnico C13', async ({ page }) => {
    await abrirCalculadora(page, 'tst');
    await irPara(page, 'Dados básicos');
    await page.getByLabel('Cargo', { exact: true }).selectOption(tecnicoC13.cargo);
    await page.getByLabel('Classe/Padrão').selectOption(tecnicoC13.padrao);
    await esperarLiquido(page, tecnicoC13.liquido.antigo);

    await page.getByRole('navigation', { name: 'Modo de simulação' }).getByRole('link', { name: 'Rápido' }).click();
    await expect(page.getByRole('heading', { name: 'Simulação rápida', level: 1 })).toBeVisible();
    await page.getByLabel('Cargo', { exact: true }).selectOption(analistaC13.cargo);
    await page.getByLabel('Classe e padrão').selectOption(analistaC13.padrao);
    await expect(page.locator('[data-quick-net-value]').filter({ visible: true }).first()).toContainText('17.734,91');

    const atalhos = page.getByLabel('Atalhos diretos para o simulador avançado');
    await atalhos.getByRole('link', { name: 'Horas extras' }).click();
    await expect(page.getByRole('heading', { name: 'Créditos Eventuais', level: 2, exact: true })).toBeVisible();
    const dialogo = page.getByRole('dialog', { name: 'Adicionar crédito' });
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('button', { name: 'Adicionar Horas extras', exact: true })).toBeFocused();
    await dialogo.getByRole('button', { name: 'Fechar catálogo' }).click();

    await esperarLiquido(page, analistaC13.liquido.antigo);
    await irPara(page, 'Dados básicos');
    await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue(analistaC13.cargo);
    await expect(page.getByLabel('Classe/Padrão')).toHaveValue(analistaC13.padrao);
});

test('Passo B: abrir /simulacao-rapida pelo endereço com rascunho Técnico C13 e clicar em Férias aplica Analista C13', async ({ page }) => {
    await abrirCalculadora(page, 'tst');
    await irPara(page, 'Dados básicos');
    await page.getByLabel('Cargo', { exact: true }).selectOption(tecnicoC13.cargo);
    await page.getByLabel('Classe/Padrão').selectOption(tecnicoC13.padrao);
    await esperarLiquido(page, tecnicoC13.liquido.antigo);

    await page.goto('/simulacao-rapida');
    await page.getByLabel('Órgão', { exact: true }).selectOption('tst');
    await page.getByLabel('Cargo', { exact: true }).selectOption(analistaC13.cargo);
    await page.getByLabel('Classe e padrão').selectOption(analistaC13.padrao);
    await expect(page.locator('[data-quick-net-value]').filter({ visible: true }).first()).toContainText('17.734,91');

    const atalhos = page.getByLabel('Atalhos diretos para o simulador avançado');
    await atalhos.getByRole('link', { name: 'Férias' }).click();
    await expect(page.getByRole('heading', { name: 'Créditos Eventuais', level: 2, exact: true })).toBeVisible();
    const dialogo = page.getByRole('dialog', { name: 'Adicionar crédito' });
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('button', { name: 'Adicionar Férias', exact: true })).toBeFocused();
    await dialogo.getByRole('button', { name: 'Fechar catálogo' }).click();

    await esperarLiquido(page, analistaC13.liquido.antigo);
    await irPara(page, 'Dados básicos');
    await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue(analistaC13.cargo);
    await expect(page.getByLabel('Classe/Padrão')).toHaveValue(analistaC13.padrao);
});

test('Passo C: atalho Substituição da rápida preserva Observações/Notas e VPNI exclusiva', async ({ page }) => {
    const observacao = 'Observação preservada na troca';
    await abrirCalculadora(page, 'tst');
    await irPara(page, 'Dados básicos');
    await page.getByLabel('Cargo', { exact: true }).selectOption(tecnicoC13.cargo);
    await page.getByLabel('Classe/Padrão').selectOption(tecnicoC13.padrao);
    await esperarLiquido(page, tecnicoC13.liquido.antigo);

    await irPara(page, 'Vantagens pessoais');
    const vpniInput = page.locator('#vantagem-vpni input[inputmode="decimal"]').first();
    await vpniInput.fill('500,00');
    await vpniInput.blur();
    await expect(vpniInput).toHaveValue('500,00');

    await irPara(page, 'Observações/Notas');
    await page.locator('textarea').filter({ visible: true }).first().fill(observacao);

    await page.getByRole('navigation', { name: 'Modo de simulação' }).getByRole('link', { name: 'Rápido' }).click();
    await expect(page.getByRole('heading', { name: 'Simulação rápida', level: 1 })).toBeVisible();
    const atalhos = page.getByLabel('Atalhos diretos para o simulador avançado');
    await atalhos.getByRole('link', { name: 'Substituição' }).click();

    await expect(page.getByRole('heading', { name: 'Créditos Eventuais', level: 2, exact: true })).toBeVisible();
    const dialogo = page.getByRole('dialog', { name: 'Adicionar crédito' });
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('button', { name: 'Adicionar Substituição de Função', exact: true })).toBeFocused();
    await dialogo.getByRole('button', { name: 'Fechar catálogo' }).click();

    await irPara(page, 'Vantagens pessoais');
    await expect(page.locator('#vantagem-vpni input[inputmode="decimal"]').first()).toHaveValue('500,00');

    await irPara(page, 'Observações/Notas');
    await expect(page.locator('textarea').filter({ visible: true }).first()).toHaveValue(observacao);
});

test('rápida sem rascunho: atalho Diárias leva os dados escolhidos para o avançado', async ({ page }) => {
    await prepararOrgao(page, 'tst');
    await page.goto('/simulacao-rapida');
    await page.getByLabel('Órgão', { exact: true }).selectOption('tst');
    await page.getByLabel('Cargo', { exact: true }).selectOption(analistaC13.cargo);
    await page.getByLabel('Classe e padrão').selectOption(analistaC13.padrao);

    const atalhos = page.getByLabel('Atalhos diretos para o simulador avançado');
    await atalhos.getByRole('link', { name: 'Diárias' }).click();
    await expect(page.getByRole('heading', { name: 'Créditos Eventuais', level: 2, exact: true })).toBeVisible();
    const dialogo = page.getByRole('dialog', { name: 'Adicionar crédito' });
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('button', { name: 'Adicionar Diárias de Viagem', exact: true })).toBeFocused();
    await dialogo.getByRole('button', { name: 'Fechar catálogo' }).click();

    await esperarLiquido(page, analistaC13.liquido.antigo);
    await irPara(page, 'Dados básicos');
    await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue(analistaC13.cargo);
    await expect(page.getByLabel('Classe/Padrão')).toHaveValue(analistaC13.padrao);
});

test('recarregar e "voltar" após chegar pela rápida e pelo guia, e limpeza de sds_calculator_shortcut_handled_v1', async ({ page }) => {
    await prepararOrgao(page, 'tst');
    // 1. Chegando pela rápida
    await page.goto('/simulacao-rapida');
    await page.getByLabel('Órgão', { exact: true }).selectOption('tst');
    await page.getByLabel('Cargo', { exact: true }).selectOption(analistaC13.cargo);
    await page.getByLabel('Classe e padrão').selectOption(analistaC13.padrao);
    await page.getByLabel('Atalhos diretos para o simulador avançado').getByRole('link', { name: 'Horas extras' }).click();
    const dialogo = page.getByRole('dialog', { name: 'Adicionar crédito' });
    await expect(dialogo).toBeVisible();
    await dialogo.getByRole('button', { name: 'Fechar catálogo' }).click();

    await irPara(page, 'Dados básicos');
    await esperarLiquido(page, analistaC13.liquido.antigo);
    await page.reload();
    await esperarLiquido(page, analistaC13.liquido.antigo);
    await expect(page.getByRole('heading', { name: 'Dados básicos', level: 2, exact: true })).toBeVisible();
    await expect(dialogo).toHaveCount(0);

    await page.goto('/guias/ferias-e-decimo-terceiro-servidor-publico');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goBack();
    await esperarLiquido(page, analistaC13.liquido.antigo);
    await expect(page.getByRole('heading', { name: 'Dados básicos', level: 2, exact: true })).toBeVisible();
    await expect(dialogo).toHaveCount(0);

    // 2. Chegando pelo guia (links PJU -> pju-geral)
    await mockDatabase(page, 'pju-geral');
    await page.goto('/guias/ferias-e-decimo-terceiro-servidor-publico');
    const linkFeriasPju = page.getByRole('link', { name: 'Férias (PJU — regra geral)' });
    await expect(linkFeriasPju).toHaveAttribute('href', '/simulador/pju-geral#ferias');
    await linkFeriasPju.click();
    await expect(dialogo).toBeVisible();
    await expect(dialogo.getByRole('button', { name: 'Adicionar Férias', exact: true })).toBeFocused();
    await dialogo.getByRole('button', { name: 'Fechar catálogo' }).click();

    await irPara(page, 'Dados básicos');
    const liquidoPjuGeral = await lerLiquidoVisivel(page);
    await page.reload();
    await expect(async () => expect(await lerLiquidoVisivel(page)).toBe(liquidoPjuGeral)).toPass({ timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Dados básicos', level: 2, exact: true })).toBeVisible();
    await expect(dialogo).toHaveCount(0);

    await page.goto('/');
    await page.goBack();
    await expect(async () => expect(await lerLiquidoVisivel(page)).toBe(liquidoPjuGeral)).toPass({ timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Dados básicos', level: 2, exact: true })).toBeVisible();
    await expect(dialogo).toHaveCount(0);

    // 3. Limpar apaga sds_calculator_shortcut_handled_v1 sem reabrir o catálogo sozinho
    expect(await page.evaluate(() => sessionStorage.getItem('sds_calculator_shortcut_handled_v1'))).not.toBeNull();
    page.on('dialog', d => d.accept());
    await acionarLimpar(page);
    await expect(async () => {
        expect(await page.evaluate(() => sessionStorage.getItem('sds_calculator_shortcut_handled_v1'))).toBeNull();
    }).toPass({ timeout: 5_000 });
    await expect(dialogo).toHaveCount(0);
});
