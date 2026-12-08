// Script administrativo para atualizar a chave Pix em site_settings.
// Requer variáveis de ambiente: DATABASE_URL e PIX_KEY (nunca hardcoded no Git).
import { createPgClient, requireSecretEnv } from './lib/pg-client.mjs';

async function main() {
  const pixKey = requireSecretEnv('PIX_KEY');
  const { client, host } = createPgClient('DATABASE_URL');

  try {
    console.log(`Conectando ao banco (${host})...`);
    await client.connect();

    await client.query(
      `INSERT INTO public.site_settings (key, value, updated_at)
       VALUES ('pix_key', $1, NOW())
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
      [pixKey]
    );
    console.log('Chave Pix atualizada com sucesso em public.site_settings.');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Erro ao atualizar chave Pix:', error.message);
  process.exit(1);
});
