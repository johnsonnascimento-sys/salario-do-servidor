import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PGlite } from '@electric-sql/pglite';
import { DailiesCard } from '../src/components/Calculator/cards/DailiesCard';
import { DangerPayCard } from '../src/components/Calculator/cards/DangerPayCard';
import { OccupationalPayCard } from '../src/components/Calculator/cards/OccupationalPayCard';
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
const sheet = JSON.parse(read('supabase/catalogs/pju/stf.json'));
const migration = read('supabase/migrations/20261230310000_stf_beta.sql');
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
const config = mount('stf', sheet);
const electoral = mount('tse', JSON.parse(read('supabase/catalogs/pju/tse.json')));
const engine = new AgencyCalculationEngine();
const stateOf = (patch: Partial<CalculatorState>) => ({ ...INITIAL_STATE, cargo: 'analista', padrao: 'C13', funcao: '0', tabelaPSS: '2026', tabelaIR: '2026',
    periodo: 2, regimePrev: 'rpc', mesRef: 'NOVEMBRO', anoRef: 2026, ...patch }) as CalculatorState;
const run = (patch: Partial<CalculatorState>) => engine.calculateTotal(mapStateToAgencyParams(stateOf(patch), 'stf', config));
const breakdown = async (patch: Partial<CalculatorState>) => (await run({ auxAlimentacao: 0, ...patch })).breakdown as Record<string, any>;
const near = (actual: number, expected: number, message = '') => assert.ok(Math.abs(actual - expected) <= 0.021, `${message} ${actual} ≠ ${expected}`);
/** Viagem com o auxílio-alimentação da época, R$ 1.860,51, e só dias úteis informados. */
const trip = (qty: number, businessDays: number, patch: Partial<CalculatorState> = {}) => breakdown({
    diariasQtd: qty, diariasEmbarque: 'completo', auxAlimentacao: 1860.51, diariasDiasDescontoAlimentacao: businessDays, ...patch });
const minister = { diariasAssessoramentoMagistrado: true, diariasAutoridadeAssistida: 'ministro_stf' } as const;
const gaactaCard = (patch: Partial<CalculatorState> = {}, courtConfig = config) => renderToStaticMarkup(createElement(GaactaCompensatoryLeaveCard, {
    state: stateOf({ gaactaAtivo: true, funcao: 'cj1', ...patch }), updateMany: () => undefined, courtConfig, calculationReady: true, functionValues: {}, styles: {} }));
const dailiesCard = (patch: Partial<CalculatorState> = {}) => renderToStaticMarkup(createElement(DailiesCard, {
    state: stateOf({ diariasQtd: 1, ...patch }), update: () => undefined, courtConfig: config, styles: {} } as any));

test('STF: a diária do servidor não muda com cargo, CJ ou FC', () => {
    const rate = (cargo: string, funcao: string, extra = {}) => resolveDailiesDailyRate({ dailiesConfig: config.dailies, cargo, funcao, hasCommissionRole: funcao.startsWith('cj'), ...extra });
    for (const cargo of ['analista', 'tecnico', 'auxiliar']) for (const funcao of ['0', 'fc1', 'fc6', 'cj1', 'cj4']) assert.equal(rate(cargo, funcao), 1081.87, `${cargo} ${funcao}`);
    assert.equal(rate('', 'fc5', { foraDaCarreira: true }), 1081.87);
    assert.equal(rate('tecnico', '0', { reducoes: ['mais_de_30_dias'] }), 649.12);
    const assisted = (dailiesConfig: typeof config.dailies, acompanhamentoIntegral = false) => resolveDailiesDailyRate({ dailiesConfig, cargo: 'tecnico', funcao: '0',
        hasCommissionRole: false, assessoramentoMagistrado: true, autoridadeAssistida: 'ministro_stf', acompanhamentoIntegral });
    assert.deepEqual([assisted(config.dailies), assisted(config.dailies, true)], [1236.42, 1390.97], 'o STF corta os centavos');
    const abroad = (funcao: string, extra = {}) => resolveAbroadDailyRate(config.dailies!, { cargo: 'tecnico', funcao, hasCommissionRole: funcao === 'cj3', ...extra });
    for (const funcao of ['0', 'fc5', 'cj3']) assert.equal(abroad(funcao), 671.58);
    assert.deepEqual([false, true].map(acompanhamentoIntegral => abroad('0', { assessoramentoMagistrado: true, autoridadeAssistida: 'ministro_stf', acompanhamentoIntegral })), [767.52, 863.46]);
});

