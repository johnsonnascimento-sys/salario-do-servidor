import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const rawConfig = militaryEffectiveConfig(read);
const config = mapEffectiveConfigToCourtConfig(rawConfig as any);
const engine = new AgencyCalculationEngine();

const cargoOf = (padrao: string) => {
    if (['Comandante-Geral', 'Coronel', 'Tenente-Coronel', 'Major', 'Capitão', '1º Tenente', '2º Tenente'].includes(padrao)) return 'oficial';
    if (padrao.startsWith('Aspirante') || padrao.startsWith('Aluno-Oficial')) return 'praca_especial';
    return 'praca';
};

const calc = (padrao: string, extra: Record<string, any> = {}) =>
    engine.calculateTotal({
        agencyConfig: config,
        orgSlug: 'pmesp',
        competencia: extra.competencia ?? '2026-12',
        periodo: extra.periodo ?? 1,
        tabelaIR: '2026',
        cargo: cargoOf(padrao),
        padrao,
        dependents: 0,
        discounts: 0,
        rubricasExtras: [],
        tipoCalculo: 'comum',
        manualFerias: false,
        ferias1_3: 0,
        ...extra,
    } as any);

async function main() {
    const none = { militaryHazardDegree: 'none' };
    const rep = (o: Record<string, unknown>) => ({
        militaryRepresentations: [{ id: 'r', organ: 'executivo', kind: 'funcao_atual', act: 'ato', periodStart: '2020-01-01', mode: 'automatic', executiveGroup: 'III', ...o }],
    });
    const br = (id: string, o: Record<string, unknown> = {}) => ({ id, evaluatedYear: 2025, bimester: 1, mode: 'ubvs', informedUbvs: 20, effectiveDaysRatio: 1, ...o });
    const exam = { id: 'b', date: '2026-12-01', examName: 'X', designationId: 'd', commanderGeneralDesignation: 'ato', level: 'csp', hours: 10 };
    const warnings = (result: any): string => (result.breakdown.militaryPayrollMemory.pendingWarnings ?? []).join(' ');

    // Sem parcela pendente, não há ressalva.
    assert.equal((await calc('Soldado')).breakdown.militaryPayrollMemory.pendingWarnings, undefined);

    // Incidência não confirmada marca o líquido como não definitivo.
    assert.match(warnings(await calc('Soldado', { militaryExamBoards: [exam] })), /sem SPPREV, CBPM e teto/);
    assert.match(warnings(await calc('Soldado', { competencia: '2026-10', ...rep({ organ: 'gam_pmsp' }) })), /sem IRRF/);
    assert.match(warnings(await calc('Soldado', rep({}))), /SPPREV não informada/);
    await assert.rejects(calc('Soldado', { militaryExamBoards: [{ ...exam, designationId: '' }] }), /identificador da designação/);

    // Representação: período respeitado e GRI proporcional aos décimos.
    await assert.rejects(calc('Soldado', rep({ periodEnd: '2020-12-31' })), /fora do período/);
    await assert.rejects(calc('Soldado', rep({ periodStart: '2030-01-01' })), /fora do período/);
    const gri = async (tenths: number) => (await calc('Soldado', rep({ kind: 'decimos_incorporados', incorporationDate: '2019-01-01', tenths })))
        .breakdown.militaryPayrollMemory.entrega3.representation.totalAmount;
    assert.equal(await gri(1), 163.46);
    assert.equal(await gri(10), 1634.56);

    // A soma dos décimos de todos os lançamentos vai até dez (Constituição do Estado, art. 133).
    const griEntries = (...tenths: number[]) => calc('Soldado', { militaryRepresentations: tenths.map((value, index) => ({
        ...rep({ kind: 'decimos_incorporados', incorporationDate: '2019-01-01', tenths: value }).militaryRepresentations[0], id: `g${index}`,
    })) });
    assert.equal((await griEntries(6, 4)).breakdown.militaryPayrollMemory.entrega3.representation.totalAmount, 1634.56);
    await assert.rejects(griEntries(6, 5), /soma dos décimos incorporados é 11; o limite é 10/);

    // "d1", "D1" e " D1 " são a mesma designação; "D2" é outra.
    const boards = (...ids: string[]) => calc('Soldado', { militaryExamBoards: ids.map((designationId, index) => ({ ...exam, id: `b${index}`, hours: 6, date: `2026-12-0${index + 1}`, designationId })) });
    await assert.rejects(boards('D1', ' d1 '), /limite de 10 h\/a excedido na designação "D1"/);
    assert.deepEqual((await boards('D1', 'D2')).breakdown.militaryPayrollMemory.entrega3.teachingAndExams.boards.designationTotals, { D1: 6, D2: 6 });
    await assert.rejects(calc('Soldado', { militaryExamCommissions: ['c 1', 'C  1'].map((designationId, index) => ({ ...exam, id: `c${index}`, hours: 6, date: `2026-12-0${index + 1}`, designationId })) }), /limite de 10 h\/a excedido/);

    // BR: os tetos valem para a soma das cotas.
    await assert.rejects(calc('Soldado', { militaryResultsBonuses: [br('a'), br('b')] }), /cota bimestral excedida/);
    await assert.rejects(
        calc('Soldado', { militaryResultsBonuses: [1, 2, 3, 4, 5, 6, 7].map(n => br(`b${n}`, { bimester: Math.min(n, 6), informedUbvs: n > 5 ? 10 : 20, previousAnnualUbvs: 20 })) }),
        /teto anual excedido/,
    );

    // Vantagem de mesma natureza veda a BR (LC nº 1.245/2014, art. 10, I); sem resposta, há ressalva.
    const sameNature = (receivesSameNatureAdvantage?: boolean) => calc('Soldado', { militaryResultsBonuses: [br('a', { receivesSameNatureAdvantage })] });
    const [denied, allowed, unanswered] = await Promise.all([sameNature(true), sameNature(false), sameNature()]);
    const bonus = (result: any) => result.breakdown.militaryPayrollMemory.entrega3.resultsBonus;
    assert.deepEqual([bonus(denied).totalAmount, bonus(denied).items[0].eligible, bonus(allowed).totalAmount, bonus(unanswered).totalAmount], [0, false, 2534.2, 2534.2]);
    assert.match(warnings(unanswered), /mesma natureza/);
    assert.doesNotMatch(warnings(allowed), /mesma natureza/);

    // Cotas padrão e adicional convivem no ano (Decreto nº 70.482/2026, art. 1º).
    const extra = { additionalRegimeConfirmed: true, informedUbvs: 30 };
    const mixed = await calc('Soldado', { militaryResultsBonuses: [br('a'), br('b', { bimester: 2, ...extra })] });
    assert.equal(mixed.breakdown.militaryPayrollMemory.entrega3.resultsBonus.totalAmount, 6335.5);
    await calc('Soldado', { militaryResultsBonuses: [br('a', { bimester: 6, previousAnnualUbvs: 130 }), br('b', { bimester: 5, ...extra })] });
    await assert.rejects(calc('Soldado', { militaryResultsBonuses: [br('a'), br('b', { ...extra, informedUbvs: 15 })] }), /cota bimestral excedida/);
    await assert.rejects(calc('Soldado', { militaryResultsBonuses: [br('a', { ...extra, previousAnnualUbvs: 160 })] }), /teto anual excedido/);

    // Aviação: cessação sem o ciclo seguinte é recusada.
    await assert.rejects(calc('Soldado', { ...none, militaryOrganicCompensation: { active: true, role: 'piloto', phase: 'cessacao', grantAct: 'a', annualCycle: '2026', previousCycleHours: 0 } }), /ciclo seguinte/);

    // Atividade Delegada: IR retido informado é descontado, com ressalva.
    const delegated = await calc('Soldado', { militaryDelegatedAgreements: [{ municipality: 'M', mode: 'informed', informedAmount: 2000, monthlyHours: 40, withheldIncomeTax: 150 }] });
    const base = await calc('Soldado');
    assert.equal(Math.round((delegated.netSalary - base.netSalary) * 100) / 100, 1850);
    assert.match(warnings(delegated), /IRRF não é apurado/);

    // IR retido não supera o crédito, também na tabela da Capital.
    await assert.rejects(calc('Soldado', { militaryDelegatedAgreements: [{ municipality: 'SP', municipalityCode: '3550308', mode: 'capital_sp', capitalHours: { comum: 1 }, withheldIncomeTax: 100000 }] }), /não pode superar/);

    // Dado ou incidência não confirmados viram ressalva.
    assert.match(warnings(await calc('Soldado', { militaryTeachingClasses: [{ id: 'a', date: '2026-12-01', courseName: 'c', level: 'csp', hours: 2, designationAct: 'ato' }] })), /controvertida/);
    assert.match(warnings(await calc('Soldado', { militaryFoodAllowanceDays: 10 })), /falta a retribuição/);

    // Turno de outro mês não discrimina os totais desta folha.
    const shifts = (date: string) => calc('Soldado', {
        militaryDutyShifts: 1, militaryFoodAllowanceDays: 1, militaryFoodAllowancePriorMonthGross: 5000,
        militaryShiftRecords: [{ id: 't1', kind: 'dejem', date, shift: 'manha' }, { id: 't2', kind: 'auxilio_alimentacao', date, shift: 'tarde' }],
    });
    assert.doesNotMatch(warnings(await shifts('2026-12-02')), /totais agregados/);
    assert.match(warnings(await shifts('2025-01-02')), /totais agregados/);

    // O evento da folha mensal inclui os extras.
    for (const result of [delegated, await calc('Soldado', { militaryDutyShifts: 10 })]) {
        assert.equal(result.breakdown.militaryPayrollMemory.events[0].netAmount, result.netSalary);
    }

    console.log('ok - PMESP: correções da auditoria');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
