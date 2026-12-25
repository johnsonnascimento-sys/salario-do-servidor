import { createServer } from 'vite';

const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
});

try {
    await server.ssrLoadModule('/tests/pmSpFase4Grupo1.test.ts');
} finally {
    await server.close();
}
