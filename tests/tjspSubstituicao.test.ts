import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { validateStateCivilConfig } from '../src/services/admin/stateCivilConfigValidation';
import type { StateCivilPayrollInput, StateCivilPayrollMemory, StateCivilSubstitutionInput } from '../src/types/stateCivilPayroll';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const engine = new AgencyCalculationEngine();
const cents = (value: number) => Math.round(value * 100);
const patched = (patch: (config: any) => void) => stateCivilCourtConfig(read, patch);
const published = patched(() => undefined);

// Totais oficiais: Escrevente 5A 6.782,54; Assistente Jurídico N1 16.793,58; diferença do mês 10.011,04.
const escrevente: StateCivilPayrollInput = {
    situation: 'efetivo', positionId: 'escrevente_tecnico_judiciario', workplace: 'geral', step: 'A',
    pension: { limitedToRgpsCeiling: false }, health: { contributes: true, age: 30 },
};
const byDays = (quantity: number | null, patch: Partial<StateCivilSubstitutionInput> = {}): StateCivilSubstitutionInput => ({
    id: 1, positionId: 'assistente_juridico', workplace: 'geral', step: '1', period: { modo: 'dias' }, quantity, ...patch,
});
const byDates = (...ranges: [start: string, end: string][]) => byDays(null, {
    period: { modo: 'datas', intervalos: ranges.map(([dataInicio, dataFim]) => ({ dataInicio, dataFim })) },
});
async function payroll(substitutions: StateCivilSubstitutionInput[], input: Partial<StateCivilPayrollInput> = {}, config = published, competencia = '2026-12') {
    const result = await engine.calculateTotal({ agencyConfig: config, competencia, stateCivil: { ...escrevente, substitutions, ...input } } as any);
    return { result, memory: result.breakdown.stateCivilPayrollMemory as StateCivilPayrollMemory };
}
const parcel = (memory: StateCivilPayrollMemory, id = 'substituicao') => memory.parcels.find(item => item.id === id);
const pendency = (memory: StateCivilPayrollMemory, id: string) => memory.pendencies.find(item => item.id === id);
const discount = (memory: StateCivilPayrollMemory, id: string) => memory.discounts.find(item => item.id === id)?.amount;

test('diferença por dia: 1, 10 e 30 dias, com as bases de cada desconto', async () => {
    for (const [days, expected] of [[1, 333.70], [10, 3337.01], [30, 10011.04]] as const) {
        assert.equal(parcel((await payroll([byDays(days)])).memory)!.amount, expected, String(days));
    }
    const { memory, result } = await payroll([byDays(10)]);
    assert.deepEqual(memory.bases, { spprev: 6782.54, iamspe: 10119.55, irrf: 10119.55 });
    assert.equal(discount(memory, 'iamspe'), 202.39);
    assert.equal(cents(result.netSalary), cents(memory.gross) - memory.discounts.reduce((total, item) => total + cents(item.amount), 0));
    assert.equal(memory.definitive, false);
    assert.ok(pendency(memory, 'T-11')!.subjects.includes('Substituição'));
    assert.match(pendency(memory, 'substituicao_dias')!.message, /por 30/);
    assert.equal(pendency(memory, 'substituicao_meses'), undefined);
    assert.equal(memory.position.id, 'escrevente_tecnico_judiciario');
});

test('base ampliada inclui a substituição só na SPPREV', async () => {
    const { memory } = await payroll([byDays(10)], { pension: { limitedToRgpsCeiling: false, includeOptionalParcels: true } });
    assert.deepEqual(memory.bases, { spprev: 10119.55, iamspe: 10119.55, irrf: 10119.55 });
});

