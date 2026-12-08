// Script administrativo para verificar usuário admin no Supabase.
// Requer variáveis de ambiente: DATABASE_URL e ADMIN_EMAIL (nunca hardcoded no Git).
import { createPgClient, requireSecretEnv } from './lib/pg-client.mjs';

async function main() {
  const adminEmail = requireSecretEnv('ADMIN_EMAIL').toLowerCase();
  const { client, host } = createPgClient('DATABASE_URL');

  try {
    console.log(`Conectando ao banco (${host})...`);
    await client.connect();

    const checkResult = await client.query(
      'SELECT id FROM auth.users WHERE lower(email) = $1',
      [adminEmail]
    );

    if (checkResult.rows.length > 0) {
      console.log(`Usuário administrativo já existe em auth.users (${checkResult.rows[0].id}).`);
      return;
    }

    console.log('Usuário administrativo ainda não existe.');
    console.log('Crie o usuário manualmente no Supabase Dashboard (Authentication -> Users -> Add user) ou via Admin API com MFA.');
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error('Erro ao verificar usuário administrativo:', error.message);
  process.exit(1);
});
