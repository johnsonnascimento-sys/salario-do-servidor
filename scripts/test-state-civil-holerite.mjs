import { createServer } from 'vite';

// Gera PDF e Excel de verdade; só o download do navegador é trocado.
globalThis.__stateCivilFiles = [];
const server = await createServer({
    configFile: false,
    ssr: { noExternal: ['file-saver'] },
    server: { middlewareMode: true },
    appType: 'custom',
    plugins: [{
        name: 'capture-download-blobs',
        enforce: 'pre',
        resolveId(source) { return source === 'file-saver' ? '\0capture-download-blobs' : undefined; },
        load(id) {
            return id === '\0capture-download-blobs'
                ? 'export const saveAs = (blob, name) => globalThis.__stateCivilFiles.push({ blob, name });' : undefined;
        },
    }],
});
try {
    await server.ssrLoadModule('/tests/stateCivilHolerite.test.ts');
} finally {
    await server.close();
}
