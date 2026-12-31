import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PGlite } from '@electric-sql/pglite';
import { DailiesCard } from '../src/components/Calculator/cards/DailiesCard';
import { GaactaCompensatoryLeaveCard } from '../src/components/Calculator/cards/GaactaCompensatoryLeaveCard';
import { TransportIndemnityCard } from '../src/components/Calculator/cards/TransportIndemnityCard';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { calculateGaacta } from '../src/services/agency/engine/modules/gaactaCalculations';
import { calculateGecc } from '../src/services/agency/engine/modules/geccCalculations';
import { calculateTransportIndemnity } from '../src/services/agency/engine/modules/transportIndemnityCalculations';
import { deepMerge } from '../src/services/config/mergeConfig';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { resolveOrgCapabilities } from '../src/services/config/orgCapabilities';
import { FALLBACK_PUBLIC_ORG_CATALOG } from '../src/services/config/orgCatalogService';
import { INITIAL_STATE, type CalculatorState } from '../src/types';
import { resolveAbroadDailyRate } from '../src/utils/dailiesAbroad';
import { applyTripTotalCap } from '../src/utils/dailiesDayCap';
import { resolveDailiesDailyRate } from '../src/utils/dailiesRules';
import { sanitizeStateForOrgSwitch } from '../src/utils/orgSwitchSanitizer';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const sheet = JSON.parse(read('supabase/catalogs/pju/tjdft.json'));
const laborSheet = JSON.parse(read('supabase/catalogs/pju/tst.json'));
const migration = read('supabase/migrations/20261230290000_tjdft_beta.sql');
const baseline = JSON.parse(read('tests/fixtures/federal-irrf-baseline-2026.json'));

