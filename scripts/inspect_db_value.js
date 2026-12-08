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

const { client } = createPgClient('DATABASE_URL');

async function run() {
    try {
        await client.connect();
        console.log('Connected.');

        const res = await client.query(`
            SELECT config_key, config_value, pg_typeof(config_value) as type
            FROM power_config
            WHERE power_name = 'PJU' AND config_key = 'salary_bases'
        `);

        if (res.rows.length === 0) {
            console.log('No record found for salary_bases!');
        } else {
            const row = res.rows[0];
            console.log('Type in DB:', row.type);
            console.log('Value type in JS:', typeof row.config_value);

            if (row.config_value && row.config_value.analista) {
                console.log('Includes A1:', Object.keys(row.config_value.analista).includes('A1'));
                console.log('Value A1:', row.config_value.analista['A1']);
            } else {
                console.log('Cannot access analista property!');
            }
        }
    } catch (err) {
        console.error('Error:', err.message);
        process.exitCode = 1;
    } finally {
        await client.end();
    }
}

run();