test('STF: a regra repete pagamentos publicados, sem dados pessoais', async () => {
    const cases = [[1.5, 2, 1548.67], [3.5, 3, 3627.84], [3.5, 4, 3543.27], [2.5, 3, 2545.97], [0.5, 1, 551.37], [0.5, 0, 582.23], [1, 0, 1164.45]];
    for (const [qty, days, paid] of cases) near((await trip(qty, days)).diariasValor, paid, `${qty} diárias, ${days} descontos`);
    near((await trip(0.5, 0, { mesRef: 'JANEIRO' })).diariasValor, 558.41, 'limite anterior, até janeiro de 2026');
    near((await trip(0.5, 0, { mesRef: 'FEVEREIRO' })).diariasValor, 582.23, 'limite atual, desde fevereiro de 2026');
});

test('STF: para quem acompanha ministro, cada dia para no limite antes da soma', async () => {
    const dated = (diariasDataInicio: string, diariasDataFim: string, patch: Partial<CalculatorState> = {}) => trip(0, 0,
        { diariasModoDesconto: 'periodo', diariasDataInicio, diariasDataFim, diariasEmbarque: 'nenhum', ...minister, ...patch });
    // Ida no domingo, volta na segunda: só a volta tem desconto.
    const short = await dated('2026-11-22', '2026-11-23');
    near(short.diariasValor, 1698.09);
    near(short.diariasCorteLdo, 1236.42 - 1164.45);
    near((await dated('2026-11-22', '2026-11-23', { mesRef: 'JANEIRO' })).diariasValor, 1116.82 + 1236.42 / 2 - 1860.51 / 22);
    // Sexta, sábado e domingo de volta seriam 1.151,85 + 1.164,45 + 582,23. O adicional para no limite do total.
    near((await dated('2026-11-20', '2026-11-22', { diariasEmbarque: 'completo' })).diariasValor, 2.5 * 1164.45);
    near((await trip(1.5, 0, { ...minister, diariasAcompanhamentoIntegral: true })).diariasValor, 1.5 * 1164.45);
});

test('STF: o adicional é pago por cidade de destino', async () => {
    const paid = async (diariasCidadesDestino?: number, diariasEmbarque = 'completo') => (await trip(5.5, 6, { diariasCidadesDestino, diariasEmbarque } as Partial<CalculatorState>)).diariasValor;
    const none = await paid(1, 'nenhum');
    for (const [cities, extra] of [[undefined, 95], [0, 95], [1, 95], [3, 285]] as const) near(await paid(cities), none + extra, `${cities} cidades`);
    near(await paid(3, 'nenhum'), none);
    const field = /Cidades de destino/g;
    assert.equal(dailiesCard({ diariasEmbarque: 'completo' }).match(field)?.length, 1);
    assert.doesNotMatch(dailiesCard(), field, 'sem adicional, não pergunta');
    assert.doesNotMatch(dailiesCard({ diariasEmbarque: 'completo', diariasExterior: { ativo: true, dias: 2, cotacao: 5 } }), field);
    // Em outro órgão, o número de cidades não muda a conta e não segue na troca.
    const other = mapStateToAgencyParams(stateOf({ diariasCidadesDestino: 3 }), 'tse', electoral);
    assert.equal(other.diariasCidadesDestino, undefined);
    assert.equal(sanitizeStateForOrgSwitch(stateOf({ diariasCidadesDestino: 3 }), electoral).nextState.diariasCidadesDestino, undefined);
});

test('STF: viagem com hospedagem paga e viagem ao exterior', async () => {
    near((await breakdown({ diariasQtd: 2.5, diariasExtHospedagem: true })).diariasValor, 3 * 1081.87 / 2);
    const abroad = { ativo: true, dias: 5, cotacao: 5.5, diasDescAlimentacao: 0 };
    near((await breakdown({ auxAlimentacao: 1860.51, diariasEmbarque: 'completo', diariasExterior: abroad })).diariasValor, 5 * 671.58 * 5.5, 'sem adicional, sem limite e sem desconto não informado');
    near((await breakdown({ ...minister, diariasExterior: abroad })).diariasValor, 5 * 767.52 * 5.5);
});

