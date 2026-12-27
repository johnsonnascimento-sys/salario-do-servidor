import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { calculateStateCivilBenefits } from '../src/services/agency/engine/modules/stateCivilBenefits';
import { validateStateCivilConfig } from '../src/services/admin/stateCivilConfigValidation';
import type { StateCivilBenefitsInput, StateCivilPayrollInput, StateCivilPayrollMemory, StateCivilTitle } from '../src/types/stateCivilPayroll';
import { stateCivilCourtConfig, stateCivilEffectiveConfig } from './fixtures/stateCivilConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const reference = JSON.parse(read('src/docs/tjsp/CENARIOS_REFERENCIA.json'));
const published = stateCivilCourtConfig(read);
const rules = published.stateCivilPayroll!.rules;
const engine = new AgencyCalculationEngine();
const cents = (value: number) => Math.round(value * 100);
const full: StateCivilBenefitsInput = { workedDays: 22, presentialDays: 22, healthAge: 30 };
const escrevente: StateCivilPayrollInput = {
    situation: 'efetivo', positionId: 'escrevente_tecnico_judiciario', workplace: 'geral', step: 'A',
    pension: { limitedToRgpsCeiling: true }, health: { contributes: true, age: 30 },
};

async function payroll(input: Partial<StateCivilPayrollInput>, competencia = '2026-12') {
    const result = await engine.calculateTotal({ agencyConfig: published, competencia, stateCivil: { ...escrevente, ...input } } as any);
    return { result, memory: result.breakdown.stateCivilPayrollMemory as StateCivilPayrollMemory };
}
const benefitsOf = (input: StateCivilBenefitsInput) => calculateStateCivilBenefits(input, rules, '2026-12').map(item => [item.id, item.amount]);
const total = (input: StateCivilBenefitsInput) => benefitsOf(input).reduce((sum, [, amount]) => sum + cents(amount as number), 0) / 100;

/** Perfis da seção 10.1 do plano: entradas do motor e AQ, quando há. */
const profiles: Record<string, Partial<StateCivilPayrollInput> & { title?: StateCivilTitle }> = {
    'escrevente_5a': {},
    'escrevente_5a_graduacao': { title: 'graduacao' },
    'escrevente_5a_especializacao': { title: 'especializacao' },
    'administrador_7a': { positionId: 'administrador_judiciario' },
    'oficial_7a': { positionId: 'oficial_de_justica' },
    'oficial_7a_especializacao': { positionId: 'oficial_de_justica', title: 'especializacao' },
    'assistente_social_8a': { positionId: 'assistente_social_judiciario' },
    'assistente_judiciario_n1': { situation: 'efetivo_em_comissao', commission: { positionId: 'assistente_judiciario', workplace: 'geral', step: '1' } },
    'assistente_juridico_n1': { situation: 'efetivo_em_comissao', commission: { positionId: 'assistente_juridico', workplace: 'geral', step: '1' } },
};

test('líquidos completos de 12/2026, em centavos exatos', async () => {
    assert.deepEqual(reference.cenariosMensais.map((item: any) => item.id).sort(), Object.keys(profiles).sort());
    for (const { id, esperado } of reference.cenariosMensais) {
        const { title, ...input } = profiles[id];
        const extra = title ? { qualification: { title } } : {};
        const without = await payroll({ ...input, ...extra });
        const complete = await payroll({ ...input, ...extra, benefits: full });
        assert.equal(without.result.netSalary, esperado.liquidoSemAuxilios, id);
        assert.equal(complete.result.netSalary, esperado.liquido, id);
        assert.equal(cents(complete.result.totalGross!), cents(esperado.tributavel) + cents(esperado.auxilios), id);
        // Créditos isentos: bases e descontos iguais aos da folha sem auxílios.
        assert.deepEqual(complete.memory.bases, without.memory.bases, id);
        assert.deepEqual(complete.memory.discounts, without.memory.discounts, id);
        assert.deepEqual(complete.result.incomeTaxMemory, without.result.incomeTaxMemory, id);
    }
});

