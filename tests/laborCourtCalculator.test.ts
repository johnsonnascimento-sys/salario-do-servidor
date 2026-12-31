import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { deepMerge } from '../src/services/config/mergeConfig';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { resolveOrgCapabilities } from '../src/services/config/orgCapabilities';
import { FALLBACK_PUBLIC_ORG_CATALOG } from '../src/services/config/orgCatalogService';
import { INITIAL_STATE, type CalculatorState } from '../src/types';
import { applyPotentialDayCap } from '../src/utils/dailiesDayCap';
import { resolveAssistedAuthorityDailyRate, resolveDailiesDailyRate, resolveDailiesEmbarkationAdditional } from '../src/utils/dailiesRules';
import { sanitizeStateForOrgSwitch } from '../src/utils/orgSwitchSanitizer';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const sheet = JSON.parse(read('supabase/catalogs/pju/tst.json'));
const migration = read('supabase/migrations/20261230220000_labor_courts_beta.sql');
const abroadMigration = read('supabase/migrations/20261230230000_dailies_abroad.sql');
const cardMigration = read('supabase/migrations/20261230240000_dailies_card.sql');
const notesMigration = read('supabase/migrations/20261230260000_labor_court_gaacta_notes.sql');
const baseline = JSON.parse(read('tests/fixtures/federal-irrf-baseline-2026.json'));

/** Regras do PJU que a ficha herda, com os valores da JMU que ela precisa trocar. */
const POWER = {
    ...baseline.globalTables,
    salary_bases: baseline.salaryBasesByPower.PJU,
    adjustment_schedule: baseline.adjustmentSchedule,
    payroll_rules: {
        gaj_rate: 1.4, vr_rate_on_cj1: 0.065, specific_gratification_rate: 0.35, transport_workdays: 22, transport_discount_rate: 0.06,
        overtime_month_hours: 175, month_day_divisor: 30, irrf_top_rate: 0.275, overtime_multipliers: { he50: 1.5, he100: 2 },
        specific_gratification_pss_defaults: { gae: true, gas: false },
    },
    career_catalog: { no_function_code: '0', no_function_label: 'Sem função', cargo_labels: { analista: 'Analista', tecnico: 'Técnico' } },
    dailies_rules: {
        rates: { cj: 880.17, tecnico: 660.13, analista: 806.82, auxiliar: 660.13 },
        ldo_cap: { enabled: true, per_diem_limit: 1153.37 },
        discount_rules: { holidays: ['2026-09-07'], food_divisor: 22, transport_divisor: 22, exclude_weekends_and_holidays: true,
            return_day_half_diem_business_day: true, return_day_half_discount_business_day: true },
        external_gloss: { hospedagem: 0.55, transporte: 0.2, alimentacao: 0.25 },
        derived_from_minister: { enabled: true, minister_per_diem: 1466.95, assistance_percentage: 0.8, full_time_accompaniment_percentage: 0.9,
            rates_percentages: { cj: 0.6, juiz: 0.95, tecnico: 0.45, analista: 0.55, auxiliar: 0.45 },
            embarkation_percentage_full: 0.4, embarkation_percentage_half: 0.2 },
        embarkation_additional: { metade: 293.39, completo: 586.78 },
    },
};
const { configuration, org_name, status } = sheet;
const config = mapEffectiveConfigToCourtConfig({
    org_slug: 'tst', org_name, power_name: 'PJU', org_sphere: 'federal', org_branch: 'pju', org_status: status,
    ...deepMerge(POWER as any, configuration),
} as any);
const engine = new AgencyCalculationEngine();
const run = async (patch: Partial<CalculatorState>) => {
    const state = { ...INITIAL_STATE, cargo: 'analista', padrao: 'C13', funcao: '0', tabelaPSS: '2026', tabelaIR: '2026', periodo: 2, regimePrev: 'rpc', mesRef: 'OUTUBRO', anoRef: 2026, ...patch } as CalculatorState;
    return engine.calculateTotal(mapStateToAgencyParams(state, 'tst', config));
};
const dailies = async (patch: Partial<CalculatorState>) => (await run({ auxAlimentacao: 0, ...patch })).breakdown as Record<string, number>;
const cents = (value: number) => Math.round(value * 100) / 100;

