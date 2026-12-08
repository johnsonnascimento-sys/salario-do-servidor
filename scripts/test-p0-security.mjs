import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { requireSecretEnv } from './lib/pg-client.mjs';

const TRUSTED_SUPABASE_URL = 'https://govzmfpwrbsmqgzjtfmt.supabase.co';

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true },
  appType: 'custom',
});

try {
  const {
    validatePixKey,
    resolveTrustedPixQrUrl,
    validatePixQrFile,
  } = await server.ssrLoadModule('/src/services/pixValidation.ts');

  // 1. validatePixKey
  assert.equal(validatePixKey(null), null);
  assert.equal(validatePixKey(''), null);
  assert.equal(validatePixKey('   '), null);
  assert.equal(validatePixKey('seu-pix-aqui@email.com'), null);
  assert.equal(validatePixKey('SEU-PIX-AQUI@EMAIL.COM'), null);
  assert.equal(validatePixKey('abc'), null);
  assert.equal(validatePixKey('chave\nmaliciosa'), null);
  assert.equal(validatePixKey('ff199161-21ca-4490-89be-78f9644ed6fd'), 'ff199161-21ca-4490-89be-78f9644ed6fd');
  const brcode =
    '00020126580014br.gov.bcb.pix0136ff199161-21ca-4490-89be-78f9644ed6fd5204000053039865802BR5924johnson teixeira do nasc6009Sao Paulo62220518daqr7570640620247363043E04';
  assert.equal(validatePixKey(brcode), brcode);

  // 2. resolveTrustedPixQrUrl
  assert.equal(
    resolveTrustedPixQrUrl(
      'https://govzmfpwrbsmqgzjtfmt.supabase.co/storage/v1/object/public/assets/qrcodes/pix-qrcode-1772741992076.JPG',
      TRUSTED_SUPABASE_URL
    ),
    'https://govzmfpwrbsmqgzjtfmt.supabase.co/storage/v1/object/public/assets/qrcodes/pix-qrcode-1772741992076.JPG'
  );
  assert.equal(
    resolveTrustedPixQrUrl('qrcodes/pix-qrcode-123.png', TRUSTED_SUPABASE_URL),
    'https://govzmfpwrbsmqgzjtfmt.supabase.co/storage/v1/object/public/assets/qrcodes/pix-qrcode-123.png'
  );
  assert.equal(
    resolveTrustedPixQrUrl('/assets/qrcodes/pix-qrcode-123.webp', TRUSTED_SUPABASE_URL),
    'https://govzmfpwrbsmqgzjtfmt.supabase.co/storage/v1/object/public/assets/qrcodes/pix-qrcode-123.webp'
  );

  // Rejeicoes obrigatorias
  assert.equal(resolveTrustedPixQrUrl('data:image/png;base64,AAAA', TRUSTED_SUPABASE_URL), null);
  assert.equal(
    resolveTrustedPixQrUrl('https://evil.example.com/storage/v1/object/public/assets/qrcodes/qr.png', TRUSTED_SUPABASE_URL),
    null
  );
  assert.equal(
    resolveTrustedPixQrUrl('https://govzmfpwrbsmqgzjtfmt.supabase.co/storage/v1/object/public/other/qrcodes/qr.png', TRUSTED_SUPABASE_URL),
    null
  );
  assert.equal(
    resolveTrustedPixQrUrl('https://govzmfpwrbsmqgzjtfmt.supabase.co/storage/v1/object/public/assets/avatars/qr.png', TRUSTED_SUPABASE_URL),
    null
  );
  assert.equal(
    resolveTrustedPixQrUrl('https://govzmfpwrbsmqgzjtfmt.supabase.co/storage/v1/object/public/assets/qrcodes/../secret.png', TRUSTED_SUPABASE_URL),
    null
  );
  assert.equal(
    resolveTrustedPixQrUrl('https://govzmfpwrbsmqgzjtfmt.supabase.co/storage/v1/object/public/assets/qrcodes/qr.svg', TRUSTED_SUPABASE_URL),
    null
  );
  assert.equal(
    resolveTrustedPixQrUrl('https://govzmfpwrbsmqgzjtfmt.supabase.co/storage/v1/object/public/assets/qrcodes/qr.png?download=1', TRUSTED_SUPABASE_URL),
    null
  );

  // 3. validatePixQrFile
  assert.deepEqual(
    validatePixQrFile({ name: 'qr.png', type: 'image/png', size: 1024 }),
    { valid: true, ext: 'png' }
  );
  assert.deepEqual(
    validatePixQrFile({ name: 'QR.JPG', type: 'image/jpeg', size: 53177 }),
    { valid: true, ext: 'jpg' }
  );
  assert.equal(
    validatePixQrFile({ name: 'qr.gif', type: 'image/gif', size: 1024 }).valid,
    false
  );
  assert.equal(
    validatePixQrFile({ name: 'qr.svg', type: 'image/svg+xml', size: 1024 }).valid,
    false
  );
  assert.equal(
    validatePixQrFile({ name: 'qr.png', type: 'image/jpeg', size: 1024 }).valid,
    false
  );
  assert.equal(
    validatePixQrFile({ name: 'qr.png', type: 'image/png', size: 2 * 1024 * 1024 + 1 }).valid,
    false
  );
  assert.equal(
    validatePixQrFile({ name: 'qr.png', type: 'image/png', size: 0 }).valid,
    false
  );

  // 4. requireSecretEnv
  assert.throws(() => requireSecretEnv('VITE_SUPABASE_ANON_KEY'), /prefixo|inválido/i);
  delete process.env.__TEST_SECRET_ENV__;
  assert.throws(() => requireSecretEnv('__TEST_SECRET_ENV__'), /ausente/i);
  process.env.__TEST_SECRET_ENV__ = 'ok-secret';
  assert.equal(requireSecretEnv('__TEST_SECRET_ENV__'), 'ok-secret');
  delete process.env.__TEST_SECRET_ENV__;

  console.log('✅ Todos os testes de contenção P0 passaram!');
} finally {
  await server.close();
}
