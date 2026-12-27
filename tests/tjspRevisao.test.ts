import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import type { StateCivilPayrollInput, StateCivilPayrollMemory } from '../src/types/stateCivilPayroll';
import { stateCivilParcelCalculation, stateCivilSubstitutionText } from '../src/utils/stateCivilPayslip';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';

/** Correções da revisão independente (src/docs/tjsp/revisao/DIVERGENCIAS.md). Cada teste cita a causa. */

const read = (path: string) => readFileSync(path, 'utf8');
const engine = new AgencyCalculationEngine();
const published = stateCivilCourtConfig(read);
const cents = (value: number) => Math.round(value * 100);

const escrevente: StateCivilPayrollInput = {
    situation: 'efetivo', positionId: 'escrevente_tecnico_judiciario', workplace: 'geral', step: 'G',
    pension: { limitedToRgpsCeiling: false }, health: { contributes: true, age: 40 },
};
const chefeDeSecao = { positionId: 'chefe_de_secao_judiciario', workplace: 'geral' as const, step: '1' };
const nomeado = { situation: 'efetivo_em_comissao' as const, commission: chefeDeSecao };
const mesInteiro = { id: 1, ...chefeDeSecao, period: { modo: 'dias' as const }, quantity: 31 };

async function payroll(input: Partial<StateCivilPayrollInput> = {}, competencia = '2026-12') {
    const result = await engine.calculateTotal({ agencyConfig: published, competencia, stateCivil: { ...escrevente, ...input } } as any);
    return { result, memory: result.breakdown.stateCivilPayrollMemory as StateCivilPayrollMemory };
}
const parcel = (memory: StateCivilPayrollMemory, id: string) => memory.parcels.find(item => item.id === id);
const pendency = (memory: StateCivilPayrollMemory, id: string) => memory.pendencies.find(item => item.id === id);

test('V-12: os décimos abatem da diferença da comissão (exemplo do tutorial da SGP)', async () => {
    const plain = (await payroll(nomeado)).memory;
    const { memory } = await payroll({ ...nomeado, incorporatedAmount: 301.84 });
    // 2.184,08 de padrão + 301,84 de décimos + 201,23 de diferença = 2.687,15, a referência VI-CC.
    assert.equal(parcel(memory, 'padrao')!.amount, 2184.08);
    assert.equal(cents(parcel(plain, 'diferenca_comissao')!.amount) - cents(parcel(memory, 'diferenca_comissao')!.amount), 30184);
    assert.equal(memory.gross, plain.gross);
    // Só a GJ e a parcela fixa da classe, que o tutorial não mostra, passam disso.
    const others = cents(parcel(plain, 'diferenca_comissao')!.amount) - (268715 - 218408);
    assert.equal(cents(parcel(memory, 'diferenca_comissao')!.amount) - others, 20123);
    assert.match(stateCivilParcelCalculation(parcel(memory, 'diferenca_comissao')!)!, /menos cargo efetivo .*menos décimos .*301,84/);
    assert.match(pendency(memory, 'decimos_na_diferenca')!.message, /Gratificação Judiciária/);
});

test('V-12: a parte dos décimos que é Gratificação Judiciária não abate do salário base', async () => {
    const plain = (await payroll(nomeado)).memory;
    const { memory } = await payroll({ ...nomeado, incorporatedAmount: 401.84, incorporatedJudicialAmount: 100 });
    assert.equal(cents(plain.gross) + 10000, cents(memory.gross));
    assert.equal(parcel(memory, 'decimos')!.amount, 401.84);
    await assert.rejects(payroll({ ...nomeado, incorporatedAmount: 50, incorporatedJudicialAmount: 60 }), /não pode passar/);
});

test('V-12: na substituição, os décimos abatem na proporção dos dias', async () => {
    const plain = (await payroll({ substitutions: [mesInteiro] })).memory;
    const { memory } = await payroll({ substitutions: [mesInteiro], incorporatedAmount: 301.84 });
    assert.equal(memory.gross, plain.gross);
    const half = { ...mesInteiro, quantity: 15 };
    const [before, after] = await Promise.all([payroll({ substitutions: [half] }), payroll({ substitutions: [half], incorporatedAmount: 301.84 })]);
    assert.equal(cents(parcel(before.memory, 'substituicao')!.amount) - cents(parcel(after.memory, 'substituicao')!.amount), 15092);
    assert.match(stateCivilSubstitutionText(parcel(after.memory, 'substituicao')!.segments![0]), /menos décimos .*301,84/);
});

