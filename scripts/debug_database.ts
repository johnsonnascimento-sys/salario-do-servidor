import { createPgClient } from './lib/pg-client.mjs';

async function debug() {
  console.log('Debugging database state (read-only)...');
  const { client, host } = createPgClient('DATABASE_URL');

  try {
    await client.connect();
    console.log(`Connected to database (${host})\n`);

    const tablesResult = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN ('shared_tables', 'regime_tables', 'courts')
    `);
    console.log('Tables found:', tablesResult.rows.map((r) => r.table_name).join(', '));

    const rlsResult = await client.query(`
      SELECT relname, relrowsecurity
      FROM pg_class
      WHERE relname IN ('shared_tables', 'regime_tables')
    `);
    console.table(rlsResult.rows);

    const policiesResult = await client.query(`
      SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
      FROM pg_policies
      WHERE tablename IN ('shared_tables', 'regime_tables')
      ORDER BY tablename, policyname
    `);
    console.table(policiesResult.rows);
  } finally {
    await client.end();
  }
}

debug().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
