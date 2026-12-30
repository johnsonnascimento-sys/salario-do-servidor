import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { NET_BASELINE } from '../fixtures/tstNetBaseline';
import { militaryEffectiveConfig } from '../fixtures/militaryConfig';
import {
    abrirCalculadora,
    abrirComHolerites,
    botoesCobertos,
    esperarLiquido,
    irPara,
    mockDatabase,
    semRolagemLateral,
} from './apoio/calculadora';

const analistaC13 = NET_BASELINE[3];
const holeriteSalvo = JSON.parse(readFileSync(new URL('../fixtures/holerite-sem-confirmacao.json', import.meta.url), 'utf8'));
const CAPTURAS_DIR = process.env.CHANGE_EFFECT_SCREENSHOTS;

const norm = (texto: string) => texto.replace(/\u00a0/g, ' ');
const efeitoVisivel = (page: Page) => page.locator('[data-last-change-effect]').filter({ visible: true });

async function lerLiquidoVisivel(page: Page): Promise<string> {
    let valor = '';
    await expect(async () => {
        valor = await page.getByText('Líquido do holerite', { exact: true }).filter({ visible: true }).first()
            .locator('xpath=following-sibling::*[1]').innerText();
        expect(valor).toMatch(/R\$\s*[\d.,]+/);
    }).toPass({ timeout: 15_000 });
    return norm(valor);
}

async function acionarLimpar(page: Page) {
    const exportar = page.getByRole('button', { name: 'Exportar', exact: true });
    if (await exportar.isVisible() && await exportar.getAttribute('aria-expanded') === 'false') await exportar.click();
    await page.locator('[data-calculator-results-bar], aside').getByRole('button', { name: 'Limpar', exact: true }).filter({ visible: true }).first().click();
}

async function irParaAnalistaC13(page: Page) {
    await irPara(page, 'Dados básicos');
    await page.getByLabel('Cargo', { exact: true }).selectOption(analistaC13.cargo);
    await page.getByLabel('Classe/Padrão').selectOption(analistaC13.padrao);
    await esperarLiquido(page, analistaC13.liquido.antigo);
}

async function mockPmespAtiva(page: Page) {
    const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
    const frozen = JSON.parse(read('tests/fixtures/pju-config-2026-12-29.json')) as { global_config: Record<string, unknown> };
    const config = militaryEffectiveConfig(read) as unknown as Record<string, unknown>;
    const asRows = (obj: Record<string, unknown>) =>
        Object.entries(obj).map(([config_key, config_value]) => ({ config_key, config_value, valid_to: null }));
    const row = {
        org_slug: 'pmesp',
        org_name: 'Polícia Militar do Estado de São Paulo',
        short_name: 'PMESP',
        power_name: 'MILITAR_SP',
        sphere: 'estadual',
        branch: 'estadual',
        status: 'active',
        description: 'Militares da ativa da PMESP.',
        display_order: 1000,
    };
    await page.route('https://example.supabase.co/**', route => {
        const url = new URL(route.request().url());
        const single = route.request().headers().accept?.includes('vnd.pgrst.object');
        const reply = (rows: unknown[]) => route.fulfill({ json: single ? rows[0] ?? null : rows });
        switch (url.pathname) {
            case '/rest/v1/public_org_catalog':
                return reply([row]);
            case '/rest/v1/org_config':
                return reply([{ ...row, configuration: {} }]);
            case '/rest/v1/global_config':
                return reply(asRows(frozen.global_config));
            case '/rest/v1/power_config':
                return reply(asRows(config));
            default:
                return route.abort();
        }
    });
}

test.beforeEach(() => {
    test.skip(Boolean(process.env.E2E_BASE_URL), 'usa configuração congelada e holerites fictícios');
});

