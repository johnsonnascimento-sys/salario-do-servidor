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

const { cargo, padrao, liquido } = NET_BASELINE[3];
const holeriteSalvo = JSON.parse(readFileSync(new URL('../fixtures/holerite-sem-confirmacao.json', import.meta.url), 'utf8'));
const CAPTURAS_DIR = 'src/docs/capturas/atalhos-verbas';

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
                if (slug === 'tst' && atalho.hash === '#horas-extras') {
                    const sufixo = testInfo.project.name.includes('celular') ? '390px' : '1280px';
                    await page.screenshot({ path: `${CAPTURAS_DIR}/atalho-horas-extras-${sufixo}.png`, fullPage: false });
                }
                await dialogo.getByRole('button', { name: 'Fechar catálogo' }).click();
            } else {
                const campo = page.locator(`#${atalho.containerId} select`).first();
                await expect(campo).toBeVisible();
                await expect(campo).toBeFocused();
                await semRolagemLateral(page);
                if (slug === 'mpu' && atalho.hash === '#funpresp') {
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
    await expect(page.getByRole('heading', { name: 'Dados básicos', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Adicionar crédito' })).toHaveCount(0);
    await esperarLiquido(page, liquido.rpc);

    await page.goto('/guias/ferias-e-decimo-terceiro-servidor-publico');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { name: 'Dados básicos', level: 2, exact: true })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Adicionar crédito' })).toHaveCount(0);
    await esperarLiquido(page, liquido.rpc);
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
    const sufixo = testInfo.project.name.includes('celular') ? '390px' : '1280px';
    await atalhos.scrollIntoViewIfNeeded();
    await page.screenshot({ path: `${CAPTURAS_DIR}/simulacao-rapida-atalhos-${sufixo}.png`, fullPage: false });
});
