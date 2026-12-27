import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { calculateStateMonthlyIncomeTax } from '../src/services/agency/engine/modules/stateIncomeTax';
import { resolveStateReferences } from '../src/services/agency/engine/modules/stateRuleVersions';
import { validateStateCivilConfig } from '../src/services/admin/stateCivilConfigValidation';
import type { StateCivilLeaveCashInput, StateCivilThirteenthInput, StateCivilVacationInput } from '../src/types/stateCivilEvents';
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
    assert.ok(pendency(standard.memory, 'T-08')!.subjects.includes(`13º salário: ${parcel.label}`));
    const without = await thirteenth({ included: { diferenca_gabinete: false } }, office);
    assert.equal(cents(standard.event.gross) - cents(without.event.gross), cents(parcel.amount));
    assert.equal(pendency(without.memory, 'T-08')!.subjects.some(item => item.startsWith('13º')), false);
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

const full = (patch: Partial<StateCivilVacationInput> = {}): StateCivilVacationInput => ({ option: 'integral', entitledDays: 30, ...patch });
async function vacation(patch: Partial<StateCivilVacationInput> = {}, input: Partial<StateCivilPayrollInput> = {}, config = published, competencia = '2026-12') {
    const calculated = await payroll({ ...input, vacation: full(patch) }, config, competencia);
    return { ...calculated, event: calculated.memory.events!.find(item => item.id === 'terco_ferias')! };
}
const period = (number: number, days: number, previousDays?: number) => ({ option: 'proporcional' as const, period: number, days, previousDays });

test('terço inteiro no primeiro período: linhas, bases e imposto próprios, e o mês não muda', async () => {
    const alone = await payroll({});
    const { memory, result, event } = await vacation();
    assert.equal(event.gross, 2260.85);
    assert.deepEqual(event.bases, { spprev: 0, iamspe: 2260.85, irrf: 2260.85 });
    assert.deepEqual(event.discounts.map(item => [item.label, item.amount]), [['SPPREV (férias)', 0], ['IAMSPE (férias)', 45.22], ['IRRF (férias)', 0]]);
    for (const key of ['gross', 'bases', 'discounts', 'parcels', 'incomeTaxDeductions'] as const) assert.deepEqual(memory[key], alone.memory[key], key);
    assert.deepEqual(result.incomeTaxMemory!.mensal, alone.result.incomeTaxMemory!.mensal);
    assert.equal(result.incomeTaxMemory!.vacation!.tipo, 'ferias');
    assert.equal(cents(result.netSalary), cents(alone.result.netSalary) + 226085 - 4522);
    assert.deepEqual(pendency(memory, 'T-13')!.subjects, ['Terço de férias']);
    assert.equal((await vacation({ entitledDays: 20 })).event.gross, 1507.23);
    // O imposto do terço alto sai em separado, sem somar com o do mês.
    const high = await vacation({ manualGross: 9000 });
    assert.ok(discount(high.event, 'irrf')! > 0);
    assert.deepEqual(high.memory.discounts, alone.memory.discounts);
});

test('férias partidas: o terço proporcional segue os dias, com mínimo, máximo e saldo final', async () => {
    const parts = [await vacation(period(1, 12)), await vacation(period(2, 12, 12)), await vacation(period(3, 6, 24))];
    assert.deepEqual(parts.map(item => item.event.gross), [904.34, 904.34, 452.17]);
    assert.equal((await vacation(period(1, 10))).event.gross, 753.62);
    assert.deepEqual([parts[2].event.vacation!.paidDays, parts[2].event.vacation!.period], [6, 3]);
    await assert.rejects(vacation(period(1, 9)), /ao menos 10 dias/);
    await assert.rejects(vacation(period(2, 6, 12)), /só o saldo que completa as férias/);
    await assert.rejects(vacation(period(4, 10, 30)), /no máximo 3 períodos/);
    await assert.rejects(vacation(period(3, 10, 15)), /cada período anterior tem ao menos 10 dias/);
    await assert.rejects(vacation(period(2, 21, 10)), /somam 31 dias, mais que os 30/);
    await assert.rejects(vacation({ ...period(1, 20), entitledDays: 25 }), /30 ou 20/);
    await assert.rejects(vacation({ entitledDays: undefined }), /a quantos dias de férias você tem direito/);
    await assert.rejects(vacation(period(2, 10)), /dias já gozados nos períodos anteriores/);
});