test('TST dez/2026: VPNI 2.000,00 tecla por tecla, resultado sem repetição, apagar VPNI e 390px sem sobreposição', async ({ page }, testInfo) => {
    const isCelular = testInfo.project.name.includes('celular');
    await abrirCalculadora(page, 'tst');
    await irParaAnalistaC13(page);

    await irPara(page, 'Vantagens pessoais');
    const vpniInput = page.locator('#vantagem-vpni input[inputmode="decimal"]').first();
    await vpniInput.click();
    await vpniInput.pressSequentially('2000,00', { delay: 30 });
    await esperarLiquido(page, 18945.66);

    // Durante a digitação, já mostra o mesmo "antes" (17.734,91) e a diferença correta.
    await expect(async () => {
        const texto = norm(await efeitoVisivel(page).first().innerText());
        expect(texto).toContain('Última mudança: + R$ 1.210,75');
    }).toPass({ timeout: 10_000 });

    if (!isCelular) {
        const texto = norm(await efeitoVisivel(page).first().innerText());
        expect(texto).toContain('De R$ 17.734,91 para R$ 18.945,66');
    }

    // Ao sair do campo, consolida a mudança e anuncia uma única vez.
    await vpniInput.blur();
    await expect(async () => {
        expect(norm(await page.locator('[data-last-change-announcement]').innerText()))
            .toBe('Última mudança: aumento de R$ 1.210,75. De R$ 17.734,91 para R$ 18.945,66.');
    }).toPass({ timeout: 10_000 });

    if (isCelular) {
        await semRolagemLateral(page);
        expect(await botoesCobertos(page)).toEqual([]);
        if (CAPTURAS_DIR) {
            await page.screenshot({ path: `${CAPTURAS_DIR}/efeito-vpni-recolhida-390px.png`, fullPage: false });
        }
        await page.getByRole('button', { name: 'Exportar', exact: true }).click();
        await expect(page.locator('[data-last-change-detail]')).toContainText('De R$ 17.734,91 para R$ 18.945,66');
        if (CAPTURAS_DIR) {
            await page.screenshot({ path: `${CAPTURAS_DIR}/efeito-vpni-expandida-390px.png`, fullPage: false });
        }
        await page.getByRole('button', { name: 'Exportar', exact: true }).click();
    } else if (CAPTURAS_DIR) {
        await page.screenshot({ path: `${CAPTURAS_DIR}/efeito-vpni-1280px.png`, fullPage: false });
    }

    // Etapa Resultado: aparece exatamente 1 vez (sem repetição).
    await irPara(page, 'Resultado');
    await esperarLiquido(page, 18945.66);
    await expect(efeitoVisivel(page)).toHaveCount(1);

    // Apagar VPNI -> redução de R$ 1.210,75.
    await irPara(page, 'Vantagens pessoais');
    await vpniInput.fill('');
    await vpniInput.blur();
    await esperarLiquido(page, 17734.91);
    await expect(async () => {
        expect(norm(await efeitoVisivel(page).first().innerText())).toContain('Última mudança: - R$ 1.210,75');
    }).toPass({ timeout: 10_000 });
    if (!isCelular) {
        expect(norm(await efeitoVisivel(page).first().innerText())).toContain('De R$ 18.945,66 para R$ 17.734,91');
    }
});

test('TST dez/2026: Analista C13 com 3 dependentes (+ R$ 156,42) e Observações preserva efeito anterior', async ({ page }, testInfo) => {
    const isCelular = testInfo.project.name.includes('celular');
    await abrirCalculadora(page, 'tst');
    await irParaAnalistaC13(page);

    await irPara(page, 'Imposto de Renda');
    const depInput = page.locator('#dependentes-ir input[type="number"]').first();
    await depInput.fill('3');
    await depInput.blur();
    await esperarLiquido(page, 17891.33);

    await expect(async () => {
        expect(norm(await efeitoVisivel(page).first().innerText())).toContain('Última mudança: + R$ 156,42');
    }).toPass({ timeout: 10_000 });
    if (!isCelular) {
        expect(norm(await efeitoVisivel(page).first().innerText())).toContain('De R$ 17.734,91 para R$ 17.891,33');
    }

    // Observações não entra no cálculo: efeito anterior continua igual.
    await irPara(page, 'Observações/Notas');
    await page.locator('textarea').filter({ visible: true }).first().fill('Anotação que não altera o cálculo');
    await esperarLiquido(page, 17891.33);
    await expect(efeitoVisivel(page)).toHaveCount(1);
    expect(norm(await efeitoVisivel(page).first().innerText())).toContain('Última mudança: + R$ 156,42');
});

test('só diárias exibe mensagem própria em vez de "sem efeito"', async ({ page }) => {
    await abrirCalculadora(page, 'tst');
    await irParaAnalistaC13(page);

    await irPara(page, 'Créditos Eventuais');
    await page.getByRole('button', { name: 'Adicionar crédito', exact: true }).click();
    await page.getByRole('dialog', { name: 'Adicionar crédito' }).getByRole('button', { name: 'Adicionar Diárias de Viagem', exact: true }).click();

    const cardDiarias = page.locator('[data-preset-id="diarias"]');
    await cardDiarias.getByRole('button', { name: /Não sei as datas/i }).click();
    const qtd = cardDiarias.locator('input[inputmode="decimal"]').first();
    await qtd.fill('2');
    await qtd.blur();

    await expect(async () => {
        const texto = norm(await efeitoVisivel(page).first().innerText());
        expect(texto).toContain('Última mudança: só nas diárias (+ R$');
    }).toPass({ timeout: 10_000 });
});

