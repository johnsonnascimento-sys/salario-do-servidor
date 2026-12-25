import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { withMilitaryDefaults } from '../src/services/agency/adapters/militaryStateToParams';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import {
    changeMilitaryThirteenth,
    changeMilitaryVacation,
    restoreMilitaryExtra,
    selectThirteenthParts,
    thirteenthParts,
} from '../src/services/agency/engine/modules/militaryExtraInputs';
import { countThirteenthTwelfths } from '../src/services/agency/engine/modules/militaryThirteenthTwelfths';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import type { MilitaryInputs, MilitaryThirteenthInput, MilitaryVacationInput } from '../src/types/militaryPayroll';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';
import { militaryAuditRows, militaryExtraPays } from '../src/utils/militaryPayslip';
import { cloneMilitarySnapshotForNewSimulation } from '../src/utils/militarySnapshot';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

/*
 * Valores esperados calculados à mão, em reais, a partir da tabela:
 * Soldado: padrão 2.260,10 (até 03/2026) e 2.486,11 (desde 04/2026); RETP igual ao padrão; insalubridade 785,67.
 * Permanente em 12/2026: 4.972,22. Folha: 5.757,89. Capitão: padrão 7.911,55 (hora-aula CFO 2,5% = 197,78875).
 */
const config = mapEffectiveConfigToCourtConfig(militaryEffectiveConfig(path => readFileSync(path, 'utf8')) as any);
const engine = new AgencyCalculationEngine();
const cents = (value: number) => Math.round((value + Number.EPSILON) * 100);

async function run(military: Partial<MilitaryInputs>, patch: Record<string, any> = {}) {
    const base = withMilitaryDefaults({ ...INITIAL_STATE, anoRef: 2026, mesRef: 'DEZEMBRO', cargo: 'praca', padrao: 'Soldado', ...patch }, config);
    const state = { ...base, military: { ...base.military!, hazardPay: true, medicalAssistance: true, ...military } };
    const result = await engine.calculateTotal(mapStateToAgencyParams(state, 'pmesp', config));
    const memory = result.breakdown.militaryPayrollMemory!;
    return { state, result, memory, thirteenth: memory.thirteenth!, vacation: memory.vacation!, pending: memory.pendingWarnings ?? [] };
}
const advance = (more: Partial<MilitaryThirteenthInput> = {}) => ({ thirteenth: { part: 'adiantamento' as const, ...more } });
const settle = (more: Partial<MilitaryThirteenthInput> = {}) => ({ thirteenth: { part: 'acerto' as const, ...more } });
const leave = (more: Partial<MilitaryVacationInput> = {}) => ({ vacation: { days: 30, ...more } });
const debit = (extra: { lines: { label: string; debit?: number }[] }, label: string) =>
    extra.lines.find(line => line.label === label)?.debit ?? 0;
const has = (warnings: string[], pattern: RegExp) => warnings.some(text => pattern.test(text));

const OFFICER = { cargo: 'oficial', padrao: 'Capitão' };
const teachingClass = (hours: number) => ({
    teachingClasses: [{ id: 'a', date: '2026-12-02', courseName: 'CFO', level: 'cfo' as const, hours, designationAct: 'BG 1/2026' }],
});

test('1ª parte: metade das permanentes do mês anterior, sem variáveis nem IRRF', async () => {
    const december = await run(advance());
    assert.deepEqual(december.thirteenth.lines, [{ label: '13º, 1ª parte', credit: 2486.11 }]);
    assert.equal(december.result.incomeTaxMemory?.thirteenth, undefined);
    assert.equal(december.thirteenth.pension, undefined);
    assert.ok(has(december.pending, /Previdência: retida só no acerto/));

    // Reajuste de 04/2026: a base é a de março, 2 × 2.260,10.
    const april = await run(advance(), { mesRef: 'ABRIL' });
    assert.deepEqual([april.thirteenth.referenceCompetence, april.thirteenth.gross], ['2026-03', 2260.10]);
    // Quinquênio é permanente: (4.972,22 + 248,61) / 2 = 2.610,415.
    assert.equal((await run({ servicePeriods: 1, ...advance() })).thirteenth.gross, 2610.42);
    assert.equal((await run(advance({ previousMonthBase: 5000 }))).thirteenth.gross, 2500);
});

