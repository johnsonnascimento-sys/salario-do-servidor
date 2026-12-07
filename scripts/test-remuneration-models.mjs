import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
  plugins: [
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
} finally {
  await server.close();
}
