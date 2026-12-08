import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPgClient } from './lib/pg-client.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function run() {
  const { client, host } = createPgClient('DATABASE_URL');

  try {
    await client.connect();
    console.log(`Connected to database (${host}).`);

    const sqlPath = path.resolve(__dirname, '../src/database/migrations/001_create_agency_schema.sql');
    console.log('Reading migration file:', sqlPath);
    const sql = fs.readFileSync(sqlPath, 'utf-8');

    console.log('Executing SQL...');
    await client.query(sql);
    console.log('Migration executed successfully.');

    const res = await client.query('SELECT count(*) as count, slug, name FROM agencies GROUP BY id, slug, name');
    console.log('Verification Result:', res.rows);
  } finally {
    await client.end();
  }
}

run().catch((err) => {
  console.error('Error executing migration:', err.message);
  process.exit(1);
});
