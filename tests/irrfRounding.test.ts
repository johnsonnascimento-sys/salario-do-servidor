import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { calculateIrrfProgressive, calculateIrrfReduction, findIrrfBracket, type IrrfBracket } from '../src/core/calculations/taxUtils';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { calculateCareerIncomeTax } from '../src/services/agency/engine/payrollIncomeTax';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import { toCurrencyCents } from '../src/utils/calculations';

const baseline = JSON.parse(readFileSync('tests/fixtures/federal-irrf-baseline-2026.json', 'utf8'));
const table = baseline.globalTables.ir_deduction['2026'];
const brackets: IrrfBracket[] = table.brackets.map((item: any) => ({ ...item, max: item.max ?? Infinity }));
const reduction = table.payroll.reduction;

/** Conta em inteiros, independente do motor: alíquota em milésimos, base e dedução em centavos. */
const taxCents = (baseCents: number, months = 1) => {
    const bracket = brackets.find(item => baseCents <= Math.round(item.max * 100) * months)!;
    const thousandths = baseCents * Math.round(bracket.rate * 1000) - Math.round(bracket.deduction * 100) * months * 1000;
    return thousandths <= 0 ? 0 : Math.floor((thousandths * 2 + 1000) / 2000);
};
const cents = (value: number) => Math.round(value * 100);

const courtConfig = mapEffectiveConfigToCourtConfig({
    org_slug: 'jmu', org_name: 'JMU', power_name: 'PJU', org_sphere: 'federal', org_branch: 'pju', org_status: 'active',
    ...baseline.globalTables, salary_bases: baseline.salaryBasesByPower.PJU,
    payroll_rules: {
        gaj_rate: 1.4, vr_rate_on_cj1: 0.065, specific_gratification_rate: 0.35, transport_workdays: 22,
        transport_discount_rate: 0.06, overtime_month_hours: 175, overtime_multipliers: { he50: 1.5, he100: 2 }, month_day_divisor: 30, irrf_top_rate: 0.275,
    },
    adjustment_schedule: baseline.adjustmentSchedule,
    career_catalog: {
        no_function_code: '0', no_function_label: 'Sem função',
        cargo_labels: { analista: 'Analista', tecnico: 'Técnico', auxiliar: 'Auxiliar' },
    },
    org_capabilities: {},
} as any);

test('IRRF: meio centavo exato sobe, também na base', () => {
    // Base, imposto. A conta binária arredondava estes valores para baixo.
    for (const [base, expected] of [[2429, 0.02], [2430.2, 0.11], [22361.8, 5240.77], [5511.254999999999, 606.87]]) {
        assert.equal(calculateIrrfProgressive(base, brackets), expected, String(base));
    }
});

test('IRRF: confere com conta em inteiros em todas as bases até R$ 10.000,00 e, por amostra, até R$ 60.000,00', () => {
    for (let base = 1; base <= 6_000_000; base += base < 1_000_000 ? 1 : 97) {
        if (cents(calculateIrrfProgressive(base / 100, brackets)) !== taxCents(base)) {
            assert.fail(`base ${base / 100}: ${calculateIrrfProgressive(base / 100, brackets)}, esperado ${taxCents(base) / 100}`);
        }
    }
});

test('IRRF de rendimentos acumulados: confere com conta em inteiros para 2 a 60 meses', () => {
    for (const months of [2, 7, 13, 60]) {
        for (let base = 100_000 * months; base <= 700_000 * months; base += 997 * months + 1) {
            assert.equal(cents(calculateIrrfProgressive(base / 100, brackets, months)), taxCents(base, months), `${months} meses, base ${base / 100}`);
        }
    }
});

test('redutor: meio centavo sobe, sem passar do imposto e sem efeito de ruído binário', () => {
    assert.equal(calculateIrrfReduction(7000, 1000, reduction), 46.61);
    assert.equal(calculateIrrfReduction(7000.000000000001, 1000, reduction), 46.61);
    assert.equal(calculateIrrfReduction(7000, 10, reduction), 10);
    assert.equal(calculateIrrfReduction(5000, 1000, reduction), 312.89);
    assert.equal(calculateIrrfReduction(5000.000000000001, 1000, reduction), 312.89);
    assert.equal(calculateIrrfReduction(7350.01, 1000, reduction), 0);
    for (let income = 500_001; income <= 735_000; income++) {
        // Coeficientes em milionésimos: intercepto 978,62 e fator 0,133145.
        const micro = 978_620_000 * 100 - 133_145 * income;
        const expected = Math.max(0, Math.floor((micro * 2 + 1_000_000) / 2_000_000));
        if (cents(calculateIrrfReduction(income / 100, 1000, reduction)) !== expected) assert.fail(`rendimento ${income / 100}`);
    }
});

test('imposto e redutor juntos: rendimento de R$ 5.372,60 com dedução de R$ 607,20 (caso do Cabo da PMESP)', () => {
    const params: any = { agencyConfig: courtConfig, tabelaIR: '2026' };
    assert.equal(calculateCareerIncomeTax(params, 5372.60, 607.20).amount, 138.47);
});

