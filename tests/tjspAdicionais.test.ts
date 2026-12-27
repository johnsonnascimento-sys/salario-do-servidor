import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { makeStateCivilParcel } from '../src/services/agency/engine/modules/stateCivilParcels';
import { calculateStateCivilQualification } from '../src/services/agency/engine/modules/stateCivilQualification';
import { calculateStateCivilServiceTime, resolveStateCivilPeriods } from '../src/services/agency/engine/modules/stateCivilServiceTime';
import { validateStateCivilConfig } from '../src/services/admin/stateCivilConfigValidation';
import type { StateCivilPayrollInput, StateCivilPayrollMemory } from '../src/types/stateCivilPayroll';
import { stateCivilCourtConfig, stateCivilEffectiveConfig } from './fixtures/stateCivilConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const reference = JSON.parse(read('src/docs/tjsp/CENARIOS_REFERENCIA.json'));
const engine = new AgencyCalculationEngine();
const cents = (value: number) => Math.round(value * 100);
const patched = (patch: (rules: any) => void) => stateCivilCourtConfig(read, config => patch(config.state_civil_payroll_rules));
const published = patched(() => undefined);
const rules = published.stateCivilPayroll!.rules;

const escrevente: StateCivilPayrollInput = {
    situation: 'efetivo', positionId: 'escrevente_tecnico_judiciario', workplace: 'geral', step: 'A',
    pension: { limitedToRgpsCeiling: true }, health: { contributes: true, age: 30 },
};
const oficial = { positionId: 'oficial_de_justica' };

async function payroll(input: Partial<StateCivilPayrollInput> = {}, config = published, competencia = '2026-12') {
    const result = await engine.calculateTotal({ agencyConfig: config, competencia, stateCivil: { ...escrevente, ...input } } as any);
    return { result, memory: result.breakdown.stateCivilPayrollMemory as StateCivilPayrollMemory };
}
const amount = (memory: StateCivilPayrollMemory, id: string) => memory.parcels.find(item => item.id === id)?.amount;
const pendency = (memory: StateCivilPayrollMemory, id: string) => memory.pendencies.find(item => item.id === id);
const aq = async (input: Partial<StateCivilPayrollInput>, config = published) => amount((await payroll(input, config)).memory, 'aq_permanente');

test('líquidos de 12/2026 com AQ, em centavos exatos', async () => {
    const titles: Record<string, 'graduacao' | 'especializacao'> = { 0.075: 'graduacao', 0.1: 'especializacao' };
    const profiles = reference.cenariosMensais.filter((item: any) => item.aliquotaAq);
    assert.equal(profiles.length, 3);
    for (const { id, cargo, grau, aliquotaAq, entradas, esperado } of profiles) {
        const { result, memory } = await payroll({ positionId: cargo, step: grau, qualification: { title: titles[aliquotaAq] } });
        assert.equal(amount(memory, 'aq_permanente'), entradas.adicionalQualificacao, id);
        assert.equal(result.totalGross, esperado.tributavel, id);
        assert.equal(result.netSalary, esperado.liquidoSemAuxilios, id);
        assert.equal(memory.definitive, false);
        assert.ok(pendency(memory, 'T-03')?.affectsNet, id);
    }
});

test('tutorial da SGP inteiro, por natureza', () => {
    const tutorial = patched(value => { value.qualification.versions[0].rates.graduacao = 5; });
    const config = tutorial.stateCivilPayroll!.rules;
    const position = tutorial.stateCivilPayroll!.positions!.versions[0].positions.find(item => item.id === escrevente.positionId)!;
    const input: StateCivilPayrollInput = { ...escrevente, qualification: { title: 'graduacao' }, serviceTime: { periods: 4 } };
    const base = [['padrao', 600000], ['diferenca_gabinete', 150000]]
        .map(([id, value]) => makeStateCivilParcel(config, String(id), Number(value), { source: 'https://example.org' }));
    const qualification = calculateStateCivilQualification(input, config, '2026-12', {
        positions: [position], initialStep: 'A', parcels: base, parcelsAtInitialStep: () => base,
    })!;
    const time = calculateStateCivilServiceTime(input, config, '2026-12', [...qualification.parcels, ...qualification.additions])!;
    const all = [...time.parcels, ...time.additions];
    const totalOf = (ids: string[]) => all.filter(item => ids.includes(item.id)).reduce((total, item) => total + cents(item.amount), 0);
    assert.equal(totalOf(['aq_permanente', 'aq_nao_incorporado']), 37500);
    assert.equal(totalOf(['quinquenio_permanente', 'quinquenio_nao_incorporado']), 157500);
    assert.equal(totalOf(['sexta_permanente', 'sexta_nao_incorporada']), 157500);
    const byNature = (nature: string) => all.filter(item => item.nature === nature).reduce((total, item) => total + cents(item.amount), 0);
    assert.deepEqual([byNature('permanente'), byNature('nao_incorporada')], [882000, 220500]);
});

