import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { mapMilitaryStateToParams, withMilitaryDefaults } from '../src/services/agency/adapters/militaryStateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { MEAL_SERVICE_PREVIOUS_MONTH, resolveMealServiceCompetence, toMealServiceInput } from '../src/services/agency/engine/modules/militaryMealService';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import type { MilitaryInputs } from '../src/types/militaryPayroll';
import { buildMilitaryMemoryItems, buildMilitaryPayslipRows } from '../src/utils/militaryPayslip';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

/*
 * Demonstrativo real de 01/2026, só com valores: Cabo, 3 quinquênios com insalubridade na base, 9 diárias de alimentação
 * de serviço em 12/2025, 1 dependente e pensão alimentícia judicial. Descontos particulares ficam fora.
 */
const effective: any = militaryEffectiveConfig(path => readFileSync(path, 'utf8'));
const config = mapEffectiveConfigToCourtConfig(effective);
const engine = new AgencyCalculationEngine();
const ALIMONY = 1711.58;
const PAYSLIP: Partial<MilitaryInputs> = {
    hazardDegree: 'maximo', servicePeriods: 3, serviceOnHazard: true,
    mealShiftCounts: { '8-12': 9, '12-18': 0, '18-24': 0 },
    alimony: { amount: ALIMONY, hasLegalTitle: true },
};

async function run(military: Partial<MilitaryInputs>, patch: Record<string, any> = {}) {
    const base = withMilitaryDefaults({
        ...INITIAL_STATE, anoRef: 2026, mesRef: 'JANEIRO', cargo: 'praca', padrao: 'Cabo', dependentes: 1, ...patch,
    }, config);
    const state = { ...base, military: { ...base.military!, ...military } };
    const result = await engine.calculateTotal(mapMilitaryStateToParams(state, 'pmesp', config));
    const memory = result.breakdown.militaryPayrollMemory!;
    const calculated = {
        ...state, militaryMemory: memory, incomeTaxMemory: result.incomeTaxMemory, irMensal: result.breakdown.irrf,
        vencimento: result.breakdown.vencimento, gaj: result.breakdown.gaj,
    };
    return {
        result, memory, tax: result.incomeTaxMemory!.mensal!, irrf: result.breakdown.irrf, pending: memory.pendingWarnings ?? [],
        rows: buildMilitaryPayslipRows(calculated, config.militaryPayroll!), items: buildMilitaryMemoryItems(calculated),
    };
}
const mealCredit = (memory: Awaited<ReturnType<typeof run>>['memory']) =>
    memory.duty?.lines.find(line => line.benefit)?.credit;
const has = (texts: string[], pattern: RegExp) => texts.some(text => pattern.test(text));

test('demonstrativo de 01/2026: IRRF, alimentação e líquido iguais aos pagos', async () => {
    const { result, memory, tax, irrf, rows, pending } = await run(PAYSLIP);
    // Base 6.520,32 − 684,63 − 189,59 − 1.711,58 = 3.934,52; × 22,5% − 675,49 = 209,78; redutor 110,47.
    assert.equal(tax.deducoes.pensaoAlimenticia, ALIMONY);
    assert.equal(tax.deducoes.total, 2585.80);
    assert.equal(irrf, 99.31);
    assert.equal(mealCredit(memory), 333.18);
    assert.equal(memory.pension.amount, 684.63);
    assert.equal(result.netSalary, 4227.58);
    // O pagador trunca quinquênio (850,4775) e CBPM (130,4064).
    assert.equal(result.breakdown.quinquenios, 850.47);
    assert.equal(memory.medicalAssistance.amount, 130.40);
    assert.deepEqual(rows.filter(row => row.label === 'Pensão alimentícia'), [{ label: 'Pensão alimentícia', value: ALIMONY, type: 'D' }]);
    const total = (type: 'C' | 'D') => rows.filter(row => row.type === type).reduce((sum, row) => sum + Math.round(row.value * 100), 0);
    assert.deepEqual([total('C'), total('D')], [Math.round(result.totalGross * 100), Math.round(result.totalDeductions * 100)]);
    // Ressalva: o critério do mês do serviço.
    assert.deepEqual(pending, [
        'Diária de alimentação: calculada pela UFESP do mês do serviço (2025-12); o decreto não indica o mês. Pela UFESP do mês da folha, seriam R$ 345,78.',
    ]);
});