test('base do terço: opções por parcela, mês de início e SPPREV só com a opção', async () => {
    const substitutions = [{ id: 1, positionId: 'assistente_juridico', workplace: 'geral' as const, step: '1', period: { modo: 'dias' as const }, quantity: 10 }];
    const standard = await vacation({}, { substitutions });
    assert.equal(standard.event.gross, 2260.85);
    const amount = standard.memory.parcels.find(item => item.id === 'substituicao')!.amount;
    const kept = await vacation({ included: { substituicao: true } }, { substitutions });
    assert.equal(kept.event.gross, Math.round((678254 + cents(amount)) / 3) / 100);
    const next = await vacation({ startDate: '2027-01-11' });
    assert.equal(next.event.vacation!.referenceCompetence, '2026-12');
    assert.match(pendency(next.memory, 'terco_ferias_tabela')!.message, /Não há tabela cadastrada para 01\/2027/);

    // Com a opção, a contribuição é a diferença entre a do mês com o terço e a do mês.
    const withPension = await vacation({ pension: true });
    const contribution = withPension.event.discounts[0];
    assert.equal(contribution.monthAmount, 849.85);
    const whole = [[1621, 11], [2553.58, 12], [4300.97, 14], [567.84, 16]].reduce((total, [base, rate]) => total + base * rate / 100, 0);
    assert.equal(contribution.amount, Math.round((whole - 849.85) * 100) / 100);
    assert.equal(pendency(withPension.memory, 'T-13'), undefined);
    assert.match(buildStateCivilMemoryItems(withPension.memory).map(item => item.text).join(' '), /já descontados no mês/);
});

test('terço de quem está só em comissão: INSS pela diferença, sem passar do teto', async () => {
    const input = { situation: 'so_comissao' as const, positionId: 'assistente_judiciario', step: '1', pension: undefined };
    const { memory, event } = await vacation({}, input);
    const month = memory.discounts.find(item => item.id === 'inss')!;
    assert.equal(event.discounts[0].label, 'INSS (férias)');
    assert.equal(event.discounts[0].monthAmount, month.amount);
    assert.ok(event.discounts[0].amount >= 0 && cents(month.amount) + cents(event.discounts[0].amount) <= 98809);
    assert.equal(pendency(memory, 'T-13'), undefined);
    assert.ok(pendency(memory, 'terco_ferias_contribuicao'));
});

test('abono de permanência: 100%, menor e informado, dentro do IAMSPE e do IRRF', async () => {
    const alone = await payroll({});
    const { memory } = await payroll({ permanence: {} });
    const paid = memory.parcels.find(item => item.id === 'abono_permanencia')!;
    assert.deepEqual([paid.amount, paid.percent, paid.percentBase], [849.85, 100, 849.85]);
    assert.deepEqual(memory.bases, { spprev: 6782.54, iamspe: 7632.39, irrf: 7632.39 });
    assert.deepEqual(memory.discounts[0], alone.memory.discounts[0]);
    const lower = await payroll({ permanence: { percent: 80 } });
    assert.equal(lower.memory.parcels.at(-1)!.amount, 679.88);
    const byConfig = await payroll({ permanence: {} }, patched(value => { value.state_civil_payroll_rules.permanence_allowance.versions[0].contribution_percent = 50; }));
    assert.equal(byConfig.memory.parcels.at(-1)!.amount, 424.93);
    const informed = await payroll({ permanence: { informedAmount: 900 } });
    assert.equal(informed.memory.parcels.at(-1)!.amount, 900);
    assert.match(pendency(informed.memory, 'abono_permanencia_limite')!.message, /limite do abono/);
    for (const percent of [0, 101, Number.NaN]) await assert.rejects(payroll({ permanence: { percent } }), /maior que 0 e até 100/);
});

