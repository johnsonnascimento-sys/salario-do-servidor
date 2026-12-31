import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PGlite } from '@electric-sql/pglite';
import { DailiesCard } from '../src/components/Calculator/cards/DailiesCard';
import { GaactaCompensatoryLeaveCard } from '../src/components/Calculator/cards/GaactaCompensatoryLeaveCard';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { calculateGaacta, getGaactaChoices, resolveGaactaRule } from '../src/services/agency/engine/modules/gaactaCalculations';
import { calculateGecc } from '../src/services/agency/engine/modules/geccCalculations';
import { deepMerge } from '../src/services/config/mergeConfig';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { resolveOrgCapabilities } from '../src/services/config/orgCapabilities';
import { FALLBACK_PUBLIC_ORG_CATALOG } from '../src/services/config/orgCatalogService';
import { INITIAL_STATE, type CalculatorState } from '../src/types';
import { resolveAbroadDailyRate } from '../src/utils/dailiesAbroad';
import { resolveDailiesDailyRate } from '../src/utils/dailiesRules';
import { sanitizeStateForOrgSwitch } from '../src/utils/orgSwitchSanitizer';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const sheet = JSON.parse(read('supabase/catalogs/pju/stj.json'));
const migration = read('supabase/migrations/20261230300000_stj_beta.sql');
const baseline = JSON.parse(read('tests/fixtures/federal-irrf-baseline-2026.json'));

