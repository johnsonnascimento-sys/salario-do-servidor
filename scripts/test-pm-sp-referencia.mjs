import { createServer } from 'vite';

// `--gravar` refaz a referência. Só use quando a mudança no resultado da PMESP for intencional.
if (process.argv.includes('--gravar')) process.env.PM_SP_REFERENCIA = 'gravar';

const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
});

try {
    await server.ssrLoadModule('/tests/pmSpReferencia.test.ts');
} finally {
    await server.close();
}
