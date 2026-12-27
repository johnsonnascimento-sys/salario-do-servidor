import { createServer } from 'vite';

const server = await createServer({
    configFile: false,
    ssr: {
        noExternal: ['react-router-dom', 'react-router'],
        resolve: { conditions: ['module-sync', 'import', 'module', 'default'] },
    },
    server: { middlewareMode: true },
    appType: 'custom',
});
try {
    await server.ssrLoadModule('/tests/stateCivilCalculator.test.tsx');
    await server.ssrLoadModule('/tests/stateCivilSubstitution.test.tsx');
    await server.ssrLoadModule('/tests/stateCivilEvents.test.tsx');
    await server.ssrLoadModule('/tests/tjspRevisaoTela.test.tsx');
} finally {
    await server.close();
}