test('pensão: só reduz o IRRF com título; sem resposta, avisa', async () => {
    const without = await run({ ...PAYSLIP, alimony: undefined });
    const no = await run({ ...PAYSLIP, alimony: { amount: ALIMONY, hasLegalTitle: false } });
    const unanswered = await run({ ...PAYSLIP, alimony: { amount: ALIMONY } });
    const yes = await run(PAYSLIP);

    assert.deepEqual([without.irrf, no.irrf, unanswered.irrf], [533.48, 533.48, 533.48]);
    assert.equal(no.tax.deducoes.pensaoAlimenticia, undefined);
    assert.equal(Math.round((without.result.netSalary - no.result.netSalary) * 100), 171158);
    assert.equal(Math.round((yes.result.netSalary - no.result.netSalary) * 100), 53348 - 9931);
    assert.ok(!has(no.pending, /Pensão/) && !has(yes.pending, /Pensão/));
    assert.ok(has(unanswered.pending, /Sem a resposta, o valor não reduz o IRRF/));
    // Previdência e CBPM não mudam com a pensão.
    assert.deepEqual([yes.memory.pension.amount, yes.memory.medicalAssistance.amount], [without.memory.pension.amount, without.memory.medicalAssistance.amount]);
    assert.ok(has(yes.items.map(item => item.text), /Entra nas deduções legais do IRRF mensal/));
    assert.ok(has(no.items.map(item => item.text), /1\.711,58\. Não reduz o IRRF/));
});

test('pensão: avisa quando já existe um desconto avulso de pensão', async () => {
    const manual = (descricao: string) => [{ id: 'm', tipo: 'D' as const, descricao, valor: 900, incideIR: false, incidePrevidencia: false, incideAssistenciaMedica: false }];
    const alimony = { amount: 900, hasLegalTitle: true };
    assert.ok(has((await run({ alimony, manualRubrics: manual('Pensão Alimentícia') })).pending, /não está em dobro/));
    assert.ok(!has((await run({ alimony, manualRubrics: manual('Associação') })).pending, /em dobro/));
});

test('pensão: zero não lança, valor inválido e competência sem regra são recusados', async () => {
    const empty = await run({ alimony: { amount: 0 } });
    assert.equal(empty.memory.alimony, undefined);
    assert.ok(!has(empty.pending, /Pensão/));
    await assert.rejects(run({ alimony: { amount: Number.NaN, hasLegalTitle: true } }), /valor inválido/);
    await assert.rejects(run({ alimony: { amount: -1 } }), /valor inválido/);
    const noRule = mapEffectiveConfigToCourtConfig({ ...effective, military_payroll_rules: { ...effective.military_payroll_rules, alimony: undefined } });
    const state = withMilitaryDefaults({ ...INITIAL_STATE, anoRef: 2026, mesRef: 'JANEIRO', cargo: 'praca', padrao: 'Cabo' }, noRule);
    await assert.rejects(engine.calculateTotal(mapMilitaryStateToParams(
        { ...state, military: { ...state.military!, alimony: { amount: 100 } } }, 'pmesp', noRule)), /não há regra cadastrada/);
});

test('pensão: o desconto simplificado continua valendo quando é maior (Lei nº 9.250/1995, art. 4º, § 2º)', async () => {
    // Soldado sem quinquênio nem insalubridade: previdência de 474,62; com 100,00 de pensão, 574,62 < 607,20.
    const soldier = { cargo: 'praca', padrao: 'Soldado', dependentes: 0 };
    const small = await run({ hazardDegree: 'none', hazardPay: false, alimony: { amount: 100, hasLegalTitle: true } }, soldier);
    assert.equal(small.tax.deducoes.metodoAplicado, 'simplificado');
    assert.equal(small.tax.deducoes.total, 607.20);
    assert.ok(has(small.items.map(item => item.text), /desconto simplificado foi mais vantajoso/));
    const large = await run({ hazardDegree: 'none', hazardPay: false, alimony: { amount: 200, hasLegalTitle: true } }, soldier);
    assert.equal(large.tax.deducoes.metodoAplicado, 'legal');
    assert.equal(large.tax.deducoes.total, 674.62);
    // Pensão maior que o rendimento não gera base nem imposto negativo.
    const huge = await run({ alimony: { amount: 50000, hasLegalTitle: true } });
    assert.deepEqual([huge.tax.baseCalculo, huge.irrf], [0, 0]);
});

