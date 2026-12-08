import fs from 'node:fs';
import pg from 'pg';

const { Client } = pg;

/**
 * Obtém uma variável de ambiente sensível sem aceitar fallback literal nem prefixo VITE_.
 */
export function requireSecretEnv(name) {
  if (!name || name.startsWith('VITE_')) {
    throw new Error(`Nome de variável inválido para segredo de servidor: ${name}`);
  }
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Variável de ambiente obrigatória ausente: ${name}`);
  }
  return value;
}

/**
 * Retorna a configuração TLS validada para conexões PostgreSQL.
 */
export function getPgSslConfig() {
  const caPath = process.env.PGSSLROOTCERT?.trim();
  return {
    rejectUnauthorized: true,
    ...(caPath ? { ca: fs.readFileSync(caPath, 'utf8') } : {}),
  };
}

/**
 * Garante que o host de destino corresponde ao host esperado quando configurado.
 */
export function assertDatabaseTargetHost(host, expectedHost = process.env.EXPECTED_DB_HOST?.trim()) {
  if (!expectedHost) return;
  if (host.toLowerCase() !== expectedHost.toLowerCase()) {
    throw new Error(
      `Host de destino divergente (${host}) do esperado (${expectedHost}). Operação abortada por segurança.`
    );
  }
}

/**
 * Cria um cliente pg autenticado exclusivamente via variável de ambiente e TLS validado.
 */
export function createPgClient(envVar = 'DATABASE_URL', options = {}) {
  const connectionString = requireSecretEnv(envVar);
  let parsed;
  try {
    parsed = new URL(connectionString);
  } catch {
    throw new Error(`Valor inválido na variável ${envVar}.`);
  }
  if (!['postgres:', 'postgresql:'].includes(parsed.protocol)) {
    throw new Error(`Protocolo inválido na variável ${envVar}.`);
  }
  const expectedHostEnv = options.expectedHostEnv
    ? process.env[options.expectedHostEnv]?.trim()
    : process.env.EXPECTED_DB_HOST?.trim();
  assertDatabaseTargetHost(parsed.hostname, expectedHostEnv);

  return {
    client: new Client({
      connectionString,
      ssl: getPgSslConfig(),
      ...(options.family ? { family: options.family } : {}),
    }),
    host: parsed.hostname,
  };
}
