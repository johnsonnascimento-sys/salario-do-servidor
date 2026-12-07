import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
  ssr: { noExternal: ['file-saver'] },
  plugins: [
    {
      name: 'remuneration-capture-downloads',
      enforce: 'pre',
      resolveId(source) {
        if (source === 'file-saver') return '\0remuneration-capture-downloads';
      },
      load(id) {
        if (id === '\0remuneration-capture-downloads') {
          return 'export const saveAs = (blob, filename) => globalThis.captureRemunerationDownload(blob, filename);';
        }
      },
    },
    {
      name: 'remuneration-models-mock-supabase',
      enforce: 'pre',
      resolveId(source) {
        if (source.includes('lib/supabase')) {
          return '\0remuneration-models-mock-supabase';
        }
      },
      load(id) {
        if (id === '\0remuneration-models-mock-supabase') {
          return 'export const supabase = { from: () => ({}) };';
        }
      },
    },
  ],
});

try {
  await server.ssrLoadModule('/tests/remunerationModels.test.ts');
  await server.ssrLoadModule('/tests/remunerationPresentation.test.tsx');
  await server.ssrLoadModule('/tests/remunerationAdmin.test.ts');
} finally {
  await server.close();
}