test('Oficial 7R com 20 anos e sem AQ', async () => {
    const { memory } = await payroll({ ...oficial, step: 'R', serviceTime: { periods: 4 } });
    assert.deepEqual([amount(memory, 'quinquenio_permanente'), amount(memory, 'sexta_permanente'), memory.gross], [2280.4, 2280.4, 15962.82]);
    assert.deepEqual(memory.serviceTime, { periods: 4, sixthPart: true });
    assert.equal(pendency(memory, 'T-10'), undefined);
});

test('AQ pelo grau inicial ou atual, com e sem RETEJ; o aviso só aparece quando o critério pesa', async () => {
    const graduate = { qualification: { title: 'graduacao' as const } };
    assert.equal(await aq({ ...graduate, step: 'R' }), 508.69);
    assert.equal(await aq({ step: 'R', qualification: { title: 'graduacao', gradeReference: 'current' } }), 556.87);
    assert.equal(pendency((await payroll(graduate)).memory, 'T-01'), undefined);
    assert.deepEqual(pendency((await payroll({ ...graduate, step: 'R' })).memory, 'T-01')!.affectsNet, true);
    assert.equal(pendency((await payroll({ step: 'R', qualification: { title: 'graduacao', gradeReference: 'current' } })).memory, 'T-01'), undefined);

    const specialist = { ...oficial, qualification: { title: 'especializacao' as const } };
    const without = { ...oficial, qualification: { title: 'especializacao' as const, includesRetej: false } };
    assert.deepEqual([await aq(specialist), await aq(without)], [1027.6, 944.48]);
    assert.ok(pendency((await payroll(specialist)).memory, 'T-02'));
    assert.equal(pendency((await payroll(without)).memory, 'T-02'), undefined);
    // Tirar a RETEJ do AQ não a tira dos quinquênios nem da SPPREV.
    const { memory } = await payroll({ ...without, serviceTime: { periods: 1, includesQualification: false } });
    assert.equal(amount(memory, 'quinquenio_permanente'), 513.8);
    assert.deepEqual(memory.qualification, { title: 'especializacao', percent: 10, step: 'A' });
});

test('trocar o padrão de uma pendência só exige mudar a configuração', async () => {
    const input: Partial<StateCivilPayrollInput> = { ...oficial, step: 'R', qualification: { title: 'especializacao' }, serviceTime: { periods: 4 } };
    const before = (await payroll(input)).memory;
    const current = (await payroll(input, patched(value => { value.qualification.grade_reference.default = 'current'; }))).memory;
    const noRetej = (await payroll(input, patched(value => { value.qualification.includes_retej.default = false; }))).memory;
    const noReflex = (await payroll(input, patched(value => { value.service_time.reflects_qualification.default = false; }))).memory;
    assert.equal(amount(before, 'aq_permanente'), 1027.6);
    assert.equal(amount(current, 'aq_permanente'), 1140.2);
    assert.equal(amount(noRetej, 'aq_permanente'), 944.48);
    assert.equal(amount(noReflex, 'quinquenio_permanente'), 2280.4);
    assert.equal(amount(before, 'quinquenio_permanente'), 2485.92);
    // Anos, percentuais e divisor também.
    const other = (await payroll({ serviceTime: { periods: 3 } }, patched(value => {
        Object.assign(value.service_time.versions[0], { quinquennium_percent: 6, sixth_part_years: 15, sixth_part_divisor: 5 });
    }))).memory;
    assert.deepEqual([amount(other, 'quinquenio_permanente'), amount(other, 'sexta_permanente')], [1220.86, 1600.68]);
});

test('AQ exige título acima da escolaridade do cargo e um só título', async () => {
    await assert.rejects(payroll({ ...oficial, qualification: { title: 'graduacao' } }), /já exige curso superior/);
    await assert.rejects(payroll({ qualification: { title: 'tecnico' as any } }), /não cadastrado/);
    await assert.rejects(payroll({ qualification: { title: 'constructor' as any } }), /não cadastrado/);
});

