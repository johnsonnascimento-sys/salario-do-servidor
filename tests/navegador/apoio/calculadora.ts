import { expect, type Page } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8'));
const frozen = read('tests/fixtures/pju-config-2026-12-29.json');
const mpuSeed = readFileSync(new URL('../../../supabase/migrations/20261214200000_register_mpu_beta_power_and_org_config.sql', import.meta.url), 'utf8')
    .split('$mpu_power$')[1];
const mpuPower = Object.fromEntries([...mpuSeed.matchAll(/\('([a-z_]+)', \$json\$([\s\S]*?)\$json\$::jsonb\)/g)]
    .map(([, key, config]) => [key, JSON.parse(config)]));
// Precisão da folha cadastrada em 20261216190000_mpu_wave1_precision_cne_normas.sql.
mpuPower.remuneration_model.round_base_before_gratification = true;
const asRows = (config: Record<string, unknown>) =>
    Object.entries(config).map(([config_key, config_value]) => ({ config_key, config_value, valid_to: null }));

/** Pessoa fictícia de um e-mail; cada e-mail é uma conta. */
export const conta = (email: string) => ({ ...USUARIO, id: email === USUARIO.email ? USUARIO.id : '14000000-0000-4000-8000-000000000002', email });

const USUARIO = { id: '14000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'pessoa@example.invalid', user_metadata: {}, app_metadata: {}, factors: [] };

function sessaoDe(usuario: { id: string }) {
    const expira = Math.floor(Date.parse('2026-12-30T12:00:00-03:00') / 1000);
    const parte = (valor: unknown) => Buffer.from(JSON.stringify(valor)).toString('base64url');
    const token = `${parte({ alg: 'HS256', typ: 'JWT' })}.${parte({ sub: usuario.id, role: 'authenticated', aal: 'aal1', exp: expira })}.${parte('teste')}`;
    return { access_token: token, refresh_token: 'teste', token_type: 'bearer', expires_in: 86400, expires_at: expira, user: usuario };
}

/** Responde às consultas do site com a configuração congelada. Qualquer outra chamada ao banco falha. */
export async function mockDatabase(
    page: Page, slug: string, contracheques: Array<Record<string, unknown>> = [],
    opcoes: { catalogoCompleto?: boolean; regrasDoOrgao?: Record<string, unknown>; regrasGlobais?: Record<string, unknown> } = {},
) {
    let conectado = contracheques.length ? conta(USUARIO.email) : null;
    const sheet = read(`supabase/catalogs/${slug === 'mpu' ? 'mpu' : 'pju'}/${slug}.json`);
    if (opcoes.regrasDoOrgao) Object.assign(sheet.configuration, opcoes.regrasDoOrgao);
    const sheets = (opcoes.catalogoCompleto ? ['pju', 'mpu'].flatMap(branch =>
        readdirSync(new URL(`../../../supabase/catalogs/${branch}`, import.meta.url))
            .filter(name => name.endsWith('.json')).map(name => read(`supabase/catalogs/${branch}/${name}`))
    ) : [sheet]).map(item => item.org_slug === slug ? sheet : item);
    const rows = sheets.map(({ configuration, ...item }) => item);
    await page.route('https://example.supabase.co/**', route => {
        const url = new URL(route.request().url());
        const single = route.request().headers().accept?.includes('vnd.pgrst.object');
        const reply = (rows: unknown[]) => route.fulfill({ json: single ? rows[0] ?? null : rows });
        switch (url.pathname) {
            case '/rest/v1/public_org_catalog': {
                const requested = url.searchParams.get('org_slug')?.replace('eq.', '');
                return reply(rows.filter(item => !requested || item.org_slug === requested));
            }
            case '/rest/v1/org_config': {
                const requested = url.searchParams.get('org_slug')?.replace('eq.', '');
                return reply(url.searchParams.get('status') ? [] : sheets.filter(item => !requested || item.org_slug === requested));
            }
            case '/rest/v1/global_config': return reply(asRows({ ...frozen.global_config, ...opcoes.regrasGlobais }));
            case '/rest/v1/power_config': return reply(asRows(url.searchParams.get('power_name') === 'eq.MPU' ? mpuPower : frozen.power_config));
            case '/rest/v1/user_payslips': {
                if (!contracheques.length) return route.abort();
                const id = url.searchParams.get('id')?.replace('eq.', '');
                const found = contracheques.filter(item => !id || item.id === id);
                // A lista pede só os campos do regime, como o PostgREST devolve; o detalhe pede o holerite inteiro.
                const rows = url.searchParams.get('select')?.includes('->') ? found.map(({ calculator_state, ...item }) => {
                    const state = calculator_state as Record<string, unknown>;
                    return { ...item, ...Object.fromEntries(['regimePrev', 'regimePrevConfirmacao', 'funprespParticipacao', 'commissionProfile', 'military', 'stateCivil']
                        .map(campo => [campo, state[campo] ?? null])) };
                }) : found;
                return route.fulfill({ json: single ? rows[0] ?? null : rows, headers: { 'content-range': `0-${rows.length - 1}/${rows.length}`, 'access-control-expose-headers': 'content-range' } });
            }
            case '/auth/v1/user': return conectado ? route.fulfill({ json: conectado }) : route.abort();
            case '/auth/v1/token': {
                conectado = conta(route.request().postDataJSON().email);
                return route.fulfill({ json: sessaoDe(conectado) });
            }
            case '/auth/v1/logout': conectado = null; return route.fulfill({ status: 204 });
            default: return route.abort();
        }
    });
}

/** Abre a calculadora com o relógio em 29/12/2026, para a competência inicial ser dezembro de 2026. */
export async function abrirCalculadora(page: Page, slug = 'tst') {
    if (!process.env.E2E_BASE_URL) await mockDatabase(page, slug);
    await page.clock.setFixedTime(new Date('2026-12-29T12:00:00-03:00'));
    await page.goto(`/simulador/${slug}`);
    await expect(page.getByLabel('Mês da folha')).toHaveValue('DEZEMBRO');
    await expect(page.getByLabel('Ano da folha')).toHaveValue('2026');
}

/** Abre uma página com uma pessoa fictícia conectada e estes holerites salvos. Nada chega ao banco real. */
export async function abrirComHolerites(
    page: Page,
    caminho: string,
    contracheques: Array<Record<string, unknown>>,
    slug = 'tst',
    opcoes?: Parameters<typeof mockDatabase>[3],
) {
    await mockDatabase(page, slug, contracheques, opcoes);
    await page.clock.setFixedTime(new Date('2026-12-29T12:00:00-03:00'));
    await page.addInitScript(([sessao]) => localStorage.setItem('sb-example-auth-token', sessao), [JSON.stringify(sessaoDe(USUARIO))]);
    await page.goto(caminho);
}

export async function irPara(page: Page, etapa: string) {
    const abrirEtapas = page.getByRole('button', { name: 'Abrir etapas da simulação', exact: true });
    const menuComputador = page.getByRole('navigation', { name: 'Etapas da simulação' }).locator('.calculator-nav-desktop');
    const botaoComputador = menuComputador.getByRole('button', { name: etapa });
    const controle = abrirEtapas.or(botaoComputador).filter({ visible: true });
    const noCelular = await controle.getAttribute('aria-haspopup') === 'dialog';
    await controle.click();
    if (noCelular) {
        const menuCelular = page.getByRole('dialog', { name: 'Etapas da simulação' });
        await menuCelular.getByRole('button', { name: etapa }).click();
    }
    await expect(page.getByRole('heading', { name: etapa, level: 2, exact: true })).toBeVisible();
}

const semEspacoRigido = (texto: string) => texto.replace(/\u00a0/g, ' ');

/** O líquido visível: barra inferior no celular, resumo ao lado no computador. */
export async function esperarLiquido(page: Page, valor: number) {
    const esperado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
    await expect(async () => {
        const visivel = await page.getByText('Líquido do contracheque', { exact: true }).filter({ visible: true }).first()
            .locator('xpath=following-sibling::*[1]').innerText();
        expect(semEspacoRigido(visivel)).toBe(semEspacoRigido(esperado));
    }).toPass({ timeout: 15_000 });
}

export async function semRolagemLateral(page: Page) {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

/** Rola a página até cada botão e confere se o toque no centro chega a ele. Devolve os que nenhuma rolagem descobre. */
export const botoesCobertos = (page: Page, area = 'body') => page.locator(area).first().evaluate(raiz => {
    const visiveis = Array.from(raiz.querySelectorAll<HTMLElement>('button, summary'))
        .filter(botao => botao.checkVisibility({ visibilityProperty: true }) && !botao.closest('details:not([open]) > :not(summary)'));
    return visiveis.flatMap(botao => {
        let porCima: Element | null = null;
        for (const posicao of ['centro', 'alto da tela'] as const) {
            botao.scrollIntoView({ block: 'center', behavior: 'instant' });
            if (posicao === 'alto da tela') window.scrollBy({ top: botao.getBoundingClientRect().top - 4, behavior: 'instant' });
            const { left, top, width, height } = botao.getBoundingClientRect();
            porCima = document.elementFromPoint(left + width / 2, top + height / 2);
            if (porCima && botao.contains(porCima)) return [];
        }
        return [`${botao.getAttribute('aria-label') || botao.textContent?.trim()} coberto por ${porCima?.outerHTML.slice(0, 80)}`];
    });
});
