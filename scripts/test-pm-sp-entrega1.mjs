import { createServer } from 'vite';

const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
});

try {
    await server.ssrLoadModule('/tests/pmSpEntrega1.test.ts');
} finally {
    await server.close();
}
