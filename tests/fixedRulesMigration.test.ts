import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8').replace(/^\uFEFF/, '');
const migration = read('supabase/migrations/20261230120000_pju_mpu_fixed_rules.sql');

test('regras fixas: nova versão preserva o cadastro, é idempotente e aceita instalação vazia', async () => {
    const db = new PGlite();
    try {
        await db.exec(`CREATE TABLE public.power_config (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), power_name text, config_key text,
            config_value jsonb, valid_from date, valid_to date, UNIQUE (power_name, config_key, valid_from));`);
        await db.exec(migration);
        const all = async () => (await db.query<any>(`SELECT power_name || '.' || config_key AS key, config_value AS value,
            valid_from::text AS valid_from, valid_to::text AS valid_to FROM power_config ORDER BY 1, valid_from`)).rows;
        assert.deepEqual(await all(), []);

        await db.exec(`INSERT INTO power_config (power_name, config_key, config_value, valid_from) VALUES
            ('PJU', 'payroll_rules', '{"gaj_rate": 1.4}', '2026-11-18'),
            ('MPU', 'payroll_rules', '{"overtime_multipliers": {"he50": 1.7, "he100": 2.1}}', '2025-02-01'),
            ('PJU', 'dailies_rules', '{"enabled": true, "derived_from_minister": {"minister_per_diem": 1466.95}}', '2026-12-23');`);
        await db.exec(read('supabase/seeds/002_update_pju_aq_rules.sql').replace(/"vr_multiples": \{[\s\S]*?\n    \}\n/, '"x": 1\n'));
        await db.exec(migration);
        const rows = await all();
        const active = Object.fromEntries(rows.filter(row => !row.valid_to).map(row => [row.key, row]));
        assert.equal(Object.keys(active).length, 4);
        assert.deepEqual(active['PJU.payroll_rules'].value, { gaj_rate: 1.4, overtime_multipliers: { he50: 1.5, he100: 2 } });
        assert.equal(active['PJU.payroll_rules'].valid_from, '2026-12-28');
        assert.equal(rows.find(row => row.key === 'PJU.payroll_rules' && row.valid_to)?.valid_to, '2026-12-27');
        assert.equal(active['MPU.payroll_rules'].valid_from, '2025-02-01', 'valor já cadastrado prevalece');
        assert.deepEqual(active['PJU.dailies_rules'].value, { enabled: true, derived_from_minister: {
            minister_per_diem: 1466.95, assistance_percentage: 0.8, full_time_accompaniment_percentage: 0.9 } });
        const { titles, training } = active['PJU.aq_rules'].value.vr_multiples;
        assert.equal(active['PJU.aq_rules'].value.treinamento_coef, 0.01);
        assert.deepEqual(titles.map((item: any) => item.value), [0, 1, 2, 3.5, 5]);
        assert.deepEqual(training.map((item: any) => item.value), [0, 0.2, 0.4, 0.6]);

        await db.exec(migration);
        assert.deepEqual(await all(), rows);

        // A semente e a migration trazem as mesmas opções.
        await db.exec('DELETE FROM power_config');
        await db.exec(read('supabase/seeds/002_update_pju_aq_rules.sql'));
        const seeded = (await all()).find(row => !row.valid_to);
        assert.deepEqual(seeded.value.vr_multiples, active['PJU.aq_rules'].value.vr_multiples);
    } finally {
        await db.close();
    }
});
