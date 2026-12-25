import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildMilitarySearchIndex, militaryEvents } from '../src/components/Calculator/militarySections';
import { mapMilitaryStateToParams, withMilitaryDefaults } from '../src/services/agency/adapters/militaryStateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { forecastMilitaryPromotion } from '../src/services/agency/engine/modules/militaryPromotionNotice';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import type { MilitaryInputs } from '../src/types/militaryPayroll';
import { buildMilitaryMemoryItems, buildMilitaryPayslipRows } from '../src/utils/militaryPayslip';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

/* Fase 3, grupo 2: jeton, abono de permanência, viagem internacional, margem consignável e aviso de promoção. */
const effective: any = militaryEffectiveConfig(path => readFileSync(path, 'utf8'));
const config = mapEffectiveConfigToCourtConfig(effective);
const rules = config.militaryPayroll!;
const engine = new AgencyCalculationEngine();

async function run(military: Partial<MilitaryInputs>, patch: Record<string, any> = {}, source = config) {
    const base = withMilitaryDefaults({ ...INITIAL_STATE, anoRef: 2026, mesRef: 'DEZEMBRO', dependentes: 0, cargo: 'praca', padrao: 'Soldado', ...patch }, source);
    const state = { ...base, military: { ...base.military!, hazardDegree: 'maximo' as const, hazardPay: true, medicalAssistance: true, ...military } };
    const result = await engine.calculateTotal(mapMilitaryStateToParams(state, 'pmesp', source));
    const memory = result.breakdown.militaryPayrollMemory!;
    const calculated = {
        ...state, militaryMemory: memory, incomeTaxMemory: result.incomeTaxMemory, irMensal: result.breakdown.irrf,
        vencimento: result.breakdown.vencimento, gaj: result.breakdown.gaj,
    };
    return { result, memory, credits: memory.activeCredits, pending: memory.pendingWarnings ?? [], bases: memory.bases!,
        rows: buildMilitaryPayslipRows(calculated, source.militaryPayroll!), items: buildMilitaryMemoryItems(calculated) };
}
const cents = (value: number) => Math.round(value * 100);
const has = (texts: string[], pattern: RegExp) => texts.some(text => pattern.test(text));
const fee = (patch = {}) => ({ sessionFees: [{ id: 'j1', group: 'D', sessions: 1, ...patch }] });

test('jeton: UBV × coeficiente por sessão, só no IRRF', async () => {
    const without = await run({});
    // 126,71 × 0,20 = 25,34; × 4 = 101,36.
    assert.equal((await run(fee())).credits!.sessionFee!.amount, 25.34);
    const four = await run(fee({ sessions: 4, organ: 'Conselho' }));
    assert.equal(four.credits!.sessionFee!.amount, 101.36);
    assert.equal(cents(four.result.totalGross - without.result.totalGross), 10136);
    assert.equal(cents(four.bases.irrf - without.bases.irrf), 10136);
    assert.equal(four.bases.spprev, without.bases.spprev);
    assert.equal(four.bases.cbpm, without.bases.cbpm);
    assert.equal(four.result.totalBenefits, without.result.totalBenefits);
    assert.equal(four.rows.find(row => /Jeton \(Conselho\), 4 sessões/.test(row.label))?.value, 101.36);
    assert.ok(four.items.some(item => item.label === 'Jeton' && item.sources.length === 3));
    for (const [group, unit] of [['especial', 88.70], ['A', 69.69], ['B', 57.02], ['C', 38.01]] as const) {
        assert.equal((await run(fee({ group }))).credits!.sessionFee!.amount, unit, group);
    }
});

