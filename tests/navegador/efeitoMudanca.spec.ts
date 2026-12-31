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
        valor = await page.getByText('Líquido do contracheque', { exact: true }).filter({ visible: true }).first()
            .locator('xpath=following-sibling::*[1]').innerText();
        expect(valor).toMatch(/R\$\s*[\d.,]+/);
    }).toPass({ timeout: 15_000 });
    return norm(valor);
}

async function acionarLimpar(page: Page) {
    const exportar = page.getByRole('button', { name: 'Ações', exact: true });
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
    test.skip(Boolean(process.env.E2E_BASE_URL), 'usa configuração congelada e contracheques fictícios');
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
        await page.getByRole('button', { name: 'Ações', exact: true }).click();
        await expect(page.locator('[data-last-change-detail]')).toContainText('De R$ 17.734,91 para R$ 18.945,66');
        if (CAPTURAS_DIR) {
            await page.screenshot({ path: `${CAPTURAS_DIR}/efeito-vpni-expandida-390px.png`, fullPage: false });
        }
        await page.getByRole('button', { name: 'Ações', exact: true }).click();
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

test('não mostra efeito ao abrir, recarregar rascunho, chegar da rápida, de atalho ou abrir contracheque salvo', async ({ page }) => {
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
    await page.getByRole('navigation', { name: 'Modo de simulação' }).getByRole('link', { name: 'Avançada' }).click();
    await expect(page.locator('[data-quick-scroll]')).toHaveCount(0);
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

const parseBrlCents = (texto: string): number => {
    const match = texto.match(/([+-])?\s*R\$\s*([\d.]+,\d{2})/);
    if (!match) throw new Error(`Valor em reais não encontrado: ${texto}`);
    const sign = match[1] === '-' ? -1 : 1;
    return sign * Math.round(Number(match[2].replace(/\./g, '').replace(',', '.')) * 100);
};

async function lerTotalEstimadoCents(page: Page): Promise<number> {
    let valor = '';
    await expect(async () => {
        valor = await page.getByText('Total estimado', { exact: true }).filter({ visible: true }).first()
            .locator('xpath=following-sibling::*[1]').innerText();
        expect(valor).toMatch(/R\$\s*[\d.,]+/);
    }).toPass({ timeout: 15_000 });
    return parseBrlCents(norm(valor));
}

async function adicionarDuasDiarias(page: Page) {
    await irPara(page, 'Créditos Eventuais');
    await page.getByRole('button', { name: 'Adicionar crédito', exact: true }).click();
    await page.getByRole('dialog', { name: 'Adicionar crédito' }).getByRole('button', { name: 'Adicionar Diárias de Viagem', exact: true }).click();
    const cardDiarias = page.locator('[data-preset-id="diarias"]');
    await cardDiarias.getByRole('button', { name: /Não sei as datas/i }).click();
    const qtd = cardDiarias.locator('input[inputmode="decimal"]').first();
    await qtd.fill('2');
    await qtd.blur();
    await expect(async () => {
        expect(norm(await efeitoVisivel(page).first().innerText())).toContain('Última mudança: só nas diárias (+ R$ 1.700,08)');
    }).toPass({ timeout: 10_000 });
    const editor = page.locator('dialog[id^="preset-editor-"][open]');
    if (await editor.count()) {
        await editor.getByRole('button', { name: 'Fechar', exact: true }).click();
        await expect(editor).toHaveCount(0);
    }
}

test('diárias e depois VPNI: avisa "Líquido do contracheque" na lateral, barra do celular e Resultado', async ({ page }, testInfo) => {
    const isCelular = testInfo.project.name.includes('celular');
    await abrirCalculadora(page, 'tst');
    await irParaAnalistaC13(page);
    await adicionarDuasDiarias(page);

    // Verifica Total estimado antes da VPNI (17.734,91 + 1.700,08 = 19.434,99).
    expect(await lerTotalEstimadoCents(page)).toBe(1943499);

    await irPara(page, 'Vantagens pessoais');
    const vpniInput = page.locator('#vantagem-vpni input[inputmode="decimal"]').first();
    await vpniInput.fill('2000,00');
    await vpniInput.blur();

    // Total estimado depois da VPNI (18.945,66 + 1.700,08 = 20.645,74).
    await expect.poll(() => lerTotalEstimadoCents(page)).toBe(2064574);

    await expect(async () => {
        expect(norm(await efeitoVisivel(page).first().innerText())).toContain('Última mudança: + R$ 1.210,75');
    }).toPass({ timeout: 10_000 });

    await expect(async () => {
        expect(norm(await page.locator('[data-last-change-announcement]').innerText()))
            .toBe('Última mudança: aumento de R$ 1.210,75. Líquido do contracheque: de R$ 17.734,91 para R$ 18.945,66.');
    }).toPass({ timeout: 10_000 });

    if (isCelular) {
        await semRolagemLateral(page);
        expect(await botoesCobertos(page)).toEqual([]);
        await page.getByRole('button', { name: 'Ações', exact: true }).click();
        const detalhe = norm(await page.locator('[data-last-change-detail]').innerText());
        expect(detalhe).toContain('Líquido do contracheque: de R$ 17.734,91 para R$ 18.945,66');
        await expect(page.locator('[data-last-change-dailies]')).toHaveCount(0);
        await page.getByRole('button', { name: 'Ações', exact: true }).click();
    } else {
        const texto = norm(await efeitoVisivel(page).first().innerText());
        expect(texto).toContain('Líquido do contracheque: de R$ 17.734,91 para R$ 18.945,66');
        await expect(page.locator('[data-last-change-dailies]')).toHaveCount(0);
    }

    // Etapa Resultado: aparece 1 vez sem repetição e no desktop mantém o detalhe correto.
    await irPara(page, 'Resultado');
    await expect(efeitoVisivel(page)).toHaveCount(1);
    if (!isCelular) {
        expect(norm(await efeitoVisivel(page).first().innerText()))
            .toContain('Líquido do contracheque: de R$ 17.734,91 para R$ 18.945,66');
    }
});

test('troca de cargo com diárias lançadas mostra as duas diferenças fechando com o Total estimado', async ({ page }, testInfo) => {
    const isCelular = testInfo.project.name.includes('celular');
    await abrirCalculadora(page, 'tst');
    await irParaAnalistaC13(page);
    await adicionarDuasDiarias(page);

    const totalAntes = await lerTotalEstimadoCents(page);
    await irPara(page, 'Dados básicos');
    await page.getByLabel('Cargo', { exact: true }).selectOption('tecnico');

    await expect.poll(() => lerTotalEstimadoCents(page)).not.toBe(totalAntes);
    const totalDepois = await lerTotalEstimadoCents(page);

    let headline = '';
    let detalhe = '';
    let diariasTexto = '';

    if (isCelular) {
        await semRolagemLateral(page);
        expect(await botoesCobertos(page)).toEqual([]);
        headline = norm(await efeitoVisivel(page).first().innerText());
        await page.getByRole('button', { name: 'Ações', exact: true }).click();
        await expect(page.locator('[data-last-change-dailies]').filter({ visible: true })).toHaveCount(1);
        detalhe = norm(await page.locator('[data-last-change-detail]').innerText());
        diariasTexto = norm(await page.locator('[data-last-change-dailies]').filter({ visible: true }).first().innerText());
        await page.getByRole('button', { name: 'Ações', exact: true }).click();
    } else {
        await expect(page.locator('[data-last-change-dailies]').filter({ visible: true })).toHaveCount(1);
        const box = norm(await efeitoVisivel(page).first().innerText());
        headline = box;
        detalhe = box;
        diariasTexto = norm(await page.locator('[data-last-change-dailies]').filter({ visible: true }).first().innerText());
    }

    expect(headline).toMatch(/Última mudança: - R\$/);
    expect(detalhe).toContain('Líquido do contracheque: de R$ 17.734,91 para');
    expect(diariasTexto).toMatch(/^Diárias: [+-] R\$ .+ \(de R\$ 1\.700,08 para R\$ .+\)$/);

    const diffHolerite = parseBrlCents(headline.match(/Última mudança:\s*([+-]\s*R\$\s*[\d.,]+)/)?.[1] ?? '');
    const diffDiarias = parseBrlCents(diariasTexto.match(/Diárias:\s*([+-]\s*R\$\s*[\d.,]+)/)?.[1] ?? '');
    expect(diffHolerite + diffDiarias).toBe(totalDepois - totalAntes);

    const anuncio = norm(await page.locator('[data-last-change-announcement]').innerText());
    expect(anuncio).toContain('Líquido do contracheque: de R$ 17.734,91 para');
    expect(anuncio).toContain('Diárias:');
});

test('troca de órgão com efeito na tela apaga o efeito e ele não volta sozinho', async ({ page }) => {
    await mockDatabase(page, 'tst', [], { catalogoCompleto: true });
    await page.clock.setFixedTime(new Date('2026-12-29T12:00:00-03:00'));
    await page.goto('/simulador/tst');
    await expect(page.getByLabel('Mês da folha')).toHaveValue('DEZEMBRO');

    await irParaAnalistaC13(page);
    await expect(efeitoVisivel(page)).toHaveCount(1);

    await page.getByRole('button', { name: /Trocar (tribunal|órgão):/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /JMU/i }).first().click();

    await expect(page).toHaveURL(/\/simulador\/jmu$/);
    await lerLiquidoVisivel(page);
    await expect(efeitoVisivel(page)).toHaveCount(0);
    // Garante que o efeito não volta após estabilizar.
    await page.waitForTimeout(300);
    await expect(efeitoVisivel(page)).toHaveCount(0);
});

test('entrar, sair e trocar de conta com efeito na tela apagam o efeito', async ({ page }) => {
    await mockDatabase(page, 'tst');
    await page.clock.setFixedTime(new Date('2026-12-29T12:00:00-03:00'));
    await page.goto('/simulador/tst');
    await expect(page.getByLabel('Mês da folha')).toHaveValue('DEZEMBRO');

    await irParaAnalistaC13(page);
    await expect(efeitoVisivel(page)).toHaveCount(1);

    // 1. Entrar na conta A com efeito na tela.
    await page.goto('/acesso?redirect=%2Fsimulador%2Ftst');
    await page.getByLabel('Email', { exact: false }).first().fill('pessoa@example.invalid');
    await page.getByLabel('Senha', { exact: false }).first().fill('senha-ficticia');
    await page.locator('form').getByRole('button', { name: /Entrar/ }).click();
    await expect(page).toHaveURL(/\/simulador\/tst$/);
    await lerLiquidoVisivel(page);
    await expect(efeitoVisivel(page)).toHaveCount(0);

    // Gera novo efeito logado como conta A.
    await irParaAnalistaC13(page);
    await expect(efeitoVisivel(page)).toHaveCount(1);

    // 2. Sair da conta A.
    await page.goto('/minha-area');
    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page).toHaveURL(/\/acesso/);
    await page.goto('/simulador/tst');
    await lerLiquidoVisivel(page);
    await expect(efeitoVisivel(page)).toHaveCount(0);

    // 3. Troca de conta (A -> B).
    await page.goto('/acesso?redirect=%2Fsimulador%2Ftst');
    await page.getByLabel('Email', { exact: false }).first().fill('pessoa@example.invalid');
    await page.getByLabel('Senha', { exact: false }).first().fill('senha-ficticia');
    await page.locator('form').getByRole('button', { name: /Entrar/ }).click();
    await expect(page).toHaveURL(/\/simulador\/tst$/);
    await irParaAnalistaC13(page);
    await expect(efeitoVisivel(page)).toHaveCount(1);

    await page.goto('/minha-area');
    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page).toHaveURL(/\/acesso/);
    await page.goto('/acesso?redirect=%2Fsimulador%2Ftst');
    await page.getByLabel('Email', { exact: false }).first().fill('outra@example.invalid');
    await page.getByLabel('Senha', { exact: false }).first().fill('senha-ficticia');
    await page.locator('form').getByRole('button', { name: /Entrar/ }).click();
    await expect(page).toHaveURL(/\/simulador\/tst$/);
    await lerLiquidoVisivel(page);
    await expect(efeitoVisivel(page)).toHaveCount(0);
});

test('cálculo pendente oculta o efeito e ao resolver compara com o "antes" correto', async ({ page }, testInfo) => {
    const isCelular = testInfo.project.name.includes('celular');
    await abrirCalculadora(page, 'tst');
    await irParaAnalistaC13(page);

    // Gera pendência real de apuração previdenciária via "PSS por competência original" na VPNI.
    await irPara(page, 'Vantagens pessoais');
    const vpniCard = page.locator('#vantagem-vpni');
    const vpniInput = vpniCard.locator('input[inputmode="decimal"]').first();
    await vpniInput.fill('2000,00');
    await vpniInput.blur();
    await esperarLiquido(page, 18945.66);

    const taxSummary = vpniCard.locator('summary').first();
    if (await taxSummary.isVisible()) await taxSummary.click();
    const pssGroup = vpniCard.getByRole('group', { name: /PSS/i });
    await pssGroup.getByRole('radio', { name: 'Competência original', exact: true }).check();

    await expect(page.locator('#calculator-pension-pending').filter({ visible: true }).first()).toBeVisible();
    await expect(efeitoVisivel(page)).toHaveCount(0);

    // Resolve a pendência voltando PSS para mensal; compara contra o "antes" válido (18.945,66).
    await pssGroup.getByRole('radio', { name: 'Mensal', exact: true }).check();
    await expect(page.locator('#calculator-pension-pending').filter({ visible: true })).toHaveCount(0);
    await esperarLiquido(page, 18945.66);

    // Próxima mudança real compara contra 18.945,66 (antes da pendência).
    await irPara(page, 'Imposto de Renda');
    const depInput = page.locator('#dependentes-ir input[type="number"]').first();
    await depInput.fill('3');
    await depInput.blur();
    await esperarLiquido(page, 19102.08);

    await expect(async () => {
        expect(norm(await efeitoVisivel(page).first().innerText())).toContain('Última mudança: + R$ 156,42');
    }).toPass({ timeout: 10_000 });
    if (!isCelular) {
        expect(norm(await efeitoVisivel(page).first().innerText())).toContain('De R$ 18.945,66 para R$ 19.102,08');
    }
});
