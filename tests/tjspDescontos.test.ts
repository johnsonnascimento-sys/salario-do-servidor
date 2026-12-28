import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { calculateStateCivilDiscounts, missingStateCivilTables } from '../src/services/agency/engine/modules/stateCivilDiscounts';
import { makeStateCivilParcel } from '../src/services/agency/engine/modules/stateCivilParcels';
import { calculateStateMonthlyIncomeTax } from '../src/services/agency/engine/modules/stateIncomeTax';
import type { StateCivilDiscountId, StateCivilPayrollInput, StateCivilPayrollMemory } from '../src/types/stateCivilPayroll';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const reference = JSON.parse(read('src/docs/tjsp/CENARIOS_REFERENCIA.json'));
const engine = new AgencyCalculationEngine();
const cents = (value: number) => Math.round(value * 100);
const published = stateCivilCourtConfig(read);
const rules = published.stateCivilPayroll!.rules;

const limited = { limitedToRgpsCeiling: true };
const unlimited = { limitedToRgpsCeiling: false };
const escrevente: StateCivilPayrollInput = {
    situation: 'efetivo', positionId: 'escrevente_tecnico_judiciario', workplace: 'geral', step: 'A',
    pension: limited, health: { contributes: true, age: 30 },
};
const commission = { situation: 'so_comissao', positionId: 'assistente_judiciario', step: '1', pension: undefined } as const;

async function payroll(input: Partial<StateCivilPayrollInput> = {}, { competencia = '2026-12', config = published, ...params }: any = {}) {
    const result = await engine.calculateTotal({ agencyConfig: config, competencia, stateCivil: { ...escrevente, ...input }, ...params } as any);
    return { result, memory: result.breakdown.stateCivilPayrollMemory as StateCivilPayrollMemory };
}
/** Descontos sobre parcelas dadas: cobre as que a folha ainda não monta, como AQ e cargo em comissão. */
function discountsOf(amounts: Record<string, number>, input: Partial<StateCivilPayrollInput> = {}, config = published, dependents = 0) {
    const parcels = Object.entries(amounts).filter(([, amount]) => amount > 0)
        .map(([id, amount]) => makeStateCivilParcel(rules, id, cents(amount), { source: 'https://example.org' }));
    return calculateStateCivilDiscounts({ agencyConfig: config, competencia: '2026-12', dependents } as any, config,
        config.stateCivilPayroll!.rules, { ...escrevente, ...input }, '2026-12', parcels);
}
const pick = (value: { discounts: { id: StateCivilDiscountId; amount: number }[] }, id: StateCivilDiscountId) =>
    value.discounts.find(item => item.id === id)?.amount;

test('líquidos de 12/2026 sem auxílios, em centavos exatos', () => {
    assert.equal(reference.cenariosMensais.length, 9);
    for (const { id, entradas, esperado, intermediarios } of reference.cenariosMensais) {
        const commissionDifference = entradas.totalTabela + (entradas.excessoDoSalarioBase ?? 0) + entradas.adicionalQualificacao - entradas.baseSpprevAntesDoTeto;
        const result = discountsOf({
            padrao: entradas.baseSpprevAntesDoTeto - entradas.adicionalQualificacao,
            aq_permanente: entradas.adicionalQualificacao,
            diferenca_comissao: commissionDifference,
        });
        for (const discount of ['spprev', 'iamspe', 'irrf'] as const) assert.equal(pick(result, discount), esperado[discount], `${id} ${discount}`);
        assert.equal(cents(esperado.tributavel) - result.totalCents, cents(esperado.liquidoSemAuxilios), id);
        assert.equal(result.discounts.find(item => item.id === 'irrf')!.base, intermediarios.baseIr, id);
        assert.equal(result.incomeTaxMemory.redutorValor, intermediarios.redutorLei15270, id);
        assert.equal(result.incomeTaxDeductions.metodo, intermediarios.metodoIr, id);
    }
});

test('a folha completa fecha os perfis que só têm parcelas da tabela', async () => {
    const profiles = reference.cenariosMensais.filter((item: any) => item.grau && !item.aliquotaAq);
    assert.equal(profiles.length, 4);
    for (const { cargo, grau, esperado } of profiles) {
        const { result, memory } = await payroll({ positionId: cargo, step: grau });
        assert.equal(result.netSalary, esperado.liquidoSemAuxilios, cargo);
        assert.equal(result.totalGross, esperado.tributavel);
        assert.equal(cents(result.totalDeductions!), cents(esperado.spprev) + cents(esperado.irrf) + cents(esperado.iamspe));
        assert.deepEqual([result.breakdown.pss, result.breakdown.irrf], [esperado.spprev, esperado.irrf]);
        assert.equal(result.incomeTaxMemory!.mensal!.impostoRetido, esperado.irrf);
        assert.deepEqual(memory.bases, { spprev: esperado.tributavel, iamspe: esperado.tributavel, irrf: esperado.tributavel });
    }
});