test('pensão: entra no IRRF com e sem DEJEM e não muda 13º nem férias', async () => {
    const extras: Partial<MilitaryInputs> = {
        ...PAYSLIP, dutyShifts: 5, thirteenth: { part: 'acerto' }, vacation: { days: 30 },
    };
    const december = { mesRef: 'DEZEMBRO' };
    const withAlimony = await run(extras, december);
    const withoutAlimony = await run({ ...extras, alimony: undefined }, december);
    assert.deepEqual(withAlimony.memory.thirteenth?.lines, withoutAlimony.memory.thirteenth?.lines);
    assert.deepEqual(withAlimony.memory.vacation?.lines, withoutAlimony.memory.vacation?.lines);
    assert.equal(withAlimony.result.incomeTaxMemory?.thirteenth?.deducoes.pensaoAlimenticia, undefined);
    assert.ok(has(withAlimony.pending, /parte sobre o 13º não foi calculada/));
    assert.ok(has(withAlimony.pending, /parte sobre o terço de férias não foi calculada/));
    const noDuty = await run({ ...PAYSLIP }, december);
    assert.equal(withAlimony.memory.duty?.dejemTaxImpact?.irrfWithoutDejem, noDuty.irrf);
    assert.equal(withAlimony.memory.duty?.dejemTaxImpact?.irrfWithDejem, withAlimony.irrf);
});

test('alimentação: a UFESP muda só na virada do ano, pelo mês do serviço', async () => {
    const meals = { mealShiftCounts: { '8-12': 9, '12-18': 0, '18-24': 0 } };
    const amount = async (mesRef: string, anoRef: number, extra: Partial<MilitaryInputs> = {}) =>
        mealCredit((await run({ ...meals, ...extra }, { mesRef, anoRef })).memory);
    // 9 × 37,02; 9 × 38,42; em 01/2027 ainda vale a UFESP de 2026.
    assert.equal(await amount('JANEIRO', 2026), 333.18);
    assert.equal(await amount('FEVEREIRO', 2026), 345.78);
    assert.equal(await amount('DEZEMBRO', 2026), 345.78);
    assert.equal(await amount('JANEIRO', 2026, { mealServiceCompetence: '2026-01' }), 345.78);
    assert.equal(await amount('MARÇO', 2026, { mealServiceCompetence: '2025-12' }), 333.18);
    // Virada para 2027: 9 × 38,42, com aviso, porque a UFESP da folha daria outro valor. No meio do ano, sem aviso.
    const january = await run(meals, { mesRef: 'JANEIRO', anoRef: 2027 });
    assert.equal(mealCredit(january.memory), 345.78);
    assert.ok(has(january.pending, /o decreto não indica o mês\. Pela UFESP do mês da folha, seriam R\$ 360,63/));
    assert.deepEqual((await run(meals, { mesRef: 'JUNHO' })).pending, []);
    const december = await run({ ...meals, mealServiceCompetence: '2025-12' });
    assert.equal(december.memory.duty?.mealSummary?.serviceCompetence, '2025-12');
    assert.match(december.memory.duty!.lines[0].label, /serviço 2025-12/);
    await assert.rejects(run({ ...meals, mealServiceCompetence: '2026-02' }), /não pode ser posterior/);
    await assert.rejects(run({ ...meals, mealServiceCompetence: '2025-06' }), /não há regra cadastrada/);
    await assert.rejects(run({ ...meals, mealServiceCompetence: '2025-13' }), /competência do serviço inválida/);
});

