import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { validateStateCivilConfig } from '../src/services/admin/stateCivilConfigValidation';
import type { StateCivilThirteenthInput } from '../src/types/stateCivilEvents';
import type { StateCivilPayrollInput, StateCivilPayrollMemory } from '../src/types/stateCivilPayroll';
import { buildStateCivilMemoryItems, buildStateCivilPayslipRows } from '../src/utils/stateCivilPayslip';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const engine = new AgencyCalculationEngine();
const cents = (value: number) => Math.round(value * 100);
const patched = (patch: (config: any) => void) => stateCivilCourtConfig(read, patch);
const published = patched(() => undefined);

// Escrevente 5A: tabela de 6.782,54; líquido de 12/2026 de 5.149,84, com SPPREV 849,85, IAMSPE 135,65 e IRRF 647,20.
const escrevente: StateCivilPayrollInput = {
    situation: 'efetivo', positionId: 'escrevente_tecnico_judiciario', workplace: 'geral', step: 'A',
    pension: { limitedToRgpsCeiling: false }, health: { contributes: true, age: 30 },
};
async function payroll(input: Partial<StateCivilPayrollInput>, config = published, competencia = '2026-12') {
    const result = await engine.calculateTotal({ agencyConfig: config, competencia, stateCivil: { ...escrevente, ...input } } as any);
    return { result, memory: result.breakdown.stateCivilPayrollMemory as StateCivilPayrollMemory };
}
const settlement = (patch: Partial<StateCivilThirteenthInput> = {}): StateCivilThirteenthInput => ({ part: 'acerto', fullYear: true, advanceReceived: 0, ...patch });
async function thirteenth(patch: Partial<StateCivilThirteenthInput> = {}, input: Partial<StateCivilPayrollInput> = {}, config = published, competencia = '2026-12') {
    const calculated = await payroll({ ...input, thirteenth: settlement(patch) }, config, competencia);
    return { ...calculated, event: calculated.memory.events![0] };
}
type Event = Awaited<ReturnType<typeof thirteenth>>['event'];
const discount = (event: Event, id: string) => event.discounts.find(item => item.id === id)?.amount;
const pendency = (memory: StateCivilPayrollMemory, id: string) => memory.pendencies.find(item => item.id === id);

test('13º do ano completo: linhas, bases e imposto próprios, e o mês não muda', async () => {
    const alone = await payroll({});
    const { memory, result, event } = await thirteenth();
    assert.equal(event.gross, 6782.54);
    assert.deepEqual(event.bases, { spprev: 6782.54, iamspe: 6782.54, irrf: 6782.54 });
    assert.deepEqual(event.discounts.map(item => [item.label, item.amount]), [['SPPREV (13º)', 849.85], ['IAMSPE (13º)', 135.65], ['IRRF (13º)', 647.2]]);
    assert.equal(event.net, 5149.84);
    for (const key of ['gross', 'bases', 'discounts', 'parcels', 'incomeTaxDeductions'] as const) assert.deepEqual(memory[key], alone.memory[key], key);
    assert.deepEqual(result.incomeTaxMemory!.mensal, alone.result.incomeTaxMemory!.mensal);
    assert.equal(result.incomeTaxMemory!.thirteenth!.impostoRetido, 647.2);
    assert.equal(cents(result.netSalary), cents(alone.result.netSalary) + cents(event.net));
    assert.equal(cents(result.totalGross!) - cents(result.totalDeductions), cents(result.netSalary));
    assert.equal(alone.memory.events, undefined);
    const rows = buildStateCivilPayslipRows(memory);
    assert.equal(new Set(rows.map(row => row.label)).size, rows.length);
    assert.equal(rows.reduce((total, row) => total + (row.type === 'C' ? 1 : -1) * cents(row.value), 0), cents(result.netSalary));
    assert.ok(pendency(memory, 'T-04')!.subjects.includes('13º salário'));
    assert.match(buildStateCivilMemoryItems(memory).map(item => item.text).join(' '), /12 avos de 12/);
});

test('antecipação: metade do mês anterior, sem desconto', async () => {
    const { memory, event, result } = await thirteenth({ part: 'antecipacao', fullYear: undefined, advanceReceived: undefined }, {}, published, '2026-10');
    assert.equal(event.gross, 3391.27);
    assert.deepEqual([event.net, event.discounts], [3391.27, []]);
    assert.equal(event.thirteenth!.referenceCompetence, '2026-09');
    assert.equal(result.incomeTaxMemory!.thirteenth, undefined);
    assert.equal(memory.pendencies.some(item => item.id.startsWith('decimo_terceiro_')), false);
    // Variáveis ficam para o acerto.
    const variable = await thirteenth({ part: 'antecipacao' }, { hazardPay: { degree: 'medio' } }, published, '2026-10');
    assert.equal(variable.event.gross, 3391.27);
    const late = patched(config => { config.state_civil_positions.versions[0].valid_from = '2026-12-01'; });
    const first = await thirteenth({ part: 'antecipacao' }, {}, late);
    assert.equal(first.event.thirteenth!.referenceCompetence, '2026-12');
    assert.match(pendency(first.memory, 'decimo_terceiro_tabela')!.message, /Não há tabela cadastrada para 11\/2026/);
});