test('V-17: salário base maior que o da comissão não reduz as outras parcelas da diferença', async () => {
    // Assistente Judiciário: referência IV-CC, 1.947,37 no nível 1. O Escrevente no grau G tem 2.184,08.
    const assistente = { positionId: 'assistente_judiciario', workplace: 'geral' as const, step: '1' };
    const own = (await payroll()).memory;
    const { memory } = await payroll({ situation: 'efetivo_em_comissao', commission: assistente });
    // Total da classe 12.092,10: o excesso de 236,71 do salário base não é descontado.
    assert.equal(memory.gross, 12328.81);
    assert.equal(cents(parcel(memory, 'diferenca_comissao')!.amount), 1209210 - cents(own.gross) + 23671);
    assert.match(stateCivilParcelCalculation(parcel(memory, 'diferenca_comissao')!)!, /236,71/);
    const substituted = (await payroll({ substitutions: [{ ...mesInteiro, ...assistente }] })).memory;
    assert.equal(substituted.gross, 12328.81);
    // Décimos maiores que a diferença do salário base também param em zero.
    const large = (await payroll({ ...nomeado, incorporatedAmount: 800 })).memory;
    assert.equal(cents(large.gross), cents((await payroll(nomeado)).memory.gross) + cents(218408 / 100 + 800) - 268715);
});

test('quem já está em comissão e substitui compara com o que recebe nela', async () => {
    const diretor = { ...mesInteiro, positionId: 'diretor' };
    const total = (await payroll({ situation: 'so_comissao', ...{ positionId: 'diretor', workplace: 'geral', step: '1' }, pension: undefined })).memory.gross;
    for (const incorporatedAmount of [undefined, 301.84]) {
        assert.equal((await payroll({ ...nomeado, substitutions: [diretor], incorporatedAmount })).memory.gross, total);
    }
});

test('V-08: Auxiliar e Oficial de Gabinete exigem ensino médio, e a graduação gera AQ', async () => {
    for (const positionId of ['auxiliar_de_gabinete_judiciario', 'oficial_de_gabinete_judiciario']) {
        const { memory } = await payroll({
            ...{ situation: 'efetivo_em_comissao', commission: { positionId, workplace: 'geral', step: '1' } }, qualification: { title: 'graduacao' },
        });
        assert.ok(parcel(memory, 'aq_permanente')!.amount > 0 && parcel(memory, 'aq_nao_incorporado')!.amount > 0, positionId);
    }
});

test('V-13: GDAC, Pesquisador e Estenotipista só entram na SPPREV com a opção', async () => {
    const plain = (await payroll()).memory;
    const agente = { positionId: 'agente_administrativo_judiciario' };
    const plainAgent = (await payroll(agente)).memory;
    for (const [id, base, input] of [['gdac', plainAgent, agente], ['pesquisador', plain, {}], ['estenotipista', plain, {}]] as const) {
        const { memory } = await payroll({ ...input, gratifications: [id] });
        assert.ok(parcel(memory, id)!.amount > 0);
        assert.equal(memory.bases.spprev, base.bases.spprev, id);
        const extended = (await payroll({ ...input, gratifications: [id], pension: { limitedToRgpsCeiling: false, includeOptionalParcels: true } })).memory;
        assert.equal(cents(extended.bases.spprev), cents(base.bases.spprev) + cents(parcel(memory, id)!.amount), id);
    }
});

test('V-20: a insalubridade entra na SPPREV de quem optou pela base ampliada', async () => {
    const hazard = { hazardPay: { degree: 'minimo' as const } };
    const plain = (await payroll(hazard)).memory;
    const extended = (await payroll({ ...hazard, pension: { limitedToRgpsCeiling: false, includeOptionalParcels: true } })).memory;
    assert.equal(cents(extended.bases.spprev) - cents(plain.bases.spprev), cents(parcel(plain, 'insalubridade')!.amount));
});
