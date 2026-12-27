import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import type { StateCivilPayrollInput, StateCivilPayrollMemory } from '../src/types/stateCivilPayroll';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const reference = JSON.parse(read('src/docs/tjsp/CENARIOS_REFERENCIA.json'));
const engine = new AgencyCalculationEngine();
const cents = (value: number) => Math.round(value * 100);
const patched = (patch: (config: any) => void) => stateCivilCourtConfig(read, patch);
const published = patched(() => undefined);
const positions = published.stateCivilPayroll!.positions!.versions[0].positions;
const classes = positions.filter(item => item.kind === 'comissao');

// O salário base do Escrevente 5A (1.968,34) passa do da classe IV-CC (1.947,37) em 20,97, que não é descontado.
const nomeado: StateCivilPayrollInput = {
    situation: 'efetivo_em_comissao', positionId: 'escrevente_tecnico_judiciario', workplace: 'geral', step: 'A',
    commission: { positionId: 'assistente_judiciario', workplace: 'geral', step: '1' },
    pension: { limitedToRgpsCeiling: true }, health: { contributes: true, age: 30 },
};
async function payroll(input: Partial<StateCivilPayrollInput> = {}, config = published) {
    const result = await engine.calculateTotal({ agencyConfig: config, competencia: '2026-12', stateCivil: { ...nomeado, ...input } } as any);
    return { result, memory: result.breakdown.stateCivilPayrollMemory as StateCivilPayrollMemory };
}
const amount = (memory: StateCivilPayrollMemory, id: string) => memory.parcels.find(item => item.id === id)?.amount;
const discount = (memory: StateCivilPayrollMemory, id: string) => memory.discounts.find(item => item.id === id)?.amount;
const pendency = (memory: StateCivilPayrollMemory, id: string) => memory.pendencies.find(item => item.id === id);
const commissionOf = (patch: Partial<NonNullable<StateCivilPayrollInput['commission']>>) => ({ commission: { ...nomeado.commission!, ...patch } });

test('líquidos do comissionado com origem Escrevente 5A, em centavos exatos', async () => {
    const profiles = reference.cenariosMensais.filter((item: any) => !item.grau);
    assert.equal(profiles.length, 2);
    for (const { cargo, esperado, entradas } of profiles) {
        const { result, memory } = await payroll(commissionOf({ positionId: cargo }));
        assert.equal(result.totalGross, esperado.tributavel, cargo);
        assert.deepEqual(['spprev', 'irrf', 'iamspe'].map(id => discount(memory, id)), [esperado.spprev, esperado.irrf, esperado.iamspe]);
        assert.equal(result.netSalary, esperado.liquidoSemAuxilios, cargo);
        assert.equal(memory.bases.spprev, entradas.baseSpprevAntesDoTeto);
        assert.equal(memory.definitive, false);
        assert.equal(pendency(memory, 'T-11')!.message, 'A divisão entre as parcelas é estimada.');
    }
});

test('25 classes, dois níveis: o bruto do efetivo nomeado é o total oficial da classe', async () => {
    const tables = JSON.parse(read('src/docs/tjsp/TABELAS_OFICIAIS.json')).cargos_comissao;
    assert.equal(tables.length, 25);
    let checked = 0;
    for (const { id, lotacao, niveis } of tables) {
        const positionId = id.replace(/_gabinete$/, '');
        for (const [step, { total_oficial: total }] of Object.entries<any>(niveis)) {
            // O Agente de Serviços é o cargo efetivo de menor total: toda classe passa dele.
            const { memory } = await payroll({ positionId: 'agente_de_servicos_judiciario', ...commissionOf({ positionId, workplace: lotacao, step }) });
            assert.equal(memory.gross, total, `${id} ${step}`);
            assert.equal(memory.bases.spprev, 3200.06);
            assert.equal(cents(amount(memory, 'diferenca_comissao')!), cents(total) - 320006);
            checked += 1;
        }
    }
    assert.equal(checked, 50);
    assert.equal(classes.reduce((total, item) => total + Object.keys(item.workplaces).length, 0), 25);
});