test('abono: cargo com restrição exige regra anterior, e só vale para cargo efetivo', async () => {
    const agent = { positionId: 'agente_administrativo_judiciario' };
    await assert.rejects(payroll({ ...agent, permanence: {} }), /vedado para este cargo/);
    const { memory } = await payroll({ ...agent, permanence: { earlierRetirementRule: true } });
    assert.equal(memory.parcels.at(-1)!.amount, memory.discounts[0].amount);
    await assert.rejects(payroll({ situation: 'so_comissao', positionId: 'assistente_judiciario', step: '1', pension: undefined, permanence: {} }), /só para titular de cargo efetivo/);
});

test('abono no 13º e no terço: fora por padrão, com aviso e opção de incluir', async () => {
    const permanence = {};
    const both = await payroll({ permanence, thirteenth: settlement(), vacation: full() });
    assert.deepEqual(both.memory.events!.map(item => item.gross), [6782.54, 2260.85]);
    assert.deepEqual(pendency(both.memory, 'T-17')!.subjects, ['13º salário: Abono de permanência', 'Terço de férias: Abono de permanência']);
    const rows = buildStateCivilPayslipRows(both.memory);
    assert.equal(new Set(rows.map(row => row.label)).size, rows.length);
    assert.equal(rows.reduce((total, row) => total + (row.type === 'C' ? 1 : -1) * cents(row.value), 0), cents(both.result.netSalary));
    const included = { abono_permanencia: true };
    const chosen = await payroll({ permanence, thirteenth: settlement({ included }), vacation: full({ included }) });
    assert.deepEqual(chosen.memory.events!.map(item => [item.gross, item.bases.spprev]), [[7632.39, 6782.54], [2544.13, 0]]);
    assert.equal(pendency(chosen.memory, 'T-17'), undefined);
});

test('cadastro de férias e abono: sem os campos novos, só o evento é recusado', async () => {
    const old = patched(value => {
        const rules = value.state_civil_payroll_rules;
        delete rules.vacation.versions[0].entitlement_days;
        delete rules.permanence_allowance.versions[0].contribution_percent;
    });
    assert.equal((await payroll({}, old)).result.netSalary, 5149.84);
    await assert.rejects(vacation({}, {}, old), /ainda não cadastrados/);
    await assert.rejects(payroll({ permanence: {} }, old), /ainda não cadastrado/);
    for (const [block, change] of [['vacation', { month_day_divisor: 0 }], ['vacation', { third_divisor: 0 }], ['permanence_allowance', { contribution_percent: 101 }]] as const) {
        const rules = structuredClone(published.stateCivilPayroll!.rules);
        Object.assign(rules[block].versions[0], change);
        assert.throws(() => validateStateCivilConfig('state_civil_payroll_rules', rules), new RegExp(block));
    }
});

type LeaveCash = NonNullable<StateCivilPayrollInput['leaveCash']>;
const leave = (patch: StateCivilLeaveCashInput = {}): StateCivilLeaveCashInput => ({ days: 6, serviceNeed: true, ...patch });
async function leaveCash(items: LeaveCash, input: Partial<StateCivilPayrollInput> = {}, config = published) {
    const calculated = await payroll({ ...input, leaveCash: items }, config);
    return { ...calculated, events: calculated.memory.events! };
}
const MONTH = ['gross', 'bases', 'discounts', 'parcels', 'incomeTaxDeductions'] as const;

test('licença-prêmio e férias em dinheiro: dias, terço e nenhum desconto quando faltou gozo por necessidade do serviço', async () => {
    const alone = await payroll({});
    const { memory, result, events } = await leaveCash({ licenca_premio: leave(), ferias: leave({ days: 5, thirdPaid: false }) });
    assert.deepEqual(events.map(item => [item.label, item.gross, item.net]), [['Licença-prêmio em dinheiro', 1356.51, 1356.51], ['Férias em dinheiro', 1507.23, 1507.23]]);
    assert.ok(events.every(item => item.discounts.every(row => row.amount === 0)));
    for (const key of MONTH) assert.deepEqual(memory[key], alone.memory[key], key);
    assert.equal(cents(result.netSalary), cents(alone.result.netSalary) + 135651 + 150723);
    assert.equal((await leaveCash({ ferias: leave({ days: 5, thirdPaid: true }) })).events[0].gross, 1130.42);
    assert.deepEqual(pendency(memory, 'T-18')!.subjects, ['Licença-prêmio em dinheiro', 'Férias em dinheiro']);
    assert.equal(memory.definitive, false);
    assert.match(pendency(memory, 'pecunia_licenca_iamspe')!.message, /não desconta IAMSPE/);
    // Substituição e abono começam fora da base, com opção de incluir.
    const { events: [withAllowance] } = await leaveCash({ licenca_premio: leave() }, { permanence: {} });
    assert.equal(withAllowance.gross, 1356.51);
    const { events: [chosen] } = await leaveCash({ licenca_premio: leave({ included: { abono_permanencia: true } }) }, { permanence: {} });
    assert.equal(chosen.gross, 1526.48);
});