test('jeton: limite de nove sessões e entradas inválidas', async () => {
    const above = await run(fee({ sessions: 12 }));
    assert.equal(above.credits!.sessionFee!.amount, 228.06);
    assert.ok(has(above.pending, /só 9 sessões/));
    const blank = await run(fee({ group: '', sessions: 0 }));
    assert.equal(blank.credits!.sessionFee!.amount, 0);
    assert.ok(has(blank.pending, /escolha o grupo/));
    await assert.rejects(run(fee({ sessions: 1.5 })), /número inteiro/);
    await assert.rejects(run(fee({ sessions: -1 })), /número inteiro/);
    await assert.rejects(run(fee({ group: 'Z' })), /não cadastrado/);
});

test('abono de permanência: nada sem título; com título, devolve a SPPREV e entra no IRRF', async () => {
    const without = await run({});
    for (const hasTitle of [undefined, false]) {
        const denied = await run({ permanence: { hasTitle, informedAmount: 500 } });
        assert.equal(denied.credits!.permanence!.amount, 0);
        assert.equal(denied.result.netSalary, without.result.netSalary);
        assert.match(denied.credits!.permanence!.items[0].notes[0], /nada é calculado/);
    }
    const granted = await run({ permanence: { hasTitle: true } });
    // 5.757,89 × 10,5% = 604,58.
    assert.equal(granted.credits!.permanence!.amount, 604.58);
    assert.equal(granted.credits!.permanence!.amount, granted.memory.pension.amount);
    assert.equal(cents(granted.bases.irrf - without.bases.irrf), 60458);
    assert.equal(granted.bases.spprev, without.bases.spprev);
    assert.equal(granted.bases.cbpm, without.bases.cbpm);
    assert.equal(granted.rows.find(row => row.label === 'Abono de permanência')?.value, 604.58);
    assert.ok(has(granted.pending, /Tema 424/));
    assert.equal((await run({ permanence: { hasTitle: true, percent: 25 } })).credits!.permanence!.amount, 151.15);
    const informed = await run({ permanence: { hasTitle: true, informedAmount: 700 } });
    assert.equal(informed.credits!.permanence!.amount, 700);
    assert.ok(has(informed.pending, /passa da contribuição/));
    await assert.rejects(run({ permanence: { hasTitle: true, percent: 101 } }), /1 a 100/);
    await assert.rejects(run({ permanence: { hasTitle: true, informedAmount: -1 } }), /inválido/);
});

test('abono de permanência: acompanha a SPPREV da substituição, sem mexer em quinquênio e sexta-parte', async () => {
    const lieutenant = { cargo: 'oficial', padrao: '1º Tenente' };
    const substitutions = [{ id: 's1', replacedPadrao: 'Capitão', days: 10, pensionIncluded: true }];
    const { credits, memory } = await run({ servicePeriods: 4, substitutions, permanence: { hasTitle: true } }, lieutenant);
    const without = await run({ servicePeriods: 4, substitutions }, lieutenant);
    assert.equal(credits!.permanence!.amount, memory.pension.amount);
    assert.equal(memory.serviceTime!.amount, without.memory.serviceTime!.amount);
    assert.equal(memory.serviceTime!.sixthAmount, without.memory.serviceTime!.sixthAmount);
});

test('abono de permanência: reflexos no 13º, no terço e na licença-prêmio, com opção de retirar', async () => {
    const permanence = { hasTitle: true };
    const extras: Partial<MilitaryInputs> = { vacation: { days: 30 }, thirteenth: { part: 'adiantamento' } as any, leaveCash: {} };
    const plain = await run(extras);
    const { memory, credits, pending } = await run({ ...extras, permanence });
    // 604,58 ÷ 3 = 201,53; ÷ 2 = 302,29.
    assert.ok(Math.abs(cents(memory.vacation!.gross - plain.memory.vacation!.gross) - 20153) <= 1);
    assert.ok(Math.abs(cents(memory.thirteenth!.gross - plain.memory.thirteenth!.gross) - 30229) <= 1);
    assert.equal(cents(credits!.leaveCash!.amount - plain.credits!.leaveCash!.amount), 60458);
    assert.ok(has(pending, /retire em Personalizar cálculo/));
    const removed = await run({ ...extras, permanence, vacation: { days: 30, included: { abono_permanencia: false } } });
    assert.equal(removed.memory.vacation!.gross, plain.memory.vacation!.gross);
    // No acerto, previdência e CBPM do 13º não incidem sobre o abono.
    const settlement: any = { thirteenth: { part: 'acerto', fullYear: true } };
    const before = await run(settlement);
    const after = await run({ ...settlement, permanence });
    assert.equal(cents(after.memory.thirteenth!.gross - before.memory.thirteenth!.gross), 60458);
    assert.equal(after.memory.thirteenth!.pension!.base, before.memory.thirteenth!.pension!.base);
    assert.equal(after.memory.thirteenth!.medical!.base, before.memory.thirteenth!.medical!.base);
});

