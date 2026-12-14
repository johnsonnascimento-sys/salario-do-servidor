import { createServer } from 'vite';
const server = await createServer({ configFile: false, server: { middlewareMode: true }, appType: 'custom' });
try {
    await server.ssrLoadModule('/tests/gratificationIsolation.test.ts');
    await server.ssrLoadModule('/tests/gratificationCard.test.tsx');
} finally {
    await server.close();
}