test('STF: percentual da GAACTA por cargo, a partir de setembro de 2026', () => {
    const pct = (competence: string, funcao: string, choice?: string) => resolveGaactaRule(config, competence, funcao, choice)?.percentage ?? null;
    assert.deepEqual(['cj1', 'cj2', 'cj4'].map(cj => pct('2026-09', cj)), [0.15, 0.17, 0.225], 'sem pergunta');
    assert.deepEqual([pct('2026-09', 'cj3'), pct('2026-09', 'cj3', 'stf'), pct('2026-09', 'cj3', 'stf_chefia')], [null, 0.2, 0.225]);
    assert.equal(pct('2026-09', 'cj2', 'stf_chefia'), 0.17, 'resposta antiga de CJ-3 não muda outro CJ');
    assert.equal(pct('2026-08', 'cj4'), null, 'agosto fica no contracheque');
    assert.match(gaactaCard({ mesRef: 'AGOSTO' }), /começou em 24\/08\/2026/);
    assert.match(gaactaCard({ funcao: 'cj3' }), /Você chefia gabinete\?/);
    assert.doesNotMatch(gaactaCard({ funcao: 'cj2' }), /Você chefia gabinete\?/);
    assert.deepEqual(getGaactaChoices(config, 'cj3', '2026-11').map(choice => choice.label), ['Sim', 'Não']);
});

test('STF: a GAACTA soma no teto e paga só o que cabe', async () => {
    const value = (patch: Partial<CalculatorState>, courtConfig = config) => calculateGaacta(mapStateToAgencyParams(stateOf({ gaactaAtivo: true, funcao: 'cj4', ...patch }), 'stf', courtConfig));
    const manual = (gaactaBaseManualValor: number, patch = {}) => value({ gaactaManualBase: true, gaactaBaseManualValor, ...patch });
    const summary = async (promise: ReturnType<typeof value>) => { const item = await promise; return [item.baseCalculo, item.valor, item.corteTeto]; };
    assert.deepEqual(await summary(manual(20000)), [20000, 4500, 0]);
    assert.deepEqual(await summary(manual(40171.37)), [40171.37, 6194.82, 2843.74]);
    assert.deepEqual(await summary(manual(50000)), [50000, 0, 11250]);
    // Parcela fora da base continua contando no teto.
    const plain = await value({});
    near(plain.valor + plain.corteTeto!, plain.baseCalculo * 0.225);
    near(plain.valor, Math.min(plain.baseCalculo * 0.225, 46366.19 - plain.baseCalculo));
    const params = mapStateToAgencyParams(stateOf({ gaactaAtivo: true, funcao: 'cj4' }), 'stf', config);
    const personal = await calculateGaacta({ ...params, ats: 2000 } as any);
    near(personal.valor, 46366.19 - plain.baseCalculo - 2000);
    await assert.rejects(value({ gaactaManualBase: true, gaactaBaseManualValor: 20000 }, { ...config, constitutionalCeilingReference: undefined }), /falta o teto/);
    const total = await run({ funcao: 'cj4', gaactaAtivo: true, gaactaManualBase: true, gaactaBaseManualValor: 40171.37 });
    assert.deepEqual([(total.breakdown as any).gaacta, (total.breakdown as any).gaactaCorteTeto], [6194.82, 2843.74], 'folha inteira');
    const card = gaactaCard({ funcao: 'cj4', gaactaValor: 6194.82, gaactaCorteTeto: 2843.74, gaactaBaseCalculo: 40171.37 });
    assert.match(card, /Corte pelo teto do funcionalismo/);
    assert.match(card, /O valor cheio seria R\$\s9\.038,56, mas só R\$\s6\.194,82 cabem até o teto/);
    assert.match(gaactaCard({ funcao: 'cj4', gaactaValor: 0, gaactaCorteTeto: 11250 }), /mas a remuneração já chegou ao teto/);
    assert.doesNotMatch(gaactaCard({ funcao: 'cj4', gaactaValor: 4500, gaactaCorteTeto: 0 }), /Corte pelo teto/);
});