test('1ª parte paga em 2025 sofre previdência; em 2026, não (Decretos nº 42.564/1997 e nº 70.310/2025)', async () => {
    // A configuração de teste não tem a tabela de IR de 2025; antecipar a de 2026 não afeta estas contas.
    const effective: any = militaryEffectiveConfig(path => readFileSync(path, 'utf8'));
    effective.ir_deduction['2026'].valid_from = '2025-07-01';
    const config2025 = mapEffectiveConfigToCourtConfig(effective);
    const in2025 = async (competencia: string, militaryThirteenth: MilitaryThirteenthInput) => (await engine.calculateTotal({
        agencyConfig: config2025, orgSlug: 'pmesp', competencia, periodo: 0, tabelaIR: '2026', cargo: 'praca', padrao: 'Soldado',
        dependents: 0, discounts: 0, rubricasExtras: [], tipoCalculo: 'comum', manualFerias: false, ferias1_3: 0, militaryThirteenth,
    } as any)).breakdown.militaryPayrollMemory!.thirteenth!;
    const october = await in2025('2025-10', { part: 'adiantamento' });
    assert.equal(october.gross, 2260.10);
    assert.equal(debit(october, 'Previdência militar do 13º'), 237.31);
    assert.match(october.source, /42564/);
    // Acerto de 2025 abate a previdência que já saiu: 5.305,87 × 10,5% = 557,12.
    const december = await in2025('2025-12', { part: 'acerto' });
    assert.equal(december.gross, 5305.87);
    assert.deepEqual([december.pension?.totalAmount, december.pension?.advanceAmount, december.pension?.amount], [557.12, 237.31, 319.81]);
});

test('1ª parte única: férias ou aniversário depois do pagamento não geram outra', async () => {
    const { thirteenth, result } = await run(advance({ advanceReceived: 2486.11 }));
    const plain = await run({});
    assert.deepEqual([thirteenth.gross, thirteenth.lines.length, thirteenth.advanceAmount], [0, 0, 2486.11]);
    assert.equal(result.netSalary, plain.result.netSalary);
});

test('Avos: 14, 15 e 16 dias, ingresso, saída e afastamento sem vencimentos', async () => {
    const months = (input: Parameters<typeof countThirteenthTwelfths>[1]) => countThirteenthTwelfths(2026, input, 15).countedMonths.length;
    assert.deepEqual(['2026-03-18', '2026-03-17', '2026-03-16'].map(startDate => months({ startDate })), [9, 10, 10]);
    assert.deepEqual(['2026-10-14', '2026-10-15', '2026-10-16'].map(endDate => months({ endDate })), [9, 10, 10]);
    // Março fica com 15 dias de serviço e conta; abril e maio, não.
    assert.equal(months({ unpaidPeriods: [{ id: 'u', start: '2026-03-16', end: '2026-05-31' }] }), 10);
    // Afastamentos sobrepostos não descontam o mesmo dia duas vezes.
    assert.equal(months({ unpaidPeriods: [{ id: 'u', start: '2026-04-01', end: '2026-04-15' }, { id: 'v', start: '2026-04-10', end: '2026-04-15' }] }), 12);
    assert.throws(() => months({ startDate: '2026-08-01', endDate: '2026-07-01' }), /anterior ao ingresso/);

    // 4.972,22 × 9/12 = 3.729,165 e × 10/12 = 4.143,5167.
    assert.equal((await run(settle({ startDate: '2026-03-18' }))).thirteenth.permanentAmount, 3729.17);
    assert.equal((await run(settle({ startDate: '2026-03-17' }))).thirteenth.permanentAmount, 4143.52);

    // Ingresso em julho, sem 1ª parte: 2.486,11 + 785,67 × 6/12 = 2.878,95. Previdência 302,29.
    const july = await run(settle({ startDate: '2026-07-01', advanceReceived: 0 }));
    assert.equal(july.thirteenth.gross, 2878.95);
    assert.equal(july.thirteenth.pension?.amount, 302.29);
    assert.equal(july.result.incomeTaxMemory?.thirteenth?.impostoRetido, 0);
    assert.ok(has(july.pending, /ano incompleto/));

    // Saída em outubro: base do próprio mês da saída.
    const october = await run(settle({ endDate: '2026-10-20' }), { mesRef: 'OUTUBRO' });
    assert.deepEqual([october.thirteenth.twelfths, october.thirteenth.referenceCompetence, october.thirteenth.gross], [10, '2026-10', 4798.25]);

    // Afastamento de 16/03 ao fim do ano: 3/12 da base de março, antes do reajuste: 1.130,05 + 196,42.
    const away = await run(settle({ unpaidPeriods: [{ id: 'u', start: '2026-03-16', end: '2026-12-31' }] }));
    assert.deepEqual([away.thirteenth.twelfths, away.thirteenth.referenceCompetence, away.thirteenth.gross], [3, '2026-03', 1326.47]);
    await assert.rejects(run(settle({ unpaidPeriods: [{ id: 'u', start: '2026-01-01', end: '2026-12-31' }] })), /não há dias de serviço/);
});