test('alimentação: holerite salvo sem o campo mantém o mês da folha', async () => {
    const saved = { hazardPay: true, medicalAssistance: true, servicePeriods: 0, serviceOnHazard: false, functionCode: '', payMode: 'mensal' as const,
        mealShift: '8-12', mealShifts: 9 };
    const state = withMilitaryDefaults({ ...INITIAL_STATE, anoRef: 2026, mesRef: 'JANEIRO', cargo: 'praca', padrao: 'Cabo', military: saved }, config);
    assert.equal(state.military?.mealServiceCompetence, undefined);
    const result = await engine.calculateTotal(mapMilitaryStateToParams(state, 'pmesp', config));
    assert.equal(result.breakdown.militaryPayrollMemory?.duty?.lines[0].credit, 345.78);

    const fresh = withMilitaryDefaults({ ...INITIAL_STATE, anoRef: 2026, mesRef: 'JANEIRO', cargo: 'praca', padrao: 'Cabo' }, config);
    assert.equal(fresh.military?.mealServiceCompetence, MEAL_SERVICE_PREVIOUS_MONTH);
    assert.equal(resolveMealServiceCompetence(fresh.military!, '2027-01'), '2026-12');
    assert.equal(resolveMealServiceCompetence({}, '2027-01'), '2027-01');
    // Escolher o mês anterior mantém o acompanhamento; outro mês fica fixo.
    assert.equal(toMealServiceInput('2026-12', '2027-01'), MEAL_SERVICE_PREVIOUS_MONTH);
    assert.equal(toMealServiceInput('', '2027-01'), MEAL_SERVICE_PREVIOUS_MONTH);
    assert.equal(toMealServiceInput('2026-11', '2027-01'), '2026-11');
});

test('DEJEM feita em 2025 e paga em 2026 usa a UFESP do serviço', async () => {
    // 2 turnos × 8 × 37,02 = 592,32.
    const { memory, pending } = await run({ dutyShifts: 2, dutyServiceCompetence: '2025-12' });
    assert.equal(memory.duty?.dejemGrossAmount, 592.32);
    // Valor conferido no Comunicado DICAR nº 88/2024: sem ressalva.
    assert.ok(!has(pending, /UFESP/));
});

test('turnos discriminados: a diária de alimentação é conferida no mês do serviço', async () => {
    const records = (mealMonth: string) => [
        { id: 'd1', date: '2026-01-10', shift: 'noite', kind: 'dejem' as const },
        { id: 'a1', date: `${mealMonth}-10`, shift: 'dia', kind: 'diaria_alimentacao' as const },
    ];
    const inputs = { dutyShifts: 1, mealShiftCounts: { '8-12': 1, '12-18': 0, '18-24': 0 } };
    const status = async (month: string) => (await run({ ...inputs, shiftRecords: records(month) as any })).memory.duty?.shiftConflicts?.status;
    assert.equal(await status('2025-12'), 'ok');
    assert.equal(await status('2026-01'), 'requires_discrimination');

    const totals = { dutyShifts: 2, mealShiftCounts: { '8-12': 5, '12-18': 0, '18-24': 0 } };
    const conflict = async (military: Partial<MilitaryInputs>, mesRef: string) =>
        (await run({ ...totals, ...military }, { mesRef })).memory.duty?.shiftConflicts?.status;
    // Meses diferentes, os dois informados: não há como cair no mesmo turno. Sem o mês da DEJEM, segue o pedido de detalhe.
    assert.equal(await conflict({ dutyServiceCompetence: '2026-12' }, 'DEZEMBRO'), 'ok');
    assert.equal(await conflict({}, 'DEZEMBRO'), 'requires_discrimination');
    assert.equal(await conflict({ dutyServiceCompetence: '2026-11' }, 'DEZEMBRO'), 'requires_discrimination');
    // Registro de alimentação de outro mês não discrimina os turnos do mês do serviço.
    assert.equal(await conflict({
        dutyServiceCompetence: '2026-02', mealServiceCompetence: '2026-02', dutyShifts: 1, mealShiftCounts: { '8-12': 1, '12-18': 0, '18-24': 0 },
        shiftRecords: [{ id: 'd1', date: '2026-02-10', shift: 'noite', kind: 'dejem' }, { id: 'a1', date: '2026-01-11', shift: 'dia', kind: 'diaria_alimentacao' }] as any,
    }, 'FEVEREIRO'), 'requires_discrimination');
});