test('campo inválido oculta o efeito e ao corrigir compara com o "antes" correto', async ({ page }) => {
    await abrirCalculadora(page, 'tst');
    await irParaAnalistaC13(page);

    await irPara(page, 'Créditos Eventuais');
    await page.getByRole('button', { name: 'Adicionar crédito', exact: true }).click();
    await page.getByRole('dialog', { name: 'Adicionar crédito' }).getByRole('button', { name: 'Adicionar Horas extras', exact: true }).click();

    const cardHe = page.locator('[data-preset-id="hora_extra"]');
    const campoHe = cardHe.locator('input[inputmode="text"]').first();
    await campoHe.fill('1:75');
    await campoHe.blur();
    await expect(cardHe.locator('input[data-invalid-entry]')).toBeVisible();
    await expect(efeitoVisivel(page)).toHaveCount(0);

    await campoHe.fill('1:30');
    await campoHe.blur();
    await expect(async () => {
        const texto = norm(await efeitoVisivel(page).first().innerText());
        expect(texto).toContain('Última mudança: + R$');
    }).toPass({ timeout: 10_000 });
});

test('não mostra efeito ao abrir, recarregar rascunho, chegar da rápida, de atalho ou abrir holerite salvo', async ({ page }) => {
    // 1. Abrir em branco
    await abrirCalculadora(page, 'tst');
    await lerLiquidoVisivel(page);
    await expect(efeitoVisivel(page)).toHaveCount(0);

    // 2. Recarregar com rascunho
    await irParaAnalistaC13(page);
    await expect(efeitoVisivel(page)).toHaveCount(1);
    await page.reload();
    await esperarLiquido(page, analistaC13.liquido.antigo);
    await expect(efeitoVisivel(page)).toHaveCount(0);

    // 3. Chegar da rápida
    await page.goto('/simulacao-rapida');
    await page.getByLabel('Órgão', { exact: true }).selectOption('tst');
    await page.getByLabel('Cargo', { exact: true }).selectOption(analistaC13.cargo);
    await page.getByLabel('Classe e padrão').selectOption(analistaC13.padrao);
    await page.getByRole('link', { name: 'Adicionar mais itens' }).click();
    await esperarLiquido(page, analistaC13.liquido.antigo);
    await expect(efeitoVisivel(page)).toHaveCount(0);

    // 4. Chegar por atalho
    await page.goto('/simulador/tst#horas-extras');
    await page.getByRole('dialog', { name: 'Adicionar crédito' }).getByRole('button', { name: 'Fechar catálogo' }).click();
    await esperarLiquido(page, analistaC13.liquido.antigo);
    await expect(efeitoVisivel(page)).toHaveCount(0);

    // 5. Abrir holerite salvo
    await abrirComHolerites(page, `/simulador/tst?editPayslipId=${holeriteSalvo.id}`, [holeriteSalvo], 'tst');
    await esperarLiquido(page, holeriteSalvo.liquido);
    await expect(efeitoVisivel(page)).toHaveCount(0);
});

test('Limpar apaga o efeito anterior', async ({ page }) => {
    await abrirCalculadora(page, 'tst');
    await irParaAnalistaC13(page);
    await expect(efeitoVisivel(page)).toHaveCount(1);

    page.on('dialog', d => d.accept());
    await acionarLimpar(page);
    await esperarLiquido(page, NET_BASELINE[0].liquido.antigo);
    await expect(efeitoVisivel(page)).toHaveCount(0);
});

test('MPU exibe o efeito e folha estadual (PMESP) não exibe', async ({ page }) => {
    // 1. MPU
    await abrirCalculadora(page, 'mpu');
    await irPara(page, 'Dados básicos');
    const cargoMpu = page.getByLabel('Cargo', { exact: true });
    const atualCargo = await cargoMpu.inputValue();
    await cargoMpu.selectOption(atualCargo === 'tecnico' ? 'analista' : 'tecnico');
    await expect(async () => {
        expect(norm(await efeitoVisivel(page).first().innerText())).toMatch(/Última mudança: [+-] R\$/);
    }).toPass({ timeout: 15_000 });

    // 2. Folha estadual (PMESP)
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await mockPmespAtiva(page);
    await page.clock.setFixedTime(new Date('2026-12-29T12:00:00-03:00'));
    await page.goto('/simulador/pmesp');
    await lerLiquidoVisivel(page);
    await irPara(page, 'Imposto de Renda');
    const dep = page.locator('input[type="number"]').first();
    if (await dep.isVisible()) {
        await dep.fill('2');
        await dep.blur();
    }
    await lerLiquidoVisivel(page);
    await expect(efeitoVisivel(page)).toHaveCount(0);
});
