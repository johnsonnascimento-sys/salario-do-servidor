import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';

// This harness only opens an in-memory PostgreSQL instance. It has no remote client.
const moduleIndex = process.argv.indexOf('--pglite');
const moduleName = moduleIndex < 0 ? '@electric-sql/pglite' : pathToFileURL(resolve(process.argv[moduleIndex + 1])).href;
const { PGlite } = await import(moduleName);
const database = new PGlite();
const baseline = JSON.parse(readFileSync('tests/fixtures/cjf-transport-reference.json', 'utf8'));
const diff = JSON.parse(readFileSync('src/docs/cjf-transporte/expected-configuration-diff.json', 'utf8'));
// Values recorded while the former runtime fallback still existed; it was removed after the migration.
const rehearsal = JSON.parse(readFileSync('src/docs/cjf-transporte/rehearsal.json', 'utf8'));
const migration = readFileSync('supabase/migrations/20261207021000_cjf_transport_indemnity_guarded.sql', 'utf8');
const proposed = diff.added.transport_indemnity;
const server = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false }, appType: 'custom' });

try {
    await database.exec(`
        CREATE TABLE public.org_config (org_slug text PRIMARY KEY, power_name text, configuration jsonb);
        CREATE TABLE public.update_audit (org_slug text);
        CREATE FUNCTION public.audit_update() RETURNS trigger LANGUAGE plpgsql AS $$
        BEGIN INSERT INTO public.update_audit VALUES (NEW.org_slug); RETURN NEW; END $$;
        CREATE TRIGGER record_update AFTER UPDATE ON public.org_config FOR EACH ROW EXECUTE FUNCTION public.audit_update();
    `);
    const reset = async (configuration = baseline.configuration, power = 'PJU') => {
        await database.exec('TRUNCATE public.org_config, public.update_audit');
        await database.query('INSERT INTO public.org_config VALUES ($1, $2, $3)', ['cjf', power, configuration]);
        await database.query('INSERT INTO public.org_config VALUES ($1, $2, $3), ($4, $2, $5)',
            ['jmu', 'PJU', { sentinel: 'jmu' }, 'trf1', { sentinel: 'trf1' }]);
    };
    const snapshot = async () => (await database.query('SELECT * FROM public.org_config ORDER BY org_slug')).rows;
    await reset();
    const reference = JSON.parse(migration.match(/\$reference_config\$\s*([\s\S]*?)\s*\$reference_config\$/)[1]);
    assert.deepEqual(reference, baseline.configuration, 'The SQL guard must contain the full reviewed configuration');
    const before = await snapshot();
    await database.exec(migration);
    const after = await snapshot();
    const expected = structuredClone(before);
    expected.find(org => org.org_slug === 'cjf').configuration.transport_indemnity = proposed;
    assert.deepEqual(after, expected, 'Exactly one JSONB key must be added to CJF');
    assert.deepEqual(after[0].configuration.org_capabilities, baseline.configuration.org_capabilities);
    await database.exec(migration);
    assert.deepEqual(await snapshot(), after);
    assert.equal((await database.query('SELECT count(*)::int AS count FROM public.update_audit')).rows[0].count, 1,
        'The idempotent replay must not execute an UPDATE');

    const rejectWithoutChanges = async (configuration, message, power) => {
        await reset(configuration, power);
        const original = await snapshot();
        await assert.rejects(database.exec(migration), message);
        assert.deepEqual(await snapshot(), original, 'A rejected migration must preserve the full table');
        assert.equal((await database.query('SELECT count(*)::int AS count FROM public.update_audit')).rows[0].count, 0);
    };
    await rejectWithoutChanges({ ...baseline.configuration, transport_indemnity: { ...proposed, divisor: 21 } }, /transport_indemnity differs/);
    await rejectWithoutChanges({ ...baseline.configuration, transport_indemnity: null }, /transport_indemnity differs/);
    await rejectWithoutChanges({ ...baseline.configuration, unexpected_override: true }, /reference configuration changed/);
    await rejectWithoutChanges({ ...baseline.configuration, unexpected_override: true, transport_indemnity: proposed }, /reference configuration changed/);
    const changedCapabilities = structuredClone(baseline.configuration);
    changedCapabilities.org_capabilities.transportIndemnity.allowCommissionedAdHoc = true;
    await rejectWithoutChanges(changedCapabilities, /reference configuration changed/);
    await rejectWithoutChanges(baseline.configuration, /reference configuration changed/, 'OUTRO');
    await rejectWithoutChanges(null, /reference configuration changed/);
    await reset();
    await database.query("DELETE FROM public.org_config WHERE org_slug = 'cjf'");
    await assert.rejects(database.exec(migration), /query returned no rows/);

    const { calculateTransportIndemnity } = await server.ssrLoadModule('/src/services/agency/engine/modules/transportIndemnityCalculations.ts');
    const calculate = (rule, competencia, days, selection) => calculateTransportIndemnity({
        orgSlug: 'cjf', competencia, transporteIndenizacaoAtivo: true,
        transporteIndenizacaoDias: days, transporteIndenizacaoSelecao: selection,
        agencyConfig: { transportIndemnity: rule, orgCapabilities: baseline.configuration.org_capabilities },
    });
    // Independent expectation, in cents: 1/20 of the service-month amount per day, half cent up, nothing before 2025.
    const fullCents = { 2025: 228921, 2026: 239130 };
    const expectedAmount = (service, days) => Math.floor(((fullCents[service.slice(0, 4)] ?? 0) * Math.min(days, 20) * 2 + 20) / 40) / 100;
    const examples = [];
    for (const competence of ['2025-01', '2025-02', '2025-12', '2026-01', '2026-02', '2026-04', '2026-05', '2026-12']) {
        for (const days of [0, 1, 3, 10, 19, 20, 21]) {
            const migrated = calculate(proposed, competence, days);
            assert.equal(migrated.amount, expectedAmount(migrated.serviceCompetence, days), `${competence}, ${days} days`);
            if (days === 10) examples.push({ payment: competence, service: migrated.serviceCompetence, status: migrated.status, amount: migrated.amount });
        }
    }
    assert.deepEqual(examples, rehearsal.examples, 'The rule must reproduce the recorded rehearsal');
    const selection = { modo: 'avulsos', diasAvulsos: ['2025-12-30', '2026-01-02'] };
    assert.equal(calculate(proposed, '2026-02', 0, selection).amount, 234.03);
    assert.equal(calculate(proposed, '2026-01', 10).amount, 1144.61);
    assert.equal(calculate(proposed, '2026-02', 10).amount, 1195.65);

    await reset();
    await database.exec(migration);
    const migratedConfig = (await database.query("SELECT configuration FROM public.org_config WHERE org_slug = 'cjf'")).rows[0].configuration;
    const fixture = JSON.parse(readFileSync('tests/fixtures/november-2026.json', 'utf8'));
    const { deepMergeMultiple } = await server.ssrLoadModule('/src/services/config/mergeConfig.ts');
    const { mapEffectiveConfigToCourtConfig } = await server.ssrLoadModule('/src/services/config/mapEffectiveConfig.ts');
    const { mapStateToAgencyParams } = await server.ssrLoadModule('/src/services/agency/adapters/stateToParams.ts');
    const { AgencyCalculationEngine } = await server.ssrLoadModule('/src/services/agency/engine/AgencyCalculationEngine.ts');
    const metadata = { org_slug: 'cjf', org_name: 'Justiça Federal', power_name: 'PJU' };
    const adapt = configuration => mapEffectiveConfigToCourtConfig(deepMergeMultiple(fixture.effectiveConfig, configuration, metadata));
    const court = adapt(migratedConfig);
    const cents = value => Math.round(value * 100);
    const engineExamples = [];
    for (const [payment, month, amount] of [['2026-01', 'JANEIRO', 1144.61], ['2026-02', 'FEVEREIRO', 1195.65], ['2026-12', 'DEZEMBRO', 1195.65]]) {
        const run = active => new AgencyCalculationEngine().calculateTotal(mapStateToAgencyParams({
            ...fixture.calculatorState, mesRef: month, anoRef: 2026, transporteIndenizacaoAtivo: active, transporteIndenizacaoDias: 10,
        }, 'cjf', court));
        const result = await run(true);
        const without = await run(false);
        const recorded = rehearsal.engineExamples.find(example => example.payment === payment);
        assert.equal(result.breakdown.transporteIndenizacaoValor, amount);
        assert.equal(recorded.transport, amount);
        // The rehearsal kept fractions of a cent; since then each payroll line is closed in cents.
        assert.ok(Math.abs(result.netSalary - recorded.netSalary) < 0.01, `${payment}: net salary recorded in the rehearsal`);
        assert.equal(cents(result.netSalary) - cents(without.netSalary), cents(amount), 'The allowance must not change any deduction');
        assert.equal(cents(result.totalDeductions), cents(without.totalDeductions));
        engineExamples.push({ payment, transport: amount, netSalary: result.netSalary });
    }
    const report = { result: 'passed', database: 'isolated in-memory PostgreSQL (PGlite)',
        capturedReferenceMd5: baseline.fingerprint, migrationCases: 10, ruleCases: 57,
        fullEngineCases: 3, examples, engineExamples };
    console.log(JSON.stringify(report, null, 2));
} finally {
    await server.close();
    await database.close();
}
