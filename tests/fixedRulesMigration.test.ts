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
        await db.exec(read('supabase/seeds/002_update_pju_aq_rules.sql').replace(/"percent_options": \{[\s\S]*?\n    \},\n/, '').replace(/"vr_multiples": \{[\s\S]*?\n    \}\n/, '"x": 1\n'));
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

        // Graduação, certificação e somas até 2 VR; CJF com o valor de referência do poder.
        const vrOptions = read('supabase/migrations/20261230160000_pju_aq_vr_options_and_cjf_rate.sql');
        const cjf = { payroll_rules: { vr_rate_on_cj1: 0.05, overtime_month_hours: 200 } };
        await db.exec('CREATE TABLE public.org_config (org_slug text PRIMARY KEY, configuration jsonb)');
        await db.query("INSERT INTO org_config VALUES ('cjf', $1), ('jmu', '{}')", [cjf]);
        const orgs = async () => (await db.query<any>('SELECT configuration AS c FROM org_config ORDER BY org_slug')).rows.map(row => row.c);
        await db.exec(vrOptions);
        assert.equal((await orgs())[0].payroll_rules.vr_rate_on_cj1, 0.065, 'sem a taxa do poder, grava a da lei');
        await db.query("UPDATE org_config SET configuration = $1 WHERE org_slug = 'cjf'", [cjf]);
        await db.exec("UPDATE power_config SET config_value = config_value || '{\"vr_rate_on_cj1\": 0.065}' WHERE power_name = 'PJU' AND config_key = 'payroll_rules' AND valid_to IS NULL");
        await db.exec(vrOptions);
        assert.deepEqual(await orgs(), [{ payroll_rules: { overtime_month_hours: 200 } }, {}], 'com a taxa do poder, herda');
        const current = (await all()).filter(row => row.key === 'PJU.aq_rules' && !row.valid_to);
        assert.equal(current.length, 1);
        assert.deepEqual(current[0].value.vr_multiples.titles.map((item: any) => item.value), [0, 0.5, 1, 1.5, 2, 3.5, 5]);
        assert.deepEqual(current[0].value.vr_multiples.training, training);
        const settled = [await all(), await orgs()];
        await db.exec(vrOptions);
        assert.deepEqual([await all(), await orgs()], settled);

        // A semente e a migration trazem as mesmas opções.
        await db.exec('DELETE FROM power_config');
        await db.exec(read('supabase/seeds/002_update_pju_aq_rules.sql'));
        const seeded = (await all()).find(row => !row.valid_to);
        assert.deepEqual(seeded.value.vr_multiples, current[0].value.vr_multiples);
    } finally {
        await db.close();
    }
});

test('valores de reserva: AQ em percentual e jornadas entram uma vez, sem trocar o que já existe', async () => {
    const reserve = read('supabase/migrations/20261230130000_pju_reserve_values.sql');
    const db = new PGlite();
    try {
        await db.exec(`CREATE TABLE public.power_config (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), power_name text, config_key text,
            config_value jsonb, valid_from date, valid_to date, UNIQUE (power_name, config_key, valid_from));
            CREATE TABLE public.org_config (org_slug text PRIMARY KEY, configuration jsonb);`);
        await db.exec(reserve);
        await db.exec(`INSERT INTO power_config (power_name, config_key, config_value, valid_from) VALUES
                ('PJU', 'aq_rules', '{"treinamento_coef": 0.01}', '2026-12-28');
            INSERT INTO org_config VALUES
                ('pju-geral', '{"org_capabilities": {"overtime": {"defaultDivisor": 200}}}'),
                ('jmu', '{"org_capabilities": {"overtime": {"defaultDivisor": 175}}}');`);
        await db.exec(reserve);
        const all = async () => [
            (await db.query<any>('SELECT config_value AS value, valid_from::text AS f, valid_to::text AS t FROM power_config ORDER BY valid_from')).rows,
            (await db.query<any>('SELECT org_slug, configuration AS c FROM org_config ORDER BY 1')).rows,
        ];
        const [power, orgs] = await all();
        assert.deepEqual(power.map((row: any) => [row.f, row.t]), [['2026-12-28', '2026-12-28'], ['2026-12-29', null]]);
        assert.equal(power[1].value.treinamento_coef, 0.01);
        const { titles, training } = power[1].value.percent_options;
        assert.deepEqual(titles.map((item: any) => item.value), [0, 0.05, 0.075, 0.1, 0.125]);
        assert.deepEqual(training.map((item: any) => item.value), [0, 0.01, 0.02, 0.03]);
        assert.deepEqual(orgs[0].c.org_capabilities.overtime, { defaultDivisor: 175 }, 'só o pju-geral muda');
        const overtime = orgs[1].c.org_capabilities.overtime;
        assert.equal(overtime.defaultDivisor, 200);
        assert.deepEqual(overtime.weeklyHoursPresets.map((item: any) => [item.hours, item.divisor]), [[40, 200], [35, 175], [30, 150], [20, 100]]);
        await db.exec(reserve);
        assert.deepEqual(await all(), [power, orgs]);

        // Graduação só para Técnico, no PJU e no MPU.
        const graduation = read('supabase/migrations/20261230150000_aq_graduation_technicians.sql');
        const mpuTitles = [{ value: 0, label: 'Nenhum' }, { value: 0.05, label: 'Graduação (5%)' }, { value: 0.1, label: 'Mestrado (10%)' }];
        await db.query("INSERT INTO org_config VALUES ('mpu', $1)", [{ org_capabilities: { aq: { mode: 'percentage', titleOptions: mpuTitles } } }]);
        await db.exec(graduation);
        const [limited, limitedOrgs] = await all();
        assert.deepEqual(limited.map((row: any) => [row.f, row.t]), [['2026-12-28', '2026-12-28'], ['2026-12-29', '2026-12-29'], ['2026-12-30', null]]);
        const current = limited[2].value.percent_options;
        assert.deepEqual(current.titles, titles.map((item: any) => item.value === 0.05 ? { ...item, careers: ['tecnico'] } : item));
        assert.deepEqual(current.training, training);
        assert.match(current.source, /13\.317\/2016/);
        assert.deepEqual(limitedOrgs.find((row: any) => row.org_slug === 'mpu').c.org_capabilities.aq,
            { mode: 'percentage', titleOptions: [mpuTitles[0], { ...mpuTitles[1], careers: ['tecnico'] }, mpuTitles[2]] });
        assert.deepEqual(limitedOrgs.filter((row: any) => row.org_slug !== 'mpu'), orgs);
        await db.exec(graduation);
        assert.deepEqual(await all(), [limited, limitedOrgs]);

        await db.exec('DELETE FROM power_config');
        await db.exec(graduation);
        await db.exec(read('supabase/seeds/002_update_pju_aq_rules.sql'));
        const seeded = (await db.query<any>('SELECT config_value AS value FROM power_config WHERE valid_to IS NULL')).rows[0];
        assert.deepEqual(seeded.value.percent_options, current, 'semente e migration iguais');
    } finally {
        await db.close();
    }
});

