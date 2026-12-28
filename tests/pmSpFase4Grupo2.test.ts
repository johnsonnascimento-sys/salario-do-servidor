import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildMilitarySearchIndex, militaryEvents } from '../src/components/Calculator/militarySections';
import { mapMilitaryStateToParams, withMilitaryDefaults } from '../src/services/agency/adapters/militaryStateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import type { MilitaryInputs } from '../src/types/militaryPayroll';
import { buildMilitaryMemoryItems, buildMilitaryPayslipRows } from '../src/utils/militaryPayslip';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

/* Fase 4, grupo 2: reserva designada, acumulação de benefícios e benefícios à parte. */
const effective: any = militaryEffectiveConfig(path => readFileSync(path, 'utf8'));
const config = mapEffectiveConfigToCourtConfig(effective);
const rules = config.militaryPayroll!;
const engine = new AgencyCalculationEngine();

const stateOf = (military: Partial<MilitaryInputs>, patch: Record<string, any> = {}, source = config) => {
    const base = withMilitaryDefaults({ ...INITIAL_STATE, anoRef: 2026, mesRef: 'DEZEMBRO', dependentes: 0, cargo: 'praca', padrao: '1º Sargento', ...patch }, source);
    return { ...base, military: { ...base.military!, hazardDegree: 'none' as const, hazardPay: false, medicalAssistance: true, ...military } };
};
async function run(military: Partial<MilitaryInputs>, patch: Record<string, any> = {}, source = config) {
    const state = stateOf(military, patch, source);
    const result = await engine.calculateTotal(mapMilitaryStateToParams(state, 'pmesp', source));
    const memory = result.breakdown.militaryPayrollMemory!;
    const calculated = {
        ...state, militaryMemory: memory, incomeTaxMemory: result.incomeTaxMemory, irMensal: result.breakdown.irrf,
        vencimento: result.breakdown.vencimento, gaj: result.breakdown.gaj,
    };
    return { result, memory, net: result.netSalary, pending: memory.pendingWarnings ?? [], calculated,
        rows: buildMilitaryPayslipRows(calculated, source.militaryPayroll!), items: buildMilitaryMemoryItems(calculated) };
}
const cents = (value: number) => Math.round(value * 100);
const has = (texts: string[], pattern: RegExp) => texts.some(text => pattern.test(text));
const reserve: Partial<MilitaryInputs> = { functionalStatus: 'reserva', servicePeriods: 6 };
const quota = (benefitAmount = 10000): Partial<MilitaryInputs> => ({ functionalStatus: 'pensao', benefitAmount });

// O plano previa 212,79 e 8.338,45: a CBPM passou a ser truncada pelo demonstrativo de 10/2026 (212,7876).
const active: Partial<MilitaryInputs> = { functionalStatus: 'ativa' };
const designated = (reserveDesignation: MilitaryInputs['reserveDesignation'], more: Partial<MilitaryInputs> = {}) => run({ ...reserve, reserveDesignation, ...more });

test('reserva designada: diária por quadro, só no IRRF', async () => {
    const plain = await run(reserve);
    const praca = await designated({ days: 10 });
    assert.equal(praca.memory.activeCredits?.designation?.amount, 3167.80);
    assert.equal(praca.result.totalGross, 13807.18);
    assert.equal(praca.memory.pension.amount, plain.memory.pension.amount);
    assert.equal(praca.memory.medicalAssistance.amount, plain.memory.medicalAssistance.amount);
    // 27,5% sobre a diária inteira: a base já estava na última faixa.
    // Cada imposto é fechado em centavos, então a diferença pode variar em 1.
    assert.ok(Math.abs(cents(praca.result.breakdown.irrf - plain.result.breakdown.irrf) - 316780 * 0.275) <= 1);
    assert.ok(praca.rows.some(row => /Reserva designada/.test(row.label) && row.value === 3167.80));
    assert.ok(has(praca.pending, /entrou no IRRF/));

    const informed = { benefitMode: 'informado' as const, benefitAmount: 12000 };
    assert.equal((await designated({ days: 10, cargo: 'oficial' }, informed)).memory.activeCredits?.designation?.amount, 5068.40);
    const unknown = await designated({ days: 10 }, informed);
    assert.equal(unknown.memory.activeCredits?.designation?.amount, 0);
    assert.ok(has(unknown.pending, /oficial ou praça/));
    assert.ok(has((await designated({})).pending, /informe os dias/));
    await assert.rejects(designated({ days: 26 }), /0 a 25 dias/);
    await assert.rejects(designated({ days: 1.5 }), /0 a 25 dias/);
});