test('AQ: os quatro percentuais da LC nº 1.441/2026 sobre 6.782,54', async () => {
    const amounts = await Promise.all((['graduacao', 'especializacao', 'mestrado', 'doutorado'] as const).map(title => aq({ qualification: { title } })));
    assert.deepEqual(amounts, [508.69, 678.25, 1017.38, 1356.51]);
});

test('decisão judicial tira o AQ só da SPPREV', async () => {
    const standard = (await payroll({ qualification: { title: 'graduacao' } })).memory;
    const judicial = await payroll({ qualification: { title: 'graduacao', outOfPension: true } });
    assert.deepEqual(judicial.memory.bases, { ...standard.bases, spprev: 6782.54 });
    assert.equal(pendency(judicial.memory, 'T-03'), undefined);
    // Líquido registrado no estudo para essa leitura, sem os auxílios de R$ 3.349,60.
    assert.equal(cents(judicial.result.netSalary), 879034 - 334960);
});

test('0, 1, 4 e 7 quinquênios, com o AQ na base ou fora dela', async () => {
    const graduate = { title: 'graduacao' as const };
    const of = async (periods: number, includesQualification?: boolean) =>
        (await payroll({ qualification: graduate, serviceTime: { periods, includesQualification } })).memory;
    const none = await of(0);
    assert.deepEqual([amount(none, 'quinquenio_permanente'), amount(none, 'sexta_permanente'), pendency(none, 'T-10')], [undefined, undefined, undefined]);
    const one = await of(1);
    assert.deepEqual([amount(one, 'quinquenio_permanente'), amount(one, 'sexta_permanente')], [364.56, undefined]);
    const four = await of(4);
    assert.deepEqual([amount(four, 'quinquenio_permanente'), amount(four, 'sexta_permanente')], [1458.25, 1458.25]);
    const seven = await of(7);
    assert.deepEqual([amount(seven, 'quinquenio_permanente'), amount(seven, 'sexta_permanente')], [2551.93, 1640.53]);
    assert.match(pendency(four, 'T-10')!.message, /nenhuma vantagem incide sobre ele/);
    assert.equal(four.definitive, false);
    assert.ok(['Quinquênios sobre parcelas permanentes', 'Sexta-parte sobre parcelas permanentes'].every(label => pendency(four, 'T-10')!.subjects.includes(label)));
    const outside = await of(4, false);
    assert.deepEqual([amount(outside, 'quinquenio_permanente'), amount(outside, 'sexta_permanente')], [1356.51, 1356.51]);
    assert.equal(pendency(outside, 'T-10'), undefined);
    // O AQ não muda com o tempo de serviço.
    assert.equal(amount(seven, 'aq_permanente'), 508.69);
});

test('véspera e dia do aniversário de 5 e de 20 anos', () => {
    const years = { quinquennium_years: 5, sixth_part_years: 20 };
    const at = (admissionDate: string, interruptionDays = 0) => resolveStateCivilPeriods({ admissionDate, interruptionDays }, years, '2026-12');
    assert.deepEqual(at('2021-12-01'), { periods: 1, sixthPart: false, completesInMonth: false });
    assert.deepEqual(at('2021-12-02'), { periods: 0, sixthPart: false, completesInMonth: true });
    assert.deepEqual(at('2021-12-31'), { periods: 0, sixthPart: false, completesInMonth: true });
    assert.deepEqual(at('2022-01-01'), { periods: 0, sixthPart: false, completesInMonth: false });
    assert.deepEqual(at('2006-12-01'), { periods: 4, sixthPart: true, completesInMonth: false });
    assert.deepEqual(at('2006-12-02'), { periods: 3, sixthPart: false, completesInMonth: true });
    assert.deepEqual(at('2021-12-01', 1), { periods: 0, sixthPart: false, completesInMonth: true });
    assert.deepEqual(at('2030-01-01'), { periods: 0, sixthPart: false, completesInMonth: false });
    for (const admissionDate of ['', '2021-02-30', '01/12/2021']) assert.throws(() => at(admissionDate), /Data in/);
    assert.throws(() => at('2021-12-01', -1), /interrupção/);
    for (const periods of [-1, 1.5, Number.NaN]) assert.throws(() => resolveStateCivilPeriods({ periods }, years, '2026-12'), /número inteiro/);
});