test('Justiça do Trabalho: diária por cargo, destino e duração', async () => {
    const rate = async (patch: Partial<CalculatorState>) => (await dailies({ diariasQtd: 1, ...patch })).diariasValorUnitario;
    assert.equal(await rate({}), 850.04);
    assert.equal(await rate({ cargo: 'tecnico' }), 695.49);
    assert.equal(await rate({ diariasReducoes: ['outras_localidades'] }), 680.03);
    assert.equal(await rate({ cargo: 'tecnico', diariasReducoes: ['outras_localidades'] }), 556.39);
    assert.equal(await rate({ diariasReducoes: ['mais_de_7_dias'] }), 510.02);
    assert.equal(await rate({ diariasReducoes: ['inexistente'] }), 850.04);
    for (const [cargo, funcao, expected] of [['analista', 'fc5', 850.04], ['tecnico', 'fc5', 695.49], ['tecnico', 'cj3', 850.04]] as const) {
        assert.equal(resolveDailiesDailyRate({ dailiesConfig: config.dailies, cargo, funcao, hasCommissionRole: funcao.startsWith('cj') }), expected, `${cargo} ${funcao}`);
    }
    const external = { dailiesConfig: config.dailies, cargo: '', funcao: 'fc5', reducoes: ['outras_localidades'], documentedRegularRate: config.commission!.dailiesFc!.amount };
    assert.equal(resolveDailiesDailyRate({ ...external, documentedRateFromTable: true }), 556.39, 'FC de fora do Judiciário: valor da tabela');
    assert.equal(resolveDailiesDailyRate(external), 695.49, 'valor do contracheque não é reduzido');
    assert.equal(resolveDailiesEmbarkationAdditional({ dailiesConfig: config.dailies, embarkationType: 'completo' }), 680.03);
    assert.equal(resolveAssistedAuthorityDailyRate(config.dailies, 'desembargador_trt', false).serverRate, cents(1468.25 * 0.8));
    assert.equal(resolveAssistedAuthorityDailyRate(config.dailies, 'juiz_trabalho', true).serverRate, cents(1390.98 * 0.9));
});

test('Justiça do Trabalho: limite conferido por dia, com metade do limite na meia diária', async () => {
    // 1º dia: 850,04 + 340,02 = 1.190,06, corta 36,69. Retorno: 425,02 + 340,01 = 765,03, sobre 576,685, corta 188,35.
    const trip = await dailies({ diariasQtd: 2.5, diariasEmbarque: 'completo' });
    assert.equal(cents(trip.diariasBruto), cents(2.5 * 850.04 + 680.03));
    assert.ok(Math.abs(trip.diariasCorteLdo - 225.04) <= 0.02, String(trip.diariasCorteLdo));

    const base = { dailiesQty: 1.5, dailiesRate: 1100, embarkationAdditional: 0, perDiemLimit: 1000, lodgingGloss: 0 };
    assert.deepEqual(applyPotentialDayCap({ ...base, dayDeductions: [] }), { cut: 150, gloss: 0 });
    assert.deepEqual(applyPotentialDayCap({ ...base, dayDeductions: [60, 60] }), { cut: 40, gloss: 0 }, 'o desconto vem antes do limite');
    assert.deepEqual(applyPotentialDayCap({ ...base, lodgingGloss: 0.5, dayDeductions: [] }), { cut: 100, gloss: 550 },
        'a meia diária não é reduzida de novo');
    assert.throws(() => applyPotentialDayCap({ ...base, embarkationAdditional: 200, dayDeductions: [] , dailiesRate: 900 }), /ida ou da volta/);

    const lodging = await dailies({ diariasQtd: 2.5, diariasExtHospedagem: true });
    assert.equal(cents(lodging.diariasGlosa), 850.04);
    assert.equal(cents(lodging.diariasValor), cents(3 * 425.02));
});

test('Justiça do Trabalho: descontos dos auxílios por dia útil no modo por datas', async () => {
    // Sexta a segunda: sábado e domingo sem desconto e metade no retorno.
    const trip = await dailies({ diariasModoDesconto: 'periodo', diariasDataInicio: '2026-10-16', diariasDataFim: '2026-10-19',
        auxAlimentacao: 2200, diariasDescontarAlimentacao: true });
    assert.equal(cents(trip.diariasBruto), cents(3.5 * 850.04));
    assert.equal(cents(trip.diariasDescAlim), 150);
    assert.equal(trip.diariasCorteLdo, 0);
    assert.equal(cents(trip.diariasValor), cents(3.5 * 850.04 - 150));
});

