import { createServer } from 'vite';

// Use Vite's existing TS bundler and Node's test runner; no database is accessed.
const server = await createServer({
    configFile: false,
    server: { middlewareMode: true },
    appType: 'custom',
});
try {
    await server.ssrLoadModule('/tests/gaacta.test.ts');
    await server.ssrLoadModule('/tests/compensatoryLeave.test.ts');
} finally {
    await server.close();
}