test('quinquênio que se completa no mês avisa e deixa o líquido não definitivo', async () => {
    const { memory } = await payroll({ serviceTime: { admissionDate: '2021-12-15' } });
    assert.equal(amount(memory, 'quinquenio_permanente'), undefined);
    assert.ok(pendency(memory, 'tempo_servico')!.affectsNet);
    assert.equal(memory.definitive, false);
    assert.equal(amount((await payroll({ serviceTime: { admissionDate: '2021-12-01' } })).memory, 'quinquenio_permanente'), 339.13);
});

test('gratificações: valor truncado do 1-A, cargo, lotação e reflexos', async () => {
    const agent = { positionId: 'agente_administrativo_judiciario', gratifications: ['gdac'] };
    const plain = (await payroll({ positionId: agent.positionId, serviceTime: { periods: 4 } })).memory;
    const gdac = (await payroll({ ...agent, serviceTime: { periods: 4 } })).memory;
    assert.equal(amount(gdac, 'gdac'), 1176.56);
    // Entra nos quinquênios e na sexta-parte por lei; SPPREV com aviso.
    assert.equal(cents(amount(gdac, 'quinquenio_permanente')!) + cents(amount(gdac, 'quinquenio_nao_incorporado') ?? 0)
        - cents(amount(plain, 'quinquenio_permanente')!), 23531);
    assert.ok(pendency(gdac, 'T-14'));
    assert.deepEqual(['pesquisador', 'estenotipista'].map(id => rules.gratifications.versions[0].items.find(item => item.id === id)!.percent), [123.4, 259.1]);
    const both = (await payroll({ gratifications: ['pesquisador', 'estenotipista', 'pesquisador'] })).memory;
    assert.deepEqual([amount(both, 'pesquisador'), amount(both, 'estenotipista'), both.parcels.filter(item => item.id === 'pesquisador').length], [1199.9, 2519.41, 1]);

    const representation = (await payroll({ gratifications: ['representacao'], serviceTime: { periods: 1 } })).memory;
    assert.equal(amount(representation, 'representacao'), 972.37);
    assert.equal(amount(representation, 'quinquenio_nao_incorporado'), undefined);
    assert.equal(representation.bases.spprev, cents(6782.54) / 100 + 339.13);
    assert.ok(pendency(representation, 'T-14')!.affectsNet);

    await assert.rejects(payroll({ gratifications: ['gdac'] }), /não vale para este cargo/);
    await assert.rejects(payroll({ ...agent, workplace: 'gabinete' }), /não vale para este cargo|Lotação|tabela/);
    await assert.rejects(payroll({ ...oficial, gratifications: ['representacao'] }), /não vale para este cargo/);
    await assert.rejects(payroll({ gratifications: ['gj'] }), /não vale para este cargo/);
});

test('AQ sobre gratificação sem regra: a pessoa responde, o motor não supõe', async () => {
    const input = (parcels?: Record<string, boolean>) => ({ gratifications: ['pesquisador'], qualification: { title: 'graduacao' as const, parcels } });
    await assert.rejects(payroll(input()), /Diga se o AQ incide sobre: Gratificação de Pesquisador/);
    const no = (await payroll(input({ pesquisador: false }))).memory;
    const yes = (await payroll(input({ pesquisador: true }))).memory;
    const total = (memory: StateCivilPayrollMemory) => memory.parcels.filter(item => item.origin === 'qualificacao').reduce((sum, item) => sum + cents(item.amount), 0);
    assert.equal(total(no), 50869);
    assert.equal(total(yes), 59868);
    for (const memory of [no, yes]) assert.ok(pendency(memory, 'T-14')?.affectsNet);
    // Sem AQ, a pergunta não existe.
    await payroll({ gratifications: ['pesquisador'] });
});

