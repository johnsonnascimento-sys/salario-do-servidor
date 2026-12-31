import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { buildMilitarySearchIndex, militaryEvents } from '../src/components/Calculator/militarySections';
import { mapMilitaryStateToParams, withMilitaryDefaults } from '../src/services/agency/adapters/militaryStateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import type { MilitaryInputs } from '../src/types/militaryPayroll';
import { buildPayslipHeaderFields } from '../src/utils/exportHeader';
import { buildMilitaryMemoryItems, buildMilitaryPayslipRows } from '../src/utils/militaryPayslip';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

/* Fase 4, grupo 1: reserva, reforma e pensão. */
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
const hazard: Partial<MilitaryInputs> = { hazardDegree: 'maximo', hazardPay: true };
const quota = (benefitAmount = 10000): Partial<MilitaryInputs> => ({ functionalStatus: 'pensao', benefitAmount });

// O plano previa 212,79 e 8.338,45: a CBPM passou a ser truncada pelo demonstrativo de 10/2026 (212,7876).
test('casos de aceite: reserva sem e com insalubridade e pensão', async () => {
    const plain = await run(reserve);
    assert.deepEqual([plain.result.totalGross, plain.memory.pension.amount, plain.memory.medicalAssistance.amount, plain.result.breakdown.irrf, plain.net],
        [10639.38, 238.02, 212.78, 1850.12, 8338.46]);
    const full = await run({ ...reserve, ...hazard, hazardMonths: 60, serviceSixthOnHazard: false });
    assert.deepEqual([full.result.totalGross, full.memory.pension.amount, full.memory.medicalAssistance.amount, full.result.breakdown.irrf, full.net],
        [11425.05, 324.45, 228.50, 2066.18, 8805.92]);
    const pension = await run(quota());
    assert.deepEqual([pension.result.totalGross, pension.memory.pension.amount, pension.memory.medicalAssistance.amount, pension.result.breakdown.irrf, pension.net],
        [10000, 167.69, 100, 1674.29, 8058.02]);
    assert.ok(has(plain.pending, /ainda não há holerite/i));
});

test('reforma usa as mesmas contas da reserva', async () => {
    assert.equal((await run({ ...reserve, functionalStatus: 'reforma' })).net, 8338.46);
});

test('previdência: nada até o teto do INSS', async () => {
    const below = await run(quota(8475.55));
    assert.equal(below.memory.pension.amount, 0);
    assert.equal(below.memory.pension.base, 0);
    assert.equal((await run(quota(8475.65))).memory.pension.amount, 0.01);
    assert.equal(below.rows.some(row => row.label === rules.pension.label), false);
});

test('insalubridade: 1/60 por mês, com aviso quando faltam os meses', async () => {
    const part = await run({ ...reserve, ...hazard, hazardMonths: 45 });
    assert.equal(cents(part.memory.hazardPay.amount), Math.round(78567 * 45 / 60));
    assert.equal((await run({ ...reserve, ...hazard, hazardMonths: 0 })).memory.hazardPay.amount, 0);
    const blank = await run({ ...reserve, ...hazard });
    assert.equal(blank.memory.hazardPay.amount, 785.67);
    assert.ok(has(blank.pending, /informe quantos dos 60 meses/));
    assert.ok(part.items.some(item => /45\/60 do adicional/.test(item.text) && /432/.test(item.sources[0].url)));
    await assert.rejects(run({ ...reserve, ...hazard, hazardMonths: 61 }), /0 a 60 meses/);
});

test('65 anos: parcela isenta só dos proventos', async () => {
    const plain = await run(reserve);
    const senior = await run({ ...reserve, taxExemptSenior: true });
    assert.equal(cents(plain.memory.bases!.irrf - senior.memory.bases!.irrf), 190398);
    assert.equal(cents(plain.result.breakdown.irrf - senior.result.breakdown.irrf), Math.round(190398 * 0.275));
    assert.equal(senior.memory.pension.amount, plain.memory.pension.amount);
    const small = await run({ ...quota(1500), taxExemptSenior: true, manualRubrics: [{ id: 'a', tipo: 'C', descricao: 'Acerto', valor: 700, incideIR: true } as any] });
    assert.equal(small.memory.inactive!.taxExemption!.amount, 1500);
    assert.equal(small.memory.bases!.irrf, 700);
});