test('pensão por percentual: base escolhida, IRRF estável, 13º e férias', async () => {
    // IRRF abatido da base e CBPM fora, por escolha da pessoa.
    const percentage = { amount: 0, mode: 'percentual' as const, percent: 30, hasLegalTitle: true, included: { irrf: true, cbpm: false } };
    const extras = { thirteenth: { part: 'acerto' as const }, vacation: { days: 30 } };
    const share = (base: number) => Math.floor(Math.round(base * 100) * 0.3 + 1e-6) / 100;
    const officer = { cargo: 'oficial', padrao: 'Coronel' };
    const { result, memory } = await run({ ...extras, alimony: percentage }, officer);
    const alimony = memory.alimony!;
    const sum = (rows: { amount: number; included: boolean }[]) =>
        rows.filter(row => row.included).reduce((total, row) => total + Math.round(row.amount * 100), 0) / 100;
    const { credits, deductions, base } = alimony.composition!;

    // Base = créditos marcados menos abatimentos, com o IRRF já reduzido pela própria pensão.
    assert.equal(base, Math.round((sum(credits) - sum(deductions)) * 100) / 100);
    assert.equal(alimony.amount, share(base));
    assert.equal(deductions.find(row => row.key === 'irrf')!.amount, result.incomeTaxMemory!.mensal!.impostoRetido);
    assert.equal(result.incomeTaxMemory!.mensal!.deducoes.pensaoAlimenticia, Math.round((alimony.amount + alimony.vacationAmount!) * 100) / 100);
    assert.ok(deductions.some(row => row.key === 'cbpm' && !row.included));

    const thirteenth = memory.thirteenth!;
    const line = (lines: { label: string; debit?: number }[], label: RegExp) => lines.find(item => label.test(item.label))?.debit ?? 0;
    assert.equal(line(thirteenth.lines, /Pensão alimentícia sobre o 13º/), alimony.thirteenthAmount);
    assert.equal(line(memory.vacation!.lines, /Pensão alimentícia sobre as férias/), alimony.vacationAmount);
    const vacationTax = result.incomeTaxMemory!.vacation!.impostoRetido;
    assert.equal(alimony.vacationAmount, share(memory.vacation!.gross - vacationTax));

    // Desmarcado, o 13º e as férias ficam sem pensão.
    const off = await run({ ...extras, alimony: { ...percentage, included: { ...percentage.included, decimo: false, ferias: false } } }, officer);
    assert.equal(off.memory.alimony!.thirteenthAmount, undefined);
    assert.equal(off.memory.alimony!.vacationAmount, undefined);
    // Sem a parte das férias, o IRRF do mês sobe; como aqui ele sai da base, a pensão do mês cai.
    assert.equal(off.result.incomeTaxMemory!.mensal!.deducoes.pensaoAlimenticia, off.memory.alimony!.amount);
    assert.ok(off.irrf > result.breakdown.irrf && off.memory.alimony!.amount < alimony.amount);

    const custom = await run({ alimony: { ...percentage, included: { padrao: false, irrf: false, cbpm: false }, otherBase: 100, otherDeductions: 50 } }, officer);
    const changed = custom.memory.alimony!.composition!;
    assert.equal(changed.base, Math.round((sum(changed.credits) + 100 - sum(changed.deductions) - 50) * 100) / 100);
    await assert.rejects(run({ alimony: { ...percentage, percent: 101 } }), /percentual inválido/);
});

test('demonstrativo de 01/2026: a pensão de 30% desconta previdência e CBPM, e não o IRRF', async () => {
    const { memory } = await run({
        ...PAYSLIP, alimony: { amount: 0, mode: 'percentual', percent: 30, hasLegalTitle: true },
    });
    // 6.520,32 − 684,63 − 130,40 = 5.705,29; × 30% = 1.711,587, truncado.
    assert.equal(memory.alimony!.composition!.base, 5705.29);
    assert.equal(memory.alimony!.amount, 1711.58);
});

/*
 * Demonstrativo real de 10/2026, só com valores: Cabo, 4 quinquênios e sexta-parte com insalubridade, 20 diárias de alimentação
 * de 09/2026, terço de férias de 11/2026, 1 dependente e pensão judicial de 30%. Descontos particulares ficam fora.
 */
const OCTOBER = { mesRef: 'OUTUBRO' };
const OCTOBER_PAYSLIP: Partial<MilitaryInputs> = {
    hazardDegree: 'maximo', servicePeriods: 4, serviceOnHazard: true, vacation: { days: 30 },
    mealShiftCounts: { '8-12': 20, '12-18': 0, '18-24': 0 },
    alimony: { amount: 0, mode: 'percentual', percent: 30, hasLegalTitle: true },
};