test('viagem internacional: valor informado, indenizatório', async () => {
    const without = await run({});
    const trip = await run({ internationalTravels: [{ id: 'v1', destination: 'Lisboa', amount: 3210.5 }, { id: 'v2', destination: '' }] });
    assert.equal(trip.credits!.internationalTravel!.amount, 3210.5);
    assert.equal(cents(trip.result.netSalary - without.result.netSalary), 321050);
    assert.equal(cents(trip.result.totalBenefits - without.result.totalBenefits), 321050);
    assert.deepEqual([trip.bases.irrf, trip.bases.spprev, trip.bases.cbpm], [without.bases.irrf, without.bases.spprev, without.bases.cbpm]);
    assert.ok(has(trip.pending, /não há tabela pública/));
    await assert.rejects(run({ internationalTravels: [{ id: 'v1', destination: '', amount: -1 }] }), /inválido/);
});

test('pensão alimentícia: jeton e abono entram na base; viagem internacional só por escolha', async () => {
    const alimony = { amount: 0, mode: 'percentual' as const, percent: 10 };
    const parcels = (await run({
        alimony, ...fee(), permanence: { hasTitle: true }, internationalTravels: [{ id: 'v1', destination: '', amount: 100 }],
    })).memory.alimony!.composition!;
    const included = (label: RegExp) => JSON.parse(JSON.stringify(parcels)).credits.find((item: any) => label.test(item.label))?.included;
    assert.equal(included(/Jeton/), true);
    assert.equal(included(/Abono/), true);
    assert.equal(included(/internacional/), false);
});

test('margem consignável: parcelas permanentes menos descontos obrigatórios, sem mudar o líquido', async () => {
    const { memory, result, items } = await run({});
    const margin = memory.consignableMargin!;
    // Padrão e RETP de 4.972,22 menos SPPREV, CBPM e IRRF; a insalubridade fica fora até a pessoa marcar.
    const expected = 497222 - cents(memory.pension.amount) - cents(memory.medicalAssistance.amount) - cents(result.breakdown.irrf);
    assert.equal(cents(margin.base), expected);
    assert.deepEqual(margin.limits.map(limit => cents(limit.amount)), [0.35, 0.05, 0.15].map(rate => Math.round(expected * rate)));
    assert.ok(items.some(item => /Margem consignável/.test(item.label)));
    const marked = await run({ consignableMargin: { included: { insalubridade: true } } });
    assert.equal(cents(marked.memory.consignableMargin!.base) - expected, 78567);
    assert.equal(marked.result.netSalary, result.netSalary);
    assert.equal(marked.result.totalDeductions, result.totalDeductions);
    // Verbas eventuais não aumentam a base, e a pensão a reduz.
    const eventual = await run({ internationalTravels: [{ id: 'v1', destination: '', amount: 9000 }], leaveCash: {} });
    assert.equal(cents(eventual.memory.consignableMargin!.base), expected);
    const alimony = await run({ alimony: { amount: 1000, mode: 'fixo' } });
    assert.equal(cents(alimony.memory.consignableMargin!.base), expected - 100000);
    assert.equal((await run({ alimony: { amount: 9000, mode: 'fixo' } })).memory.consignableMargin!.base, 0);
});

