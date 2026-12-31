import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { NET_BASELINE } from '../fixtures/tstNetBaseline';
import { abrirCalculadora, abrirComHolerites, esperarLiquido, irPara, mockDatabase } from './apoio/calculadora';

const { cargo, padrao, liquido } = NET_BASELINE[3];
const CHAVE = 'sds_calculator_tab_draft_v1';
const salvo = JSON.parse(readFileSync(new URL('../fixtures/holerite-sem-confirmacao.json', import.meta.url), 'utf8'));

const guardado = (page: Page) => page.evaluate(chave => sessionStorage.getItem(chave), CHAVE);
const avisoDoRascunho = (page: Page) => page.locator('[data-draft-notice]');
const etapaAberta = (page: Page, nome: string) => expect(page.getByRole('heading', { name: nome, level: 2, exact: true })).toBeVisible();

async function preencher(page: Page) {
    await irPara(page, 'Dados básicos');
    await page.getByLabel('Cargo', { exact: true }).selectOption(cargo);
    await page.getByLabel('Classe/Padrão').selectOption(padrao);
    await irPara(page, 'Previdência e abono');
    await page.getByRole('radio', { name: 'Limitada ao teto do INSS' }).check();
    await esperarLiquido(page, liquido.rpc);
}

/** No celular, as ações ficam atrás de "Ações". */
async function acionar(page: Page, nome: 'Salvar' | 'Contracheques' | 'Limpar') {
    const exportar = page.getByRole('button', { name: 'Ações', exact: true });
    if (await exportar.isVisible() && await exportar.getAttribute('aria-expanded') === 'false') await exportar.click();
    await page.locator('[data-calculator-results-bar], aside').getByRole('button', { name: nome, exact: true }).filter({ visible: true }).first().click();
}

async function entrar(page: Page, email: string) {
    await page.getByLabel('Email', { exact: false }).first().fill(email);
    await page.getByLabel('Senha', { exact: false }).first().fill('senha-ficticia');
    await page.locator('form').getByRole('button', { name: /Entrar/ }).click();
}

async function conferirRecuperado(page: Page) {
    await esperarLiquido(page, liquido.rpc);
    await etapaAberta(page, 'Previdência e abono');
    await expect(page.getByRole('radio', { name: 'Limitada ao teto do INSS' })).toBeChecked();
    await irPara(page, 'Dados básicos');
    await expect(page.getByLabel('Cargo', { exact: true })).toHaveValue(cargo);
    await expect(page.getByLabel('Classe/Padrão')).toHaveValue(padrao);
    await irPara(page, 'Previdência e abono');
}

test.beforeEach(() => { test.skip(Boolean(process.env.E2E_BASE_URL), 'usa sessões e contracheques fictícios'); });

test('recarregar devolve o preenchimento e a etapa, sem guardar observações nem resultado', async ({ page }) => {
    await abrirCalculadora(page);
    expect(await guardado(page)).toBeNull();
    await expect(avisoDoRascunho(page)).toHaveCount(0);

    await preencher(page);
    await irPara(page, 'Observações/Notas');
    await page.locator('textarea').filter({ visible: true }).first().fill('processo 123 da Maria');
    await irPara(page, 'Previdência e abono');
    const texto = (await guardado(page))!;
    for (const fora of ['Maria', 'observacoes', '"nome"', '"liquido"', 'totalBruto', 'result']) expect(texto).not.toContain(fora);

    await page.reload();
    await conferirRecuperado(page);
    await expect(avisoDoRascunho(page)).toContainText('Recuperamos o que você preencheu nesta aba.');
    await irPara(page, 'Observações/Notas');
    await expect(page.locator('textarea').filter({ visible: true }).first()).toHaveValue('');
});

test('"Apagar rascunho" limpa a tela e não volta ao recarregar', async ({ page }) => {
    await abrirCalculadora(page);
    await preencher(page);
    await page.reload();
    page.on('dialog', dialogo => dialogo.accept());
    await avisoDoRascunho(page).getByRole('button', { name: 'Apagar rascunho' }).click();
    await expect(avisoDoRascunho(page)).toHaveCount(0);
    await expect(page.getByRole('radio', { name: 'Limitada ao teto do INSS' })).not.toBeChecked();
    expect(await guardado(page)).toBeNull();
    await page.reload();
    await etapaAberta(page, 'Competência');
    await expect(avisoDoRascunho(page)).toHaveCount(0);
});

