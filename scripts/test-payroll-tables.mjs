import { createServer } from 'vite';

const server = await createServer({
    configFile: false, ssr: { noExternal: ['file-saver'] }, server: { middlewareMode: true, hmr: false }, appType: 'custom',
});
try {
    await server.ssrLoadModule('/tests/payrollTables.test.ts');
} finally {
    await server.close();
}
