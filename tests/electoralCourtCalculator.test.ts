import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PGlite } from '@electric-sql/pglite';
import { GaactaCompensatoryLeaveCard } from '../src/components/Calculator/cards/GaactaCompensatoryLeaveCard';
import { getDailiesPresentation } from '../src/components/Calculator/dailiesPresentation';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { getGaactaChoices, getGaactaVersions, resolveGaactaRule } from '../src/services/agency/engine/modules/gaactaCalculations';
import { deepMerge } from '../src/services/config/mergeConfig';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { resolveOrgCapabilities } from '../src/services/config/orgCapabilities';
import { FALLBACK_PUBLIC_ORG_CATALOG } from '../src/services/config/orgCatalogService';
import { INITIAL_STATE, type CalculatorState } from '../src/types';
import { resolveAbroadDailyRate } from '../src/utils/dailiesAbroad';
import { applyAdditionalUpToLimit } from '../src/utils/dailiesDayCap';
import { resolveDailiesDailyRate } from '../src/utils/dailiesRules';
import { sanitizeStateForOrgSwitch } from '../src/utils/orgSwitchSanitizer';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const sheet = JSON.parse(read('supabase/catalogs/pju/tse.json'));
const laborSheet = JSON.parse(read('supabase/catalogs/pju/tst.json'));
const migration = read('supabase/migrations/20261230250000_electoral_courts_beta.sql');
const baseline = JSON.parse(read('tests/fixtures/federal-irrf-baseline-2026.json'));

