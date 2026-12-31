import { createServer } from 'vite';

// O catálogo público importa o cliente do banco, que exige endereço e chave; nada é acessado no teste.
process.env.VITE_SUPABASE_URL ||= 'https://example.supabase.co';
process.env.VITE_SUPABASE_ANON_KEY ||= 'sb_publishable_test_fixture';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});

try {
  await server.ssrLoadModule('/tests/careerComparison.test.ts');
  await server.ssrLoadModule('/tests/careerChange.test.ts');
} finally {
  await server.close();
}