test('Variáveis: o maior entre a média do ano e o mês, título a título', async () => {
    const hours = (annualQuantity: number) => [{ id: 'h', code: 'aulas' as const, level: 'cfo' as const, annualQuantity }];
    // 24 h no ano: 24 × 197,78875 / 12 = 395,58; em dezembro, 3 h = 593,37.
    const lowAverage = await run({ ...teachingClass(3), ...settle({ variables: hours(24) }) }, OFFICER);
    const byCode = (code: string, source = lowAverage) => source.thirteenth.variables.find(item => item.code === code)!;
    assert.deepEqual([byCode('aulas').average, byCode('aulas').referenceAmount, byCode('aulas').applied], [395.58, 593.37, 593.37]);
    // Resultados opostos na mesma folha: insalubridade pelo mês, aulas pela média (791,155 → 791,16).
    const opposite = await run({ ...teachingClass(3), ...settle({
        variables: [...hours(48), { id: 'i', code: 'insalubridade', annualQuantity: 6 }],
    }) }, OFFICER);
    assert.deepEqual([byCode('aulas', opposite).criterion, byCode('aulas', opposite).applied], ['media', 791.16]);
    assert.deepEqual([byCode('insalubridade', opposite).criterion, byCode('insalubridade', opposite).average, byCode('insalubridade', opposite).applied], ['mes_referencia', 392.84, 785.67]);
    assert.equal(opposite.thirteenth.gross, 17399.93);

    // Parcela que não está em dezembro entra pela média com o valor informado.
    const ended = await run({ hazardPay: false, hazardDegree: 'none', ...settle({ variables: [{ id: 'i', code: 'insalubridade', annualQuantity: 6, unitValue: 785.67 }] }) });
    assert.equal(ended.thirteenth.gross, 5365.06);
    await assert.rejects(run({ hazardPay: false, hazardDegree: 'none', ...settle({ variables: [{ id: 'i', code: 'insalubridade', annualQuantity: 6 }] }) }), /valor mensal atualizado/);
    await assert.rejects(run(settle({ variables: [{ id: 'i', code: 'insalubridade', annualQuantity: 13 }] })), /até 12 meses/);
    await assert.rejects(run(settle({ startDate: '2026-07-01', variables: [{ id: 'i', code: 'insalubridade', annualQuantity: 7 }] })), /até 6 meses/);

    // Substituição fora da folha: 4 meses de 600 = 200 de média; 500 no mês; previdência só se informada.
    const substitution = await run(settle({ variables: [{ id: 's', code: 'substituicao', annualQuantity: 4, unitValue: 600, referenceAmount: 500 }] }));
    assert.equal(substitution.thirteenth.gross, 6257.89);
    assert.equal(substitution.thirteenth.pension?.base, 5757.89);
    assert.ok(has(substitution.pending, /substituição: a previdência não foi descontada/i));

    // Ano incompleto: só a média, mesmo com o mês maior, e sem novos avos.
    const incomplete = await run(settle({ startDate: '2026-07-01', variables: [{ id: 'i', code: 'insalubridade', annualQuantity: 3 }] }));
    assert.deepEqual([incomplete.thirteenth.variables[0].applied, incomplete.thirteenth.variables[0].criterion], [196.42, 'media']);
});