test('verba em dinheiro sem necessidade do serviço: imposto somado ao do mês, sem mudar o mês', async () => {
    const alone = await payroll({});
    const { memory, events } = await leaveCash({ licenca_premio: leave({ serviceNeed: false }), ferias: leave({ days: 6, thirdPaid: true, serviceNeed: false }) });
    const tax = (item: Event) => item.discounts.find(row => row.id === 'irrf')!;
    // (6.782,54 + 1.356,51 − 849,85) × 27,5% − 908,73 = 1.095,80; menos 647,20 do mês.
    assert.deepEqual([tax(events[0]).amount, tax(events[0]).monthAmount], [448.6, 647.2]);
    // A segunda verba soma com o mês e com a primeira.
    assert.deepEqual([tax(events[1]).amount, tax(events[1]).monthAmount], [373.04, 1095.8]);
    for (const key of MONTH) assert.deepEqual(memory[key], alone.memory[key], key);
    assert.match(buildStateCivilMemoryItems(memory).map(item => item.text).join(' ').replace(/\u00a0/g, ' '), /imposto R\$ 1\.095,80, menos R\$ 647,20 já descontados no mês/);
    // Quem está só em comissão não paga INSS sobre a verba indenizada.
    const only = { situation: 'so_comissao' as const, positionId: 'assistente_judiciario', step: '1', pension: undefined };
    assert.equal(discount((await leaveCash({ licenca_premio: leave({ serviceNeed: false }) }, only)).events[0], 'inss'), 0);
});

test('verba em dinheiro: valor informado e respostas que faltam', async () => {
    const { events: [manual] } = await leaveCash({ licenca_premio: { manualGross: 2000, serviceNeed: true } });
    assert.deepEqual([manual.gross, manual.manual, manual.leaveCash], [2000, true, undefined]);
    for (const days of [undefined, 0, -1, 2.5]) await assert.rejects(leaveCash({ licenca_premio: leave({ days }) }), /quantos dias serão pagos/);
    await assert.rejects(leaveCash({ licenca_premio: leave({ serviceNeed: undefined }) }), /necessidade do serviço/);
    await assert.rejects(leaveCash({ ferias: leave() }), /terço destas férias já foi pago/);
    await assert.rejects(leaveCash({ licenca_premio: leave({ manualGross: -1 }) }), /inválido/);
});

const percentual = (patch: Partial<NonNullable<StateCivilPayrollInput['alimony']>> = {}) => ({ mode: 'percentual' as const, percent: 30, amount: 0, ...patch });
const monthly = (memory: StateCivilPayrollMemory, id: string) => memory.discounts.find(item => item.id === id)?.amount ?? 0;