test('demonstrativo de 10/2026: sexta-parte, terço, pensão e líquido como na folha', async () => {
    const { result, memory, tax, irrf, rows, items, pending } = await run(OCTOBER_PAYSLIP, OCTOBER);
    assert.equal(result.breakdown.quinquenios, 1231.65);
    // Quinquênio numa linha e sexta-parte em duas, como na folha.
    assert.deepEqual(rows.filter(row => /quinqu|sexta/i.test(row.label)).map(row => row.value), [1231.65, 1100.70, 130.94]);
    assert.ok(has(items.map(item => item.text), /157,13 vêm da insalubridade/));
    assert.ok(has(items.map(item => item.text), /um sexto da insalubridade, R\$\s785,67 = R\$\s130,94/));
    // Duas rubricas na folha, truncadas uma a uma: 1.100,70 + 130,94.
    assert.equal(result.breakdown.sextaParte, 1231.64);
    assert.equal(memory.serviceTime!.sixthHazardRulePending, false);
    assert.equal(memory.vacation!.gross, 2873.85);
    assert.equal(mealCredit(memory), 768.40);
    assert.equal(result.totalGross, 12263.81);
    assert.equal(memory.pension.amount, 905.26);
    assert.equal(memory.medicalAssistance.amount, 172.43);
    assert.equal(memory.alimony!.composition!.base, 7543.87);
    assert.deepEqual([memory.alimony!.amount, memory.alimony!.vacationAmount], [2263.16, 862.15]);
    assert.equal(tax.deducoes.pensaoAlimenticia, 3125.31);
    // 4.401,40 × 22,5% − 675,49 = 314,825: a folha pagou 314,82, e a simulação arredonda para 314,83.
    assert.equal(tax.baseCalculo, 4401.40);
    assert.equal(irrf, 314.83);
    // Líquido do demonstrativo sem os descontos particulares: 7.745,99.
    assert.equal(result.netSalary, 7745.98);
    // O terço só tem a pensão como desconto: sem CBPM, sem previdência e isento na apuração própria.
    assert.deepEqual(memory.vacation!.lines.filter(line => line.debit).map(line => line.debit), [862.15]);
    assert.deepEqual(pending.filter(text => /sexta|previdência/i.test(text)), []);
    assert.ok(has(pending, /sem CBPM, como em um demonstrativo de 10\/2026/));
});

test('demonstrativo de 10/2026: as escolhas da pessoa prevalecem sobre os novos padrões', async () => {
    const { memory } = await run({ ...OCTOBER_PAYSLIP, vacation: { days: 30, medicalIncluded: true } }, OCTOBER);
    assert.equal(memory.vacation!.medical!.amount, 57.47);
    assert.equal(memory.alimony!.vacationAmount, 844.91);
    const old = await run({ ...OCTOBER_PAYSLIP, alimony: { ...OCTOBER_PAYSLIP.alimony!, included: { irrf: true, cbpm: false } } }, OCTOBER);
    assert.deepEqual(old.memory.alimony!.composition!.deductions.map(row => [row.key, row.included]), [['irrf', true], ['spprev', true], ['cbpm', false]]);
    // Sem título, a pensão não reduz nenhum imposto. Sem pensão sobre as férias, o mês deduz só a parte dele.
    const untitled = await run({ ...OCTOBER_PAYSLIP, alimony: { ...OCTOBER_PAYSLIP.alimony!, hasLegalTitle: false } }, OCTOBER);
    assert.equal(untitled.tax.deducoes.pensaoAlimenticia, undefined);
    const monthOnly = await run({ ...OCTOBER_PAYSLIP, alimony: { ...OCTOBER_PAYSLIP.alimony!, included: { ferias: false } } }, OCTOBER);
    assert.equal(monthOnly.tax.deducoes.pensaoAlimenticia, 2263.16);
    // A DEJEM do mesmo mês compara o imposto com e sem ela, sempre com a pensão inteira deduzida.
    const duty = await run({ ...OCTOBER_PAYSLIP, dutyShifts: 2, alimony: { ...OCTOBER_PAYSLIP.alimony! } }, OCTOBER);
    assert.equal(duty.memory.duty?.dejemTaxImpact?.irrfWithDejem, duty.irrf);
});