test('Acerto: abate só o que foi pago e nunca fica negativo', async () => {
    const paid = async (advanceReceived?: number, more: Partial<MilitaryThirteenthInput> = {}) => (await run(settle({ advanceReceived, ...more }))).thirteenth;
    const [estimated, partial, equal, over] = [await paid(), await paid(2000), await paid(5757.89), await paid(6000)];
    assert.deepEqual([estimated.advanceAmount, estimated.advanceEstimated], [2486.11, true]);
    assert.deepEqual([debit(partial, '1ª parte do 13º, já paga'), partial.toCompensate], [2000, undefined]);
    assert.deepEqual([debit(equal, '1ª parte do 13º, já paga'), equal.toCompensate], [5757.89, undefined]);
    assert.deepEqual([debit(over, '1ª parte do 13º, já paga'), over.toCompensate], [5757.89, 242.11]);
    // Previdência e IRRF não mudam com o adiantamento: 604,58 e 295,72.
    for (const item of [estimated, partial, equal, over]) {
        assert.deepEqual([debit(item, 'Previdência militar do 13º'), debit(item, 'IRRF do 13º')], [604.58, 295.72]);
    }
    // Plano, § Entrega 4: R$ 3.000,00 devidos (2.486,11 de 6/12 + 6.166,68 / 12 = 513,89) e 1ª parte de 2.000, 3.000 e 3.500.
    for (const [received, left, separate] of [[2000, 1000, undefined], [3000, 0, undefined], [3500, 0, 500]] as const) {
        const { thirteenth } = await run({ hazardPay: false, hazardDegree: 'none', ...settle({
            startDate: '2026-07-01', advanceReceived: received, variables: [{ id: 's', code: 'substituicao', annualQuantity: 1, unitValue: 6166.68 }],
        }) });
        assert.deepEqual([thirteenth.gross, cents(thirteenth.gross - debit(thirteenth, '1ª parte do 13º, já paga')), thirteenth.toCompensate], [3000, left * 100, separate]);
    }
    const withheld = await paid(2486.11, { advancePensionWithheld: 700 });
    assert.deepEqual([withheld.pension?.amount, withheld.pensionToCompensate, debit(withheld, 'IRRF do 13º')], [0, 95.42, 295.72]);
});

test('Férias: um terço da base do início do gozo, proporcional aos dias', async () => {
    const amounts = [];
    for (const days of [30, 20, 15, 10]) amounts.push((await run(leave({ days }))).vacation.gross);
    assert.deepEqual(amounts, [1919.30, 1279.53, 959.65, 639.77]);
    // Início em março, pagamento em abril: usa a tabela de março (5.305,87 / 3).
    const march = await run(leave({ startDate: '2026-03-30' }), { mesRef: 'ABRIL' });
    assert.deepEqual([march.vacation.referenceCompetence, march.vacation.gross], ['2026-03', 1768.62]);
    assert.equal((await run(leave(), { mesRef: 'ABRIL' })).vacation.gross, 1919.30);
    for (const days of [0, 31, 10.5]) await assert.rejects(run(leave({ days })), /de 1 a 30 dias/);

    // Quem não contribui para a CBPM não recebe aviso sobre ela.
    const noCbpm = await run({ ...leave(), ...settle(), medicalAssistance: false });
    assert.ok(!has(noCbpm.pending, /P-05|P-06|CBPM/));
    const contributor = (await run({ ...leave(), ...settle() })).pending;
    assert.ok(has(contributor, /P-05/) && has(contributor, /P-06/));
});

