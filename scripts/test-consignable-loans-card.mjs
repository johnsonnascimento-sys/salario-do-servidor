import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  // A ajuda do card usa links do react-router-dom.
  ssr: {
    noExternal: ['react-router-dom', 'react-router'],
    resolve: { conditions: ['module-sync', 'import', 'module', 'default'] },
  },
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});
try {
  await server.ssrLoadModule('/tests/consignableLoansCard.test.tsx');
} finally {
  await server.close();
}