test('STF: quem vem de fora da carreira tem a GAACTA só sobre o CJ', async () => {
    const outside = await calculateGaacta(mapStateToAgencyParams(stateOf({ gaactaAtivo: true, funcao: 'cj1', gaactaManualBase: true, gaactaBaseManualValor: 40000,
        commissionProfile: { kind: 'external', originLink: 'statutory', pensionRegime: 'rpps', payment: 'judiciary', cjOption: 'full', originRemuneration: 15000, withholdingMonthly: 0 } }), 'stf', config));
    assert.deepEqual([outside.baseCalculo, outside.valor, outside.corteTeto], [10990.74, 1648.61, 0]);
});

test('STF: GECC usa os percentuais da Instrução Normativa nº 254/2021', () => {
    const amount = (activityId: string, educationLevelId: string, hours: number) => calculateGecc({
        competencia: '2026-11', agencyConfig: config, geccEntries: [{ id: 'a', activityId: `stf_${activityId}`, educationLevelId, hours, planningPercent: 0 }] } as any);
    near(amount('docencia', 'superior', 10).amount, 5200.79);
    near(amount('tutoria', 'doutorado', 1).amount, 390.06);
    near(amount('curadoria', 'mestrado', 20).amount, 7151.08);
    assert.equal(amount('docencia', 'doutorado', 241).status, 'pending');
    assert.equal(sheet.configuration.gecc_rules.versions[0].activities.length, 9);
});

test('STF: horas extras, adicional noturno e demais verbas vêm da ficha', () => {
    const caps = resolveOrgCapabilities(config);
    assert.equal(config.payrollRules?.overtimeMonthHours, 200);
    assert.equal(caps.overtime.monthlyHourCap ?? null, null, 'a norma não fixa limite mensal');
    assert.deepEqual(caps.overtime.weeklyHoursPresets.map(item => item.divisor), [200, 150, 100]);
    assert.match(caps.overtime.notice!, /passou a 100% em 19\/12\/2025/);
    assert.equal(config.dailies?.discountRules?.holidays?.length, 0, 'o calendário do STM não vale aqui');
    assert.equal(config.dangerPayEnabled, true);
    assert.deepEqual([caps.occupationalPay.usesCjfCommissionReference, caps.occupationalPay.externalBaseWithoutLimit], [true, true]);
    assert.equal(caps.specialCompensation.historicalLicenseAvailable, false);
    assert.equal(Boolean(config.transportIndemnity?.enabled || config.housingAllowance?.enabled || config.hardshipPayEnabled || config.healthPlan?.enabled), false);
});

test('STF: ficha, lista de reserva e migration iguais; a migration só grava sobre a ficha vazia', async () => {
    const fallback = FALLBACK_PUBLIC_ORG_CATALOG.find(item => item.org_slug === 'stf')!;
    for (const key of ['org_name', 'short_name', 'status', 'description', 'display_order'] as const) assert.equal(fallback[key], sheet[key], key);
    const { healthAssistance: _ha, ...initialCapabilities } = sheet.configuration.org_capabilities;
    const initialSheet = { ...sheet, configuration: { ...sheet.configuration, org_capabilities: initialCapabilities } };
    assert.deepEqual(JSON.parse(migration.split('$stf_config$')[1]), initialSheet.configuration);
    const db = new PGlite();
    try {
        await db.exec(`CREATE TABLE public.org_config (org_slug text PRIMARY KEY, org_name text, short_name text, power_name text, sphere text,
            branch text, status text, description text, display_order int, configuration jsonb);
            CREATE TABLE public.normative_acts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), revision int NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(), document jsonb);
            INSERT INTO org_config (org_slug, power_name, sphere, branch, status, configuration)
                VALUES ('stf', 'PJU', 'federal', 'pju', 'coming_soon', '{}'), ('cnj', 'PJU', 'federal', 'pju', 'coming_soon', '{}');`);
        const rows = async () => (await db.query<any>('SELECT * FROM org_config ORDER BY org_slug')).rows;
        await db.exec(migration);
        const first = await rows();
        assert.equal(first.find(row => row.org_slug === 'cnj').status, 'coming_soon');
        assert.deepEqual(first.find(row => row.org_slug === 'stf'), initialSheet);
        const acts = (await db.query<any>('SELECT document FROM normative_acts')).rows.map(row => row.document);
        assert.equal(acts.length, 10);
        const items = acts.flatMap(act => act.applications);
        assert.equal(new Set(items.map((item: any) => item.id)).size, items.length);
        for (const act of acts) assert.match(act.source, /^https:/);
        await db.exec(migration);
        assert.deepEqual(await rows(), first);
        assert.equal((await db.query('SELECT 1 FROM normative_acts')).rows.length, acts.length);
        await db.exec(`UPDATE org_config SET configuration = '{"payroll_rules": {}}' WHERE org_slug = 'stf'`);
        await assert.rejects(db.exec(migration), /org_config\(stf\) diferente do esperado/);
        await db.exec('ROLLBACK');
        assert.deepEqual((await rows()).find(row => row.org_slug === 'stf').configuration, { payroll_rules: {} });
    } finally {
        await db.close();
    }
});

