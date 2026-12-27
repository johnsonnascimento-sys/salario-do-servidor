import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { validateStateCivilConfig } from '../src/services/admin/stateCivilConfigValidation';
import type { StateCivilPayrollInput, StateCivilPayrollMemory, StateCivilWarrantInput } from '../src/types/stateCivilPayroll';
import { buildStateCivilPayslipRows, stateCivilAuditRows } from '../src/utils/stateCivilPayslip';
import { stateCivilCourtConfig, stateCivilEffectiveConfig } from './fixtures/stateCivilConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const published = stateCivilCourtConfig(read);
const engine = new AgencyCalculationEngine();
const oficial: StateCivilPayrollInput = {
    situation: 'efetivo', positionId: 'oficial_de_justica', workplace: 'geral', step: 'A',
    pension: { limitedToRgpsCeiling: true }, health: { contributes: true, age: 30 },
};

async function payroll(warrants: StateCivilWarrantInput | undefined, input: Partial<StateCivilPayrollInput> = {}, config = published, competencia = '2026-12') {
    const result = await engine.calculateTotal({ agencyConfig: config, competencia, stateCivil: { ...oficial, ...input, ...(warrants && { warrants }) } } as any);
    return { result, memory: result.breakdown.stateCivilPayrollMemory as StateCivilPayrollMemory };
}
const month = '2026-10';
const deposit = (date: string, withDisplacement?: number, withoutDisplacement?: number) => ({ id: 1, date, withDisplacement, withoutDisplacement });
const amounts = async (warrants: StateCivilWarrantInput, config = published) =>
    (await payroll(warrants, {}, config)).memory.warrants!.lines.map(line => line.amount);

test('mandado pago de 2026: 109,50 com deslocamento e 36,50 sem', async () => {
    assert.deepEqual(await amounts({ month, deposits: [deposit('2026-09-15', 1, 1)] }), [109.5, 36.5]);
    // Cada linha fecha em centavos uma vez: 10 × 109,497.
    assert.deepEqual(await amounts({ month, deposits: [deposit('2026-09-15', 10)] }), [1094.97]);
});

test('a data do depósito define a UFESP, mesmo na virada do ano', async () => {
    assert.deepEqual(await amounts({ month, deposits: [deposit('2025-12-31', 1)] }), [105.51]);
    assert.deepEqual(await amounts({ month, deposits: [deposit('2026-01-01', 1)] }), [109.5]);
    const next = stateCivilCourtConfig(read, config => {
        config.state_civil_payroll_rules.warrant_reimbursement.notices.push({ month: '2026-12', quota_value: 1, advance_amount: 0, source: 'https://example.org' });
    });
    assert.deepEqual(await amounts({ month: '2026-12', deposits: [deposit('2027-01-02', 1, 1)] }, next), [114.2, 38.07]);
    await assert.rejects(payroll({ month, deposits: [deposit('2024-01-10', 1)] }), /UFESP/);
});

test('cotas e antecipação vêm do comunicado do mês', async () => {
    const { memory } = await payroll({ month, freeQuotas: 100, includesAdvance: true });
    assert.deepEqual(memory.warrants!.lines.map(line => line.amount), [9783, 2604.81]);
    assert.equal(memory.warrants!.total, 12387.81);
    assert.deepEqual(await amounts({ month: '2026-08', freeQuotas: 2 }), [191.82]);
    // Comunicados CG nº 243, 407, 774 e 960/2026: uma cota e a antecipação de cada mês.
    for (const [paid, quota, advance] of [['2026-02', 94.59, 2162.94], ['2026-04', 95.25, 2311.31], ['2026-08', 95.91, 2642.17], ['2026-10', 97.83, 2604.81]] as const) {
        assert.deepEqual(await amounts({ month: paid, freeQuotas: 1, includesAdvance: true }), [quota, advance], paid);
    }
});

test('sem comunicado do mês, só o valor informado', async () => {
    for (const warrants of [{ month: '2026-11', freeQuotas: 1 }, { month: '2026-11', includesAdvance: true },
        { month: '2026-11', deposits: [deposit('2026-11-03', 1)] }]) {
        await assert.rejects(payroll(warrants), /não há comunicado de 11\/2026/);
    }
    assert.deepEqual(await amounts({ month: '2026-11', informedAmount: 500 }), [500]);
    assert.deepEqual(await amounts({ informedAmount: 500.55 }), [500.55]);
    // Cadastro anterior ao quadro: sem comunicados.
    const old = stateCivilCourtConfig(read, config => { delete config.state_civil_payroll_rules.warrant_reimbursement.notices; });
    await assert.rejects(payroll({ month, freeQuotas: 1 }, {}, old), /não há comunicado/);
});

test('diligência não muda líquido, bruto, bases, descontos nem linhas do holerite', async () => {
    const without = await payroll(undefined);
    const withWarrants = await payroll({ month, freeQuotas: 100, includesAdvance: true, deposits: [deposit('2026-09-15', 5, 2)] });
    for (const field of ['netSalary', 'totalGross', 'totalDeductions'] as const) assert.equal(withWarrants.result[field], without.result[field], field);
    assert.deepEqual(withWarrants.memory.bases, without.memory.bases);
    assert.deepEqual(withWarrants.memory.discounts, without.memory.discounts);
    assert.deepEqual(withWarrants.result.incomeTaxMemory, without.result.incomeTaxMemory);
    assert.deepEqual(buildStateCivilPayslipRows(withWarrants.memory), buildStateCivilPayslipRows(without.memory));
    const notice = withWarrants.memory.pendencies.find(item => item.id === 'T-19')!;
    assert.equal(notice.affectsNet, false);
    assert.ok(stateCivilAuditRows(withWarrants.memory).some(([, text]) => /Fora do líquido da folha/.test(text)));
});

test('cargo, datas e quantidades inválidas são recusados', async () => {
    const refused: [StateCivilWarrantInput, RegExp, Partial<StateCivilPayrollInput>?][] = [
        [{ informedAmount: 10 }, /só para o Oficial/, { positionId: 'escrevente_tecnico_judiciario' }],
        [{}, /informe o valor recebido ou o mês/],
        [{ month }, /informe o valor recebido ou as quantidades/],
        [{ month, freeQuotas: -1 }, /número inteiro/],
        [{ month, freeQuotas: 1.5 }, /número inteiro/],
        [{ informedAmount: -1 }, /valor inválido/],
        [{ month: '2027-01', informedAmount: 1 }, /posterior ao da folha/],
        [{ month, deposits: [deposit('', 1)] }, /data do depósito/],
        [{ month, deposits: [deposit('2026-02-30', 1)] }, /data do depósito/],
        [{ month, deposits: [deposit('2026-09-15')] }, /quantos mandados/],
        // A divisão de 95% vale para os mandados cumpridos desde maio de 2026.
        [{ month: '2026-04', deposits: [deposit('2026-04-02', 1)] }, /não há regra cadastrada/],
    ];
    for (const [warrants, message, input] of refused) await assert.rejects(payroll(warrants, input), message, JSON.stringify(warrants));
});

test('o painel confere os comunicados', () => {
    const stored = stateCivilEffectiveConfig(read) as any;
    const rules = stored.state_civil_payroll_rules;
    validateStateCivilConfig('state_civil_payroll_rules', rules);
    rules.warrant_reimbursement.notices.push({ ...rules.warrant_reimbursement.notices[0] });
    assert.throws(() => validateStateCivilConfig('state_civil_payroll_rules', rules), /mês repetido/);
});