test('férias federais: o motor retém o imposto exato', async () => {
    const engine = new AgencyCalculationEngine();
    let halves = 0;
    for (let value = 750_000; value < 800_000; value += 130) {
        const state = {
            ...INITIAL_STATE, anoRef: 2026, mesRef: 'DEZEMBRO', periodo: 2, tabelaPSS: '2026', tabelaIR: '2026',
            cargo: 'analista', padrao: 'C13', funcao: '0', regimePrev: 'antigo', manualFerias: true, ferias1_3: value / 100,
        } as any;
        const { incomeTaxMemory } = await engine.calculateTotal(mapStateToAgencyParams(state, 'jmu', courtConfig));
        assert.equal(cents(incomeTaxMemory!.vacation!.impostoRetido), taxCents(value), `férias de ${value / 100}`);
        if ((value * 275) % 1000 === 500) halves++;
    }
    assert.ok(halves > 0, 'a amostra precisa incluir meio centavo exato');
});

test('folha mensal na faixa máxima: meio centavo exato sobe ao fechar a rubrica', () => {
    const params: any = { agencyConfig: courtConfig, tabelaIR: '2026' };
    // Rendimento acima de R$ 7.350,00, sem redutor, com as deduções que levam à base.
    const monthly = (gross: number) => calculateCareerIncomeTax(params, gross + 7350, 7350, { preserveUnroundedWhenTopBracketWithoutReduction: true, baseOverride: gross }).amount;
    assert.equal(monthly(4665.40), 374.255);
    assert.equal(toCurrencyCents(monthly(4665.40)), 37426);
    // Soma da folha com ruído binário (auxiliar B9 com CJ2 na JMU, 03/2026).
    assert.equal(toCurrencyCents(monthly(17184.999999999996)), 381715);
    let halves = 0;
    for (let base = 466_469; base <= 6_000_000; base++) {
        if ((base * 275) % 1000 !== 500 && base % 997 !== 0) continue;
        if (toCurrencyCents(monthly(base / 100)) !== taxCents(base)) assert.fail(`base ${base / 100}`);
        if ((base * 275) % 1000 === 500) halves++;
    }
    assert.ok(halves > 100_000, 'a varredura precisa incluir todos os meios centavos exatos');
    // A base da folha mensal não é arredondada antes da conta: 8.293,58184 fecha em 1.372,01 e não muda.
    assert.equal(monthly(8293.58184), 1372.005006);
});

test('folha mensal: o motor retém o meio centavo exato e o líquido acompanha', async () => {
    const engine = new AgencyCalculationEngine();
    const run = async (extra: number) => {
        const state = {
            ...INITIAL_STATE, anoRef: 2026, mesRef: 'DEZEMBRO', periodo: 2, tabelaPSS: '2026', tabelaIR: '2026',
            cargo: 'auxiliar', padrao: 'A1', funcao: '0', regimePrev: 'antigo', dependentes: 14,
            rubricasExtras: extra ? [{ id: 'x', descricao: 'Teste', tipo: 'C', valor: extra, incideIR: true, incidePSS: false }] : [],
        } as any;
        return engine.calculateTotal(mapStateToAgencyParams(state, 'jmu', courtConfig));
    };
    const start = (await run(2000)).incomeTaxMemory!.mensal!.baseCalculo - 2000;
    // As 43 bases em centavos que a conta binária fechava R$ 0,01 abaixo.
    for (let base = 466_540; base <= 508_540; base += 1_000) {
        const result = await run(Number((base / 100 - start).toFixed(6)));
        assert.equal((base * 275) % 1000, 500);
        assert.equal(cents(result.incomeTaxMemory!.mensal!.baseCalculo), base);
        assert.equal(cents(result.breakdown.irrf), taxCents(base), `base de ${base / 100}`);
        assert.equal(cents(result.netSalary), cents(result.totalGross) - cents(result.totalDeductions));
    }
});

test('rendimentos acumulados: base no limite da faixa com meses fracionários', () => {
    assert.equal(findIrrfBracket(45791.73, brackets, 16.2)!.rate, 0.075);
    assert.equal(findIrrfBracket(45791.74, brackets, 16.2)!.rate, 0.15);
    assert.equal(calculateIrrfProgressive(45791.73, brackets, 16.2), 483.39);
    let limits = 0;
    for (let tenths = 10; tenths <= 1200; tenths++) {
        for (const bracket of brackets.slice(0, -1)) {
            const scaled = Math.round(bracket.max * 100) * tenths;
            if (scaled % 10 !== 0) continue;
            const base = scaled / 10;
            const thousandths = base * Math.round(bracket.rate * 1000) - Math.round(bracket.deduction * 100) * tenths * 100;
            const expected = Math.max(0, Math.floor((thousandths + 500) / 1000));
            if (cents(calculateIrrfProgressive(base / 100, brackets, tenths / 10)) !== expected) assert.fail(`${tenths / 10} meses, base ${base / 100}`);
            limits++;
        }
    }
    assert.ok(limits > 2000);
});