test('doença grave: isenta tudo, menos crédito avulso; reserva sai com aviso', async () => {
    const pension = await run({ ...quota(), taxExemptIllness: true });
    assert.equal(pension.result.breakdown.irrf, 0);
    assert.equal(pension.net, 9732.31);
    assert.ok(!has(pension.pending, /fala em reforma/));
    assert.ok(has((await run({ ...reserve, taxExemptIllness: true })).pending, /fala em reforma/));
    const credit = await run({ ...quota(), taxExemptIllness: true, manualRubrics: [{ id: 'a', tipo: 'C', descricao: 'Acerto', valor: 9000, incideIR: true } as any] });
    assert.equal(credit.memory.bases!.irrf, 9000);
    assert.ok(credit.result.breakdown.irrf > 0);
});

test('representação incorporada acompanha os proventos e a isenção', async () => {
    const gri: any = { id: 'g', organ: 'executivo', kind: 'decimos_incorporados', act: 'x', periodStart: '2019-01-01', mode: 'informed', informedAmount: 500, tenths: 5, incorporationDate: '2019-01-01', spprevIncluded: true };
    const current: any = { ...gri, id: 'f', kind: 'funcao_atual' };
    const kept = await run({ ...reserve, taxExemptIllness: true, representations: [gri, current] });
    assert.equal(kept.memory.entrega3!.representation!.totalAmount, 500);
    assert.equal(kept.memory.bases!.irrf, 0);
    assert.equal((await run({ ...quota(), representations: [gri] })).net, 8058.02);
    assert.ok(militaryEvents(rules, stateOf({ ...reserve, representations: [gri] })).some(event => event.id === 'representacao' && event.added));
    assert.ok(militaryEvents(rules, stateOf({ ...reserve, representations: [current] })).some(event => event.id === 'representacao' && !event.added));
});

test('13º: insalubridade permanente, previdência sobre o excedente e isenção própria', async () => {
    const thirteenth = { part: 'acerto' as const, advanceReceived: 0, advancePensionWithheld: 0 };
    const settled = await run({ ...reserve, ...hazard, hazardMonths: 60, serviceSixthOnHazard: false, thirteenth });
    const memory = settled.memory.thirteenth!;
    assert.equal(memory.gross, 11425.05);
    assert.equal(memory.variables.length, 0);
    assert.deepEqual([memory.pension!.base, memory.pension!.amount, memory.medical!.amount], [2949.50, 324.45, 228.50]);
    assert.ok(memory.notes.some(note => /mesma situação o ano inteiro/.test(note)));
    const quota13 = (await run({ ...quota(), taxExemptSenior: true, thirteenth })).memory.thirteenth!;
    assert.deepEqual([quota13.gross, quota13.pension!.amount, quota13.medical!.amount], [10000, 167.69, 100]);
    const plain13 = (await run({ ...quota(), thirteenth })).memory.thirteenth!;
    assert.equal(cents(plain13.incomeTax!.impostoRetido - quota13.incomeTax!.impostoRetido), Math.round(190398 * 0.275));
    assert.equal((await run({ ...quota(), taxExemptIllness: true, thirteenth })).memory.thirteenth!.incomeTax!.impostoRetido, 0);
    const advance = (await run({ ...reserve, ...hazard, hazardMonths: 60, serviceSixthOnHazard: false, thirteenth: { part: 'adiantamento' } })).memory.thirteenth!;
    assert.equal(advance.gross, 5712.53);
});

