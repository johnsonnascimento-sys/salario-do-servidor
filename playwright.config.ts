import { defineConfig, devices } from '@playwright/test';

/**
 * Testes em navegador. O banco é trocado por uma cópia congelada da configuração pública.
 * Com E2E_BASE_URL, os mesmos testes rodam contra um site publicado, só com leitura.
 */
const liveUrl = process.env.E2E_BASE_URL;
const localUrl = 'http://localhost:4173';

/** Só trocar `locale` não basta: a leitura dos campos segue o idioma da interface do Chromium. */
const browserIn = (language: 'pt-BR' | 'en-US') => ({
    locale: language,
    launchOptions: {
        args: [`--lang=${language}`],
        env: { ...process.env, LANGUAGE: language.replace('-', '_') } as Record<string, string>,
    },
});

export default defineConfig({
    testDir: 'tests/navegador',
    forbidOnly: Boolean(process.env.CI),
    fullyParallel: true,
    retries: 0,
    // A primeira página espera o Vite compilar o site.
    expect: { timeout: 15_000 },
    reporter: [['list']],
    use: { baseURL: liveUrl || localUrl, trace: 'off', timezoneId: 'America/Sao_Paulo' },
    projects: [
        { name: 'computador', use: { ...devices['Desktop Chrome'], ...browserIn('pt-BR'), viewport: { width: 1280, height: 900 } } },
        { name: 'celular', use: { ...devices['Desktop Chrome'], ...browserIn('pt-BR'), viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
    ],
    webServer: liveUrl ? undefined : {
        command: 'npx vite --port 4173 --strictPort --host localhost',
        url: localUrl,
        reuseExistingServer: !process.env.CI,
        env: { VITE_SUPABASE_URL: 'https://example.supabase.co', VITE_SUPABASE_ANON_KEY: 'sb_publishable_test_fixture' },
    },
});