test('SPPREV por faixa, com e sem o teto do RGPS', () => {
    const spprev = (base: number, pension = unlimited) => pick(discountsOf({ padrao: base }, { pension }), 'spprev');
    for (const item of reference.previdencia.spprev) assert.equal(spprev(item.base, item.comTetoRgps ? limited : unlimited), item.esperado, item.id);
    for (const item of reference.bordas.spprevSemTeto) assert.equal(spprev(item.base), item.esperado, String(item.base));
    // A faixa de 16% só existe para quem não está limitado ao teto.
    for (const base of [8475.55, 8475.56, 15962.82]) assert.equal(spprev(base, limited), 1086.88);
    const [detail] = discountsOf({ padrao: 10276.04 }, { pension: unlimited }).discounts;
    assert.deepEqual(detail.brackets!.map(item => [item.upTo, item.percent, item.base]),
        [[1621, 11, 1621], [4174.58, 12, 2553.58], [8475.55, 14, 4300.97], [null, 16, 1800.49]]);
    assert.equal(detail.source, rules.pension.versions[0].source);
});

test('só em comissão contribui ao INSS sobre toda a remuneração tributável', async () => {
    const inss = (base: number) => pick(discountsOf({ padrao: base }, commission), 'inss');
    for (const item of reference.bordas.inss) assert.equal(inss(item.base), item.esperado, String(item.base));
    const { result, memory } = await payroll(commission);
    assert.equal(memory.discounts[0].amount, reference.previdencia.inssNoTeto.esperado);
    assert.ok(!memory.discounts.some(item => item.id === 'spprev'));
    assert.deepEqual([result.breakdown.pss, result.breakdown.inss], [0, 988.09]);
    // A diferença de gabinete fica fora da SPPREV por padrão, mas entra no INSS.
    assert.equal(discountsOf({ padrao: 3000, diferenca_gabinete: 1000 }, commission).discounts[0].base, 4000);
    const { deducoes } = result.incomeTaxMemory!.mensal!;
    assert.deepEqual([deducoes.inss, deducoes.pss], [988.09, undefined]);
    await assert.rejects(payroll({ ...commission, pension: limited }), /contribui ao INSS/);
    assert.deepEqual(memory.discounts[0].brackets!.map(item => item.percent), [7.5, 9, 12, 14]);
    const broken = stateCivilCourtConfig(read, value => { value.rgps_tables.versions[0].teto = 9000; });
    await assert.rejects(payroll(commission, { config: broken }), /INSS: faixas incompatíveis/);
    // Um perfil de comissão federal esquecido nos parâmetros não muda a conta.
    const stale = await payroll(commission, { commissionProfile: { kind: 'exclusive_cj', otherRgpsBase: 5000 } });
    assert.equal(stale.result.netSalary, result.netSalary);
});

test('IAMSPE por idade, por dependente e com a opção de não descontar', async () => {
    const health = (value: any) => discountsOf({ padrao: 10276.04 }, { health: value });
    for (const [age, expected] of [[58, 205.52], [59, 308.28], [0, 205.52]]) assert.equal(pick(health({ contributes: true, age }), 'iamspe'), expected);
    const family = health({ contributes: true, age: 58, beneficiaryAges: [58, 59], aggregateAges: [59, 30] });
    assert.deepEqual(family.discounts.filter(item => item.id.startsWith('iamspe')).map(item => [item.id, item.percent, item.amount]),
        [['iamspe', 2, 205.52], ['iamspe_beneficiarios', 1.5, 154.14], ['iamspe_agregados', 5, 513.8]]);
    // O IAMSPE não deduz do IRRF.
    assert.equal(pick(family, 'irrf'), 1618.29);
    const without = await payroll({ health: { contributes: false } });
    assert.equal(without.result.netSalary, 5285.49);
    assert.ok(!without.memory.discounts.some(item => item.id.startsWith('iamspe')));
    for (const age of [-1, 58.5, NaN, undefined, '']) assert.throws(() => health({ contributes: true, age }), /idade em anos completos/);
    assert.throws(() => health({ contributes: true, age: 30, beneficiaryAges: [10, -1] }), /beneficiários: informe a idade/);
    assert.throws(() => health(undefined), /Informe se há desconto do IAMSPE/);
});