test('Justiça do Trabalho: textos, jornada e adicionais vêm da configuração', () => {
    const caps = resolveOrgCapabilities(config);
    assert.equal(config.payrollRules?.overtimeMonthHours, 200);
    assert.deepEqual(caps.overtime.weeklyHoursPresets.map(({ hours, divisor }) => [hours, divisor]), [[40, 200], [30, 150], [20, 100]]);
    assert.equal(caps.overtime.gaactaIncompatibilityReference, undefined);
    assert.match(caps.overtime.gaactaCumulationNote!, /2\.940\/2026/);
    // Presença, base só do CJ e limite de CJ-4 são regras dos TRTs; o TST tem lista própria de unidades.
    const gaactaNotes = caps.specialCompensation.gaactaNotes;
    assert.deepEqual(gaactaNotes.map(note => note.split(',')[0]), ['No TST', 'Nos TRTs', 'Nos TRTs', 'Nos TRTs', 'Continua nos afastamentos contados como efetivo exercício']);
    assert.match(gaactaNotes[0], /4\.500 processos.*2\.921\/2026/);
    assert.match(gaactaNotes[3], /trabalho presencial.*154\/2026/);
    assert.match(caps.specialCompensation.gaactaThirteenthNotes![0], /661\/2026/);
    assert.match(caps.specialCompensation.gaactaVacationNote!, /458\/2026/);
    assert.equal(caps.specialCompensation.gaactaThirteenthNotes?.length, 2);
    assert.equal(config.nightShift?.blockForCommissioned, false);
    const versions = config.gaactaRules!.versions;
    assert.deepEqual(versions.map(({ validFrom, validTo, percentage }) => [validFrom, validTo, percentage]), [['2026-06', '2026-09', 0.15], ['2026-09', null, 0.15]]);
    assert.match(versions[0].notice!, /Nos TRTs, ela começa em setembro/);
    assert.equal(versions[1].notice, undefined);
    assert.match(config.dailies?.normativeInfo?.cardNotice!, /400\/2026/);
    assert.equal(config.dailies?.discountRules?.holidays?.length, 0, 'o calendário do STM não vale aqui');
    const cjf = resolveOrgCapabilities({ orgSlug: 'cjf', capabilities: { specialCompensation: { normativeProfile: 'cjf' } } } as any);
    assert.deepEqual(cjf.specialCompensation.gaactaNotes, []);
    assert.ok(cjf.specialCompensation.gaactaVacationNote);
});

test('Justiça do Trabalho: GECC pelo ato de novembro de 2026', () => {
    const [version] = configuration.gecc_rules.versions;
    const rates = Object.fromEntries(version.activities.map((item: any) => [item.id, item.rates]));
    assert.deepEqual(rates.jt_instrutoria, { medio: 1.28, superior: 1.6, especializacao: 1.7, especializacao_area: 1.75, mestrado: 1.8, doutorado: 1.9 });
    for (const item of version.activities) assert.equal(item.rates.medio, cents(item.rates.superior * 0.8), item.id);
    assert.deepEqual([version.valid_from, version.annualHoursLimit, version.exceptionalHoursLimit], ['2026-12-01', 120, 120]);
    assert.equal(config.gecc?.versions.length, 1);
});

test('Troca de órgão: a redução da diária não segue para quem não tem a regra', () => {
    const state = { ...INITIAL_STATE, diariasReducoes: ['outras_localidades'] } as CalculatorState;
    const other = { ...config, orgSlug: 'cjf', dailies: { ...config.dailies!, rateReductions: undefined } };
    assert.deepEqual(sanitizeStateForOrgSwitch(state, other).nextState.diariasReducoes, []);
    assert.deepEqual(sanitizeStateForOrgSwitch(state, config).nextState.diariasReducoes, ['outras_localidades']);
});

