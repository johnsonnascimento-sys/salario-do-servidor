import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPgClient } from './lib/pg-client.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const envPath = path.resolve(__dirname, '../.env.local');
if (!process.env.DATABASE_URL && fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf-8');
    const match = envContent.match(/^DATABASE_URL=["']?([^"'\r\n]+)["']?/m);
    if (match) process.env.DATABASE_URL = match[1].trim();
}

const { client, host } = createPgClient('DATABASE_URL');

async function run() {
    try {
        await client.connect();
        console.log(`Connected to database (${host}).`);

        const sqlPath = path.resolve(__dirname, '../MANUAL_MIGRATE.sql');
        const sql = fs.readFileSync(sqlPath, 'utf-8');

        console.log('Executing migration...');
        await client.query(sql);
        console.log('Migration executed successfully.');

        const orgCount = await client.query('SELECT count(*) FROM org_config');
        console.log('Organizations in config:', orgCount.rows[0].count);
    } catch (err) {
        console.error('Migration failed:', err.message);
        process.exitCode = 1;
    } finally {
        await client.end();
    }
}

run();