test('antecipação já recebida é abatida uma única vez, sem mudar bases nem imposto', async () => {
    const whole = await thirteenth();
    const { event, result, memory } = await thirteenth({ advanceReceived: 3391.27 });
    assert.deepEqual(event.bases, whole.event.bases);
    assert.equal(discount(event, 'irrf'), 647.2);
    assert.equal(event.net, 1758.57);
    assert.equal(cents(whole.result.netSalary) - cents(result.netSalary), 339127);
    assert.equal(buildStateCivilPayslipRows(memory).filter(row => /Antecipação/.test(row.label)).length, 1);
    const excess = await thirteenth({ advanceReceived: 7000 });
    assert.equal(discount(excess.event, 'antecipacao_13'), 6782.54);
    assert.match(pendency(excess.memory, 'decimo_terceiro_devolucao')!.message, /217,46/);
    assert.ok(pendency(excess.memory, 'decimo_terceiro_saldo'));
});

test('ingresso no meio do ano: 15 dias valem um avo; 14, não', async () => {
    const fifteen = await thirteenth({ fullYear: false, startDate: '2026-07-17' });
    assert.deepEqual([fifteen.event.thirteenth!.countedMonths, fifteen.event.gross], [[7, 8, 9, 10, 11, 12], 3391.27]);
    const fourteen = await thirteenth({ fullYear: false, startDate: '2026-07-18' });
    assert.deepEqual([fourteen.event.thirteenth!.servedDays![6], fourteen.event.gross], [14, 2826.06]);
});

test('afastamento sem vencimentos e saída usam o último mês trabalhado', async () => {
    const away = await thirteenth({ fullYear: false, unpaidPeriods: [{ id: '1', start: '2026-03-01', end: '2026-04-16' }] });
    assert.deepEqual([away.event.thirteenth!.countedMonths!.length, away.event.gross], [10, 5652.12]);
    const ending = await thirteenth({ fullYear: false, unpaidPeriods: [{ id: '1', start: '2026-11-20', end: '2026-12-31' }] });
    assert.deepEqual([ending.event.thirteenth!.referenceCompetence, ending.event.thirteenth!.countedMonths!.length], ['2026-11', 11]);
    const leaving = await thirteenth({ fullYear: false, endDate: '2026-09-15' }, {}, published, '2026-09');
    assert.deepEqual([leaving.event.thirteenth!.countedMonths!.length, leaving.event.gross], [9, 5086.91]);
});

test('parcela variável: maior entre média e dezembro no ano completo, só a média no incompleto', async () => {
    const hazard = { hazardPay: { degree: 'medio' as const } };
    const averages = { insalubridade: { months: 6 } };
    const complete = await thirteenth({ averages }, hazard);
    assert.equal(complete.event.gross, 7175.35);
    assert.deepEqual(complete.event.bases, { spprev: 6782.54, iamspe: 7175.35, irrf: 7175.35 });
    const [average] = complete.event.thirteenth!.averages;
    assert.deepEqual([average.average, average.reference, average.used], [196.41, 392.81, 392.81]);
    // Recebida antes, fora da folha de dezembro: a média é maior que zero.
    const before = await thirteenth({ averages: { insalubridade: { months: 6, monthly: 392.81 } } });
    assert.equal(before.event.gross, 6978.95);
    const partial = await thirteenth({ fullYear: false, startDate: '2026-07-01', averages }, hazard);
    assert.equal(partial.event.gross, 3587.68); // (6.782,54 × 6 + 392,81 × 6) ÷ 12, fechado uma vez.
    assert.match(pendency(partial.memory, 'decimo_terceiro_media')!.message, /só pela média/);
    const out = await thirteenth({ averages, included: { insalubridade: false } }, hazard);
    assert.equal(out.event.gross, 6782.54);
});

test('substituição: total do ano ÷ 12 comparado com os dias de dezembro', async () => {
    const substitutions = [{ id: 1, positionId: 'assistente_juridico', workplace: 'geral' as const, step: '1', period: { modo: 'dias' as const }, quantity: 10 }];
    await assert.rejects(thirteenth({}, { substitutions }), /informe quanto você recebeu em 2026 de Substituição/);
    const december = await thirteenth({ averages: { substituicao: { total: 12000 } } }, { substitutions });
    assert.equal(december.event.gross, 10119.55);
    assert.equal(december.event.bases.spprev, 6782.54);
    const average = await thirteenth({ averages: { substituicao: { total: 48000 } } }, { substitutions });
    assert.equal(average.event.gross, 10782.54);
    assert.ok(pendency(average.memory, 'decimo_terceiro_substituicao'));
});