test('verbas da ativa: a tela não leva, e o motor recusa', async () => {
    const leftovers: Partial<MilitaryInputs> = {
        vacation: { days: 30 }, dutyShifts: 3, delegatedActivity: 500, mealShifts: 5, mealShift: '12h', foodAllowanceDays: 10,
        permanence: { basis: 'decisao', amount: 100 } as any, sessionFees: [{ id: 'j', group: 'D', sessions: 1 }],
        leaveCash: {}, relocations: [{ id: 'r', reason: '' }] as any, functionCode: 'x',
    };
    assert.equal((await run({ ...reserve, ...leftovers })).net, 8338.46);
    const params = mapMilitaryStateToParams(stateOf(reserve), 'pmesp', config);
    for (const [patch, pattern] of [
        [{ militaryVacation: { days: 30 } }, /férias/], [{ militaryDutyShifts: 1 }, /jornada extra/], [{ militaryPermanence: {} }, /abono de permanência/],
        [{ militaryRepresentations: [{ kind: 'funcao_atual' }] }, /representação/], [{ militaryFunction: 'x' }, /pro labore/], [{ militaryPayMode: 'ferias' }, /férias/],
    ] as [any, RegExp][]) {
        await assert.rejects(async () => engine.calculateTotal({ ...params, ...patch }), pattern);
    }
});

test('entradas e configuração que faltam bloqueiam a conta', async () => {
    await assert.rejects(run({ functionalStatus: 'pensao' }), /Informe o valor de pensão militar/);
    await assert.rejects(run({ ...reserve, benefitMode: 'informado', benefitAmount: -1 }), /Informe o valor/);
    await assert.rejects(run(reserve, {}, mapEffectiveConfigToCourtConfig({ ...effective, rgps_tables: undefined })), /teto do INSS de 2026/);
    await assert.rejects(run({ ...reserve, taxExemptSenior: true }, {}, mapEffectiveConfigToCourtConfig({ ...effective, retirement_tax_exemption: undefined })), /isenta por idade/);
});

test('valor informado: um só crédito, sem posto', async () => {
    const informed = await run({ ...reserve, benefitMode: 'informado', benefitAmount: 10639.38 });
    assert.equal(informed.net, 8338.46);
    assert.deepEqual(informed.rows.filter(row => row.type === 'C').map(row => row.label), ['Proventos da reserva']);
    const pension = await run(quota());
    assert.deepEqual(pension.rows.filter(row => row.type === 'C').map(row => row.label), ['Pensão militar']);
    const header = buildPayslipHeaderFields(pension.calculated as any, config);
    assert.ok(header.some(([key, value]) => key === 'Situação' && value === 'Pensionista'));
    assert.ok(!header.some(([key]) => key === 'Posto / Graduação'));
});

test('busca e lançamentos acompanham a situação', () => {
    const ids = (military: Partial<MilitaryInputs>) => militaryEvents(rules, stateOf(military)).map(event => event.id);
    assert.deepEqual(ids(reserve), ['decimo', 'representacao', 'reserva_designada', 'pensao']);
    assert.deepEqual(ids(quota()), ['decimo', 'pensao']);
    const labels = (military: Partial<MilitaryInputs>) => buildMilitarySearchIndex(config, stateOf(military)).map(entry => entry.label);
    assert.ok(labels(quota()).includes('Isenção de proventos e pensão'));
    assert.ok(!labels(quota()).includes('Posto ou graduação'));
    assert.ok(!labels({}).includes('Isenção de proventos e pensão'));
});

test('ativa: contracheque sem o campo, opção "ativa" e campos esquecidos não mudam nada', async () => {
    const thirteenth = { part: 'acerto' as const };
    const before = await run({ servicePeriods: 6, ...hazard, thirteenth });
    const after = await run({ servicePeriods: 6, ...hazard, thirteenth, functionalStatus: 'ativa', benefitAmount: 1, hazardMonths: 3, taxExemptSenior: true, taxExemptIllness: true });
    assert.deepEqual(after.memory, before.memory);
    assert.equal(after.net, before.net);
    assert.equal(before.memory.inactive, undefined);
    const { inactive, ...old } = effective.military_payroll_rules;
    assert.ok(inactive);
    assert.equal((await run({ servicePeriods: 6, ...hazard, thirteenth }, {}, mapEffectiveConfigToCourtConfig({ ...effective, military_payroll_rules: old }))).net, before.net);
});
