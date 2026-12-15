import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  plugins: [
    {
      name: 'mpu-calculator-mock-supabase',
      enforce: 'pre',
      resolveId(source) {
        if (source.includes('lib/supabase')) {
          return '\0mpu-mock-supabase';
        }
      },
      load(id) {
        if (id === '\0mpu-mock-supabase') {
          return 'export const supabase = { from: (...args) => globalThis.__supabaseMock.from(...args) };';
        }
      },
    },
  ],
});

try {
  await server.ssrLoadModule('/tests/mpuCalculator.test.ts');
} finally {
  delete globalThis.__supabaseMock;
  await server.close();
}
