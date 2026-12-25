import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { militaryEvents } from '../src/components/Calculator/militarySections';
import { mapMilitaryStateToParams, withMilitaryDefaults } from '../src/services/agency/adapters/militaryStateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import type { MilitaryInputs } from '../src/types/militaryPayroll';
import { buildMilitaryMemoryItems, buildMilitaryPayslipRows } from '../src/utils/militaryPayslip';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

/* Fase 3, grupo 1: substituição, ajuda de custo e licença-prêmio em dinheiro. Valores de 12/2026 calculados à mão. */
const effective: any = militaryEffectiveConfig(path => readFileSync(path, 'utf8'));
const config = mapEffectiveConfigToCourtConfig(effective);
const engine = new AgencyCalculationEngine();
const LIEUTENANT = { cargo: 'oficial', padrao: '1º Tenente' };
const SOLDIER = { cargo: 'praca', padrao: 'Soldado' };

async function run(military: Partial<MilitaryInputs>, rank: Record<string, any> = LIEUTENANT, source = config) {
    const base = withMilitaryDefaults({ ...INITIAL_STATE, anoRef: 2026, mesRef: 'DEZEMBRO', dependentes: 0, ...rank }, source);
    const state = { ...base, military: { ...base.military!, ...military } };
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
const substitute = (patch = {}) => ({ substitutions: [{ id: 's1', replacedPadrao: 'Capitão', days: 10, ...patch }] });
const relocate = (patch = {}) => ({ relocations: [{ id: 'a1', reason: 'transferencia', distanceKm: 151, ...patch }] });

test('substituição: diferença de padrão e RETP por dia, com IRRF e CBPM e sem previdência', async () => {
    const without = await run({});
    const { result, credits, bases, memory, rows, pending, items } = await run(substitute());
    // (7.911,55 − 7.332,73) × 2 = 1.157,64; ÷ 30 × 10 = 385,88.
    assert.equal(credits!.substitution!.amount, 385.88);
    assert.equal(cents(result.totalGross - without.result.totalGross), 38588);
    assert.equal(cents(bases.irrf - without.bases.irrf), 38588);
    assert.equal(cents(bases.cbpm - without.bases.cbpm), 38588);
    assert.equal(bases.spprev, without.bases.spprev);
    assert.equal(cents(memory.medicalAssistance.amount - without.memory.medicalAssistance.amount), 772);
    assert.equal(result.totalBenefits, without.result.totalBenefits);
    assert.equal(rows.find(row => /Substituição de Capitão \(10 dias\)/.test(row.label))?.value, 385.88);
    assert.ok(has(pending, /sem dizer o divisor/) && has(pending, /sem previdência/));
    assert.ok(items.some(item => item.label === 'Substituição' && item.sources.length === 2));
    const contributes = await run(substitute({ pensionIncluded: true }));
    assert.equal(cents(contributes.bases.spprev - without.bases.spprev), 38588);
    const noMedical = await run({ ...substitute(), medicalAssistance: false });
    assert.equal(noMedical.bases.cbpm, 0);
});

test('substituição: tempo de serviço, pro labore e valor já incorporado', async () => {
    // 4 quinquênios: 1.157,64 + 231,52 + 231,52 = 1.620,68; × 10/30 = 540,23. A insalubridade se anula.
    const senior = await run({ ...substitute(), servicePeriods: 4, serviceOnHazard: true });
    assert.equal(senior.credits!.substitution!.amount, 540.23);
    // Capitão por Major com 8,3% de pro labore: 918,66 + 694,78 = 1.613,44; × 5/30 = 268,91.
    const major = substitute({ replacedPadrao: 'Major', days: 5, replacedFunction: 'batalhao_centro' });
    const captain = { cargo: 'oficial', padrao: 'Capitão' };
    assert.equal((await run(major, captain)).credits!.substitution!.amount, 268.91);
    // Com pro labore próprio de 8,3% (656,66), a diferença cai para 956,78; × 5/30 = 159,46.
    const own = await run({ ...major, functionCode: 'batalhao_centro' }, captain);
    assert.equal(own.credits!.substitution!.amount, 159.46);
    assert.ok(has(own.pending, /desconta o pro labore da sua função/));
    // Já incorporado de 157,64: (1.157,64 − 157,64) × 10/30. Acima da diferença, zera.
    assert.equal((await run(substitute({ incorporatedAmount: 157.64 }))).credits!.substitution!.amount, 333.33);
    assert.equal((await run(substitute({ incorporatedAmount: 5000 }))).credits!.substitution!.amount, 0);
});

test('substituição: recusa quem não tem direito e entradas inválidas', async () => {
    const amount = async (patch: object, rank = LIEUTENANT) => (await run(substitute(patch), rank)).credits!.substitution!;
    for (const [patch, rank, reason] of [
        [{ replacedPadrao: '2º Tenente' }, LIEUTENANT, /Capitão ou superior/],
        [{ attached: true }, LIEUTENANT, /adido/],
        [{}, { cargo: 'oficial', padrao: 'Major' }, /não é superior/],
    ] as const) {
        const credit = await amount(patch, rank);
        assert.equal(credit.amount, 0);
        assert.match(credit.items[0].notes[0], reason);
    }
    assert.ok(has((await amount({ replacedPadrao: '', days: 0 })).pending, /escolha o posto/));
    await assert.rejects(run(substitute({ days: 31 })), /até 30 dias/);
    await assert.rejects(run(substitute({ days: 1.5 })), /número inteiro/);
    await assert.rejects(run(substitute({ incorporatedAmount: -1 })), /inválido/);
    await assert.rejects(run({ substitutions: ['a', 'b'].map(id => ({ id, replacedPadrao: 'Capitão', days: 16 })) }), /até 30 dias/);
});

test('substituição: alimenta o 13º e fica fora do terço, com aviso', async () => {
    const { memory, pending } = await run({ ...substitute(), thirteenth: { part: 'acerto' }, vacation: { days: 30 } });
    const plain = await run({ thirteenth: { part: 'acerto' }, vacation: { days: 30 } });
    const variable = memory.thirteenth!.variables.find(item => item.code === 'substituicao')!;
    assert.deepEqual([variable.applied, variable.referenceAmount, variable.quantity], [385.88, 385.88, 1]);
    assert.equal(cents(memory.thirteenth!.gross - plain.memory.thirteenth!.gross), 38588);
    assert.equal(memory.thirteenth!.pension!.base, plain.memory.thirteenth!.pension!.base);
    assert.equal(memory.vacation!.gross, plain.memory.vacation!.gross);
    assert.ok(has(pending, /considera só este mês/) && has(pending, /a substituição ficou fora/));
    // Valor informado no 13º prevalece sobre o da folha.
    const informed = await run({ ...substitute(), thirteenth: { part: 'acerto', variables: [{ code: 'substituicao', annualQuantity: 1, referenceAmount: 500 }] } });
    assert.equal(informed.memory.thirteenth!.variables.find(item => item.code === 'substituicao')!.referenceAmount, 500);
});

test('ajuda de custo: faixas de distância, sem incidência na remoção', async () => {
    const amount = async (distanceKm: number) => (await run(relocate({ distanceKm }), SOLDIER)).credits!.relocation!.amount;
    // 2.486,11 × 100%, 75% e 50%.
    assert.deepEqual([await amount(151), await amount(150), await amount(50), await amount(49.9), await amount(0)],
        [2486.11, 1864.58, 1864.58, 1243.06, 1243.06]);
    const without = await run({}, SOLDIER);
    const { result, bases, pending, rows } = await run(relocate(), SOLDIER);
    assert.deepEqual(bases, without.bases);
    assert.equal(cents(result.netSalary - without.result.netSalary), 248611);
    assert.equal(cents((result.totalBenefits ?? 0) - (without.result.totalBenefits ?? 0)), 248611);
    assert.ok(has(pending, /isenta de IRRF na remoção/));
    assert.ok(rows.some(row => row.value === 2486.11 && /transferência de OPM/.test(row.label)));
});

test('ajuda de custo: estância, duração mínima, conveniência própria e limite do oficial', async () => {
    const credit = async (patch: object, rank: Record<string, any> = SOLDIER) => (await run(relocate(patch), rank)).credits!.relocation!;
    const without = await run({}, SOLDIER);
    const resort = await run(relocate({ reason: 'estancia', distanceKm: undefined, days: 31 }), SOLDIER);
    assert.equal(resort.credits!.relocation!.amount, 621.53);
    assert.equal(cents(resort.bases.irrf - without.bases.irrf), 62153);
    assert.equal(resort.bases.spprev, without.bases.spprev);
    assert.equal((await credit({ reason: 'estancia', days: 30 })).amount, 0);
    assert.equal((await credit({ reason: 'estancia', days: 31 }, LIEUTENANT)).amount, 0);
    assert.equal((await credit({ ownConvenience: true })).amount, 0);
    // Curso: mais de 30 dias. Substituição em outra OPM: 30 ou mais.
    assert.equal((await credit({ reason: 'curso', days: 30 })).amount, 0);
    assert.equal((await credit({ reason: 'curso', days: 31 })).amount, 2486.11);
    assert.equal((await credit({ reason: 'substituicao', days: 30 })).amount, 2486.11);
    assert.ok(has((await credit({ reason: 'curso' })).pending, /duração em dias/));
    assert.ok(has((await credit({ distanceKm: undefined })).pending, /informe a distância/));
    assert.equal((await credit({ alreadyReceivedThisYear: true }, LIEUTENANT)).amount, 0);
    assert.equal((await credit({ alreadyReceivedThisYear: true })).amount, 2486.11);
    const twice = { relocations: ['a', 'b'].map(id => ({ id, reason: 'transferencia', distanceKm: 200 })) };
    assert.equal((await run(twice)).credits!.relocation!.amount, 7332.73);
    assert.equal((await run(twice, SOLDIER)).credits!.relocation!.amount, 4972.22);
    await assert.rejects(run(relocate({ distanceKm: Number.NaN }), SOLDIER), /distância inválida/);
});

test('licença-prêmio em dinheiro: remuneração do mês, sem incidências, uma por ano', async () => {
    const without = await run({}, SOLDIER);
    const { result, credits, bases, pending } = await run({ leaveCash: {} }, SOLDIER);
    // 2.486,11 × 2 + 785,67.
    assert.equal(credits!.leaveCash!.amount, 5757.89);
    assert.deepEqual(bases, without.bases);
    assert.equal(cents(result.netSalary - without.result.netSalary), 575789);
    assert.ok(has(pending, /Súmula 136/) && has(pending, /sem listar as parcelas/) && !has(pending, /mês do aniversário/));
    assert.ok(has((await run({ leaveCash: { birthdayMonth: false } }, SOLDIER)).pending, /mês do aniversário/));
    assert.equal((await run({ leaveCash: { informedAmount: 5000 } }, SOLDIER)).credits!.leaveCash!.amount, 5000);
    assert.equal((await run({ leaveCash: { alreadyReceivedThisYear: true } }, SOLDIER)).credits!.leaveCash!.amount, 0);
    // Substituição do mês não aumenta a licença.
    assert.equal((await run({ ...substitute(), leaveCash: {} })).credits!.leaveCash!.amount, (await run({ leaveCash: {} })).credits!.leaveCash!.amount);
    await assert.rejects(run({ leaveCash: { informedAmount: -1 } }, SOLDIER), /valor inválido/);
});

test('teto: só a substituição entra na soma; indenizações ficam fora', async () => {
    const without = await run({});
    const { memory } = await run({ ...substitute(), ...relocate(), leaveCash: {} });
    const ceiling = memory.ceilingPreview!;
    assert.equal(cents(ceiling.base - without.memory.ceilingPreview!.base), 38588);
    const kind = (code: string) => ceiling.components!.find(item => item.code === code)?.kind;
    assert.deepEqual(['substituicao', 'ajudaCusto', 'licencaPremioPecunia'].map(kind), ['monthly', 'excluded', 'excluded']);
});

test('pensão por percentual: substituição entra na base; indenizações só por escolha', async () => {
    const { memory } = await run({ ...substitute(), ...relocate(), leaveCash: {}, alimony: { amount: 0, mode: 'percentual', percent: 30, hasLegalTitle: true } });
    const included = (key: string) => memory.alimony!.composition!.credits.find(item => item.key === key)?.included;
    assert.deepEqual(['substituicao', 'ajuda_custo', 'licenca_premio'].map(included), [true, false, false]);
});

test('líquido e linhas do holerite fecham com todas as verbas juntas', async () => {
    const { result, rows } = await run({ ...substitute(), ...relocate(), leaveCash: {}, servicePeriods: 4, thirteenth: { part: 'acerto' } });
    const total = (type: 'C' | 'D') => rows.filter(row => row.type === type).reduce((sum, row) => sum + cents(row.value), 0);
    assert.deepEqual([total('C'), total('D')], [cents(result.totalGross), cents(result.totalDeductions)]);
    assert.equal(cents(result.netSalary), total('C') - total('D'));
});

test('sem regra cadastrada: não aparece no catálogo e o motor recusa', async () => {
    const { substitution, relocation_allowance, leave_cash, ...rest } = effective.military_payroll_rules;
    assert.ok(substitution && relocation_allowance && leave_cash);
    const old = mapEffectiveConfigToCourtConfig({ ...effective, military_payroll_rules: rest });
    const ids = (rules: any) => militaryEvents(rules, { padrao: 'Soldado' } as any).map(event => event.id);
    assert.ok(['substituicao', 'ajuda_custo', 'licenca_premio'].every(id => ids(config.militaryPayroll).includes(id as any)));
    assert.ok(!ids(old.militaryPayroll).some(id => ['substituicao', 'ajuda_custo', 'licenca_premio'].includes(id)));
    await assert.rejects(run(substitute(), LIEUTENANT, old), /não disponível/);
    assert.equal((await run({}, LIEUTENANT, old)).memory.activeCredits, undefined);
});