test('Justiça do Trabalho: ficha, lista de reserva e migration iguais; a migration só grava sobre a ficha vazia', async () => {
    const fallback = FALLBACK_PUBLIC_ORG_CATALOG.find(item => item.org_slug === 'tst')!;
    for (const key of ['org_name', 'short_name', 'status', 'description', 'display_order'] as const) assert.equal(fallback[key], sheet[key], key);
    // A tabela do exterior e as notas atuais da GAACTA entraram depois, em migrations próprias.
    const { abroad: _abroad, ...nationalDailies } = configuration.dailies_rules;
    const { healthAssistance: _ha, ...capabilities } = configuration.org_capabilities;
    assert.deepEqual(JSON.parse(migration.split('$jt_config$')[1]), { ...configuration, dailies_rules: nationalDailies,
        org_capabilities: { ...capabilities, specialCompensation: { ...capabilities.specialCompensation, ...JSON.parse(notesMigration.split('$old$')[1]) } } });

    const db = new PGlite();
    try {
        await db.exec(`CREATE TABLE public.org_config (org_slug text PRIMARY KEY, org_name text, short_name text, power_name text, sphere text,
            branch text, status text, description text, display_order int, configuration jsonb);
            CREATE TABLE public.normative_acts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), revision int NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(), document jsonb);
            INSERT INTO org_config (org_slug, power_name, sphere, branch, status, configuration)
                VALUES ('tst', 'PJU', 'federal', 'pju', 'coming_soon', '{}'), ('trt2', 'PJU', 'federal', 'pju', 'coming_soon', '{}');`);
        const rows = async () => (await db.query<any>('SELECT * FROM org_config ORDER BY org_slug')).rows;
        await db.exec(migration);
        const beforeAbroad = await rows();
        await db.exec(abroadMigration);
        await db.exec(cardMigration);
        const beforeNotes = await rows();
        await db.exec(notesMigration);
        const first = await rows();
        assert.equal(first.find(row => row.org_slug === 'trt2').status, 'coming_soon');
        assert.deepEqual(first.find(row => row.org_slug === 'tst'), { ...sheet, configuration: { ...configuration, org_capabilities: capabilities } });
        const acts = (await db.query<any>('SELECT document FROM normative_acts')).rows.map(row => row.document);
        assert.ok(acts.length >= 15);
        for (const act of acts) {
            assert.match(act.source, /^https:/);
            for (const item of act.applications) assert.ok(['implemented', 'review', 'update'].includes(item.status), act.number);
        }
        const catalog = async () => (await db.query<any>('SELECT * FROM normative_acts ORDER BY id')).rows;
        const saved = await catalog();
        const find = (number: string) => saved.find(row => row.document.number === number && ['TST', 'CSJT'].includes(row.document.issuer));
        assert.equal(acts.length, new Set(acts.map(act => [act.issuer, act.kind, act.number, act.year].join())).size);
        for (const [amending, amended] of [['661', '2921'], ['154', '458']]) {
            assert.deepEqual(find(amending).document.relations.map((item: any) => [item.kind, item.targetId]), [['amends', find(amended).id]]);
        }
        for (const number of ['3032', '151', '153']) assert.deepEqual(find(number).document.relations, []);
        await db.exec(cardMigration);
        await db.exec(notesMigration);
        assert.deepEqual(await rows(), first);
        assert.deepEqual(await catalog(), saved);
        await db.query('UPDATE org_config SET configuration = $1 WHERE org_slug = $2', [beforeNotes.find(row => row.org_slug === 'tst').configuration, 'tst']);
        await db.exec(`UPDATE org_config SET configuration = configuration #- '{dailies_rules,abroad}'`);
        await db.exec(migration);
        assert.deepEqual(await rows(), beforeAbroad);
        assert.equal((await db.query('SELECT 1 FROM normative_acts')).rows.length, acts.length);

        await db.exec(`UPDATE org_config SET configuration = '{"payroll_rules": {}}' WHERE org_slug = 'tst'`);
        await assert.rejects(db.exec(migration), /diferente do esperado/);
        await db.exec('ROLLBACK');
        assert.deepEqual((await rows()).find(row => row.org_slug === 'tst').configuration, { payroll_rules: {} });

        await db.exec(`UPDATE org_config SET configuration = '{"org_capabilities": {"specialCompensation": {"gaactaNotes": ["outra"]}}}' WHERE org_slug = 'tst'`);
        await assert.rejects(db.exec(notesMigration), /diferentes do esperado/);
        await db.exec('ROLLBACK');
    } finally {
        await db.close();
    }
});
