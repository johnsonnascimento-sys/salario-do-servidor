import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  ssr: { noExternal: ['react-router-dom'] },
  server: { middlewareMode: true },
  appType: 'custom',
  plugins: [
    {
      name: 'org-catalog-mock-io',
      enforce: 'pre',
      resolveId(source) {
        if (source.includes('lib/supabase')) {
          return '\0org-catalog-mock-supabase';
        }
        if (source === 'react-router-dom') {
          return '\0org-catalog-mock-router';
        }
      },
      load(id) {
        if (id === '\0org-catalog-mock-supabase') {
          return 'export const supabase = { from: (...args) => globalThis.__supabaseMock.from(...args) };';
        }
        if (id === '\0org-catalog-mock-router') {
          return [
            "import React from 'react';",
            "export const useNavigate = () => globalThis.__routerMock?.navigate ?? (() => {});",
            "export const Link = ({ children, to, ...props }) => React.createElement('a', { href: to, ...props }, children);",
          ].join('\n');
        }
      },
    },
  ],
});

try {
  await server.ssrLoadModule('/tests/orgCatalogAndCapabilities.test.ts');
  await server.ssrLoadModule('/tests/homeWorkplaces.test.tsx');
} finally {
  await server.close();
}