test('Representação: incorporada é permanente; não incorporada é variável e fica fora do terço até confirmação', async () => {
    const entry = { id: 'r', organ: 'executivo' as const, act: 'ato', periodStart: '2015-01-01', mode: 'automatic' as const, executiveGroup: 'III', spprevIncluded: true };
    const current = { representations: [{ ...entry, kind: 'funcao_atual' as const }] };
    const unknown = await run({ ...current, ...settle(), ...leave() });
    const amount = unknown.memory.entrega3!.representation!.totalAmount;
    assert.ok(amount > 0);
    assert.equal(unknown.thirteenth.permanentBase, 4972.22);
    assert.equal(unknown.thirteenth.variables.find(item => item.code === 'representacao')?.applied, amount);
    assert.equal(unknown.vacation.base, 5757.89);
    assert.ok(has(unknown.pending, /representação não incorporada ficou fora/));
    const kept = await run({ ...current, ...leave({ representationKept: true }) });
    assert.equal(cents(kept.vacation.base), cents(5757.89) + cents(amount));
    assert.ok(!has((await run({ ...current, ...leave({ representationKept: false }) })).pending, /representação não incorporada ficou fora/));

    const incorporated = await run({
        representations: [{ ...entry, kind: 'decimos_incorporados', tenths: 10, incorporationDate: '2018-01-01' }], ...advance(), ...leave(),
    });
    assert.equal(cents(incorporated.thirteenth.permanentBase), cents(4972.22) + cents(amount));
    assert.equal(cents(incorporated.vacation.base), cents(5757.89) + cents(amount));
});

test('Bancas ficam fora do 13º e do terço com aviso (P-04); aulas ficam fora do terço', async () => {
    const board = { examBoards: [{ id: 'b', date: '2026-12-03', examName: 'CFS', designationId: 'D1', commanderGeneralDesignation: 'BG 2', level: 'cfs' as const, hours: 2 }] };
    const { thirteenth, vacation, pending } = await run({ ...board, ...teachingClass(3), ...settle(), ...leave() }, OFFICER);
    assert.equal(thirteenth.gross, 17202.14);
    assert.equal(vacation.base, 16608.77);
    assert.ok(has(pending, /13º: bancas e comissões ficaram fora/));
    assert.ok(has(pending, /férias: bancas e comissões ficaram fora/));
    assert.ok(has(pending, /férias: as aulas ficaram fora/));
});

test('Compensação orgânica: variável no 13º (LC nº 745/1993, art. 10) e mantida nas férias', async () => {
    const { thirteenth, vacation, memory } = await run({
        hazardPay: false, hazardDegree: 'none', ...settle(), ...leave(),
        organicCompensation: { active: true, role: 'piloto', phase: 'aquisicao_inicial', grantAct: 'BG 1', annualCycle: '2026-01/2026-12', currentCycleHours: 50 },
    });
    assert.equal(memory.entrega3?.organicCompensation?.amount, 1988.89);
    assert.deepEqual([thirteenth.permanentAmount, thirteenth.gross, vacation.gross], [4972.22, 6961.11, 2320.37]);
});

test('Folha, férias e 13º na mesma competência: três apurações, sem duplicar nem mudar o mês', async () => {
    const plain = await run({ servicePeriods: 1 });
    for (const part of [advance(), settle({ advanceReceived: 2610.42 })]) {
        const { state, result, memory, thirteenth, vacation } = await run({ servicePeriods: 1, ...part, ...leave({ days: 15 }) });
        assert.equal(result.breakdown.irrf, plain.result.breakdown.irrf);
        assert.equal(result.breakdown.pss, plain.result.breakdown.pss);
        assert.equal(memory.events?.length, 3);
        assert.ok(memory.events!.every(event => event.status === 'calculated'));
        const net = (lines: { credit?: number; debit?: number }[]) => lines.reduce((total, line) => total + cents(line.credit ?? 0) - cents(line.debit ?? 0), 0);
        assert.equal(cents(result.netSalary), cents(plain.result.netSalary) + net(thirteenth.lines) + net(vacation.lines));
        assert.equal(memory.events!.reduce((total, event) => total + cents(event.netAmount), 0), cents(result.netSalary));

        // Holerite, PDF e Excel usam estas linhas e esta memória.
        const effective = {
            ...state, vencimento: result.breakdown.vencimento ?? 0, gaj: result.breakdown.gaj ?? 0, pss: result.breakdown.pss ?? 0,
            irMensal: result.breakdown.irrf ?? 0, liquido: result.netSalary, totalBruto: result.totalGross, totalDescontos: result.totalDeductions,
            totalBeneficios: result.totalBenefits, incomeTaxMemory: result.incomeTaxMemory, militaryMemory: memory,
        };
        const { resultRows } = buildCalculatorResultRows(effective as any, config, 'pmesp');
        const sum = (type: 'C' | 'D') => resultRows.filter(row => row.type === type).reduce((total, row) => total + cents(row.value), 0);
        assert.deepEqual([sum('C'), sum('D')], [cents(result.totalGross), cents(result.totalDeductions)]);
        for (const line of [...thirteenth.lines, ...vacation.lines]) {
            assert.equal(resultRows.filter(row => row.label === line.label).length, 1, line.label);
        }
        const audit = militaryAuditRows(effective as any).map(row => row.join(' ')).join('\n');
        assert.match(audit, /13º salário/);
        assert.match(audit, /15\/30 dias/);
        assert.match(audit, /IRRF das férias/);
        assert.match(audit, /29439/);
    }
});