test('base ampliada inclui a diferença só na SPPREV', async () => {
    const free = { limitedToRgpsCeiling: false };
    const standard = (await payroll({ pension: free })).memory;
    const extended = (await payroll({ pension: { ...free, includeOptionalParcels: true } })).memory;
    assert.deepEqual([standard.bases.spprev, extended.bases.spprev], [6782.54, 12113.07]);
    assert.deepEqual([extended.bases.irrf, extended.bases.iamspe], [standard.bases.irrf, standard.bases.iamspe]);
    // No teto do INSS, a base ampliada para no limite.
    const limited = (await payroll({ pension: { limitedToRgpsCeiling: true, includeOptionalParcels: true } })).memory;
    assert.equal(discount(limited, 'spprev'), 1086.88);
    assert.equal(discount(standard, 'inss'), undefined);
});

test('opção pelo cargo efetivo paga só a tabela dele, com aviso', async () => {
    const { memory } = await payroll(commissionOf({ keepsOwnPay: true }));
    assert.deepEqual([memory.gross, amount(memory, 'diferenca_comissao')], [6782.54, undefined]);
    assert.ok(pendency(memory, 'opcao_cargo_efetivo')!.affectsNet);
    assert.equal(memory.commission!.keepsOwnPay, true);
    // A lotação do cargo efetivo só pesa com a opção.
    assert.equal((await payroll({ workplace: 'gabinete', ...commissionOf({ keepsOwnPay: true }) })).memory.gross, 8538.63);
    assert.equal((await payroll({ workplace: 'gabinete' })).memory.gross, 12113.07);
    // O cargo em comissão continua ocupado: a graduação segue sem gerar AQ.
    await assert.rejects(payroll({ ...commissionOf({ keepsOwnPay: true }), qualification: { title: 'graduacao' } }), /Assistente Judiciário: o cargo já exige curso superior/);
});

test('classe com tabela menor que a do cargo efetivo não reduz a remuneração', async () => {
    const { memory } = await payroll({ positionId: 'oficial_de_justica', ...commissionOf({ positionId: 'chefe_de_secao_judiciario' }) });
    assert.deepEqual([memory.gross, amount(memory, 'diferenca_comissao')], [10276.04, undefined]);
    assert.ok(pendency(memory, 'comissao_sem_diferenca')!.affectsNet);
});

test('AQ sobre as duas partes, com título acima dos dois cargos', async () => {
    const { memory } = await payroll({ qualification: { title: 'especializacao' }, serviceTime: { periods: 4 } });
    assert.deepEqual([amount(memory, 'aq_permanente'), amount(memory, 'aq_nao_incorporado')], [678.25, 533.05]);
    assert.deepEqual([amount(memory, 'quinquenio_permanente'), amount(memory, 'quinquenio_nao_incorporado')], [1492.16, 1172.72]);
    const permanent = memory.parcels.filter(item => item.nature !== 'nao_incorporada').reduce((total, item) => total + cents(item.amount), 0);
    assert.equal(cents(memory.bases.spprev), permanent);
    assert.ok(pendency(memory, 'T-11')!.subjects.includes('Diferença do cargo em comissão'));
    await assert.rejects(payroll({ qualification: { title: 'graduacao' } }), /já exige curso superior/);
    // Classe de nível médio com origem de nível médio: a graduação conta.
    const middle = (await payroll({ ...commissionOf({ positionId: 'chefe_de_secao_judiciario' }), qualification: { title: 'graduacao' } })).memory;
    assert.equal(amount(middle, 'aq_permanente'), 508.69);
    await assert.rejects(payroll({ positionId: 'oficial_de_justica', ...commissionOf({ positionId: 'chefe_de_secao_judiciario' }), qualification: { title: 'graduacao' } }),
        /Oficial de Justiça: o cargo já exige/);
});