test('reserva designada: férias sobre 20 diárias, com imposto à parte, e fora do 13º', async () => {
    const base = await designated({ days: 20 });
    const vacation = await designated({ days: 20, vacationThird: true });
    assert.equal(vacation.memory.vacation?.gross, 2111.87);
    assert.equal(vacation.result.totalGross, Math.round((base.result.totalGross + 2111.87) * 100) / 100);
    assert.equal(vacation.result.breakdown.irrf, base.result.breakdown.irrf);
    assert.equal(cents(vacation.net - base.net), 211187 - cents(vacation.result.incomeTaxMemory?.vacation?.impostoRetido ?? 0));
    const thirteenth: Partial<MilitaryInputs> = { thirteenth: { part: 'acerto' } };
    assert.deepEqual((await designated({ days: 20 }, thirteenth)).memory.thirteenth?.lines, (await run({ ...reserve, ...thirteenth })).memory.thirteenth?.lines);
});

test('reserva designada: só na reserva, e a isenção de proventos não alcança a diária', async () => {
    for (const status of [active, { ...reserve, functionalStatus: 'reforma' as const }, quota()]) {
        const other = await run({ ...status, reserveDesignation: { days: 10, vacationThird: true } });
        assert.equal(other.memory.activeCredits?.designation, undefined);
        assert.equal(other.memory.vacation, undefined);
        assert.equal(militaryEvents(rules, other.calculated).some(event => event.id === 'reserva_designada'), false);
    }
    const params = mapMilitaryStateToParams(stateOf({ ...reserve, functionalStatus: 'reforma' }), 'pmesp', config);
    await assert.rejects(engine.calculateTotal({ ...params, militaryReserveDesignation: { days: 1 } }), /só para quem está na reserva/);
    const ill = await designated({ days: 20 }, { taxExemptIllness: true });
    assert.equal(ill.memory.inactive?.taxExemption?.amount, 10639.38);
    assert.equal((await run({ ...reserve, taxExemptIllness: true })).result.breakdown.irrf, 0);
    assert.ok(ill.result.breakdown.irrf > 0);
    assert.equal(rules.reserve_designation?.versions[0].coefficients.length, 2);
    assert.equal(effective.abate_teto_rules.versions[0].rubrics.reservaDesignada.kind, 'pending');
});

test('limite sem previdência: uma vez só na soma', async () => {
    const accumulated = (limitPlacement: 'aqui' | 'outro', otherBenefit = 5000, amount = 10000) => run({ ...quota(amount), accumulation: { otherBenefit, limitPlacement } });
    const here = await accumulated('aqui');
    assert.equal(here.memory.pension.amount, 167.69);
    assert.deepEqual([here.memory.inactive?.accumulation?.limitHere, here.memory.inactive?.accumulation?.otherContributionBase], [8475.55, 5000]);
    const other = await accumulated('outro');
    assert.deepEqual([other.memory.pension.base, other.memory.pension.amount], [6524.45, 717.69]);
    assert.deepEqual([other.memory.inactive?.accumulation?.limitHere, other.memory.inactive?.accumulation?.otherContributionBase], [3475.55, 0]);
    const above = await accumulated('outro', 9000);
    assert.deepEqual([above.memory.pension.amount, above.memory.inactive?.accumulation?.otherContributionBase], [1100, 524.45]);
    // Soma abaixo do limite: ninguém contribui.
    const small = await accumulated('aqui', 2000, 3000);
    assert.deepEqual([small.memory.pension.amount, small.memory.inactive?.accumulation?.otherContributionBase], [0, 0]);
    assert.ok(has(here.pending, /uma vez só/));
    const empty = await run({ ...quota(), accumulation: {} });
    assert.equal(empty.net, (await run(quota())).net);
    assert.ok(has(empty.pending, /informe o valor bruto do outro benefício/));
    await assert.rejects(run({ ...quota(), accumulation: { otherBenefit: -1 } }), /valor válido para o outro benefício/);
    // Vale também na reserva pela tabela, sem redutor.
    assert.equal((await run({ ...reserve, accumulation: { otherBenefit: 9000, limitPlacement: 'outro' } })).memory.pension.base, 10639.38);
    const params = mapMilitaryStateToParams(stateOf({ ...reserve, accumulation: { otherBenefit: 9000, reduce: true } }), 'pmesp', config);
    await assert.rejects(engine.calculateTotal(params), /só é calculado sobre a pensão/);
});