test('o aviso de beta fechado vem antes do login, e a simulação volta com a conta aberta', async ({ page }) => {
    await abrirCalculadora(page);
    await preencher(page);
    await acionar(page, 'Salvar');
    const aviso = page.getByRole('dialog', { name: 'Entre para usar Meus Contracheques' });
    await expect(aviso).toContainText('O cadastro está em beta fechado');
    await aviso.getByRole('button', { name: 'Continuar simulando' }).click();
    await expect(aviso).toHaveCount(0);
    await esperarLiquido(page, liquido.rpc);

    await acionar(page, 'Salvar');
    await aviso.getByRole('button', { name: 'Já tenho conta' }).click();
    await expect(page).toHaveURL(/\/acesso\?redirect=/);
    await expect(page.getByText('Só para quem já tem conta.')).toBeVisible();
    await entrar(page, 'pessoa@example.invalid');
    await expect(page).toHaveURL(/\/simulador\/tst$/);
    await conferirRecuperado(page);

    // Continua valendo para a mesma conta ao recarregar.
    await page.reload();
    await conferirRecuperado(page);
});

test('nada de uma conta aparece para visitante ou para outra conta', async ({ page }) => {
    await abrirCalculadora(page);
    await acionar(page, 'Salvar');
    await page.getByRole('button', { name: 'Já tenho conta' }).click();
    await entrar(page, 'pessoa@example.invalid');
    await expect(page.getByLabel('Mês da folha')).toBeVisible();
    await preencher(page);
    const daContaA = (await guardado(page))!;
    expect(daContaA).not.toContain('14000000');

    await page.goto('/minha-area');
    await page.getByRole('button', { name: 'Sair' }).click();
    await expect(page).toHaveURL(/\/acesso/);
    expect(await guardado(page)).toBeNull();

    await page.goBack();
    await page.goto('/simulador/tst');
    await etapaAberta(page, 'Competência');
    await expect(avisoDoRascunho(page)).toHaveCount(0);

    // Sessão encerrada com a aba fechada: o rascunho da conta A volta com a aba, mas não com os dados na tela.
    for (const outra of [null, 'outra@example.invalid']) {
        if (outra) {
            await page.goto('/acesso?redirect=%2Fsimulador%2Ftst');
            await entrar(page, outra);
            await expect(page.getByLabel('Mês da folha')).toBeVisible();
        }
        await page.evaluate(([chave, valor]) => sessionStorage.setItem(chave, valor), [CHAVE, daContaA]);
        await page.reload();
        await etapaAberta(page, 'Competência');
        await expect(avisoDoRascunho(page)).toHaveCount(0);
        expect(await guardado(page)).toBeNull();
    }
});

test('sair em outra aba apaga o rascunho desta', async ({ page, context }) => {
    await abrirCalculadora(page);
    await preencher(page);
    expect(await guardado(page)).not.toBeNull();
    const outraAba = await context.newPage();
    await outraAba.goto('/privacidade');
    await outraAba.evaluate(() => {
        const canal = new BroadcastChannel('sds_auth_session_v1');
        canal.postMessage({ reason: 'logout' });
    });
    await expect.poll(() => guardado(page)).toBeNull();
    await expect(page.getByRole('radio', { name: 'Limitada ao teto do INSS' })).not.toBeChecked();
});