test('vários períodos e meses: cada mês tem a sua conta, e a rubrica fecha uma vez', async () => {
    const { memory } = await payroll([byDates(['2026-10-26', '2026-11-04'], ['2026-12-07', '2026-12-07'])]);
    const { segments, amount } = parcel(memory)!;
    assert.deepEqual(segments!.map(item => [item.competence, item.days, item.paidDays]), [['2026-10', 6, 6], ['2026-11', 4, 4], ['2026-12', 1, 1]]);
    assert.equal(amount, 3670.71); // 10.011,04 ÷ 30 × 11; fechar mês a mês daria 3.670,72.
    assert.ok(pendency(memory, 'substituicao_meses')!.affectsNet);
    const loose = await payroll([byDays(null, { period: { modo: 'avulsos', diasAvulsos: ['2026-12-01', '2026-12-10', '2026-12-10'] } })]);
    assert.equal(parcel(loose.memory)!.segments![0].days, 2);
});

test('cada mês usa a sua tabela e o seu divisor', async () => {
    const config = patched(value => {
        const [version] = value.state_civil_payroll_rules.substitution.versions;
        value.state_civil_payroll_rules.substitution.versions = [
            { ...version, valid_to: '2026-11-30' }, { ...version, valid_from: '2026-12-01', month_day_divisor: 31 }];
        value.state_civil_positions.versions = value.state_civil_positions.versions.flatMap((item: any) => {
            const raised = structuredClone(item);
            const secretary = raised.positions.find((position: any) => position.id === 'assistente_juridico');
            secretary.workplaces.geral.fixed_percent += 100;
            return [{ ...item, valid_to: '2026-11-30' }, { ...raised, valid_from: '2026-12-01' }];
        });
    });
    const { memory } = await payroll([byDates(['2026-11-30', '2026-12-01'])], {}, config);
    const [november, december] = parcel(memory)!.segments!;
    assert.deepEqual([november.divisor, november.difference, december.divisor], [30, 10011.04, 31]);
    assert.equal(cents(december.difference) - cents(november.difference), 97237); // 100% do 1-A.
    assert.equal(parcel(memory)!.amount, Math.round(100 * (10011.04 / 30 + 10983.41 / 31)) / 100);
});

test('o mês inteiro paga a diferença inteira, nunca mais que ela', async () => {
    const whole = (await payroll([byDates(['2026-12-01', '2026-12-31'])])).memory;
    assert.deepEqual([parcel(whole)!.amount, whole.gross], [10011.04, 16793.58]);
    assert.deepEqual([parcel(whole)!.segments![0].days, parcel(whole)!.segments![0].paidDays], [31, 30]);
    const split = (await payroll([byDates(['2026-12-01', '2026-12-16']), { ...byDates(['2026-12-17', '2026-12-31']), id: 2 }])).memory;
    assert.equal(parcel(split)!.amount, 10011.04);
});

test('mais de um cargo na mesma folha, e cargo que não passa do próprio', async () => {
    const { memory } = await payroll([byDays(5), byDays(3, { id: 2, positionId: 'assistente_judiciario' })]);
    assert.equal(parcel(memory)!.amount, Math.round(100 * (10011.04 * 5 + 5330.53 * 3) / 30) / 100);
    const none = (await payroll([byDays(10, { positionId: 'chefe_de_secao_judiciario' })], { positionId: 'oficial_de_justica' })).memory;
    assert.equal(parcel(none), undefined);
    assert.equal(none.gross, 10276.04);
    assert.match(pendency(none, 'substituicao_sem_diferenca')!.message, /Chefe de Seção Judiciário/);
    assert.equal(pendency(none, 'substituicao_dias'), undefined);
});

test('quem já está em comissão recebe a diferença sobre a tabela que recebe', async () => {
    const commission = { positionId: 'assistente_judiciario', workplace: 'geral' as const, step: '1' };
    const named = { situation: 'efetivo_em_comissao' as const, commission };
    assert.equal(parcel((await payroll([byDays(30)], named)).memory)!.amount, 4680.51);
    // Com a opção pelo cargo efetivo, a comparação é com o cargo efetivo.
    assert.equal(parcel((await payroll([byDays(30)], { ...named, commission: { ...commission, keepsOwnPay: true } })).memory)!.amount, 10011.04);
    // No cargo só em comissão não há salário base efetivo, e a diferença é a das tabelas.
    const only = (await payroll([byDays(30)], { ...commission, situation: 'so_comissao', pension: undefined })).memory;
    assert.equal(parcel(only)!.amount, 4701.48);
    assert.equal(only.bases.irrf, 16793.58);
});