test('insalubridade fica fora do AQ, dos quinquênios e da SPPREV; cargo com parcela em reais exige confirmação', async () => {
    const extras = { qualification: { title: 'graduacao' as const }, serviceTime: { periods: 4 } };
    const without = (await payroll(extras)).memory;
    for (const [degree, value] of [['minimo', 196.38], ['medio', 392.81], ['maximo', 785.67]] as const) {
        const { memory } = await payroll({ ...extras, hazardPay: { degree } });
        assert.equal(amount(memory, 'insalubridade'), value);
        assert.equal(memory.bases.spprev, without.bases.spprev);
        assert.equal(cents(memory.bases.irrf), cents(without.bases.irrf) + cents(value));
        assert.equal(cents(memory.bases.iamspe), cents(without.bases.iamspe) + cents(value));
        assert.equal(amount(memory, 'sexta_permanente'), amount(without, 'sexta_permanente'));
        assert.ok(pendency(memory, 'T-12')!.affectsNet);
    }
    const doctor = { positionId: 'medico_judiciario' };
    const position = published.stateCivilPayroll!.positions!.versions[0].positions.find(item => /^M[ée]dico/.test(item.label))!;
    doctor.positionId = position.id;
    await assert.rejects(payroll({ ...doctor, hazardPay: { degree: 'medio' } }), /já traz uma parcela em reais/);
    assert.equal(amount((await payroll({ ...doctor, hazardPay: { degree: 'medio', besidesTableParcel: true } })).memory, 'insalubridade'), 392.81);
    await assert.rejects(payroll({ hazardPay: { degree: 'leve' as any } }), /não cadastrado/);
});

test('décimos entram no AQ e no tempo pela rubrica própria; valor negativo é recusado', async () => {
    const { memory } = await payroll({ incorporatedAmount: 1000, qualification: { title: 'graduacao' }, serviceTime: { periods: 4 } });
    assert.deepEqual([amount(memory, 'decimos'), amount(memory, 'aq_incorporado'), amount(memory, 'aq_permanente')], [1000, 75, 508.69]);
    // Quinquênios e sexta-parte somam a incorporada com a permanente: 20% e 1/6 de 8.366,23 e de 10.039,48.
    assert.deepEqual([amount(memory, 'quinquenio_permanente'), amount(memory, 'sexta_permanente')], [1673.25, 1673.25]);
    assert.equal(memory.bases.spprev, memory.gross);
    for (const incorporatedAmount of [-1, Number.NaN, Number.POSITIVE_INFINITY]) await assert.rejects(payroll({ incorporatedAmount }), /a partir de zero/);
    await assert.rejects(payroll({ situation: 'so_comissao', positionId: 'assistente_judiciario', step: '1', pension: undefined, incorporatedAmount: 10 }), /cargo efetivo/);
});

test('gabinete: AQ e adicionais sobre a diferença saem em rubrica própria e só entram na SPPREV com a opção', async () => {
    const office = { workplace: 'gabinete' as const, qualification: { title: 'graduacao' as const }, serviceTime: { periods: 4 } };
    const { memory } = await payroll(office);
    assert.deepEqual([amount(memory, 'aq_permanente'), amount(memory, 'aq_nao_incorporado')], [508.69, 131.71]);
    const permanent = memory.parcels.filter(item => item.nature !== 'nao_incorporada').reduce((total, item) => total + cents(item.amount), 0);
    assert.equal(cents(memory.bases.spprev), permanent);
    const optional = (await payroll({ ...office, pension: { limitedToRgpsCeiling: true, includeOptionalParcels: true } })).memory;
    assert.equal(optional.bases.spprev, optional.gross);
});

test('quem está só em comissão também tem AQ e quinquênios, com INSS', async () => {
    const { memory } = await payroll({
        situation: 'so_comissao', positionId: 'assistente_judiciario', step: '1', pension: undefined,
        qualification: { title: 'especializacao' }, serviceTime: { periods: 1 },
    });
    assert.equal(amount(memory, 'aq_permanente'), 1209.21);
    assert.equal(memory.discounts.find(item => item.id === 'inss')!.amount, 988.09);
    // Sem SPPREV, o aviso sobre ela não muda o líquido.
    assert.equal(pendency(memory, 'T-03')!.affectsNet, false);
});

test('validação recusa percentual de título ausente e divisor zero', () => {
    const value = (patch: (rules: any) => void) => {
        const config: any = structuredClone(stateCivilEffectiveConfig(read));
        patch(config.state_civil_payroll_rules);
        return config.state_civil_payroll_rules;
    };
    validateStateCivilConfig('state_civil_payroll_rules', value(() => undefined));
    assert.throws(() => validateStateCivilConfig('state_civil_payroll_rules', value(item => { delete item.qualification.versions[0].rates.mestrado; })), /cada título/);
    assert.throws(() => validateStateCivilConfig('state_civil_payroll_rules', value(item => { item.service_time.versions[0].sixth_part_divisor = 0; })), /maiores que zero/);
});