test('abrir o simulador por um link começa uma simulação nova; voltar no navegador recupera', async ({ page }) => {
    await abrirCalculadora(page);
    await preencher(page);
    await page.getByLabel('Menu do site').click();
    await page.getByRole('navigation', { name: 'Navegação do site' }).getByRole('link', { name: 'Quem Somos' }).click();
    await expect(page).toHaveURL(/quem-somos/);
    await page.goBack();
    await conferirRecuperado(page);

    await page.evaluate(() => window.history.pushState({}, '', '/quem-somos'));
    await page.goto('/');
    await page.getByRole('combobox', { name: 'Onde você trabalha?' }).fill('TST');
    await page.getByRole('option').first().click();
    await expect(page).toHaveURL(/\/simulacao-rapida\?orgao=tst$/);
    await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
    await expect(page).toHaveURL(/\/simulador\/tst$/);
    await etapaAberta(page, 'Competência');
    await expect(avisoDoRascunho(page)).toHaveCount(0);
});

test('contracheque salvo vem antes do rascunho e não vira rascunho', async ({ page }) => {
    await abrirComHolerites(page, '/simulador/tst', [salvo]);
    await etapaAberta(page, 'Competência');
    await preencher(page);
    const antes = await guardado(page);
    await page.goto(`/simulador/tst?editPayslipId=${salvo.id}`);
    await esperarLiquido(page, salvo.liquido);
    await expect(avisoDoRascunho(page)).toHaveCount(0);
    await irPara(page, 'Previdência e abono');
    await page.getByRole('radio', { name: 'Sem limite do teto do INSS' }).check();
    expect(await guardado(page)).toBe(antes);
    await page.reload();
    await esperarLiquido(page, salvo.liquido);
});

test('navegador que bloqueia o rascunho: a simulação segue e avisa', async ({ page }) => {
    await page.addInitScript(() => {
        const original = Storage.prototype.setItem;
        Storage.prototype.setItem = function (...args) {
            if (this === window.sessionStorage) throw new DOMException('bloqueado', 'QuotaExceededError');
            return original.apply(this, args);
        };
    });
    await abrirCalculadora(page);
    await preencher(page);
    await expect(avisoDoRascunho(page)).toContainText('Este navegador não deixa guardar o rascunho.');
    await acionar(page, 'Salvar');
    await expect(page.getByRole('dialog')).toContainText('Exporte antes de entrar.');
});

const modeMenu = (page: Page) => page.getByRole('navigation', { name: 'Modo de simulação' });

async function conferirSimulacaoNovaDez2026(page: Page) {
    // A rápida usa o mesmo rótulo de líquido: espera a avançada assumir a tela.
    await expect(page.locator('[data-quick-scroll]')).toHaveCount(0);
    await irPara(page, 'Resultado');
    await esperarLiquido(page, 9004.21);
    const detalhamento = page.locator('#detalhamento');
    await expect(detalhamento).toContainText('4.073,63');
}

test('Limpar após troca de modo restaura competência, vencimento e líquido de dezembro de 2026', async ({ page }) => {
    await abrirCalculadora(page);
    await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
    await expect(page).toHaveURL(/\/simulacao-rapida$/);
    await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
    await expect(page).toHaveURL(/\/simulador\/tst$/);
    await expect(page.locator('[data-quick-scroll]')).toHaveCount(0);
    await esperarLiquido(page, 9004.21);

    page.once('dialog', dialogo => dialogo.accept());
    await acionar(page, 'Limpar');
    await conferirSimulacaoNovaDez2026(page);
});

test('Apagar rascunho após troca de modo e recarregar restaura vencimento e líquido de dezembro de 2026', async ({ page }) => {
    await abrirCalculadora(page);
    await modeMenu(page).getByRole('link', { name: 'Rápida' }).click();
    await expect(page).toHaveURL(/\/simulacao-rapida$/);
    await modeMenu(page).getByRole('link', { name: 'Avançada' }).click();
    await expect(page).toHaveURL(/\/simulador\/tst$/);
    await expect(page.locator('[data-quick-scroll]')).toHaveCount(0);
    await esperarLiquido(page, 9004.21);
    await expect.poll(() => guardado(page)).not.toBeNull();
    await page.reload();
    await expect(avisoDoRascunho(page).getByRole('button', { name: 'Apagar rascunho' })).toBeVisible();

    page.once('dialog', dialogo => dialogo.accept());
    await avisoDoRascunho(page).getByRole('button', { name: 'Apagar rascunho' }).click();
    await conferirSimulacaoNovaDez2026(page);
});