/** Regras do PJU que a ficha herda, com os valores da JMU que ela precisa trocar. */
const POWER = {
    ...baseline.globalTables,
    // Tabela do PJU de julho de 2026 (Lei nº 15.293/2025): 65% do CJ e a FC inteira.
    salary_bases: { ...baseline.salaryBasesByPower.PJU, funcoes: { ...baseline.salaryBasesByPower.PJU.funcoes, cj4: 12228.4, fc6: 3956.81 } },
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
const mount = (slug: string, source: any) => mapEffectiveConfigToCourtConfig({
    org_slug: slug, org_name: source.org_name, power_name: 'PJU', org_sphere: 'federal', org_branch: 'pju', org_status: source.status,
    ...deepMerge(POWER as any, source.configuration),
} as any);
const { configuration } = sheet;
const config = mount('tse', sheet);
const engine = new AgencyCalculationEngine();
const run = async (patch: Partial<CalculatorState>) => {
    const state = { ...INITIAL_STATE, cargo: 'analista', padrao: 'C13', funcao: '0', tabelaPSS: '2026', tabelaIR: '2026', periodo: 2, regimePrev: 'rpc', mesRef: 'OUTUBRO', anoRef: 2026, ...patch } as CalculatorState;
    return engine.calculateTotal(mapStateToAgencyParams(state, 'tse', config));
};
const breakdown = async (patch: Partial<CalculatorState>) => (await run({ auxAlimentacao: 0, ...patch })).breakdown as Record<string, number>;
const near = (actual: number, expected: number, message = '') => assert.ok(Math.abs(actual - expected) <= 0.021, `${message} ${actual} ≠ ${expected}`);

/** Viagem com o auxílio-alimentação da época, R$ 1.860,51, e só dias úteis informados. */
const trip = (qty: number, businessDays: number, patch: Partial<CalculatorState> = {}) => breakdown({
    diariasQtd: qty, diariasEmbarque: 'completo', auxAlimentacao: 1860.51, diariasDiasDescontoAlimentacao: businessDays, ...patch,
});

test('Justiça Eleitoral: a diária do servidor não muda com cargo, CJ ou FC', () => {
    const rate = (cargo: string, funcao: string, extra = {}) => resolveDailiesDailyRate({ dailiesConfig: config.dailies, cargo, funcao, hasCommissionRole: funcao.startsWith('cj'), ...extra });
    for (const cargo of ['analista', 'tecnico', 'auxiliar']) {
        for (const funcao of ['0', 'fc1', 'fc6', 'cj1', 'cj4']) {
            assert.equal(rate(cargo, funcao), 927.31, `${cargo} ${funcao}`);
            assert.equal(rate(cargo, funcao, { reducoes: ['ate_200_mil_habitantes'] }), 741.84, `${cargo} ${funcao}, cidade menor`);
        }
    }
    assert.equal(rate('', 'fc5', { foraDaCarreira: true, reducoes: ['ate_200_mil_habitantes'] }), 741.84, 'FC de fora do Judiciário');
    assert.equal(rate('analista', '0', { assessoramentoMagistrado: true, autoridadeAssistida: 'ministro_tse' }), 1236.42);
    assert.equal(rate('analista', '0', { assessoramentoMagistrado: true, acompanhamentoIntegral: true, autoridadeAssistida: 'ministro_tse' }), 1236.42,
        'não existe percentual maior em tempo integral');
    const caps = resolveOrgCapabilities(config).dailies;
    assert.equal(caps.teamRate, false);
    assert.equal(resolveOrgCapabilities(mount('tst', laborSheet)).dailies.teamRate, true);
});

test('Justiça Eleitoral: contas iguais às dos pagamentos publicados pelo TSE em 2026', async () => {
    // [diárias, dias com desconto, total publicado]
    for (const [qty, days, total] of [[2.5, 3, 2290.63], [6.5, 5, 5830.73], [5.5, 5, 4903.42], [3.5, 3, 3217.94], [4.5, 4, 4060.68], [4.5, 3, 4145.25], [1.5, 2, 1447.89], [1.5, 1, 1532.46]] as const) {
        const result = await trip(qty, days);
        near(result.diariasValor, total, `${qty} diárias`);
        near(result.diariasCorteLdo, 741.85 - 226.06, 'o adicional completa o limite');
    }
    for (const [qty, days, total] of [[2.5, 3, 2012.42], [1.5, 2, 1355.15]] as const) {
        near((await trip(qty, days, { diariasReducoes: ['ate_200_mil_habitantes'] })).diariasValor, total, `${qty} diárias em cidade menor`);
    }
    near((await trip(0.5, 1)).diariasValor, 605.15, 'viagem de um dia');
    const assisted = await trip(2.5, 3, { diariasAssessoramentoMagistrado: true, diariasAutoridadeAssistida: 'ministro_tse' });
    near(assisted.diariasValor, 2.5 * 1153.37 - 253.71, 'acompanhando ministro, sem espaço para o adicional');
});

test('Justiça Eleitoral: meia diária por hospedagem, datas e meio adicional', async () => {
    const lodging = await breakdown({ diariasQtd: 2.5, diariasExtHospedagem: true, diariasExtAlimentacao: true, diariasExtTransporte: true });
    near(lodging.diariasGlosa, 927.31);
    near(lodging.diariasValor, 3 * 463.655, 'o dia da volta não é reduzido de novo');
    assert.deepEqual(applyAdditionalUpToLimit({ dailiesQty: 1.5, dailiesRate: 1236.42, embarkationAdditional: 741.85, perDiemLimit: 1153.37, lodgingGloss: 0 }),
        { cut: 866.43, gloss: 0 });
    assert.deepEqual(applyAdditionalUpToLimit({ dailiesQty: 1, dailiesRate: 900, embarkationAdditional: 100, perDiemLimit: 0, lodgingGloss: 0 }), { cut: 0, gloss: 0 });

    // Sexta a segunda: sábado e domingo sem desconto e desconto inteiro na volta.
    const dates = await breakdown({ diariasModoDesconto: 'periodo', diariasDataInicio: '2026-10-16', diariasDataFim: '2026-10-19', auxAlimentacao: 2200 });
    near(dates.diariasDescAlim, 200);
    near(dates.diariasValor, 3.5 * 927.31 - 200);

    near((await breakdown({ diariasQtd: 2.5, diariasEmbarque: 'metade' })).diariasValor, 2.5 * 927.31 + 226.06, 'meio adicional também para no limite');
    near((await breakdown({ diariasQtd: 2.5, diariasEmbarque: 'metade', diariasReducoes: ['ate_200_mil_habitantes'] })).diariasValor, 2.5 * 741.84 + 296.74);
});

test('Justiça Eleitoral: viagem ao exterior', async () => {
    for (const funcao of ['0', 'fc5', 'cj3']) {
        assert.equal(resolveAbroadDailyRate(config.dailies!, { cargo: 'tecnico', funcao, hasCommissionRole: funcao === 'cj3', reducoes: ['ate_200_mil_habitantes'] }), 575.64, funcao);
    }
    const result = await breakdown({ auxAlimentacao: 1860.51, diariasExterior: { ativo: true, dias: 5, cotacao: 5, diasDescAlimentacao: 4 }, diariasEmbarque: 'completo' });
    near(result.diariasValor, 5 * 575.64 * 5 - 4 * 84.5686, 'sem adicional e com desconto dos auxílios');
    assert.equal(config.dailies!.abroad!.discountNotice, undefined);
});

test('Justiça Eleitoral: a GAACTA depende de TSE ou TRE e do CJ', async () => {
    const percent = (competence: string, funcao: string, place?: string) => resolveGaactaRule(config, competence, funcao, place)?.percentage ?? null;
    assert.equal(percent('2026-07', 'cj4', 'tre'), null);
    for (const funcao of ['cj1', 'CJ-2', 'cj3', 'cj4']) {
        assert.equal(percent('2026-10', funcao, 'tre'), 0.15);
        assert.equal(percent('2026-08', funcao, 'tse'), 0.15);
        assert.equal(percent('2026-10', funcao), null, 'sem resposta não há percentual');
    }
    assert.deepEqual(['cj1', 'CJ-2', 'cj3', 'CJ04'].map(funcao => percent('2026-09', funcao, 'tse')), [0.15, 0.17, 0.2, 0.225]);
    assert.equal(percent('2026-09', 'cj3', 'tse_assessor_chefe'), 0.225);
    assert.equal(percent('2026-09', 'cj2', 'tse_assessor_chefe'), null, 'a opção é só do CJ-3');
    assert.deepEqual(getGaactaChoices(config, 'cj3').map(item => item.id), ['tre', 'tse', 'tse_assessor_chefe']);
    assert.deepEqual(getGaactaChoices(config, 'cj4').map(item => item.id), ['tre', 'tse']);
    assert.match(resolveGaactaRule(config, '2026-08', 'cj4', 'tse')!.notice!, /24 de agosto/);
    assert.equal(resolveGaactaRule(config, '2026-08', 'cj4', 'tre')!.notice, undefined);
    assert.equal(getGaactaVersions(config, '2026-10').length, 3);

    const values = (patch: Partial<CalculatorState>) => breakdown({ gaactaAtivo: true, gaactaManualBase: true, gaactaBaseManualValor: 20000, ...patch });
    assert.equal((await values({ funcao: 'cj4', gaactaLotacao: 'tse' })).gaacta, 4500);
    assert.equal((await values({ funcao: 'cj4', gaactaLotacao: 'tre' })).gaacta, 3000);
    assert.equal((await values({ funcao: 'cj4' })).gaacta, 0);
    assert.equal((await values({ funcao: 'fc6', gaactaLotacao: 'tse' })).gaacta, 0);

    const labor = mount('tst', laborSheet);
    assert.equal(resolveGaactaRule(labor, '2026-10', 'cj4')?.percentage, 0.15, 'órgão com regra única não pergunta nada');
    assert.deepEqual(getGaactaChoices(labor, 'cj3'), []);
});

test('Justiça Eleitoral: horas extras, adicional noturno, substituição e GECC vêm da configuração', async () => {
    const caps = resolveOrgCapabilities(config);
    assert.equal(config.payrollRules?.overtimeMonthHours, 200);
    assert.equal(caps.overtime.monthlyHourCap, 60);
    assert.deepEqual(caps.overtime.weeklyHoursPresets.map(({ hours, divisor }) => [hours, divisor]), [[40, 200], [30, 150], [20, 100]]);
    assert.equal(caps.overtime.gaactaIncompatibilityReference, undefined);
    assert.match(caps.overtime.notice!, /períodos autorizados/);
    assert.match(caps.nightShiftHelp.notice!, /8\.112\/1990/);
    assert.match(caps.substitution.notice!, /por 30/);
    assert.equal(config.nightShift?.blockForCommissioned, false);
    assert.equal(config.dailies?.discountRules?.holidays?.length, 0, 'o calendário do STM não vale aqui');
    assert.equal(config.payrollRules?.specificGratificationPssDefaults?.gas, false, 'GAS sem previdência, como na Regra geral');
    const [version] = configuration.gecc_rules.versions;
    assert.deepEqual(version.activities.map((item: any) => Object.values(item.rates)), [
        [1.6, 1.7, 1.8, 1.9], [0.9, 1, 1.1, 1.2], [1.15, 1.15, 1.25, 1.35], [1.3, 1.4, 1.5, 1.6], [0.6, 0.65, 0.7, 0.75], [0.8, 0.9, 1, 1.1], [0.9, 0.9, 0.9, 0.9],
    ]);
    assert.equal(config.gecc?.versions.length, 1);
    const others = resolveOrgCapabilities(mount('tst', laborSheet));
    assert.deepEqual([others.overtime.notice, others.nightShiftHelp.notice, others.substitution.notice], [undefined, undefined, undefined]);
});

test('Justiça Eleitoral: os cards mostram a pergunta da GAACTA e o adicional que entra na conta', () => {
    const base = { ...INITIAL_STATE, cargo: 'analista', padrao: 'C13', funcao: 'cj3', mesRef: 'OUTUBRO', anoRef: 2026, tabelaPSS: '2026', tabelaIR: '2026', gaactaAtivo: true } as CalculatorState;
    const card = (patch: Partial<CalculatorState>, courtConfig = config) => renderToStaticMarkup(createElement(GaactaCompensatoryLeaveCard, {
        state: { ...base, ...patch }, updateMany: () => undefined, courtConfig, calculationReady: true, functionValues: {}, styles: {},
    }));
    const asked = card({});
    assert.match(asked, /Onde você ocupa o cargo em comissão\?/);
    assert.match(asked, /Assessor-Chefe de Gabinete/);
    assert.match(asked, /Escolha uma opção para calcular a GAACTA/);
    assert.doesNotMatch(asked, /Não há regra de GAACTA/);
    assert.doesNotMatch(card({ gaactaLotacao: 'tse' }), /Escolha uma opção/);
    assert.doesNotMatch(card({ funcao: 'cj4' }), /Assessor-Chefe de Gabinete<|TSE, Assessor-Chefe/);
    assert.doesNotMatch(card({}, mount('tst', laborSheet)), /Onde você ocupa/);

    const trip = getDailiesPresentation({ ...base, diariasEmbarque: 'completo' }, config);
    assert.deepEqual([trip.additional, Number(trip.paidAdditional(trip.additional).toFixed(2))], [741.85, 226.06]);
    const labor = getDailiesPresentation({ ...base, diariasEmbarque: 'completo' }, mount('tst', laborSheet));
    assert.equal(labor.paidAdditional(labor.additional), labor.additional);
});

test('Troca de órgão: escolhas que só existem na Justiça Eleitoral não seguem para outro tribunal', () => {
    const labor = mount('tst', laborSheet);
    const state = { ...INITIAL_STATE, gaactaAtivo: true, gaactaLotacao: 'tse', diariasReducoes: ['ate_200_mil_habitantes'] } as CalculatorState;
    const left = sanitizeStateForOrgSwitch(state, labor).nextState;
    assert.deepEqual([left.gaactaLotacao, left.diariasReducoes], [undefined, []]);
    assert.equal(sanitizeStateForOrgSwitch(state, config).nextState.gaactaLotacao, 'tse');
    const arrived = sanitizeStateForOrgSwitch({ ...INITIAL_STATE, diariasEquipeTrabalho: true, diariasEquipeTrabalhoMaiorCargo: 'cj', diariasAcompanhamentoIntegral: true } as CalculatorState, config);
    assert.deepEqual([arrived.nextState.diariasEquipeTrabalho, arrived.nextState.diariasAcompanhamentoIntegral], [false, false]);
    assert.ok(arrived.adjustments.some(item => /Equipe de trabalho/.test(item)));
});

test('Justiça Eleitoral: ficha, lista de reserva e migration iguais; a migration só grava sobre a ficha vazia', async () => {
    const fallback = FALLBACK_PUBLIC_ORG_CATALOG.find(item => item.org_slug === 'tse')!;
    for (const key of ['org_name', 'short_name', 'status', 'description', 'display_order'] as const) assert.equal(fallback[key], sheet[key], key);
    const { healthAssistance: _ha, ...initialCapabilities } = configuration.org_capabilities;
    const initialConfiguration = { ...configuration, org_capabilities: initialCapabilities };
    const initialSheet = { ...sheet, configuration: initialConfiguration };
    assert.deepEqual(JSON.parse(migration.split('$je_config$')[1]), initialConfiguration);

    const db = new PGlite();
    try {
        await db.exec(`CREATE TABLE public.org_config (org_slug text PRIMARY KEY, org_name text, short_name text, power_name text, sphere text,
            branch text, status text, description text, display_order int, configuration jsonb);
            CREATE TABLE public.normative_acts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), revision int NOT NULL DEFAULT 1, updated_at timestamptz NOT NULL DEFAULT now(), document jsonb);
            INSERT INTO org_config (org_slug, power_name, sphere, branch, status, configuration)
                VALUES ('tse', 'PJU', 'federal', 'pju', 'coming_soon', '{}'), ('tre-sp', 'PJU', 'federal', 'pju', 'coming_soon', '{}');`);
        const rows = async () => (await db.query<any>('SELECT * FROM org_config ORDER BY org_slug')).rows;
        await db.exec(migration);
        const first = await rows();
        assert.equal(first.find(row => row.org_slug === 'tre-sp').status, 'coming_soon');
        assert.deepEqual(first.find(row => row.org_slug === 'tse'), initialSheet);
        const acts = (await db.query<any>('SELECT document FROM normative_acts')).rows.map(row => row.document);
        assert.equal(acts.length, JSON.parse(migration.split('$je_norms$')[1]).length);
        const ids = acts.flatMap(act => act.applications.map((item: any) => item.id));
        assert.equal(new Set(ids).size, ids.length);
        for (const act of acts) {
            assert.match(act.source, /^https:/);
            for (const item of act.applications) assert.ok(['implemented', 'review', 'update'].includes(item.status), act.number);
        }
        await db.exec(migration);
        assert.deepEqual(await rows(), first);
        assert.equal((await db.query('SELECT 1 FROM normative_acts')).rows.length, acts.length);

        await db.exec(`UPDATE org_config SET configuration = '{"payroll_rules": {}}' WHERE org_slug = 'tse'`);
        await assert.rejects(db.exec(migration), /diferente do esperado/);
        await db.exec('ROLLBACK');
        assert.deepEqual((await rows()).find(row => row.org_slug === 'tse').configuration, { payroll_rules: {} });
    } finally {
        await db.close();
    }
});