test('redutor da EC 103: faixas do salário mínimo sobre o benefício menor', async () => {
    // 1.621,00 + 972,60 + 648,40 + 324,20 + 10% de 3.516,00.
    const all = await run({ ...quota(10000), accumulation: { otherBenefit: 12000, reduce: true } });
    assert.deepEqual([all.result.totalGross, all.memory.inactive?.accumulation?.reduction?.after], [3917.80, 3917.80]);
    assert.equal((await run({ ...quota(5000), accumulation: { otherBenefit: 12000, reduce: true } })).result.totalGross, 3269.40);
    assert.equal((await run({ ...quota(1621), accumulation: { otherBenefit: 12000, reduce: true } })).result.totalGross, 1621);
    // A quota maior, ou igual, fica inteira; o redutor vai para o outro benefício.
    for (const otherBenefit of [5000, 10000]) {
        const kept = await run({ ...quota(10000), accumulation: { otherBenefit, reduce: true } });
        assert.equal(kept.result.totalGross, 10000);
        assert.equal(kept.memory.inactive?.accumulation?.reduction?.target, 'outro');
    }
    // O limite que sobra usa o outro benefício já reduzido: 8.475,55 − 3.269,40.
    const rest = await run({ ...quota(10000), accumulation: { otherBenefit: 5000, reduce: true, limitPlacement: 'outro' } });
    assert.equal(rest.memory.inactive?.accumulation?.limitHere, 5206.15);
    const settled = await run({ ...quota(10000), accumulation: { otherBenefit: 12000, reduce: true }, thirteenth: { part: 'acerto' } });
    assert.equal(settled.memory.thirteenth?.lines[0].credit, (await run({ ...quota(3917.80), thirteenth: { part: 'acerto' } })).memory.thirteenth?.lines[0].credit);
    assert.ok(all.items.some(item => /10% acima de 4 salários mínimos/.test(item.text) && item.sources.some(entry => /emendaconstitucional-103/.test(entry.url))));
    assert.equal((await run({ ...quota(10000), accumulation: { otherBenefit: 12000 } })).result.totalGross, 10000);
});

test('redutor em 2027: faixas pelo salário mínimo de R$ 1.743,00', async () => {
    // Teto do INSS de 2027 fictício (repete o de 2026): só para o cálculo rodar; não interfere no redutor.
    const limits = effective.rgps_tables.versions;
    const source = mapEffectiveConfigToCourtConfig({ ...effective, rgps_tables: { versions: [...limits, { ...limits[1], valid_from: '2027-01-01', valid_to: '2027-12-31' }] } });
    const reduced = (anoRef: number, from = source) => run({ ...quota(10000), accumulation: { otherBenefit: 12000, reduce: true } }, { anoRef, mesRef: 'JANEIRO' }, from);
    // 1.743,00 + 1.045,80 + 697,20 + 348,60 + 10% de 3.028,00.
    assert.equal((await reduced(2027)).memory.inactive?.accumulation?.reduction?.after, 4137.40);
    assert.equal((await reduced(2026)).memory.inactive?.accumulation?.reduction?.after, 3917.80);
    // Sem o teto do INSS de 2027, vale o último publicado.
    const estimated = await reduced(2027, config);
    assert.equal(estimated.memory.inactive?.exemptLimit, (await reduced(2026, config)).memory.inactive?.exemptLimit);
});