test('IRRF: cada apuração escolhe sozinha entre deduções legais e desconto simplificado', async () => {
    // Capitão: no 13º a previdência (1.743,92) passa de 607,20; no terço não há dedução legal.
    const { result } = await run({ ...settle(), ...leave() }, OFFICER);
    const { thirteenth, vacation } = result.incomeTaxMemory!;
    assert.deepEqual([thirteenth?.deducoes.metodoAplicado, thirteenth?.deducoes.deducoesLegais], ['legal', 1743.92]);
    assert.equal(vacation?.deducoes.metodoAplicado, 'simplificado');
    // Quatro dependentes (758,36) invertem a escolha nas férias.
    const dependents = await run({ ...leave() }, { ...OFFICER, dependentes: 4 });
    assert.equal(dependents.result.incomeTaxMemory?.vacation?.deducoes.metodoAplicado, 'legal');
    // Mês com dedução legal (630,68) e 13º de 6/12 com simplificado.
    const half = await run({ servicePeriods: 1, ...settle({ startDate: '2026-07-01' }) });
    assert.deepEqual([half.result.incomeTaxMemory?.mensal?.deducoes.metodoAplicado, half.result.incomeTaxMemory?.thirteenth?.deducoes.metodoAplicado], ['legal', 'simplificado']);
    // Soldado: 604,58 perde para 607,20. Terço abaixo de R$ 5.000,00 não tem imposto.
    const soldier = (await run({ ...settle(), ...leave() })).result.incomeTaxMemory!;
    assert.equal(soldier.thirteenth?.deducoes.metodoAplicado, 'simplificado');
    assert.equal(soldier.vacation?.impostoRetido, 0);
});

test('Editar, remover e desfazer um evento conserva os outros', async () => {
    const base = withMilitaryDefaults({ ...INITIAL_STATE, cargo: 'praca', padrao: 'Soldado' }, config).military!;
    const both: MilitaryInputs = { ...base, ...settle({ advanceReceived: 2000 }), ...leave({ days: 20 }), events: [
        { id: 'ferias-terco-2026-12', kind: 'ferias_terco', exerciseYear: 2026, referencePeriod: '2026-12', paymentDate: '2026-12-10', sourcePayer: 'estado_sp' },
    ] };
    const removed = { ...both, ...changeMilitaryVacation(both, undefined) };
    assert.deepEqual([removed.vacation, removed.events, removed.thirteenth], [undefined, [], both.thirteenth]);
    // O desfazer respeita o que mudou depois da remoção.
    const edited = { ...removed, ...changeMilitaryThirteenth(removed, { part: 'acerto', advanceReceived: 2500 }), servicePeriods: 3 };
    const restored = { ...edited, ...restoreMilitaryExtra(edited, both, 'vacation') };
    assert.deepEqual([restored.vacation, restored.thirteenth?.advanceReceived, restored.servicePeriods, restored.events], [both.vacation, 2500, 3, both.events]);

    // Escolha antiga (`payMode`) convive com a nova e é convertida ao editar.
    const legacy: MilitaryInputs = { ...base, payMode: 'natalina_2' };
    const mixed = { ...legacy, ...changeMilitaryVacation(legacy, { days: 30 }) };
    const memory = (await run(mixed)).memory;
    assert.equal(memory.thirteenth?.part, 'acerto');
    assert.equal(memory.vacation?.days, 30);
    assert.equal(changeMilitaryThirteenth(mixed, undefined).payMode, 'mensal');
    const vacationLegacy: MilitaryInputs = { ...base, payMode: 'ferias' };
    assert.equal(changeMilitaryThirteenth(vacationLegacy, { part: 'acerto' }).payMode, 'ferias');
});