test('incidência por verba: poder completo, GAACTA própria na JMU e no CJF, sem trocar o que já existe', async () => {
    const incidence = read('supabase/migrations/20261230180000_pju_credit_incidence_rules.sql');
    const db = new PGlite();
    try {
        await db.exec(`CREATE TABLE public.power_config (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), power_name text, config_key text,
            config_value jsonb, valid_from date, valid_to date, UNIQUE (power_name, config_key, valid_from));
            CREATE TABLE public.org_config (org_slug text PRIMARY KEY, configuration jsonb);
            INSERT INTO org_config VALUES ('jmu', '{"a": 1}'), ('cjf', '{}'), ('pju-geral', '{}');`);
        await db.exec(incidence);
        const state = async () => ({ power: (await db.query<any>('SELECT power_name, config_key, config_value AS v FROM power_config')).rows,
            orgs: Object.fromEntries((await db.query<any>('SELECT * FROM org_config')).rows.map(row => [row.org_slug, row.configuration])) });
        const first = await state();
        assert.equal(first.power.length, 1);
        const { thirteenth, vacation } = first.power[0].v;
        assert.equal(Object.keys(thirteenth).length, 14);
        assert.deepEqual(Object.keys(vacation), Object.keys(thirteenth));
        assert.deepEqual(Object.keys(thirteenth).filter(credit => !thirteenth[credit][0].pss).sort(), ['aqTreino', 'funcao']);
        assert.ok([...Object.values<any>(thirteenth), ...Object.values<any>(vacation)].every(([item]) => item.ir === true && item.reference));
        assert.equal(first.orgs.jmu.a, 1);
        for (const slug of ['jmu', 'cjf']) {
            const { ir, pss } = first.orgs[slug].credit_incidence_rules.thirteenth.gaacta[0];
            assert.deepEqual([ir, pss], [false, false]);
        }
        assert.deepEqual(first.orgs['pju-geral'], {});
        await db.exec(incidence);
        assert.deepEqual(await state(), first);

        // A GAE/GAS do 13º passa a seguir a opção da folha mensal; o resto do cadastro fica igual.
        const option = read('supabase/migrations/20261230210000_pju_gratification_pension_option.sql');
        await db.exec(option);
        const second = await state();
        const { pssByOption, reference, ...rest } = second.power[0].v.thirteenth.gratificacao[0];
        assert.equal(pssByOption, true);
        assert.match(reference, /315\/2021, art\. 48/);
        assert.deepEqual(rest, { ir: true, pss: true });
        const { gratificacao: _before, ...othersBefore } = thirteenth;
        const { gratificacao: _after, ...othersAfter } = second.power[0].v.thirteenth;
        assert.deepEqual(othersAfter, othersBefore);
        assert.deepEqual([second.power.length, second.power[0].v.vacation, second.orgs], [1, vacation, first.orgs]);
        await db.exec(option);
        assert.deepEqual(await state(), second);
        await db.exec(`UPDATE power_config SET config_value = jsonb_set(config_value, '{thirteenth,gratificacao}', '[{"ir": true, "pss": false}]')`);
        await assert.rejects(() => db.exec(option), /diferente do esperado/);
    } finally {
        await db.close();
    }
});