test('STF: periculosidade, insalubridade e substituição contam no teto; hora extra e noturno só têm aviso', async () => {
    const period = { valid_from: '2025-02-01', valid_to: null, source: 'Fonte de teste' };
    const taxes = { pss: false as const, pssSource: 'PSS', incomeTaxSource: 'IR', funprespSource: 'Funpresp' };
    const cjf = { ...period, externalBase: 'limited_origin' as const, exclusiveBase: 'reference' as const, rgpsSource: 'INSS' };
    const full = { ...config, dangerPayEnabled: true, cjfOccupationalPay: { versions: [cjf] }, pjuOccupationalCeiling: { versions: [period] },
        federalDangerPay: { versions: [{ ...period, ...taxes, rates: { danger: 10 } }] } } as typeof config;
    const total = async (patch: Partial<CalculatorState>, base = 'manual') => (await engine.calculateTotal(mapStateToAgencyParams(stateOf({ funcao: 'cj1', gaactaAtivo: true,
        ...(base === 'manual' ? { gaactaManualBase: true, gaactaBaseManualValor: 40171.37 } : { gaactaOutrasParcelas: 12000 }), ...patch }), 'stf', full))).breakdown as any;
    const danger = { occupationalPayEntries: [{ id: 'd', modality: 'danger' as const, dangerNoPssOption: true }] };
    const substitution = { substitutionEntries: [{ id: 's', dias: { cj4: 10 }, isEA: false }] } as unknown as Partial<CalculatorState>;
    for (const base of ['manual', 'composta']) {
        const plain = await total({}, base);
        for (const patch of [danger, substitution]) {
            const other = await total(patch, base);
            const extra = patch === danger ? other.occupationalPayMemories[0].amount : other.substituicao;
            assert.ok(extra > 0, 'verba calculada');
            const cheio = plain.gaacta + plain.gaactaCorteTeto;
            near(other.gaacta + other.gaactaCorteTeto, cheio, 'a base não muda');
            const folga = plain.gaactaCorteTeto > 0 ? plain.gaacta : 46366.19 - (base === 'manual' ? 40171.37 : plain.gaactaBase);
            near(other.gaacta, Math.min(cheio, Math.max(0, folga - extra)), base);
        }
    }
    const notice = /Horas extras e adicional noturno não entram nesta conta do teto/;
    assert.match(gaactaCard({ adicionalNoturnoTotal: 100 }), notice);
    assert.match(gaactaCard({ heTotal: 100 }), notice);
    assert.doesNotMatch(gaactaCard(), notice);
    assert.doesNotMatch(gaactaCard({ heTotal: 100 }, electoral), notice);
});

test('STF: alerta de GAS sem afirmar vedação e aviso do trabalho híbrido nos dois cards', () => {
    const state = stateOf({ gratEspecificaTipo: 'gas', occupationalPayEntries: [{ id: 'd', modality: 'danger', dangerNoPssOption: true }] });
    const danger = (courtConfig: typeof config) => renderToStaticMarkup(createElement(DangerPayCard, { state, update: () => undefined, entryId: 'd', courtConfig, styles: {} as any }));
    const unhealthy = (courtConfig: typeof config) => renderToStaticMarkup(createElement(OccupationalPayCard, { state: stateOf({}), update: () => undefined, courtConfig, styles: {}, competenciaReferencia: '2026-11' }));
    assert.match(danger(config), /pode ser vedada.*Não encontramos norma do STF/);
    assert.doesNotMatch(danger(config), /Vedação:/);
    assert.match(danger(electoral), /Vedação:/);
    for (const render of [danger, unhealthy]) {
        assert.match(render(config), /No trabalho híbrido, o STF paga o adicional na proporção das horas presenciais/);
        assert.doesNotMatch(render(electoral), /trabalho híbrido/);
    }
});