/** Regras do PJU que a ficha herda, com os valores da JMU que ela precisa trocar. */
const POWER = {
    ...baseline.globalTables,
    constitutional_ceiling_reference: { versions: [{ valid_from: '2025-02-01', valid_to: null, amount: 46366.19,
        source: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14520.htm' }] },
    federal_max_basic_salary_reference: { versions: [{ valid_from: '2026-04-01', valid_to: null, amount: 32504.91, source: 'Referência sintética' }] },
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
const config = mount('stj', sheet);
const electoral = mount('tse', JSON.parse(read('supabase/catalogs/pju/tse.json')));
const engine = new AgencyCalculationEngine();
const stateOf = (patch: Partial<CalculatorState>) => ({ ...INITIAL_STATE, cargo: 'analista', padrao: 'C13', funcao: '0', tabelaPSS: '2026', tabelaIR: '2026',
    periodo: 2, regimePrev: 'rpc', mesRef: 'NOVEMBRO', anoRef: 2026, ...patch }) as CalculatorState;
const run = (patch: Partial<CalculatorState>) => engine.calculateTotal(mapStateToAgencyParams(stateOf(patch), 'stj', config));
const breakdown = async (patch: Partial<CalculatorState>) => (await run({ auxAlimentacao: 0, ...patch })).breakdown as Record<string, any>;
const near = (actual: number, expected: number, message = '') => assert.ok(Math.abs(actual - expected) <= 0.021, `${message} ${actual} ≠ ${expected}`);
/** Viagem com o auxílio-alimentação da época, R$ 1.860,51, e só dias úteis informados. */
const trip = (qty: number, businessDays: number, patch: Partial<CalculatorState> = {}) => breakdown({
    diariasQtd: qty, diariasEmbarque: 'completo', auxAlimentacao: 1860.51, diariasDiasDescontoAlimentacao: businessDays, ...patch });
const minister = { diariasAssessoramentoMagistrado: true, diariasAutoridadeAssistida: 'ministro_stj' } as const;
const gaactaCard = (patch: Partial<CalculatorState> = {}, courtConfig = config) => renderToStaticMarkup(createElement(GaactaCompensatoryLeaveCard, {
    state: stateOf({ gaactaAtivo: true, funcao: 'cj1', ...patch }), updateMany: () => undefined, courtConfig, calculationReady: true, functionValues: {}, styles: {} }));
const dailiesCard = (patch: Partial<CalculatorState> = {}) => renderToStaticMarkup(createElement(DailiesCard, {
    state: stateOf({ diariasQtd: 1, ...patch }), update: () => undefined, courtConfig: config, styles: {} } as any));

test('STJ: a diária do servidor não muda com cargo, CJ ou FC', () => {
    const rate = (cargo: string, funcao: string, extra = {}) => resolveDailiesDailyRate({ dailiesConfig: config.dailies, cargo, funcao, hasCommissionRole: funcao.startsWith('cj'), ...extra });
    for (const cargo of ['analista', 'tecnico', 'auxiliar']) for (const funcao of ['0', 'fc1', 'fc6', 'cj1', 'cj4']) assert.equal(rate(cargo, funcao), 927.32, `${cargo} ${funcao}`);
    assert.equal(rate('', 'fc5', { foraDaCarreira: true }), 927.32);
    assert.equal(rate('tecnico', '0', { reducoes: ['mais_de_45_dias'] }), 556.39);
    const assisted = (autoridadeAssistida: string, acompanhamentoIntegral = false) => rate('tecnico', '0', { assessoramentoMagistrado: true, autoridadeAssistida, acompanhamentoIntegral });
    assert.deepEqual([assisted('ministro_stj'), assisted('ministro_stj', true), assisted('juiz_stj'), assisted('juiz_stj', true)], [1236.42, 1390.98, 1174.6, 1321.43]);
});

test('STJ: a regra repete pagamentos de 2026, sem dados pessoais', async () => {
    near((await trip(1.5, 2)).diariasValor, 1323.84, 'duas datas úteis, com desconto inteiro na volta');
    near((await trip(0.5, 1)).diariasValor, 481.09, 'viagem de um dia');
    // Quem acompanha ministro chega ao limite, que vale para o total e já com o adicional.
    const direct = await trip(2.5, 2, minister);
    near(direct.diariasValor, 2.5 * 1153.37);
    near(direct.diariasCorteLdo, 2.5 * 1236.42 + 102 - 2 * 1860.51 / 22 - 2.5 * 1153.37);
    near((await trip(1.5, 0, { ...minister, diariasAcompanhamentoIntegral: true, diariasEmbarque: 'nenhum' })).diariasValor, 1.5 * 1153.37);
    assert.equal((await trip(3.5, 0)).diariasCorteLdo, 0, 'a diária comum não chega ao limite');
});

test('STJ: por datas, a volta tem meia diária e desconto inteiro', async () => {
    const dated = (diariasDataInicio: string, diariasDataFim: string, patch = {}) => trip(0, 0, { diariasModoDesconto: 'periodo', diariasDataInicio, diariasDataFim, ...patch });
    near((await dated('2026-11-18', '2026-11-19')).diariasValor, 1323.84);
    // Sexta a segunda: sábado e domingo sem desconto.
    near((await dated('2026-11-13', '2026-11-16')).diariasDescAlim, 2 * 1860.51 / 22);
    const lodging = await breakdown({ diariasQtd: 2.5, diariasExtHospedagem: true, diariasExtAlimentacao: true, diariasExtTransporte: true });
    near(lodging.diariasValor, 3 * 927.32 / 2, 'hospedagem paga: metade, sem reduzir de novo a volta');
});

test('STJ: diária no exterior em dólar, sem adicional e sem limite', async () => {
    for (const funcao of ['0', 'fc5', 'cj3']) assert.equal(resolveAbroadDailyRate(config.dailies!, { cargo: 'tecnico', funcao, hasCommissionRole: funcao === 'cj3' }), 575.64);
    const abroad = { ativo: true, dias: 5, cotacao: 5.5, diasDescAlimentacao: 3 };
    near((await breakdown({ auxAlimentacao: 1860.51, diariasEmbarque: 'completo', diariasExterior: abroad })).diariasValor, 5 * 575.64 * 5.5 - 3 * 1860.51 / 22);
    near((await breakdown({ ...minister, diariasExterior: abroad })).diariasValor, 5 * 767.52 * 5.5, 'acompanhar autoridade também vale no exterior');
    assert.match(dailiesCard({ diariasExterior: abroad }), /Dias úteis no exterior/);
    assert.match(config.dailies!.abroad!.notices![0], /no máximo cinco diárias no exterior, ou sete na Ásia/);
});

test('STJ: o card de diárias mostra só as opções que existem', () => {
    const card = dailiesCard();
    assert.match(card, /Todo servidor recebe a mesma diária/);
    assert.match(card, /Ida e volta/);
    assert.doesNotMatch(card, /Só ida ou só volta|Equipe de trabalho/);
    assert.equal(card.match(/Evento com mais de 45 dias/g)?.length, 1);
});

test('STJ: percentual da GAACTA por cargo e mês', async () => {
    const pct = (competence: string, funcao: string, choice?: string) => resolveGaactaRule(config, competence, funcao, choice)?.percentage ?? null;
    for (const month of ['2026-06', '2026-07', '2026-08']) for (const cj of ['cj1', 'cj2', 'cj3', 'cj4']) assert.equal(pct(month, cj), 0.15, `${month} ${cj}`);
    assert.deepEqual(['cj1', 'cj2', 'cj4'].map(cj => pct('2026-09', cj)), [0.15, 0.17, 0.225], 'sem pergunta');
    assert.deepEqual([pct('2026-09', 'cj3'), pct('2026-09', 'cj3', 'stj'), pct('2026-09', 'cj3', 'stj_chefia')], [null, 0.2, 0.225]);
    assert.equal(pct('2026-09', 'cj2', 'stj_chefia'), 0.17, 'resposta antiga de CJ-3 não muda outro CJ');
    assert.equal(pct('2026-08', 'cj3', 'stj_chefia'), 0.15);
    assert.equal(pct('2026-05', 'cj4'), null, 'começa em junho de 2026');
    const value = async (patch: Partial<CalculatorState>) => (await calculateGaacta(mapStateToAgencyParams(
        stateOf({ gaactaAtivo: true, gaactaManualBase: true, gaactaBaseManualValor: 20000, ...patch }), 'stj', config))).valor;
    assert.deepEqual([await value({ funcao: 'cj3', gaactaLotacao: 'stj_chefia' }), await value({ funcao: 'cj3' }), await value({ funcao: 'fc6' })], [4500, 0, 0]);
    assert.equal((await breakdown({ funcao: 'cj4', gaactaAtivo: true, gaactaManualBase: true, gaactaBaseManualValor: 20000 })).gaacta, 4500, 'folha inteira');
});

test('STJ: a base da GAACTA para no teto; no TSE, não muda', async () => {
    const patch: Partial<CalculatorState> = { funcao: 'cj4', gaactaAtivo: true, gaactaManualBase: true, gaactaBaseManualValor: 60000 };
    const own = await calculateGaacta(mapStateToAgencyParams(stateOf(patch), 'stj', config));
    assert.deepEqual([own.baseCalculo, own.valor], [46366.19, 10432.39]);
    const composed = await calculateGaacta(mapStateToAgencyParams(stateOf({ ...patch, gaactaManualBase: false, gaactaOutrasParcelas: 50000 }), 'stj', config));
    assert.equal(composed.baseCalculo, 46366.19);
    const other = await calculateGaacta(mapStateToAgencyParams(stateOf({ ...patch, gaactaLotacao: 'tse' }), 'tse', electoral));
    assert.equal(other.baseCalculo, 60000);
    const noCeiling = { ...config, constitutionalCeilingReference: undefined };
    await assert.rejects(calculateGaacta(mapStateToAgencyParams(stateOf(patch), 'stj', noCeiling)), /falta o teto/);
});

test('STJ: o card da GAACTA pergunta só ao CJ-3 e só quando muda o percentual', () => {
    const question = /Você chefia gabinete ou é Assessor-Chefe Especial da Presidência\?/;
    for (const funcao of ['cj1', 'cj2', 'cj4']) {
        assert.doesNotMatch(gaactaCard({ funcao }), question);
        assert.doesNotMatch(gaactaCard({ funcao }), /Escolha uma opção/);
    }
    assert.match(gaactaCard({ funcao: 'cj3' }), question);
    assert.match(gaactaCard({ funcao: 'cj3' }), /Escolha uma opção/);
    assert.doesNotMatch(gaactaCard({ funcao: 'cj3', mesRef: 'JULHO' }), question);
    assert.match(gaactaCard({ funcao: 'cj2', mesRef: 'AGOSTO' }), /usa 15% no mês inteiro/);
    assert.match(gaactaCard({ funcao: 'cj1' }, electoral), /Onde você ocupa o cargo em comissão\?/);
    assert.deepEqual(getGaactaChoices(config, 'cj3', '2026-11').map(choice => choice.label), ['Sim', 'Não']);
});

test('STJ: GECC usa os percentuais da Resolução nº 22/2022', () => {
    const amount = (activityId: string, educationLevelId: string, hours: number) => calculateGecc({
        competencia: '2026-11', agencyConfig: config, geccEntries: [{ id: 'a', activityId: `stj_${activityId}`, educationLevelId, hours, planningPercent: 0 }] } as any);
    near(amount('instrutor', 'medio', 10).amount, 3868.08);
    near(amount('conteudista', 'doutorado', 1).amount, 568.84);
    near(amount('libras', 'doutorado', 1).amount, 195.03);
    assert.equal(amount('instrutor', 'doutorado', 241).status, 'pending');
    const activities = sheet.configuration.gecc_rules.versions[0].activities;
    assert.equal(activities.length, 17);
    for (const { id, rates } of activities) assert.equal(amount(id.replace('stj_', ''), 'mestrado', 1).entries[0].percent, rates.mestrado, id);
});

test('STJ: horas extras, adicional noturno e demais verbas vêm da ficha', () => {
    const caps = resolveOrgCapabilities(config);
    assert.equal(config.payrollRules?.overtimeMonthHours, 175);
    assert.equal(caps.overtime.monthlyHourCap, 44);
    assert.deepEqual(caps.overtime.weeklyHoursPresets.map(item => item.divisor), [175]);
    assert.match(caps.overtime.notice!, /20\/12 a 06\/01, é feriado no STJ/);
    assert.equal(config.nightShift?.blockForCommissioned, false);
    assert.equal(config.dailies?.discountRules?.holidays?.length, 0, 'o calendário do STM não vale aqui');
    assert.equal(caps.occupationalPay.usesCjfCommissionReference, true);
    assert.equal(config.dangerPayEnabled, true);
    assert.equal(caps.specialCompensation.historicalLicenseAvailable, false);
    assert.equal(Boolean(config.transportIndemnity?.enabled || config.housingAllowance?.enabled || config.hardshipPayEnabled || config.healthPlan?.enabled), false);
});

test('Troca de órgão: o que só vale no STJ não segue para outro tribunal, e vice-versa', () => {
    assert.equal(sanitizeStateForOrgSwitch(stateOf({ gaactaLotacao: 'stj_chefia' }), electoral).nextState.gaactaLotacao, undefined);
    const arrived = sanitizeStateForOrgSwitch(stateOf({ gaactaLotacao: 'tse_assessor_chefe', diariasEmbarque: 'metade', ...minister, diariasAutoridadeAssistida: 'ministro_tse' }), config).nextState;
    assert.deepEqual([arrived.gaactaLotacao, arrived.diariasEmbarque, arrived.diariasAutoridadeAssistida], [undefined, 'nenhum', 'ministro_stj']);
});

test('STJ: ficha, lista de reserva e migration iguais; a migration só grava sobre a ficha vazia', async () => {
    const fallback = FALLBACK_PUBLIC_ORG_CATALOG.find(item => item.org_slug === 'stj')!;
    for (const key of ['org_name', 'short_name', 'status', 'description', 'display_order'] as const) assert.equal(fallback[key], sheet[key], key);
    const { healthAssistance: _ha, ...initialCapabilities } = sheet.configuration.org_capabilities;
    const initialSheet = { ...sheet, configuration: { ...sheet.configuration, org_capabilities: initialCapabilities } };
    assert.deepEqual(JSON.parse(migration.split('$stj_config$')[1]), initialSheet.configuration);
    const db = new PGlite();
    try {
        await db.exec(`CREATE TABLE public.org_config (org_slug text PRIMARY KEY, org_name text, short_name text, power_name text, sphere text,
            branch text, status text, description text, display_order int, configuration jsonb);
            CREATE TABLE public.normative_acts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), revision int NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(), document jsonb);
            INSERT INTO org_config (org_slug, power_name, sphere, branch, status, configuration)
                VALUES ('stj', 'PJU', 'federal', 'pju', 'coming_soon', '{}'), ('cnj', 'PJU', 'federal', 'pju', 'coming_soon', '{}');`);
        const rows = async () => (await db.query<any>('SELECT * FROM org_config ORDER BY org_slug')).rows;
        await db.exec(migration);
        const first = await rows();
        assert.equal(first.find(row => row.org_slug === 'cnj').status, 'coming_soon');
        assert.deepEqual(first.find(row => row.org_slug === 'stj'), initialSheet);
        const acts = (await db.query<any>('SELECT document FROM normative_acts')).rows.map(row => row.document);
        assert.equal(acts.length, 12);
        const items = acts.flatMap(act => act.applications);
        assert.equal(new Set(items.map((item: any) => item.id)).size, items.length);
        for (const act of acts) assert.match(act.source, /^https:/);
        await db.exec(migration);
        assert.deepEqual(await rows(), first);
        assert.equal((await db.query('SELECT 1 FROM normative_acts')).rows.length, acts.length);
        await db.exec(`UPDATE org_config SET configuration = '{"payroll_rules": {}}' WHERE org_slug = 'stj'`);
        await assert.rejects(db.exec(migration), /org_config\(stj\) diferente do esperado/);
        await db.exec('ROLLBACK');
        assert.deepEqual((await rows()).find(row => row.org_slug === 'stj').configuration, { payroll_rules: {} });
    } finally {
        await db.close();
    }
});