test('pensão sem título é só desconto; com título, reduz o imposto', async () => {
    const without = await payroll({ alimony: percentual({ hasLegalTitle: false }) });
    // (6.782,54 − 849,85 − 647,20) × 30%
    assert.equal(monthly(without.memory, 'pensao_alimenticia'), 1585.65);
    assert.equal(monthly(without.memory, 'irrf'), 647.2);
    assert.equal(without.memory.incomeTaxDeductions.pensaoAlimenticia, undefined);
    assert.equal(cents(without.result.netSalary), 514984 - 158565);

    const { memory, result } = await payroll({ alimony: percentual({ hasLegalTitle: true }) });
    const [amount, tax] = [monthly(memory, 'pensao_alimenticia'), monthly(memory, 'irrf')];
    assert.ok(tax < 647.2 && amount > 1585.65);
    assert.equal(cents(amount), Math.round((678254 - 84985 - cents(tax)) * 0.3));
    assert.equal(memory.incomeTaxDeductions.pensaoAlimenticia, amount);
    assert.equal(result.incomeTaxMemory!.mensal!.deducoes.pensaoAlimenticia, amount);
    assert.equal(monthly(memory, 'spprev'), 849.85);
    // O mesmo valor, fixo e com título, dá o mesmo imposto.
    const fixed = await payroll({ alimony: { mode: 'fixo', amount, hasLegalTitle: true } });
    assert.equal(monthly(fixed.memory, 'irrf'), tax);
    const open = await payroll({ alimony: percentual() });
    assert.equal(monthly(open.memory, 'irrf'), 647.2);
    assert.match(pendency(open.memory, 'pensao_alimenticia_titulo')!.message, /reduz o Imposto de Renda/);
    assert.equal(open.memory.definitive, false);
});

test('base da pensão: padrão da configuração, com aviso até a pessoa revisar', async () => {
    const alimony = percentual({ hasLegalTitle: false });
    const { memory } = await payroll({ alimony });
    assert.deepEqual(pendency(memory, 'T-22')!.subjects, ['Pensão alimentícia']);
    assert.deepEqual(memory.alimony!.composition!.deductions.map(row => [row.key, row.included]), [['irrf', true], ['spprev', true], ['iamspe', false]]);
    const reviewed = await payroll({ alimony: { ...alimony, included: { irrf: false, iamspe: true }, otherBase: 100, otherDeductions: 50 } });
    assert.equal(monthly(reviewed.memory, 'pensao_alimenticia'), Math.round((678254 - 84985 - 13565 + 5000) * 0.3) / 100);
    assert.equal(pendency(reviewed.memory, 'T-22'), undefined);
    const byConfig = await payroll({ alimony }, patched(value => { value.state_civil_payroll_rules.alimony.versions[0].included_default.irrf = false; }));
    assert.equal(monthly(byConfig.memory, 'pensao_alimenticia'), 1779.81);
});

test('pensão no 13º, no terço e na verba em dinheiro: cada uma na sua linha e no imposto do evento', async () => {
    const input = { thirteenth: settlement({ advanceReceived: 3391.27 }), vacation: full(), leaveCash: { licenca_premio: leave() } };
    const alone = await payroll({ alimony: percentual({ hasLegalTitle: true }) });
    const { memory, result } = await payroll({ ...input, alimony: percentual({ hasLegalTitle: true }) });
    for (const key of MONTH) assert.deepEqual(memory[key], alone.memory[key], key);
    const [year, third, cash] = memory.events!;
    // O 13º inteiro tem a mesma base do mês, e a antecipação não reduz a pensão nem sai duas vezes.
    assert.equal(discount(year, 'pensao_alimenticia'), monthly(alone.memory, 'pensao_alimenticia'));
    assert.equal(discount(year, 'irrf'), monthly(alone.memory, 'irrf'));
    assert.equal(discount(year, 'antecipacao_13'), 3391.27);
    assert.match(pendency(memory, 'decimo_terceiro_pensao')!.message, /13º inteiro/);
    assert.equal(discount(third, 'pensao_alimenticia'), Math.round((226085 - cents(discount(third, 'irrf')!)) * 0.3) / 100);
    assert.equal(discount(cash, 'pensao_alimenticia'), undefined);
    assert.deepEqual(memory.alimony!.composition!.extraPays.map(row => [row.key, row.included]), [['decimo_terceiro', true], ['terco_ferias', true], ['pecunia_licenca', false]]);
    const rows = buildStateCivilPayslipRows(memory);
    assert.equal(new Set(rows.map(row => row.label)).size, rows.length);
    assert.equal(rows.reduce((total, row) => total + (row.type === 'C' ? 1 : -1) * cents(row.value), 0), cents(result.netSalary));

    const included = { terco_ferias: false, pecunia_licenca: true };
    const chosen = await payroll({ ...input, alimony: percentual({ hasLegalTitle: true, included }) });
    assert.equal(discount(chosen.memory.events![1], 'pensao_alimenticia'), undefined);
    assert.equal(discount(chosen.memory.events![2], 'pensao_alimenticia'), 406.95);
    // Parte já descontada na antecipação sai uma vez, e o imposto não muda.
    const paid = await payroll({ alimony: percentual({ hasLegalTitle: true }), thirteenth: settlement({ advanceReceived: 3391.27, alimonyPaid: 500 }) });
    assert.equal(cents(discount(paid.memory.events![0], 'pensao_alimenticia')!), cents(discount(year, 'pensao_alimenticia')!) - 50000);
    assert.equal(discount(paid.memory.events![0], 'irrf'), discount(year, 'irrf'));
    assert.equal(pendency(paid.memory, 'decimo_terceiro_pensao'), undefined);
    await assert.rejects(payroll({ alimony: percentual(), thirteenth: settlement({ advanceReceived: 3391.27, alimonyPaid: 5000 }) }), /passa da pensão sobre o 13º inteiro/);
});