test('fora do quinquênio e da sexta-parte; o AQ depende da resposta da pessoa', async () => {
    const input = { serviceTime: { periods: 4 }, qualification: { title: 'especializacao' as const } };
    await assert.rejects(payroll([byDays(10)], input), /Diga se o AQ incide sobre: Substituição/);
    const answer = (value: boolean) => ({ ...input, qualification: { ...input.qualification, parcels: { substituicao: value } } });
    const out = (await payroll([byDays(10)], answer(false))).memory;
    assert.equal(parcel(out, 'aq_nao_incorporado'), undefined);
    assert.equal(parcel(out, 'quinquenio_nao_incorporado'), undefined);
    const included = (await payroll([byDays(10)], answer(true))).memory;
    assert.equal(parcel(included, 'aq_nao_incorporado')!.amount, 333.7);
    assert.equal(parcel(included, 'quinquenio_nao_incorporado')!.percentBase, 333.7);
    assert.equal(parcel(included, 'aq_permanente')!.amount, parcel(out, 'aq_permanente')!.amount);
});

test('gratificação que o cargo substituído não admite fica na conta, com aviso', async () => {
    const { memory } = await payroll([byDays(10)], { positionId: 'agente_administrativo_judiciario', gratifications: ['gdac'] });
    assert.equal(parcel(memory, 'gdac')!.amount, 1176.56);
    assert.match(pendency(memory, 'substituicao_gratificacoes')!.message, /GDAC/);
    assert.equal(pendency((await payroll([byDays(10)], { gratifications: ['pesquisador'] })).memory, 'substituicao_gratificacoes'), undefined);
});

test('dado incompleto, repetido ou sem tabela é recusado, nunca zerado', async () => {
    const refused = async (items: StateCivilSubstitutionInput[], reason: RegExp) => assert.rejects(payroll(items), reason);
    for (const days of [null, 0, -1, 1.5, 32]) await refused([byDays(days)], /Substituição: informe de 1 a 31 dias/);
    await refused([byDays(5, { positionId: '' })], /escolha o cargo substituído/);
    await refused([byDays(5, { positionId: 'oficial_de_justica' })], /não corresponde à situação/);
    await refused([byDays(5, { step: '3' })], /não cadastrado/);
    await refused([byDates(['2026-12-10', '2026-12-01'])], /data de fim deve ser igual ou posterior/);
    await refused([byDates(['2026-12-20', '2027-01-02'])], /até o fim do mês do pagamento/);
    await refused([byDates(['', ''])], /informe as datas/);
    await refused([byDates(['2026-12-01', '2026-12-10']), { ...byDates(['2026-12-10', '2026-12-12']), id: 2 }], /dias repetidos em 12\/2026/);
    await refused([byDays(20), { ...byDates(['2026-12-01', '2026-12-12']), id: 2 }], /12\/2026 passa de 31 dias/);
    await refused([byDates(['2026-02-20', '2026-03-02'])], /02\/2026 não tem tabela cadastrada/);
    await refused([byDates(['2025-12-20', '2025-12-22'])], /12\/2025 é de ano anterior/);
});

test('a validação do cadastro recusa divisor zero', () => {
    const [, json] = read('supabase/migrations/20261227102000_tjsp_state_civil_payroll_rules.sql').match(/\('state_civil_payroll_rules', \$json\$([\s\S]*?)\$json\$/)!;
    const value = JSON.parse(json);
    assert.doesNotThrow(() => validateStateCivilConfig('state_civil_payroll_rules', value));
    value.substitution.versions[0].month_day_divisor = 0;
    assert.throws(() => validateStateCivilConfig('state_civil_payroll_rules', value), /divisor deve ser maior que zero/);
});