test('margem consignável: líquido elegível de R$ 5.000,00 dá 1.750, 250 e 750', async () => {
    const { calculateMilitaryConsignableMargin } = await import('../src/services/agency/engine/modules/militaryConsignableMargin');
    const margin = calculateMilitaryConsignableMargin(undefined, rules, '2026-12', [{ key: 'padrao', label: 'Padrão', cents: 600000 }], [{ label: 'SPPREV', cents: 100000 }])!;
    assert.deepEqual(margin.limits.map(limit => limit.amount), [1750, 250, 750]);
});

test('aviso de promoção: datas por ano de ingresso e ganho mensal, sem mudar a folha', async () => {
    const notice = rules.promotion_notice!;
    const salaries = { from: 2486.11, to: 2686.30 };
    const forecast = (year?: number, competence = '2026-11') => forecastMilitaryPromotion(notice, year, competence, salaries, 1);
    for (const [year, date] of [[2005, '2026-12-15'], [2014, '2026-12-15'], [2015, '2027-04-21'], [2016, '2027-07-09'], [2017, '2027-09-07'],
        [2018, '2027-12-15'], [2019, '2028-04-21'], [2020, '2028-07-09'], [2021, '2028-07-09'], [2022, '2028-09-07'], [2023, '2028-12-15'], [2024, undefined]] as const) {
        assert.equal(forecast(year)!.date, date, String(year));
    }
    assert.equal(forecast(2014)!.monthlyGain, 400.38);
    assert.equal(forecast(2014)!.reached, false);
    assert.equal(forecast(2014, '2026-12')!.reached, true);
    assert.equal(forecast(undefined), undefined);
    assert.equal(forecast(20), undefined);
    assert.equal((await run({ admissionYear: 2014 })).result.netSalary, (await run({})).result.netSalary);
});

test('teto: jeton e abono a conferir, viagem fora; tudo depende da configuração', async () => {
    const rubrics = effective.abate_teto_rules.versions[0].rubrics;
    assert.deepEqual([rubrics.jeton.kind, rubrics.abonoPermanencia.kind, rubrics.viagemInternacional.kind], ['pending', 'pending', 'excluded']);
    const state: any = { military: {}, padrao: 'Soldado' };
    const ids = ['jeton', 'abono_permanencia', 'viagem_internacional'];
    assert.deepEqual(militaryEvents(rules, state).map(event => event.id).filter(id => ids.includes(id)), ids);
    assert.ok(buildMilitarySearchIndex(config, state).some(entry => /Margem consignável/.test(JSON.stringify(entry))));
    const { session_fee, permanence_allowance, international_travel, consignable_margin, promotion_notice, ...rest } = rules;
    const bare = { ...config, militaryPayroll: rest };
    assert.ok(!militaryEvents(rest, state).some(event => ids.includes(event.id)));
    assert.equal((await run({}, {}, bare)).memory.consignableMargin, undefined);
    assert.equal((await run({}, {}, bare)).result.netSalary, (await run({})).result.netSalary);
    await assert.rejects(run(fee(), {}, bare), /não disponível/);
});

test('teto aplicado: o abono devolve só a previdência que restou', async () => {
    const active = { ...config, abateTetoActivation: { versions: [{ valid_from: '2025-01-01', valid_to: null, enabled: true }] },
        constitutionalCeilingSubcap: undefined, constitutionalCeilingReference: { versions: [{ valid_from: '2025-01-01', valid_to: null, amount: 5000, source: 'https://example.org' }] } } as any;
    const { memory, credits } = await run({ permanence: { hasTitle: true } }, {}, active);
    assert.equal(memory.ceiling!.amount, 757.89);
    assert.equal(memory.pension.amount, 525);
    assert.equal(credits!.permanence!.amount, memory.pension.amount);
});
