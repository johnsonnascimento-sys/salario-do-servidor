import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  plugins: [
    {
      name: 'labor-court-mock-supabase',
      enforce: 'pre',
      resolveId(source) {
        if (source.includes('lib/supabase')) {
          return '\0labor-mock-supabase';
        }
      },
      load(id) {
        if (id === '\0labor-mock-supabase') {
          return 'export const supabase = { from: (...args) => globalThis.__supabaseMock.from(...args) };';
        }
      },
    },
  ],
});

try {
  await server.ssrLoadModule('/tests/laborCourtCalculator.test.ts');
} finally {
  delete globalThis.__supabaseMock;
  await server.close();
}