test('redutor recusa o ano sem salário mínimo cadastrado', async () => {
    const later = mapEffectiveConfigToCourtConfig({ ...effective, minimum_wage: undefined });
    await assert.rejects(run({ ...quota(), accumulation: { otherBenefit: 12000, reduce: true } }, {}, later), /salário mínimo de 2026 ainda não está cadastrado/);
    assert.equal((await run({ ...quota(), accumulation: { otherBenefit: 12000 } }, {}, later)).result.totalGross, 10000);
});

test('benefícios à parte: valores e nada no líquido', async () => {
    const plain = await run(reserve);
    const all = await run({ ...reserve, standaloneBenefits: { funeral: 'servico', indemnity: { event: 'invalidez_parcial', percent: 25, insurancePaid: 10000 }, familyChildren: 2 } });
    assert.equal(all.net, plain.net);
    assert.deepEqual(all.rows, plain.rows);
    const amounts = Object.fromEntries((all.memory.standaloneBenefits?.items ?? []).map(item => [item.code, item.amount]));
    assert.deepEqual(amounts, { funeral: 21278.76, indemnity: 40000, family_allowance: 0 });
    assert.equal(all.items.filter(item => /fora do líquido/.test(item.label)).length, 3);
    const amountOf = async (input: MilitaryInputs['standaloneBenefits'], base: Partial<MilitaryInputs> = reserve) =>
        (await run({ ...base, standaloneBenefits: input })).memory.standaloneBenefits?.items[0].amount;
    assert.equal(await amountOf({ funeral: 'comum' }), 10639.38);
    assert.equal(await amountOf({ indemnity: { event: 'morte' } }), 200000);
    assert.equal(await amountOf({ indemnity: { event: 'invalidez_total', insurancePaid: 250000 } }), 0);
    assert.equal(await amountOf({ indemnity: { event: 'invalidez_parcial' } }), undefined);
    assert.equal(await amountOf({ familyChildren: 2 }, { ...reserve, benefitMode: 'informado', benefitAmount: 1980.38 }), 135.08);
    assert.equal(await amountOf({ familyChildren: 2 }, { ...reserve, benefitMode: 'informado', benefitAmount: 1980.39 }), 0);
    assert.ok((await amountOf({ funeral: 'comum' }, active))! > 0);
    await assert.rejects(amountOf({ indemnity: { event: 'invalidez_parcial', percent: 101 } }), /0 a 100/);
    await assert.rejects(amountOf({ familyChildren: 1.5 }), /número inteiro/);
    assert.equal((await run({ ...quota(), standaloneBenefits: { funeral: 'comum' } })).memory.standaloneBenefits, undefined);
    const noValue = structuredClone(effective);
    noValue.military_payroll_rules.standalone_benefits.family_allowance.versions = [];
    const missing = await run({ ...reserve, standaloneBenefits: { familyChildren: 1 } }, {}, mapEffectiveConfigToCourtConfig(noValue));
    assert.equal(missing.memory.standaloneBenefits?.items[0].amount, undefined);
    assert.match(missing.memory.standaloneBenefits!.items[0].text, /não cadastrado para 2026/);
});

test('sem as escolhas novas, nada muda; sem as regras, nada aparece', async () => {
    const old = structuredClone(effective);
    for (const key of ['benefit_accumulation', 'reserve_designation', 'standalone_benefits']) delete old.military_payroll_rules[key];
    const before = mapEffectiveConfigToCourtConfig(old);
    for (const military of [active, reserve, quota(), { ...reserve, thirteenth: { part: 'acerto' as const } }]) {
        const [a, b] = [await run(military), await run(military, {}, before)];
        assert.deepEqual([a.net, a.rows, a.items], [b.net, b.rows, b.items]);
    }
    const ids = (source: typeof config, military: Partial<MilitaryInputs>) => buildMilitarySearchIndex(source, stateOf(military, {}, source)).map(entry => entry.id).join(' ');
    assert.match(ids(config, reserve), /acumulacao-beneficios.*beneficios-avulsos.*reserva_designada/);
    assert.doesNotMatch(ids(before, reserve), /acumulacao|avulsos|designada/);
    assert.doesNotMatch(ids(config, active), /acumulacao|designada/);
    assert.doesNotMatch(ids(config, quota()), /avulsos|designada/);
});