test('os auxílios não mudam SPPREV, INSS, IAMSPE nem IRRF, em nenhuma situação', async () => {
    const benefits = { ...full, childcareChildren: 2, disabledChildren: 1 };
    for (const input of [
        { pension: { limitedToRgpsCeiling: false, includeOptionalParcels: true } },
        { situation: 'so_comissao' as const, positionId: 'assistente_judiciario', step: '1', pension: undefined },
    ]) {
        const without = await payroll(input);
        const complete = await payroll({ ...input, benefits });
        assert.deepEqual(complete.memory.discounts, without.memory.discounts);
        assert.equal(cents(complete.result.netSalary) - cents(without.result.netSalary), cents(total(benefits)));
    }
});

test('22 e 13 dias', async () => {
    assert.deepEqual(benefitsOf(full), [['alimentacao', 2090], ['transporte', 413.6], ['saude', 846]]);
    assert.equal(total(full), 3349.6);
    assert.equal(total({ workedDays: 13, presentialDays: 13, healthAge: 30 }), 2325.4);
    const { result } = await payroll({ benefits: { workedDays: 13, presentialDays: 13, healthAge: 30 } });
    assert.equal(result.netSalary, reference.limites[0].liquidoEsperado);
    assert.equal(total({ workedDays: 22, presentialDays: 0 }), 2090);
});

test('as dez faixas de idade, nos dois limites de cada uma', () => {
    const bands: [number, number, number][] = [
        [1, 18, 783], [19, 23, 815], [24, 28, 826], [29, 33, 846], [34, 38, 854],
        [39, 43, 885], [44, 48, 901], [49, 53, 1338], [54, 58, 1368], [59, 110, 1450],
    ];
    for (const [from, to, amount] of bands) {
        for (const healthAge of [from, to]) assert.deepEqual(benefitsOf({ healthAge }), [['saude', amount]], String(healthAge));
    }
});

test('creche-escola e filho com deficiência, por filho', () => {
    assert.deepEqual(benefitsOf({ childcareChildren: 1, disabledChildren: 1 }), [['creche', 855], ['filho_deficiencia', 1282.5]]);
    assert.deepEqual(benefitsOf({ childcareChildren: 2, disabledChildren: 0 }), [['creche', 1710]]);
});

test('entradas inválidas são recusadas', async () => {
    const refused: [StateCivilBenefitsInput, RegExp][] = [
        [{ workedDays: 20, presentialDays: 21 }, /presenciais não podem passar/],
        [{ presentialDays: 10 }, /Informe os dias trabalhados/],
        [{ workedDays: 32 }, /o mês tem 31 dias/],
        [{ workedDays: -1 }, /número inteiro/],
        [{ workedDays: 10.5 }, /número inteiro/],
        [{ healthAge: 0 }, /idade em anos completos/],
        [{ childcareChildren: -1 }, /número inteiro/],
    ];
    for (const [benefits, message] of refused) await assert.rejects(payroll({ benefits }), message, JSON.stringify(benefits));
    await assert.rejects(payroll({ benefits: { workedDays: 31 } }, '2026-11'), /o mês tem 30 dias/);
});

test('pendências T-09 e T-20 avisam e deixam o líquido não definitivo', async () => {
    const { memory } = await payroll({ benefits: full });
    const notice = (id: string) => memory.pendencies.find(item => item.id === id)!;
    assert.deepEqual(notice('T-20').subjects, ['Auxílio-alimentação', 'Auxílio-transporte', 'Auxílio-saúde']);
    assert.deepEqual(notice('T-09').subjects, ['Auxílio-saúde']);
    assert.ok(notice('T-09').affectsNet && notice('T-20').affectsNet);
    assert.equal(memory.definitive, false);
});

test('valor e faixa vêm da configuração; faixa fora de ordem não passa na validação', () => {
    const changed = stateCivilCourtConfig(read, config => {
        config.state_civil_payroll_rules.benefits.food.versions[0].daily_amount = 100;
    }).stateCivilPayroll!.rules;
    assert.equal(calculateStateCivilBenefits({ workedDays: 2 }, changed, '2026-12')[0].amount, 200);
    const stored = stateCivilEffectiveConfig(read) as any;
    validateStateCivilConfig('state_civil_payroll_rules', stored.state_civil_payroll_rules);
    stored.state_civil_payroll_rules.benefits.health.versions[0].age_bands.reverse();
    assert.throws(() => validateStateCivilConfig('state_civil_payroll_rules', stored.state_civil_payroll_rules), /faixas devem ser crescentes/);
});
