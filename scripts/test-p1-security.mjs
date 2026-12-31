import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const { sanitizeInternalRedirect } = await server.ssrLoadModule('/src/utils/safeRedirect.ts');
  const {
    LEGACY_CALCULATOR_STORAGE_KEYS,
    clearLegacyCalculatorStorage,
  } = await server.ssrLoadModule('/src/utils/privateSessionStorage.ts');

  // 1. sanitizeInternalRedirect
  assert.equal(sanitizeInternalRedirect('/minha-area'), '/minha-area');
  assert.equal(sanitizeInternalRedirect('/minha-area/contracheques'), '/minha-area/contracheques');
  assert.equal(
    sanitizeInternalRedirect('/minha-area/contracheques/abc_123-def'),
    '/minha-area/contracheques/abc_123-def'
  );
  assert.equal(sanitizeInternalRedirect('/minha-area/holerites'), '/minha-area/holerites');
  assert.equal(
    sanitizeInternalRedirect('/minha-area/holerites/abc_123-def'),
    '/minha-area/holerites/abc_123-def'
  );
  assert.equal(
    sanitizeInternalRedirect('/simulador/jmu?editPayslipId=abc#topo'),
    '/simulador/jmu?editPayslipId=abc#topo'
  );
  assert.equal(sanitizeInternalRedirect('/'), '/');
  assert.equal(sanitizeInternalRedirect('/#simulators'), '/#simulators');
  assert.equal(sanitizeInternalRedirect('/beta-access'), '/beta-access');
  assert.equal(sanitizeInternalRedirect('/apoiar'), '/apoiar');

  // Rejeicoes obrigatorias
  assert.equal(sanitizeInternalRedirect(null), '/minha-area');
  assert.equal(sanitizeInternalRedirect(''), '/minha-area');
  assert.equal(sanitizeInternalRedirect('https://evil.com/phishing'), '/minha-area');
  assert.equal(sanitizeInternalRedirect('//evil.com/minha-area'), '/minha-area');
  assert.equal(sanitizeInternalRedirect('/\\evil.com'), '/minha-area');
  assert.equal(sanitizeInternalRedirect('javascript:alert(1)'), '/minha-area');
  assert.equal(sanitizeInternalRedirect('/admin/hub'), '/minha-area');
  assert.equal(sanitizeInternalRedirect('/rota-inexistente'), '/minha-area');
  assert.equal(sanitizeInternalRedirect('/minha-area\nLocation: https://evil.com'), '/minha-area');

  // 2. clearLegacyCalculatorStorage (remove apenas as 3 chaves legadas)
  const store = new Map([
    ['calculator_draft_state_v1', '{"nome":"Servidor A"}'],
    ['user_area_last_calculator_state', '{"nome":"Servidor A"}'],
    ['user_area_last_result_rows', '[{"liquido":1000}]'],
    ['sb-govzmfpwrbsmqgzjtfmt-auth-token', 'preservar'],
    ['theme', 'dark'],
  ]);
  const prevWindow = globalThis.window;
  Object.defineProperty(globalThis, 'window', {
    configurable: true,
    value: {
      localStorage: {
        removeItem: (key) => store.delete(key),
      },
    },
  });
  try {
    assert.equal(LEGACY_CALCULATOR_STORAGE_KEYS.length, 3);
    clearLegacyCalculatorStorage();
    assert.equal(store.has('calculator_draft_state_v1'), false);
    assert.equal(store.has('user_area_last_calculator_state'), false);
    assert.equal(store.has('user_area_last_result_rows'), false);
    assert.equal(store.get('sb-govzmfpwrbsmqgzjtfmt-auth-token'), 'preservar');
    assert.equal(store.get('theme'), 'dark');
  } finally {
    Object.defineProperty(globalThis, 'window', {
      configurable: true,
      value: prevWindow,
    });
  }

  // 3. Verificacoes estaticas P1
  const useCalc = fs.readFileSync(path.resolve('src/hooks/useCalculator.ts'), 'utf8');
  assert.equal(useCalc.includes('localStorage.setItem'), false);

  const userAuth = fs.readFileSync(path.resolve('src/services/auth/userAuthService.ts'), 'utf8');
  assert.equal(userAuth.includes('can_signup'), false);
  assert.equal(userAuth.includes('upsert_profile_on_signup'), false);

  const migrationsDir = path.resolve('supabase/migrations');
  for (const file of fs.readdirSync(migrationsDir)) {
    const content = fs.readFileSync(path.join(migrationsDir, file), 'utf8');
    const allowlistInserts = content.match(/INSERT\s+INTO\s+public\.signup_allowlist[\s\S]*?;/gi) ?? [];
    for (const stmt of allowlistInserts) {
      assert.equal(
        /\b\d{11}\b/.test(stmt) && /@(gmail|hotmail|outlook|yahoo)\.com/i.test(stmt),
        false,
        `Carga com PII literal encontrada em ${file}`
      );
    }
  }

  console.log('✅ Todos os testes de endurecimento P1 passaram!');
} finally {
  await server.close();
}
