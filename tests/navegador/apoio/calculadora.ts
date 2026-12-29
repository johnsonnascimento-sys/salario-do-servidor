import { expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8'));
const frozen = read('tests/fixtures/pju-config-2026-12-29.json');
const asRows = (config: Record<string, unknown>) =>
    Object.entries(config).map(([config_key, config_value]) => ({ config_key, config_value, valid_to: null }));

const USUARIO = { id: '14000000-0000-4000-8000-000000000001', aud: 'authenticated', role: 'authenticated', email: 'pessoa@example.invalid', user_metadata: {}, app_metadata: {}, factors: [] };

/** Responde às consultas do site com a configuração congelada. Qualquer outra chamada ao banco falha. */
async function mockDatabase(page: Page, slug: string, holerites: Array<Record<string, unknown>> = []) {
    const sheet = read(`supabase/catalogs/pju/${slug}.json`);
    const catalogRow = { ...sheet, configuration: undefined };
    await page.route('https://example.supabase.co/**', route => {
        const url = new URL(route.request().url());
        const single = route.request().headers().accept?.includes('vnd.pgrst.object');
        const reply = (rows: unknown[]) => route.fulfill({ json: single ? rows[0] ?? null : rows });
        switch (url.pathname) {
            case '/rest/v1/public_org_catalog': return reply([catalogRow]);
            case '/rest/v1/org_config': return reply(url.searchParams.get('status') ? [] : [sheet]);
            case '/rest/v1/global_config': return reply(asRows(frozen.global_config));
            case '/rest/v1/power_config': return reply(asRows(frozen.power_config));
            case '/rest/v1/user_payslips': {
                if (!holerites.length) return route.abort();
                const id = url.searchParams.get('id')?.replace('eq.', '');
                const found = holerites.filter(item => !id || item.id === id);
                // A lista pede só os campos do regime, como o PostgREST devolve; o detalhe pede o holerite inteiro.
                const rows = url.searchParams.get('select')?.includes('->') ? found.map(({ calculator_state, ...item }) => {
                    const state = calculator_state as Record<string, unknown>;
                    return { ...item, ...Object.fromEntries(['regimePrev', 'regimePrevConfirmacao', 'funprespParticipacao', 'commissionProfile', 'military', 'stateCivil']
                        .map(campo => [campo, state[campo] ?? null])) };
                }) : found;
                return route.fulfill({ json: single ? rows[0] ?? null : rows, headers: { 'content-range': `0-${rows.length - 1}/${rows.length}`, 'access-control-expose-headers': 'content-range' } });
            }
            case '/auth/v1/user': return holerites.length ? route.fulfill({ json: USUARIO }) : route.abort();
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
export async function abrirComHolerites(page: Page, caminho: string, holerites: Array<Record<string, unknown>>, slug = 'tst') {
    await mockDatabase(page, slug, holerites);
    await page.clock.setFixedTime(new Date('2026-12-29T12:00:00-03:00'));
    const expira = Math.floor(Date.parse('2026-12-30T12:00:00-03:00') / 1000);
    const parte = (valor: unknown) => Buffer.from(JSON.stringify(valor)).toString('base64url');
    const token = `${parte({ alg: 'HS256', typ: 'JWT' })}.${parte({ sub: USUARIO.id, role: 'authenticated', aal: 'aal1', exp: expira })}.${parte('teste')}`;
    await page.addInitScript(([sessao]) => localStorage.setItem('sb-example-auth-token', sessao), [JSON.stringify({
        access_token: token, refresh_token: 'teste', token_type: 'bearer', expires_in: 86400, expires_at: expira, user: USUARIO,
    })]);
    await page.goto(caminho);
}

export async function irPara(page: Page, etapa: string) {
    const abrirEtapas = page.getByRole('button', { name: 'Abrir etapas da simulação' });
    const noCelular = await abrirEtapas.isVisible();
    if (noCelular) await abrirEtapas.click();
    const etapas = noCelular ? page.getByRole('dialog') : page.getByRole('navigation', { name: 'Etapas da simulação' });
    await etapas.getByRole('button', { name: etapa }).click();
    await expect(page.getByRole('heading', { name: etapa, level: 2, exact: true })).toBeVisible();
}

const semEspacoRigido = (texto: string) => texto.replace(/\u00a0/g, ' ');

/** O líquido visível: barra inferior no celular, resumo ao lado no computador. */
export async function esperarLiquido(page: Page, valor: number) {
    const esperado = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor);
    await expect(async () => {
        const visivel = await page.getByText('Líquido do holerite', { exact: true }).filter({ visible: true }).first()
            .locator('xpath=following-sibling::*[1]').innerText();
        expect(semEspacoRigido(visivel)).toBe(semEspacoRigido(esperado));
    }).toPass({ timeout: 15_000 });
}
