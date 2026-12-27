import { createServer } from 'vite';

const server = await createServer({
    configFile: false,
    server: { middlewareMode: true, hmr: false },
    appType: 'custom',
});

try {
    await server.ssrLoadModule('/tests/tjspFolhaBasica.test.ts');
    await server.ssrLoadModule('/tests/tjspDescontos.test.ts');
    await server.ssrLoadModule('/tests/tjspAdicionais.test.ts');
    await server.ssrLoadModule('/tests/tjspComissao.test.ts');
    await server.ssrLoadModule('/tests/tjspSubstituicao.test.ts');
    await server.ssrLoadModule('/tests/tjspEventos.test.ts');
    await server.ssrLoadModule('/tests/tjspAuxilios.test.ts');
    await server.ssrLoadModule('/tests/tjspDiligencias.test.ts');
    await server.ssrLoadModule('/tests/tjspAbateTeto.test.ts');
    await server.ssrLoadModule('/tests/tjspRevisao.test.ts');
} finally {
    await server.close();
}
