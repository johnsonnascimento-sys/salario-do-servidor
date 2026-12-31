import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const effective: any = militaryEffectiveConfig((path: string) => readFileSync(path, 'utf8'));
// A configuração de teste não tem a tabela de IR de 2025; antecipar a de 2026 não afeta as contas da CBPM.
effective.ir_deduction['2026'].valid_from = '2025-07-01';
const config = mapEffectiveConfigToCourtConfig(effective);
const engine = new AgencyCalculationEngine();
const OFFICERS = ['Tenente-Coronel', 'Major', 'Capitão', '1º Tenente'];

const calc = (padrao: string, extra: Record<string, unknown> = {}) => engine.calculateTotal({
    agencyConfig: config, orgSlug: 'pmesp', competencia: '2026-12', periodo: 1, tabelaIR: '2026',
    cargo: OFFICERS.includes(padrao) ? 'oficial' : 'praca', padrao, dependents: 0, discounts: 0, rubricasExtras: [],
    tipoCalculo: 'comum', manualFerias: false, ferias1_3: 0, ...extra,
} as any);
const memoryOf = (result: any) => result.breakdown.militaryPayrollMemory;
const warnings = (result: any): string => (memoryOf(result).pendingWarnings ?? []).join(' ');
const near = (actual: number, expected: number, label: string) =>
    assert.ok(Math.abs(actual - expected) < 0.005, `${label}: ${actual} ≠ ${expected}`);