/** Regras do PJU que a ficha herda, com os valores da JMU que ela precisa trocar. */
const POWER = {
    ...baseline.globalTables,
    salary_bases: { ...baseline.salaryBasesByPower.PJU, funcoes: { ...baseline.salaryBasesByPower.PJU.funcoes, cj4: 12228.4, fc6: 3956.81 } },
    adjustment_schedule: baseline.adjustmentSchedule,
    payroll_rules: {
        gaj_rate: 1.4, vr_rate_on_cj1: 0.065, specific_gratification_rate: 0.35, transport_workdays: 22, transport_discount_rate: 0.06,
        overtime_month_hours: 175, month_day_divisor: 30, irrf_top_rate: 0.275, overtime_multipliers: { he50: 1.5, he100: 2 },
        specific_gratification_pss_defaults: { gae: true, gas: false },
    },
    career_catalog: { no_function_code: '0', no_function_label: 'Sem função', cargo_labels: { analista: 'Analista', tecnico: 'Técnico' } },
    commission_rules: { enabled: false, versions: [{ valid_from: '2026-07-01', valid_to: null, cj_integral: { cj1: 10990.74 }, fc: { fc4: 2158.95 },
        cj_option_rate: 0.65, source: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15293.htm' }] },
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
const mount = (slug: string, source: any) => mapEffectiveConfigToCourtConfig({
    org_slug: slug, org_name: source.org_name, power_name: 'PJU', org_sphere: 'federal', org_branch: 'pju', org_status: source.status,
    ...deepMerge(POWER as any, source.configuration),
} as any);
const config = mount('tjdft', sheet);
const labor = mount('tst', laborSheet);
const electoral = mount('tse', JSON.parse(read('supabase/catalogs/pju/tse.json')));
const engine = new AgencyCalculationEngine();
const stateOf = (patch: Partial<CalculatorState>) => ({ ...INITIAL_STATE, cargo: 'analista', padrao: 'C13', funcao: '0', tabelaPSS: '2026', tabelaIR: '2026',
    periodo: 2, regimePrev: 'rpc', mesRef: 'NOVEMBRO', anoRef: 2026, ...patch }) as CalculatorState;
const run = (patch: Partial<CalculatorState>) => engine.calculateTotal(mapStateToAgencyParams(stateOf(patch), 'tjdft', config));
const breakdown = async (patch: Partial<CalculatorState>) => (await run({ auxAlimentacao: 0, ...patch })).breakdown as Record<string, any>;
const near = (actual: number, expected: number, message = '') => assert.ok(Math.abs(actual - expected) <= 0.021, `${message} ${actual} ≠ ${expected}`);
const trip = (diariasDataInicio: string, diariasDataFim: string, patch: Partial<CalculatorState> = {}) => breakdown({
    diariasModoDesconto: 'periodo', diariasDataInicio, diariasDataFim, diariasEmbarque: 'completo', auxAlimentacao: 1860.51, ...patch });

test('TJDFT: valor da diária por cargo, função e autoridade assistida', () => {
    const rate = (cargo: string, funcao: string, extra = {}) => resolveDailiesDailyRate({ dailiesConfig: config.dailies, cargo, funcao, hasCommissionRole: funcao.startsWith('cj'), ...extra });
    assert.equal(rate('analista', '0'), 767.17);
    assert.equal(rate('tecnico', 'cj1'), 767.17);
    assert.equal(rate('tecnico', '0'), 627.68);
    assert.equal(rate('tecnico', 'fc5'), 627.68);
    assert.equal(rate('', 'fc5', { foraDaCarreira: true }), 627.68);
    near(rate('tecnico', '0', { assessoramentoMagistrado: true, autoridadeAssistida: 'desembargador_tjdft' }), 1255.37);
    near(rate('tecnico', '0', { assessoramentoMagistrado: true, autoridadeAssistida: 'juiz_tjdft' }), 1192.6);
    assert.equal(rate('tecnico', '0', { assessoramentoMagistrado: true, acompanhamentoIntegral: true, autoridadeAssistida: 'juiz_tjdft' }),
        rate('tecnico', '0', { assessoramentoMagistrado: true, autoridadeAssistida: 'juiz_tjdft' }), 'não existe percentual maior em tempo integral');
});

test('TJDFT: o limite da LDO vale para o total da viagem, já com os descontos', async () => {
    const day = 1860.51 / 22;
    // Quarta a quinta: 1,5 diária, desconto inteiro na ida e meio na volta.
    const short = await trip('2026-11-18', '2026-11-19', { cargo: 'tecnico' });
    near(short.diariasValor, 1.5 * 627.68 + 613.73 - 1.5 * day);
    assert.equal(short.diariasCorteLdo, 0);
    const capped = await trip('2026-11-18', '2026-11-19');
    near(capped.diariasValor, 1.5 * 767.17 + 613.73 - 1.5 * day);
    // O que passa do limite é cortado depois dos descontos.
    const assisted = await trip('2026-11-18', '2026-11-19', { diariasAssessoramentoMagistrado: true, diariasAutoridadeAssistida: 'juiz_tjdft' });
    near(assisted.diariasValor, 1.5 * 1153.71);
    near(assisted.diariasCorteLdo, 1.5 * 1192.6 + 613.73 - 1.5 * day - 1.5 * 1153.71);
    // Viagem de um dia: limite pela metade.
    near((await trip('2026-11-18', '2026-11-18')).diariasValor, 1153.71 / 2);
    // Sexta a segunda: sábado e domingo sem desconto.
    near((await trip('2026-11-13', '2026-11-16')).diariasDescAlim, 1.5 * day);
});

test('TJDFT: hospedagem fornecida reduz o dia à metade, sem reduzir de novo a volta', async () => {
    const lodging = await breakdown({ diariasQtd: 2.5, diariasExtHospedagem: true, diariasExtAlimentacao: true, diariasExtTransporte: true });
    near(lodging.diariasGlosa, 767.17);
    near(lodging.diariasValor, 3 * 767.17 / 2);
    assert.deepEqual(applyTripTotalCap({ dailiesQty: 2.5, dailiesRate: 2000, embarkationAdditional: 0, perDiemLimit: 1000, lodgingGloss: 0.5, deductions: 100 }),
        { cut: 1400, gloss: 2000 });
    assert.deepEqual(applyTripTotalCap({ dailiesQty: 2, dailiesRate: 2000, embarkationAdditional: 0, perDiemLimit: 0, lodgingGloss: 0, deductions: 0 }), { cut: 0, gloss: 0 });
});

test('TJDFT: diária no exterior igual ao pagamento publicado em 2025', async () => {
    for (const [funcao, expected] of [['0', 327], ['fc5', 327], ['cj3', 400]] as const) {
        assert.equal(resolveAbroadDailyRate(config.dailies!, { cargo: 'tecnico', funcao, hasCommissionRole: funcao === 'cj3' }), expected);
    }
    const paid = await breakdown({ auxAlimentacao: 1860.51, diariasEmbarque: 'completo', diariasAssessoramentoMagistrado: true, diariasAutoridadeAssistida: 'juiz_tjdft',
        diariasExterior: { ativo: true, dias: 6, cotacao: 5.5826, diasDescAlimentacao: 4 } });
    near(paid.diariasValor, 6 * 621.9 * 5.5826, 'sem adicional, sem auxílios e sem limite');
    const market = (courtConfig: typeof config) => renderToStaticMarkup(createElement(DailiesCard, {
        state: stateOf({ diariasExterior: { ativo: true, dias: 6, cotacao: 5 } }), update: () => undefined, courtConfig, styles: {} } as any));
    assert.doesNotMatch(market(config), /Dias úteis no exterior|Desconto dos auxílios/);
    assert.match(market(electoral), /Dias úteis no exterior/);
});

test('TJDFT: o adicional não tem opção de um só trecho', () => {
    const card = (courtConfig: typeof config) => renderToStaticMarkup(createElement(DailiesCard, { state: stateOf({ diariasQtd: 1 }), update: () => undefined, courtConfig, styles: {} } as any));
    assert.match(card(config), /Ida e volta/);
    assert.doesNotMatch(card(config), /Só ida ou só volta/);
    assert.match(card(electoral), /Só ida ou só volta/);
});

test('TJDFT: GAACTA para quem tem ou não CJ, com percentual que a pessoa pode reduzir', async () => {
    const values = (patch: Partial<CalculatorState>) => breakdown({ gaactaAtivo: true, gaactaManualBase: true, gaactaBaseManualValor: 20000, ...patch });
    for (const funcao of ['0', 'fc4', 'cj1']) assert.equal((await values({ funcao })).gaacta, 2000, funcao);
    assert.equal((await values({ gaactaPercentualInformado: 8 })).gaacta, 1600);
    assert.equal((await values({ gaactaPercentualInformado: 0 })).gaacta, 0);
    assert.equal((await values({ gaactaPercentualInformado: 15 })).gaacta, 2000, 'nunca passa do máximo da norma');
    assert.equal((await values({ gaactaAtivo: false })).gaacta, 0, 'só entra quando a pessoa marca');
    assert.equal((await values({ mesRef: 'MARÇO' })).gaacta, 0, 'começa em abril de 2026');

    const ceded = await calculateGaacta(mapStateToAgencyParams(stateOf({ gaactaAtivo: true, funcao: 'fc4', gaactaManualBase: true, gaactaBaseManualValor: 20000,
        commissionProfile: { kind: 'external', originLink: 'statutory', pensionRegime: 'rpps', payment: 'judiciary', originRemuneration: 15000, withholdingMonthly: 0 } }), 'tjdft', config));
    near(ceded.valor, 215.9, 'cedido: 10% só da FC-4, de R$ 2.158,95');

    const other = await engine.calculateTotal(mapStateToAgencyParams(stateOf({ funcao: 'fc4', gaactaAtivo: true, gaactaPercentualInformado: 5 }), 'tst', labor));
    assert.equal((other.breakdown as any).gaacta, 0, 'nos outros órgãos continua só para CJ');
    const cj = (extra: Partial<CalculatorState>) => engine.calculateTotal(mapStateToAgencyParams(stateOf({ funcao: 'cj1', gaactaAtivo: true, ...extra }), 'tst', labor));
    assert.equal(((await cj({ gaactaPercentualInformado: 5 })).breakdown as any).gaacta, ((await cj({})).breakdown as any).gaacta);
});

test('TJDFT: o card da GAACTA mostra o percentual uma vez', () => {
    const card = (courtConfig: typeof config, patch: Partial<CalculatorState> = {}) => renderToStaticMarkup(createElement(GaactaCompensatoryLeaveCard, {
        state: stateOf({ gaactaAtivo: true, funcao: 'cj1', ...patch }), updateMany: () => undefined, courtConfig, calculationReady: true, functionValues: {}, styles: {} }));
    assert.equal(card(config).match(/Percentual da GAACTA \(%\)/g)?.length, 1);
    assert.match(card(config, { funcao: '0' }), /Percentual da GAACTA \(%\)/);
    assert.doesNotMatch(card(labor), /Percentual da GAACTA \(%\)/);
    assert.equal(resolveOrgCapabilities(config).specialCompensation.gaactaNotes.length, 4);
});

test('TJDFT: indenização de transporte perde 1/30 por dia não trabalhado', () => {
    const value = (mesRef: string, anoRef: number, days: number) => calculateTransportIndemnity(mapStateToAgencyParams(
        stateOf({ mesRef, anoRef, transporteIndenizacaoAtivo: true, transporteIndenizacaoDias: days }), 'tjdft', config));
    assert.deepEqual([value('FEVEREIRO', 2026, 0).amount, value('FEVEREIRO', 2026, 0).status], [2391.3, 'full'], 'mês de 28 dias é integral');
    near(value('JANEIRO', 2026, 1).amount, 2391.3 * 29 / 30, 'mês de 31 dias com uma falta');
    near(value('NOVEMBRO', 2026, 10).amount, 2391.3 * 20 / 30);
    assert.deepEqual([value('NOVEMBRO', 2026, 30).amount, value('NOVEMBRO', 2026, 30).status], [0, 'zero']);
    assert.equal(value('DEZEMBRO', 2025, 0).amount, 2289.21);
    assert.equal(value('JANEIRO', 2027, 0).status, 'unavailable', '2027 depende de novo ato');
    assert.equal(calculateTransportIndemnity(mapStateToAgencyParams(stateOf({ transporteIndenizacaoAtivo: true, transporteIndenizacaoDias: 0 }), 'tst', labor)).amount, 0);

    const card = (courtConfig: typeof config) => renderToStaticMarkup(createElement(TransportIndemnityCard, {
        state: stateOf({ transporteIndenizacaoAtivo: true }), update: () => undefined, courtConfig, styles: {} } as any));
    assert.match(card(config), /Dias não trabalhados no mês/);
    assert.doesNotMatch(card(config), /Como informar os dias|diligência externa/);
    assert.match(card(labor), /Como informar os dias/);
});

test('TJDFT: GECC usa a tabela em reais da Portaria', () => {
    const amount = (activityId: string, educationLevelId: string, hours: number) => calculateGecc({
        competencia: '2026-11', agencyConfig: config, geccEntries: [{ id: 'a', activityId: `tjdft_${activityId}`, educationLevelId, hours, planningPercent: 0 }] } as any);
    assert.equal(amount('instrutor', 'doutorado', 10).amount, 3840.7);
    assert.equal(amount('instrutor_dupla', 'mestrado', 2).amount, 547.28);
    assert.equal(amount('tutor', 'medio', 1).amount, 230.44);
    assert.equal(amount('resenha_artigo', 'graduacao', 4).amount, 163.22, 'quatro correções valem uma hora');
    assert.equal(amount('resenha_livro', 'graduacao', 3).amount, 163.22);
    assert.equal(amount('questoes', 'doutorado', 10).amount, 960.15);
    assert.equal(amount('questoes', 'doutorado', 10).entries[0].annualLimitHours, 5);
    assert.equal(amount('questoes', 'doutorado', 1.5).status, 'pending');
    assert.equal(amount('instrutor', 'doutorado', 241).status, 'pending');
    assert.deepEqual(sheet.configuration.gecc_rules.versions[0].activities.map((item: any) => item.hourValues.doutorado),
        [384.07, 288.05, 192.03, 288.05, 384.07, 384.07, 192.03, 192.03, 192.03]);
});

test('TJDFT: horas extras, recesso, adicional noturno e demais verbas vêm da ficha', () => {
    const caps = resolveOrgCapabilities(config);
    assert.equal(config.payrollRules?.overtimeMonthHours, 200);
    assert.equal(caps.overtime.monthlyHourCap, 44);
    assert.deepEqual(caps.overtime.weeklyHoursPresets.map(({ hours, divisor }) => [hours, divisor]), [[40, 200], [35, 175], [30, 150], [20, 100]]);
    assert.deepEqual(config.nightShift?.weeklyHoursPresets?.map(item => item.divisor), [200, 150, 100], 'o divisor do recesso não vale para o adicional noturno');
    assert.equal(config.nightShift?.blockForCommissioned, false);
    assert.equal(config.dailies?.discountRules?.holidays?.length, 0, 'o calendário do STM não vale aqui');
    assert.equal(caps.occupationalPay.usesCjfCommissionReference, true);
    assert.equal(config.dangerPayEnabled, true);
    assert.equal(caps.specialCompensation.historicalLicenseAvailable, false);
    assert.equal(Boolean(config.housingAllowance?.enabled || config.hardshipPayEnabled || config.healthPlan?.enabled), false);
});

test('Troca de órgão: o que só vale no TJDFT não segue para outro tribunal, e vice-versa', () => {
    const left = sanitizeStateForOrgSwitch(stateOf({ gaactaPercentualInformado: 8, transporteIndenizacaoAtivo: true, transporteIndenizacaoDias: 3,
        transporteIndenizacaoMemory: { dayCount: 'absence' } as any }), labor).nextState;
    assert.deepEqual([left.gaactaPercentualInformado, left.transporteIndenizacaoDias], [undefined, 0]);
    const arrived = sanitizeStateForOrgSwitch(stateOf({ diariasEmbarque: 'metade', transporteIndenizacaoAtivo: true, transporteIndenizacaoDias: 20 }), config);
    assert.deepEqual([arrived.nextState.diariasEmbarque, arrived.nextState.transporteIndenizacaoDias], ['nenhum', 0]);
    const same = sanitizeStateForOrgSwitch(stateOf({ gaactaPercentualInformado: 8, transporteIndenizacaoAtivo: true, transporteIndenizacaoDias: 3,
        transporteIndenizacaoMemory: { dayCount: 'absence' } as any }), config).nextState;
    assert.deepEqual([same.gaactaPercentualInformado, same.transporteIndenizacaoDias], [8, 3]);
});

test('TJDFT: ficha, lista de reserva e migration iguais; a migration só grava sobre a ficha vazia', async () => {
    const fallback = FALLBACK_PUBLIC_ORG_CATALOG.find(item => item.org_slug === 'tjdft')!;
    for (const key of ['org_name', 'short_name', 'status', 'description', 'display_order'] as const) assert.equal(fallback[key], sheet[key], key);
    const { healthAssistance: _ha, ...initialCapabilities } = sheet.configuration.org_capabilities;
    const initialSheet = { ...sheet, configuration: { ...sheet.configuration, org_capabilities: initialCapabilities } };
    assert.deepEqual(JSON.parse(migration.split('$tjdft_config$')[1]), initialSheet.configuration);
    const db = new PGlite();
    try {
        await db.exec(`CREATE TABLE public.org_config (org_slug text PRIMARY KEY, org_name text, short_name text, power_name text, sphere text,
            branch text, status text, description text, display_order int, configuration jsonb);
            CREATE TABLE public.normative_acts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), revision int NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(), document jsonb);
            INSERT INTO org_config (org_slug, power_name, sphere, branch, status, configuration)
                VALUES ('tjdft', 'PJU', 'federal', 'pju', 'coming_soon', '{}'), ('stj', 'PJU', 'federal', 'pju', 'coming_soon', '{}');`);
        const rows = async () => (await db.query<any>('SELECT * FROM org_config ORDER BY org_slug')).rows;
        await db.exec(migration);
        const first = await rows();
        assert.equal(first.find(row => row.org_slug === 'stj').status, 'coming_soon');
        assert.deepEqual(first.find(row => row.org_slug === 'tjdft'), initialSheet);
        const acts = (await db.query<any>('SELECT document FROM normative_acts')).rows.map(row => row.document);
        assert.equal(acts.length, 11);
        const items = acts.flatMap(act => act.applications);
        assert.equal(new Set(items.map((item: any) => item.id)).size, items.length);
        for (const act of acts) assert.match(act.source, /^https:/);
        await db.exec(migration);
        assert.deepEqual(await rows(), first);
        assert.equal((await db.query('SELECT 1 FROM normative_acts')).rows.length, acts.length);
        await db.exec(`UPDATE org_config SET configuration = '{"payroll_rules": {}}' WHERE org_slug = 'tjdft'`);
        await assert.rejects(db.exec(migration), /org_config\(tjdft\) diferente do esperado/);
        await db.exec('ROLLBACK');
        assert.deepEqual((await rows()).find(row => row.org_slug === 'tjdft').configuration, { payroll_rules: {} });
    } finally {
        await db.close();
    }
});