test('Holerite salvo antes da Entrega 4: memória continua legível e o clone vira nova simulação', async () => {
    const legacy = (tipo: 'ferias' | '13') => militaryExtraPays({ extra: { label: 'x', lines: [], notes: [], source: '', incomeTax: { tipo } } } as any);
    assert.ok(legacy('ferias').vacation && !legacy('ferias').thirteenth);
    assert.ok(legacy('13').thirteenth && !legacy('13').vacation);
    const { state } = await run({ payMode: 'natalina_1', ...leave() });
    const clone = cloneMilitarySnapshotForNewSimulation(state as any, '2026-12');
    const kinds = (clone.military?.events ?? []).map(event => event.kind);
    assert.deepEqual(kinds, ['folha_mensal', 'decimo_adiantamento', 'ferias_terco']);
});

test('Revisão independente: ano com 12 avos e serviço incompleto usa a média', async () => {
    // Ingresso em 10/01 ou dez dias sem vencimentos: 12 avos, mas a insalubridade de 6 meses fica em 785,67 × 6/12 = 392,84.
    const variables = [{ id: 'i', code: 'insalubridade' as const, annualQuantity: 6 }];
    for (const service of [
        { startDate: '2026-01-10' },
        { unpaidPeriods: [{ id: 'u', start: '2026-05-01', end: '2026-05-10' }] },
        { endDate: '2026-12-20' },
    ]) {
        const { thirteenth, pending } = await run(settle({ ...service, variables, advanceReceived: 2486.11 }));
        assert.deepEqual([thirteenth.twelfths, thirteenth.variables?.[0].applied, thirteenth.variables?.[0].criterion], [12, 392.84, 'media']);
        assert.ok(has(pending, /ano incompleto/));
    }
    const full = await run(settle({ variables, advanceReceived: 2486.11 }));
    assert.equal(full.thirteenth.variables?.[0].applied, 785.67);
});

test('Revisão independente: cessação da compensação orgânica não bloqueia 13º nem férias do mês anterior', async () => {
    const organicCompensation = {
        active: true, role: 'tripulante', phase: 'cessacao', grantAct: 'BG 1', annualCycle: '2025/2026',
        annualHours: 10, previousCycleHours: 10, nextCycleStart: '2026-12',
    } as any;
    const first = await run({ organicCompensation, ...advance() });
    assert.equal(first.thirteenth.gross, 2486.11);
    // Em novembro ainda havia compensação orgânica, e não insalubridade.
    const vacation = await run({ organicCompensation, ...leave({ startDate: '2026-11-20' }) });
    assert.equal(vacation.memory.hazardPay.amount, 785.67);
    assert.ok(has(vacation.pending, /compensação orgânica no lugar da insalubridade/));
    assert.notEqual(vacation.vacation.base, 5757.89);
    assert.ok(vacation.vacation.base > 4972.22);
});