const thirteenth = (input: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
    calc('Soldado', { militaryThirteenth: { part: 'integral', ...input }, ...extra });
const vacation = (input: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
    calc('Soldado', { militaryVacation: { days: 30, ...input }, ...extra });
const medicalLine = (extra: any, label: string) => extra.lines.find((line: any) => line.label === label)?.debit ?? 0;

// --- P-05 · CBPM no 13º ---
{
    const full = await thirteenth({});
    const extra = memoryOf(full).thirteenth;
    assert.deepEqual([extra.medical.base, extra.medical.rate, extra.medical.amount, extra.medical.advanceAmount], [5757.89, 0.02, 115.15, 0]);
    assert.equal(medicalLine(extra, 'CBPM do 13º'), 115.15);
    assert.match(warnings(full), /LC nº 644\/1989, art\. 10.*P-05/);

    // Desmarcar devolve exatamente o desconto e não mexe no IRRF.
    const off = await thirteenth({ medicalIncluded: false });
    near(off.netSalary - full.netSalary, 115.15, 'CBPM desmarcada');
    assert.equal(memoryOf(off).thirteenth.medical, undefined);
    assert.equal(memoryOf(off).thirteenth.incomeTax.impostoRetido, extra.incomeTax.impostoRetido);
    assert.match(warnings(off), /retirada em Personalizar cálculo/);

    // Quem não contribui não tem desconto nem aviso.
    const notContributor = await thirteenth({}, { militaryMedicalAssistance: false });
    assert.equal(memoryOf(notContributor).thirteenth.medical, undefined);
    assert.doesNotMatch(warnings(notContributor), /CBPM/);

    // Bruto do holerite: a base acompanha o valor informado.
    near(memoryOf(await thirteenth({ manualGross: 6000 })).thirteenth.medical.amount, 120, 'bruto informado');

    // O que já saiu na 1ª parte é abatido; o excesso não vira crédito.
    const partial = memoryOf(await thirteenth({ part: 'acerto', advanceReceived: 2486.11, advanceMedicalWithheld: 49.72 })).thirteenth;
    assert.deepEqual([partial.medical.totalAmount, partial.medical.advanceAmount, partial.medical.amount], [115.15, 49.72, 65.43]);
    const above = await thirteenth({ part: 'acerto', advanceMedicalWithheld: 200 });
    assert.equal(memoryOf(above).thirteenth.medical.amount, 0);
    assert.match(warnings(above), /CBPM já descontada passa da devida em R\$\s84,85/);
}
{
    // Desde 2026, a 1ª parte sai sem CBPM. Até 2025, cada parcela tem a sua, e as duas somam 2% do 13º.
    const advance2026 = memoryOf(await thirteenth({ part: 'adiantamento' }, { competencia: '2026-07' })).thirteenth;
    assert.equal(medicalLine(advance2026, 'CBPM do 13º'), 0);
    assert.equal(advance2026.medical, undefined);
    const advance2025 = memoryOf(await thirteenth({ part: 'adiantamento' }, { competencia: '2025-11', periodo: 0 })).thirteenth;
    near(advance2025.medical.amount, Math.floor(advance2025.lines[0].credit * 2 + 1e-9) / 100, '1ª parte de 2025');
    const settlement = memoryOf(await thirteenth({ part: 'acerto' }, { competencia: '2025-12', periodo: 0 })).thirteenth.medical;
    near(settlement.amount + settlement.advanceAmount, settlement.totalAmount, 'soma das parcelas de 2025');
    assert.equal(settlement.advanceAmount, advance2025.medical.amount);
}

// --- P-06 · CBPM no terço, sem previdência ---
{
    // Sem escolha, o terço sai sem CBPM, como no demonstrativo de 10/2026, com aviso. Por opção, desconta 2%.
    const standard = await vacation({});
    assert.equal(memoryOf(standard).vacation.medical, undefined);
    assert.match(warnings(standard), /sem CBPM, como em um demonstrativo de 10\/2026.*P-06/);
    const full = await vacation({ medicalIncluded: true });
    const extra = memoryOf(full).vacation;
    assert.equal(extra.lines[0].credit, 1919.30);
    assert.deepEqual([extra.medical.base, extra.medical.amount], [1919.30, 38.38]);
    assert.equal(extra.pension, undefined);
    assert.match(extra.notes.join(' '), /art\. 7º, § 1º, item 8/);
    const off = await vacation({ medicalIncluded: false });
    near(off.netSalary - full.netSalary, 38.38, 'CBPM do terço desmarcada');
    assert.equal(memoryOf(await vacation({}, { militaryMedicalAssistance: false })).vacation.medical, undefined);
}

// --- Representação nunca entra na CBPM ---
{
    const militaryRepresentations = [{ id: 'r', organ: 'executivo', kind: 'funcao_atual', act: 'ato', periodStart: '2020-01-01', mode: 'automatic', executiveGroup: 'III', spprevElection: 'excluida' }];
    const result = memoryOf(await calc('Soldado', {
        militaryRepresentations, militaryThirteenth: { part: 'integral' }, militaryVacation: { days: 30, representationKept: true, medicalIncluded: true },
    }));
    const amount = result.entrega3.representation.totalAmount;
    assert.ok(amount > 0);
    assert.equal(result.thirteenth.medical.base, 5757.89);
    assert.equal(result.thirteenth.lines[0].credit, Number((5757.89 + amount).toFixed(2)));
    near(result.vacation.medical.base, 1919.30, 'base do terço sem representação');
    // A memória por evento traz as mesmas bases.
    assert.equal(result.medicalAssistance.base, 5757.89);
}

// --- P-04 · Bancas e comissões no IRRF ---
{
    const exam = { id: 'b', date: '2026-12-01', examName: 'X', designationId: 'd', commanderGeneralDesignation: 'ato', level: 'csp', hours: 10 };
    const plain = await calc('Soldado');
    for (const extra of [{ militaryExamBoards: [exam] }, { militaryExamCommissions: [{ ...exam, activity: 'elaboracao' }] }]) {
        const result = await calc('Soldado', extra);
        const teaching = memoryOf(result).entrega3.teachingAndExams;
        const paid = teaching.boards.totalAmount + teaching.commissions.totalAmount;
        near(result.breakdown.irrf - plain.breakdown.irrf + (result.netSalary - plain.netSalary), paid, 'bruto = líquido + IRRF');
        assert.ok(result.breakdown.irrf > plain.breakdown.irrf, 'IRRF aumenta');
        assert.equal(memoryOf(result).pension.base, memoryOf(plain).pension.base);
        assert.equal(memoryOf(result).medicalAssistance.base, memoryOf(plain).medicalAssistance.base);
        assert.match(warnings(result), /sem SPPREV, CBPM e teto/);
    }
}

// --- P-02 · MPSP pela tabela desde 08/2026 ---
{
    const rep = (organ: string, extra: Record<string, unknown> = {}) => ({
        militaryRepresentations: [{ id: 'r', organ, kind: 'funcao_atual', act: 'ato', periodStart: '2020-01-01', mode: 'automatic', spprevElection: 'excluida', ...extra }],
    });
    const amount = async (padrao: string) => memoryOf(await calc(padrao, rep('mpsp'))).entrega3.representation.totalAmount;
    // Coeficiente × UBV de R$ 126,71.
    assert.equal(await amount('Tenente-Coronel'), 8497.17);
    assert.equal(await amount('Major'), 8090.43);
    assert.equal(await amount('Capitão'), 7598.80);
    assert.equal(await amount('3º Sargento'), 3816.51);
    assert.equal(await amount('Soldado'), 3516.20);
    assert.doesNotMatch(warnings(await calc('Capitão', rep('mpsp'))), /P-02/);
    await assert.rejects(calc('Capitão', { competencia: '2026-07', ...rep('mpsp') }), /sem tabela cadastrada para 2026-07/);
    await assert.rejects(calc('1º Tenente', rep('mpsp')), /não prevê função para "1º Tenente"/);
    assert.equal(memoryOf(await calc('Capitão', { competencia: '2026-07', ...rep('mpsp', { mode: 'informed', informedAmount: 7000 }) })).entrega3.representation.totalAmount, 7000);

    // Outros órgãos do Estado: só valor informado, com IRRF e sem CBPM.
    const plain = await calc('Capitão');
    const other = await calc('Capitão', rep('outro_estadual', { mode: 'informed', informedAmount: 1000, organLabel: 'Tribunal de Justiça (TJSP)' }));
    near(other.netSalary - plain.netSalary, 725, 'líquido com 27,5% de IRRF');
    assert.equal(memoryOf(other).medicalAssistance.base, memoryOf(plain).medicalAssistance.base);
    await assert.rejects(calc('Capitão', rep('outro_estadual')), /sem tabela cadastrada/);
    await assert.rejects(calc('Capitão', rep('outro_estadual', { mode: 'informed' })), /informe um valor positivo/);

    // P-03 · IRRF da GAM retido pela Prefeitura.
    const gam = (extra: Record<string, unknown> = {}) => calc('Soldado', { competencia: '2026-10', ...rep('gam_pmsp', extra) });
    const without = await gam();
    const withTax = await gam({ withheldIncomeTax: 300 });
    near(without.netSalary - withTax.netSalary, 300, 'IRRF municipal informado');
    assert.equal(withTax.breakdown.irrf, without.breakdown.irrf);
    assert.match(warnings(without), /informe o valor do contracheque municipal/);
    assert.match(warnings(withTax), /com o IRRF informado/);
    await assert.rejects(gam({ withheldIncomeTax: 999999 }), /IRRF retido precisa ficar/);
}

console.log('PMESP Fase 2: contribuições do 13º e das férias, bancas, MPSP, outros órgãos e GAM conferidos.');
