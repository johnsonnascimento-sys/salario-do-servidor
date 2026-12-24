import { createServer } from 'vite';

const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
});

try {
    await server.ssrLoadModule('/tests/decimalPrecision.test.ts');
    await server.ssrLoadModule('/tests/pmSpEntrega0Baseline.test.ts');
    await server.ssrLoadModule('/tests/federalIncomeTaxBaseline.test.ts');
} finally {
    await server.close();
}