test('Revisão independente: valor suposto aparece como líquido não definitivo', async () => {
    const history = { variables: [{ id: 'i', code: 'insalubridade' as const, annualQuantity: 12 }] };
    const blank = await run(settle({ advanceReceived: 2486.11, ...history }));
    assert.ok(has(blank.pending, /supõe que a 1ª parte não teve desconto de previdência/));
    const informed = await run(settle({ advanceReceived: 2486.11, advancePensionWithheld: 0, ...history }));
    assert.deepEqual(informed.pending.filter(text => text.startsWith('13º') && !/P-05/.test(text)), []);
    assert.ok(has((await run(settle({ advanceReceived: 2486.11 }))).pending, /sem o total do ano/));
    assert.ok(has((await run(settle({ variables: [{ id: 'i', code: 'insalubridade', annualQuantity: 0 }], startDate: '2026-07-01' }))).pending, /ela ficou fora/));

    // Saída no mês da folha: a folha mensal é integral e o aviso diz isso.
    const leaving = await run(settle({ endDate: '2026-10-20' }), { mesRef: 'OUTUBRO' });
    assert.ok(has(leaving.pending, /supõe 10\/2026 trabalhado por inteiro/));
    // Afastamento até o fim do ano não supõe serviço em dezembro.
    const away = await run(settle({ unpaidPeriods: [{ id: 'u', start: '2026-06-20', end: '2026-12-31' }] }), { mesRef: 'JUNHO' });
    assert.equal(away.thirteenth.twelfths, 6);
    assert.ok(!has([...away.pending, ...away.thirteenth.notes], /serviço até o fim do ano/));
    // Saída futura em dezembro usa a tabela de dezembro, já reajustada.
    const future = await run(settle({ endDate: '2026-12-20', advanceReceived: 0 }), { mesRef: 'MARÇO' });
    assert.equal(future.thirteenth.permanentAmount, 4972.22);

    const manualRubrics = [{ id: 'r', descricao: 'Representação', valor: 1000, tipo: 'C', categoria: 'representacao_nao_incorporada' }] as any;
    assert.ok(has((await run({ manualRubrics, ...settle(), ...leave() })).pending, /rubrica avulsa ficou fora/));
    assert.ok(has((await run(leave({ startDate: '2031-02-10' }))).pending, /Confira a data/));
    assert.ok(!has((await run(leave({ startDate: '2027-01-10' }))).pending, /Confira a data/));
});

test('Personalizar cálculo: parcela desmarcada, outras parcelas, rubrica por escolha e valor do holerite', async () => {
    // 1ª parte sem o RETP: metade de 2.486,11; com R$ 1.000 de outras parcelas: (4.972,22 + 1.000) / 2.
    assert.equal((await run(advance({ included: { retp: false } }))).thirteenth.gross, 1243.06);
    assert.equal((await run(advance({ otherBase: 1000 }))).thirteenth.gross, 2986.11);

    const rubric = { manualRubrics: [{ id: 'c1', tipo: 'C' as const, descricao: 'Diferença', valor: 300, incideIR: true, incidePrevidencia: false, incideAssistenciaMedica: false }] };
    const unmarked = await run({ ...rubric, ...leave() });
    assert.equal(unmarked.vacation.composition?.find(row => row.key === 'avulsa:c1')?.included, false);
    const marked = await run({ ...rubric, ...leave({ included: { 'avulsa:c1': true } }) });
    assert.equal(cents(marked.vacation.base), cents(unmarked.vacation.base) + 30000);

    const noHazard = await run(leave({ included: { insalubridade: false } }));
    assert.equal(noHazard.vacation.gross, 1657.41);
    assert.ok(has(noHazard.pending, /composição foi personalizada/));

    const manual = await run(leave({ manualGross: 2000 }));
    assert.deepEqual([manual.vacation.gross, manual.vacation.manual], [2000, true]);

    const settled = await run(settle({ included: { 'variavel:insalubridade': false }, advanceReceived: 0 }));
    assert.equal(settled.thirteenth.gross, 4972.22);
    const informed = await run(settle({ manualGross: 6000, advanceReceived: 0 }));
    assert.deepEqual([informed.thirteenth.gross, informed.thirteenth.pension?.amount], [6000, 630]);
});

test('13º: marcar 1ª e 2ª parte paga o ano inteiro nesta folha', () => {
    const first = { part: 'adiantamento' as const };
    const both = selectThirteenthParts(first, true, true);
    assert.deepEqual([both.part, both.advanceReceived, thirteenthParts(both)], ['acerto', 0, { first: true, second: true }]);
    assert.deepEqual(thirteenthParts(selectThirteenthParts(both, false, true)), { first: false, second: true });
    assert.deepEqual(thirteenthParts(selectThirteenthParts(both, true, false)), { first: true, second: false });
});