test('pensão sobre verba tributada em dinheiro: imposto do conjunto, com a pensão dos dois', async () => {
    const alimony = percentual({ hasLegalTitle: true, included: { pecunia_licenca: true } });
    const { memory, events: [event] } = await leaveCash({ licenca_premio: leave({ serviceNeed: false }) }, { alimony });
    const [amount, tax] = [discount(event, 'pensao_alimenticia')!, discount(event, 'irrf')!];
    assert.equal(cents(amount), Math.round((135651 - cents(tax)) * 0.3));
    const { tabelaIR } = resolveStateReferences(published, '2026-12');
    const pension = cents(monthly(memory, 'pensao_alimenticia')) + cents(amount);
    const whole = calculateStateMonthlyIncomeTax({ agencyConfig: published, tabelaIR } as any, 678254 + 135651, 84985, 0, { alimonyDeductionCents: pension });
    assert.equal(cents(monthly(memory, 'irrf')) + cents(tax), whole.taxCents);
    assert.ok(tax > 0 && tax < 448.6);
});

test('pensão: valor fixo só no mês, respostas em branco e cadastro sem os campos novos', async () => {
    const { memory } = await payroll({ alimony: { mode: 'fixo', amount: 900, hasLegalTitle: false }, vacation: full() });
    assert.equal(monthly(memory, 'pensao_alimenticia'), 900);
    assert.equal(discount(memory.events![0], 'pensao_alimenticia'), undefined);
    assert.match(pendency(memory, 'pensao_alimenticia_eventos')!.message, /só na folha do mês/);
    const advance = await payroll({ alimony: percentual(), thirteenth: { part: 'antecipacao' } }, published, '2026-10');
    assert.deepEqual(advance.memory.events![0].discounts, []);
    assert.match(pendency(advance.memory, 'decimo_terceiro_pensao')!.message, /descontada no acerto/);
    for (const percent of [undefined, 0, -5, 101]) await assert.rejects(payroll({ alimony: percentual({ percent }) }), /maior que 0 e até 100/);
    await assert.rejects(payroll({ alimony: { mode: 'fixo', amount: 0 } }), /informe o valor mensal/);
    await assert.rejects(payroll({ alimony: { mode: 'fixo', amount: -10 } }), /inválido/);

    const old = patched(value => {
        delete value.state_civil_payroll_rules.alimony;
        delete value.state_civil_payroll_rules.leave_cash.optional_rubrics;
    });
    assert.equal((await payroll({}, old)).result.netSalary, 5149.84);
    await assert.rejects(payroll({ alimony: percentual() }, old), /regra ainda não cadastrada/);
    await assert.rejects(leaveCash({ licenca_premio: leave() }, {}, old), /composição ainda não cadastrada/);
    const broken = (patch: (rules: any) => void) => {
        const rules = structuredClone(published.stateCivilPayroll!.rules);
        patch(rules);
        return () => validateStateCivilConfig('state_civil_payroll_rules', rules);
    };
    assert.throws(broken(rules => { rules.leave_cash.optional_rubrics = ['nao_existe']; }), /leave_cash/);
    assert.throws(broken(rules => { rules.leave_cash.versions[0].month_day_divisor = 0; }), /leave_cash/);
    assert.throws(broken(rules => { rules.alimony.versions[0].included_default.irrf = 'sim'; }), /alimony/);
});