test('AQ pelo grau e nível iniciais: a base usa o grau A e o nível 1', async () => {
    const bases = (memory: StateCivilPayrollMemory) => memory.parcels.filter(item => item.origin === 'qualificacao').map(item => item.percentBase);
    const specialist = { title: 'especializacao' as const };
    const raised = (await payroll({ step: 'R', ...commissionOf({ step: '2' }), qualification: specialist })).memory;
    assert.deepEqual(bases(raised), [6782.54, 5330.53]);
    assert.deepEqual(raised.qualification, { title: 'especializacao', percent: 10, step: 'A', commissionStep: '1' });
    assert.ok(pendency(raised, 'T-01'));
    assert.equal(pendency((await payroll({ qualification: specialist })).memory, 'T-01'), undefined);
    assert.ok(pendency((await payroll({ ...commissionOf({ step: '2' }), qualification: specialist })).memory, 'T-01'));
    // Com a opção pelo cargo efetivo, o nível da comissão não pesa.
    assert.equal(pendency((await payroll({ ...commissionOf({ step: '2', keepsOwnPay: true }), qualification: specialist })).memory, 'T-01'), undefined);
    const current = (await payroll({ step: 'R', ...commissionOf({ step: '2' }), qualification: { ...specialist, gradeReference: 'current' } })).memory;
    assert.equal(bases(current).reduce((total: number, value) => total + cents(value!), 0), cents(current.gross) - current.parcels
        .filter(item => item.origin).reduce((total, item) => total + cents(item.amount), 0));
});

test('gratificações seguem o cargo em exercício', async () => {
    const agent = { positionId: 'agente_administrativo_judiciario' };
    await assert.rejects(payroll({ ...agent, gratifications: ['gdac'] }), /Assistente Judiciário: a gratificação "gdac" não vale/);
    await assert.rejects(payroll({ gratifications: ['representacao'] }), /não vale para este cargo/);
    assert.equal(amount((await payroll({ gratifications: ['pesquisador'] })).memory, 'pesquisador'), 1199.9);
    const doctor = positions.find(item => item.workplaces.geral?.fixed_amount !== undefined)!;
    await assert.rejects(payroll({ positionId: doctor.id, ...commissionOf({ positionId: 'diretor', workplace: 'gabinete' }), hazardPay: { degree: 'medio' } }), /já traz uma parcela em reais/);
});

test('a memória guarda os dois cargos, e entrada incoerente é recusada', async () => {
    const { memory } = await payroll();
    assert.equal(memory.position.id, 'escrevente_tecnico_judiciario');
    assert.deepEqual(memory.commission, {
        id: 'assistente_judiciario', label: 'Assistente Judiciário', reference: 'IV-CC', step: '1', workplace: 'geral', keepsOwnPay: false,
    });
    assert.deepEqual(memory.parcels.at(-1)!.difference, { total: 12092.1, own: 6782.54, salaryExcess: 20.97 });
    await assert.rejects(payroll({ commission: undefined }), /Informe o cargo em comissão/);
    await assert.rejects(payroll({ situation: 'efetivo' }), /não admite dois cargos/);
    await assert.rejects(payroll(commissionOf({ positionId: 'oficial_de_justica' })), /não corresponde à situação/);
    await assert.rejects(payroll(commissionOf({ step: '3' })), /não cadastrado/);
    await assert.rejects(payroll(commissionOf({ workplace: 'gabinete' })), /lotação sem tabela/);
    await assert.rejects(payroll({ pension: undefined }), /Informe se a contribuição à SPPREV é limitada/);
});

test('a divisão e o reflexo da T-11 mudam só pela configuração', async () => {
    const config = patched(value => {
        const rubric = value.state_civil_payroll_rules.rubrics.find((item: any) => item.id === 'diferenca_comissao');
        Object.assign(rubric.bases, { spprev: 'yes', service_time: 'no' });
    });
    const { memory } = await payroll({ serviceTime: { periods: 1 } }, config);
    assert.deepEqual([amount(memory, 'quinquenio_permanente'), amount(memory, 'quinquenio_nao_incorporado')], [339.13, undefined]);
    assert.equal(memory.bases.spprev, 12452.2);
});