test('sem resposta não há 13º: nada é suposto', async () => {
    await assert.rejects(thirteenth({ fullYear: undefined }), /diga se você trabalhou o ano inteiro de 2026/);
    await assert.rejects(thirteenth({ fullYear: false }), /informe o ingresso, o último dia de serviço ou o afastamento/);
    await assert.rejects(thirteenth({ advanceReceived: undefined }), /Se não recebeu, informe 0/);
    await assert.rejects(thirteenth({ advanceReceived: -1 }), /inválido/);
    await assert.rejects(thirteenth({}, { hazardPay: { degree: 'medio' } }), /em quantos meses de 2026 você recebeu Adicional de insalubridade/);
    await assert.rejects(thirteenth({ averages: { representacao: { months: 3 } } }), /informe o valor mensal/);
    await assert.rejects(thirteenth({ averages: { insalubridade: { months: 13 } } }, { hazardPay: { degree: 'medio' } }), /de 0 a 12/);
    await assert.rejects(thirteenth({}, {}, published, '2026-10'), /o acerto sai em dezembro/);
    await assert.rejects(thirteenth({ fullYear: false, endDate: '2026-12-10' }, {}, published, '2026-10'), /a saída é depois de 10\/2026/);
});

test('composição: opção por parcela, outras parcelas e bruto do demonstrativo', async () => {
    const office = { workplace: 'gabinete' as const };
    const parcel = (await payroll(office)).memory.parcels.find(item => item.id === 'diferenca_gabinete')!;
    const standard = await thirteenth({}, office);
    assert.ok(pendency(standard.memory, 'T-08')!.subjects.includes('13º salário'));
    const without = await thirteenth({ included: { diferenca_gabinete: false } }, office);
    assert.equal(cents(standard.event.gross) - cents(without.event.gross), cents(parcel.amount));
    assert.equal(pendency(without.memory, 'T-08')!.subjects.includes('13º salário'), false);
    const other = await thirteenth({ otherBase: 217.46 });
    assert.deepEqual([other.event.gross, other.event.bases.spprev], [7000, 7000]);
    const manual = await thirteenth({ manualGross: 5000, averages: { insalubridade: { months: 12 } } }, { hazardPay: { degree: 'medio' } });
    assert.deepEqual([manual.event.gross, manual.event.manual], [5000, true]);
    assert.equal(manual.event.bases.spprev, Math.round(500000 * 6782.54 / 7175.35) / 100);
});

test('previdência do 13º: teto do INSS, SP-PREVCOM com aviso e INSS de quem está só em comissão', async () => {
    const limited = { serviceTime: { periods: 7 }, step: 'R', pension: { limitedToRgpsCeiling: true, complementaryPercent: 7.5 } };
    const withPlan = await thirteenth({}, limited);
    assert.ok(discount(withPlan.event, 'previdencia_complementar')! > 0);
    assert.deepEqual(withPlan.event.discounts.map(item => item.amount), withPlan.memory.discounts.map(item => item.amount));
    assert.deepEqual(pendency(withPlan.memory, 'T-21')!.subjects, ['SP-PREVCOM (13º)']);
    const without = await thirteenth({ complementaryPension: false }, limited);
    assert.equal(discount(without.event, 'previdencia_complementar'), undefined);
    assert.equal(pendency(without.memory, 'T-21'), undefined);
    const only = await thirteenth({}, { situation: 'so_comissao', positionId: 'assistente_judiciario', step: '1', pension: undefined });
    assert.deepEqual(only.event.discounts.map(item => item.amount), only.memory.discounts.map(item => item.amount));
    assert.equal(only.event.discounts[0].label, 'INSS (13º)');
});

test('cadastro: percentual, dias e padrão mudam só na configuração', async () => {
    const config = patched(value => {
        const { thirteenth: rule } = value.state_civil_payroll_rules;
        rule.versions[0].advance_percent = 40;
        rule.versions[0].min_days_per_month = 14;
    });
    assert.equal((await thirteenth({ part: 'antecipacao' }, {}, config)).event.gross, 2713.02);
    assert.equal((await thirteenth({ fullYear: false, startDate: '2026-07-18' }, {}, config)).event.thirteenth!.countedMonths!.length, 6);
    // Cadastro anterior ao evento: o mês continua, e o 13º é recusado.
    const old = patched(value => {
        value.state_civil_payroll_rules.rubrics = value.state_civil_payroll_rules.rubrics.filter((item: any) => item.id !== 'decimo_terceiro');
    });
    assert.equal((await payroll({}, old)).result.netSalary, 5149.84);
    await assert.rejects(thirteenth({}, {}, old), /ainda não cadastradas/);
    for (const change of [{ advance_percent: 0 }, { advance_percent: 101 }, { min_days_per_month: 0 }]) {
        const rules = structuredClone(published.stateCivilPayroll!.rules);
        Object.assign(rules.thirteenth.versions[0], change);
        assert.throws(() => validateStateCivilConfig('state_civil_payroll_rules', rules), /thirteenth/);
    }
});