test('SP-PREVCOM incide no que passa do teto e deduz do IRRF', () => {
    const { base, aliquota, esperado } = reference.previdencia.spPrevcomOficial7a;
    const withPlan = (complementaryPercent: any, pension: any = limited, amount = base) =>
        discountsOf({ padrao: amount }, { pension: { ...pension, complementaryPercent } });
    const result = withPlan(aliquota * 100);
    assert.equal(pick(result, 'previdencia_complementar'), esperado);
    assert.equal(result.discounts.at(-1)!.base, 9054.12);
    assert.deepEqual([result.incomeTaxDeductions.previdencia, result.incomeTaxDeductions.previdenciaComplementar], [1086.88, 135.04]);
    assert.equal(pick(withPlan(0), 'previdencia_complementar'), undefined);
    assert.equal(pick(withPlan(7.5, limited, 8475.55), 'previdencia_complementar'), 0);
    for (const percent of [7.51, -1, NaN, '7']) assert.throws(() => withPlan(percent), /informe de 0 a 7,5%/);
    assert.throws(() => withPlan(5, unlimited), /limitada ao teto do INSS/);
});

test('IRRF: faixas, redutor, dependentes e desconto simplificado', () => {
    const params = { agencyConfig: published, competencia: '2026-12', tabelaIR: '2026' } as any;
    // Rendimento acima do limite do redutor, para isolar a tabela.
    for (const { base, esperado } of reference.bordas.tabelaIr) {
        assert.equal(calculateStateMonthlyIncomeTax(params, 1_000_000, 1_000_000 - cents(base), 0).taxCents, cents(esperado), String(base));
    }
    for (const { rendimento, redutorMaximo } of reference.bordas.redutorIr) {
        const { memory } = calculateStateMonthlyIncomeTax(params, cents(rendimento), 0, 0);
        assert.equal(memory.redutorValor, redutorMaximo, String(rendimento));
    }
    const two = discountsOf({ padrao: 10276.04 }, {}, published, 2);
    assert.equal(two.incomeTaxDeductions.dependentes, 379.18);
    assert.equal(two.discounts.at(-1)!.base, 8809.98);
    const low = discountsOf({ padrao: 4000 });
    assert.equal(low.incomeTaxDeductions.metodo, 'simplificado');
    assert.equal(low.incomeTaxMemory.deducoes.total, 607.2);
    for (const dependents of [-1, 1.5, NaN]) assert.throws(() => discountsOf({ padrao: 4000 }, {}, published, dependents), /Dependentes/);
    const noValue = stateCivilCourtConfig(read, value => { delete value.dependent_deduction; });
    assert.throws(() => discountsOf({ padrao: 4000 }, {}, noValue, 1), /Dedução por dependente/);
});

test('mudar uma base não muda as outras', async () => {
    const office = { workplace: 'gabinete' as const };
    const before = (await payroll(office)).memory;
    const after = (await payroll({ ...office, pension: { ...limited, includeOptionalParcels: true } })).memory;
    assert.equal(before.bases.spprev, 6782.54);
    assert.deepEqual(after.bases, { ...before.bases, spprev: 8538.63 });
    assert.equal(pick(after, 'iamspe'), pick(before, 'iamspe'));
    assert.equal(after.gross, before.gross);

    for (const base of ['spprev', 'iamspe', 'irrf'] as const) {
        const config = stateCivilCourtConfig(read, value => {
            value.state_civil_payroll_rules.rubrics.find((item: any) => item.id === 'gj').bases[base] = 'no';
        });
        const { memory } = await payroll({}, { config });
        const reference = (await payroll()).memory;
        const judicial = reference.parcels.find(item => item.id === 'gj')!.amount;
        assert.deepEqual({ ...memory.bases, [base]: cents(memory.bases[base]) },
            { ...reference.bases, [base]: cents(reference.bases[base]) - cents(judicial) }, base);
    }
    // Incidência sem padrão definido é recusada, não tratada como zero.
    const undecided = stateCivilCourtConfig(read, value => { value.state_civil_payroll_rules.rubrics[0].bases.irrf = 'undecided'; });
    await assert.rejects(payroll({}, { config: undecided }), /Padrão: incidência sem regra definida/);
});