test('sair em outra aba restaura competência, vencimento e líquido de dezembro de 2026', async ({ page, context }) => {
    await abrirCalculadora(page);
    await preencher(page);
    const outraAba = await context.newPage();
    await outraAba.goto('/privacidade');
    await outraAba.evaluate(() => {
        const canal = new BroadcastChannel('sds_auth_session_v1');
        canal.postMessage({ reason: 'logout' });
    });
    await expect.poll(() => guardado(page)).toBeNull();
    await outraAba.close();
    await conferirSimulacaoNovaDez2026(page);
});

test('Limpar em contracheque salvo aberto para edição restaura vencimento e líquido de dezembro de 2026', async ({ page }) => {
    await abrirComHolerites(page, `/simulador/tst?editPayslipId=${salvo.id}`, [salvo]);
    await esperarLiquido(page, salvo.liquido);

    page.once('dialog', dialogo => dialogo.accept());
    await acionar(page, 'Limpar');
    await conferirSimulacaoNovaDez2026(page);
});

test('contracheque salvo aberto sem Limpar mantém período e tabelas próprios', async ({ page }) => {
    const salvoComPeriodoAnterior = {
        ...salvo,
        id: '14000000-0000-4000-8000-000000000003',
        calculator_state: {
            ...salvo.calculator_state,
            periodo: 0,
            tabelaPSS: '2025',
            tabelaIR: '2025_maio',
            mesRef: 'DEZEMBRO',
            anoRef: 2026,
        },
    };
    await abrirComHolerites(page, `/simulador/tst?editPayslipId=${salvoComPeriodoAnterior.id}`, [salvoComPeriodoAnterior]);
    await irPara(page, 'Resultado');
    const detalhamento = page.locator('#detalhamento');
    await expect(detalhamento).toContainText('9.292,14');
    await expect(detalhamento).not.toContainText('10.035,51');
    await expect(detalhamento).toContainText('8.157,41');
});

test('logado que recarrega vê aviso, botão Apagar rascunho, etapa e líquido; apagar restaura dezembro de 2026', async ({ page }) => {
    await abrirCalculadora(page);
    await acionar(page, 'Salvar');
    await page.getByRole('button', { name: 'Já tenho conta' }).click();
    await entrar(page, 'pessoa@example.invalid');
    await expect(page).toHaveURL(/\/simulador\/tst$/);
    await expect(page.getByLabel('Mês da folha')).toBeVisible();

    await irPara(page, 'Dados básicos');
    await page.getByLabel('Cargo', { exact: true }).selectOption('analista');
    await page.getByLabel('Classe/Padrão').selectOption('C13');
    await esperarLiquido(page, 17734.91);
    await irPara(page, 'Vantagens pessoais');
    await expect.poll(() => guardado(page)).not.toBeNull();

    await page.reload();
    await etapaAberta(page, 'Vantagens pessoais');
    await esperarLiquido(page, 17734.91);
    await expect(avisoDoRascunho(page)).toContainText('Recuperamos o que você preencheu nesta aba.');
    await expect(avisoDoRascunho(page).getByRole('button', { name: 'Apagar rascunho' })).toBeVisible();

    page.once('dialog', dialogo => dialogo.accept());
    await avisoDoRascunho(page).getByRole('button', { name: 'Apagar rascunho' }).click();
    await conferirSimulacaoNovaDez2026(page);
});

test('visitante com calculadora aberta que entra em outra aba volta ao período de dezembro de 2026', async ({ page, context }) => {
    await abrirCalculadora(page);
    await preencher(page);

    const outraAba = await context.newPage();
    await mockDatabase(outraAba, 'tst');
    await outraAba.clock.setFixedTime(new Date('2026-12-29T12:00:00-03:00'));
    await outraAba.goto('/acesso');
    await entrar(outraAba, 'pessoa@example.invalid');
    await expect(outraAba).not.toHaveURL(/\/acesso/);

    await expect(page.getByRole('radio', { name: 'Limitada ao teto do INSS' })).not.toBeChecked();
    await outraAba.close();
    await conferirSimulacaoNovaDez2026(page);
});
