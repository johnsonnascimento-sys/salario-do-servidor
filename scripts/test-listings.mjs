import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  plugins: [{
    name: 'listing-test-client',
    enforce: 'pre',
    resolveId: source => source.includes('lib/supabase') ? '\0listing-test-client' : undefined,
    load: id => id === '\0listing-test-client'
      ? 'export const supabase = new Proxy({}, { get: (_, key) => globalThis.__listingClient[key] });'
      : undefined,
  }],
});

try {
  await server.ssrLoadModule('/tests/listings.test.ts');
} finally {
  await server.close();
}