test('números dos descontos vêm da configuração', async () => {
    const config = stateCivilCourtConfig(read, value => {
        const target = value.state_civil_payroll_rules;
        target.pension.versions[0].brackets = [{ up_to: null, rate: 10 }];
        target.health_contribution.versions[0].member.base = 4;
        target.health_contribution.versions[0].senior_age = 30;
        target.health_contribution.versions[0].member.senior = 5;
        target.complementary_pension.versions[0].max_rate_percent = 9;
        value.rgps_tables.versions.at(-1).teto = 6000;
    });
    const { memory } = await payroll({ pension: { ...limited, complementaryPercent: 9 } }, { config });
    assert.deepEqual([pick(memory, 'spprev'), pick(memory, 'previdencia_complementar'), pick(memory, 'iamspe')], [600, 70.43, 339.13]);
    const truncated = stateCivilCourtConfig(read, value => { value.state_civil_payroll_rules.cents_rounding.truncate.push('iamspe'); });
    assert.equal(pick((await payroll({ positionId: 'administrador_judiciario' }, { config: truncated })).memory, 'iamspe'), 181.97);
    assert.equal(pick((await payroll({ positionId: 'assistente_social_judiciario' })).memory, 'iamspe'), 211.41);
});

test('avisos dos descontos: centavos mudam o líquido; regime complementar só orienta', async () => {
    const { memory } = await payroll();
    assert.deepEqual(memory.pendencies.map(item => [item.id, item.subjects, item.affectsNet]), [
        ['T-04', ['SPPREV', 'IAMSPE'], true],
        ['T-16', ['Previdência limitada ao teto do INSS'], false],
    ]);
    assert.equal(memory.definitive, false);
    const exempt = (await payroll({ ...commission, health: { contributes: false } })).memory;
    assert.ok(exempt.pendencies.every(item => !item.affectsNet));
    assert.equal(exempt.definitive, true);
});

test('mês futuro sem SPPREV e INSS usa as últimas e informa a vigência', async () => {
    const unlimited = { pension: { limitedToRgpsCeiling: false } };
    const current = await payroll(unlimited, { competencia: '2026-12' });
    const next = await payroll(unlimited, { competencia: '2027-12' });
    assert.equal(next.result.netSalary, current.result.netSalary);
    const spprev = { label: 'SPPREV', validFrom: '2026-01-01', validTo: '2026-12-31' };
    const incomeTax = { label: 'Imposto de Renda', validFrom: '2026-01-01', validTo: null };
    assert.deepEqual(current.result.breakdown.tablesUsed, [spprev, incomeTax]);
    assert.deepEqual(next.result.breakdown.tablesUsed, [spprev, incomeTax]);
    const limited = await payroll({ pension: { limitedToRgpsCeiling: true } }, { competencia: '2027-01' });
    assert.deepEqual(limited.result.breakdown.tablesUsed.map((item: any) => item.label), ['SPPREV', 'Teto do INSS', 'Imposto de Renda']);
    const onlyCommission = await payroll(commission, { competencia: '2027-01' });
    assert.deepEqual(onlyCommission.result.breakdown.tablesUsed.map((item: any) => item.label), ['INSS', 'Imposto de Renda']);
    // Buraco antes de uma versão nova não vira estimativa.
    const gap = stateCivilCourtConfig(read, value => {
        const versions = value.state_civil_payroll_rules.pension.versions;
        versions.push({ ...versions[0], valid_from: '2027-03-01', valid_to: '2027-12-31' });
    });
    assert.deepEqual(missingStateCivilTables(gap, gap.stateCivilPayroll!.rules, '2027-02'), ['SPPREV']);
});

test('mês só abre com SPPREV, INSS, IRRF e teto; dado ausente gera erro', async () => {
    assert.deepEqual(missingStateCivilTables(published, rules, '2026-12'), []);
    // Mês depois do fim das tabelas usa a última, como estimativa.
    assert.deepEqual(missingStateCivilTables(published, rules, '2027-01'), []);
    const config = stateCivilCourtConfig(read, value => {
        value.ir_deduction['2026'].valid_to = '2026-12-31';
        value.constitutional_ceiling_reference.versions[0].valid_to = '2026-12-31';
    });
    await assert.rejects(payroll({}, { config, competencia: '2027-01' }),
        /Competência 2027-01 não disponível: falta cadastrar IRRF, teto constitucional\./);
    for (const key of ['rgps_tables', 'ir_deduction', 'constitutional_ceiling_reference']) {
        await assert.rejects(payroll({}, { config: stateCivilCourtConfig(read, value => { delete value[key]; }) }), /falta cadastrar/, key);
    }
    for (const pension of [undefined, {}, { complementaryPercent: 1 }]) {
        await assert.rejects(payroll({ pension: pension as any }), /Informe se a contribuição à SPPREV é limitada/);
    }
    for (const [block, message] of [['health_contribution', /IAMSPE: não há regra/], ['complementary_pension', /Previdência complementar: não há regra/]] as const) {
        const expired = stateCivilCourtConfig(read, value => { value.state_civil_payroll_rules[block].versions[0].valid_to = '2026-11-30'; });
        await assert.rejects(payroll({}, { config: expired }), message);
    }
});
