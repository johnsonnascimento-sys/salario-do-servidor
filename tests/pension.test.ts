import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STATE, type CourtConfig } from '../src/types';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { buildComplementaryBase, calculateComplementaryPension, calculatePensionRetroactives } from '../src/services/agency/engine/modules/pensionCalculations';
import { getEffectiveBasicSalary, resolveSecondaryGratificationForParams } from '../src/services/agency/engine/modules/baseCalculations';
import { calculatePssBreakdown } from '../src/core/calculations/taxUtils';
import { calculateCareerIncomeTax } from '../src/services/agency/engine/payrollIncomeTax';
import type { IAgencyCalculationParams } from '../src/services/agency/engine/types';
import { buildPensionContext, calculateMonthlyPensionContext, getPensionEligibility } from '../src/services/agency/engine/modules/pensionContext';

// Deliberately synthetic rates and amounts; no production configuration is read or changed.
const configuration = (): CourtConfig => ({
    bases: { salario: { teste: { A1: 6000 } }, funcoes: { fc1: 1000 } },
    historico_pss: {
        atual: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: 0.1 }] },
        anterior: { teto_rgps: 4000, faixas: [{ min: 0, max: 100000, rate: 0.08 }] },
    },
    historico_ir: { teste: 100 },
    historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: 0.2, deduction: 100 }] },
    historico_ir_metadata: { teste: { validFrom: '2026-01-01', reference: 'Synthetic pension isolation fixture',
        rra: { reductionApplicable: false, deductDependents: false, deductComplementaryPension: false } } },
    values: { deducao_dep: 100 },
    payrollRules: { gajRate: 0.5, specificGratificationRate: 0.1, vrRateOnCj1: 0.1,
        monthDayDivisor: 30, overtimeMonthHours: 200, overtimeMultipliers: { he50: 1.5, he100: 2 }, transportWorkdays: 22,
        transportDiscountRate: 0.06, irrfTopRate: 0.2 },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
    previdenciaComplementar: {
        enabled: true, scope: 'patrocinado', baseRule: 'excedente_teto_rgps', includeThirteenth: true,
        sponsoredRate: { min: 0.065, max: 0.085, step: 0.005, defaultRpc: 0.085 },
        facultativeRate: { minIfPositive: 0.025, default: 0 },
        linkedRate: { min: 0.065, max: 0.22, step: 0.005 }, minimumUrpUnits: 10,
        urpByCompetence: { '2026-07': 100, '2025-11': 90 },
        urpSourcesByCompetence: { '2026-07': 'https://example.test/2026-07', '2025-11': 'https://example.test/2025-11' },
        incidenceRules: { fc: true, gas: true, gae: true, aqTreino: true },
        rubricCatalog: [
            { id: 'teste_credito', label: 'Crédito de teste elegível', classification: 'obrigatoria', validFrom: '2024-01', source: 'Fixture sintética' },
            { id: 'teste_excluida', label: 'Crédito de teste excluído', classification: 'excluida', validFrom: '2024-01', source: 'Fixture sintética' },
        ],
    },
});
const parameters = (patch: Partial<IAgencyCalculationParams> = {}): IAgencyCalculationParams => ({
    ...mapStateToAgencyParams({ ...INITIAL_STATE, cargo: 'teste', padrao: 'A1', funcao: 'fc1',
        tabelaPSS: 'atual', tabelaIR: 'teste', regimePrev: 'rpc', funprespParticipacao: 'patrocinado',
        funprespAliq: 0.085 }, 'jmu', configuration()),
    competencia: '2026-07', ...patch,
});

test('eligibility matrix is shared for all legacy regimes and includes exact ceiling', () => {
    for (const regime of ['antigo', 'novo_antigo']) {
        for (const base of [0, 4000, 5000, 9000]) {
            assert.deepEqual(getPensionEligibility(regime, base, 5000).allowed, ['nao', 'vinculado']);
        }
    }
    for (const regime of ['migrado', 'rpc']) {
        for (const base of [0, 4000, 5000]) {
            assert.deepEqual(getPensionEligibility(regime, base, 5000).allowed, ['nao', 'vinculado']);
        }
        assert.deepEqual(getPensionEligibility(regime, 9000, 5000).allowed, ['nao', 'patrocinado']);
        assert.deepEqual(getPensionEligibility(regime, 4000, 5000, '13').allowed, ['nao', 'patrocinado', 'vinculado']);
    }
    assert.deepEqual(getPensionEligibility('rpc', 9000, 5000, 'mensal', false).allowed, ['nao']);
    assert.throws(() => getPensionEligibility('desconhecido', 9000, 5000), /regime inválido/);
    for (const invalid of [-1, NaN, Infinity]) {
        assert.throws(() => getPensionEligibility('rpc', invalid, 5000), /base complementar/);
        assert.throws(() => getPensionEligibility('rpc', 9000, invalid), /teto/);
    }
});

test('monthly context precedes current participation validation and uses the exact deduction components', async () => {
    const p = parameters({ regimePrev: 'antigo', funprespParticipacao: 'patrocinado', funprespAliq: NaN,
        funprespBaseIntegral: -1, funprespVinculadaInicio: '', funprespIncluirFC: true,
        funprespIncluirGAS: true, gratEspecificaTipo: 'gas', aqTreinoPerc: 0.01,
        funprespIncluirAQTreino: true, incidirPSSGrat: true,
        rubricasExtras: [{ id: 'r', descricao: 'Teste', valor: 100, tipo: 'D', incideIR: true, pensionRubricId: 'teste_credito',
            incidePSS: true, isEA: false, incideFunpresp: true }] });
    const context = await calculateMonthlyPensionContext(p);
    assert.equal(context.base, 10560);
    assert.equal(context.baseRppsIntegral, 9500);
    assert.equal(context.componentes.fc, 1000);
    assert.equal(context.componentes.rubricas, -100);
    assert.deepEqual(context.allowed, ['nao', 'vinculado']);
    const valid = { ...p, funprespParticipacao: 'vinculado' as const, funprespAliq: 0.065,
        funprespBaseIntegral: 1200, funprespVinculadaInicio: '2026-07' };
    const result = await new AgencyCalculationEngine().calculateTotal(valid);
    const memory = result.pensionMemory!.mensal!;
    assert.equal(memory.baseRppsIntegral, context.baseRppsIntegral);
    assert.deepEqual(memory.componentes, context.componentes);
    assert.equal(memory.normal, 78);
});

test('context uses selected historical table, does not substitute missing tables or salary data', async () => {
    const context = buildPensionContext(parameters({ tabelaPSS: 'anterior' }), 4500);
    assert.equal(context.teto, 4000);
    assert.deepEqual(context.allowed, ['nao', 'patrocinado']);
    assert.deepEqual(buildPensionContext(parameters({ tabelaPSS: 'atual' }), 4500).allowed, ['nao', 'vinculado']);
    assert.throws(() => buildPensionContext(parameters({ tabelaPSS: 'ausente' }), 4500), /tabela de RPPS/);
    await assert.rejects(calculateMonthlyPensionContext(parameters({ cargo: 'ausente' })), /base salarial/);
    await assert.rejects(calculateMonthlyPensionContext(parameters({ funcao: 'ausente' })), /componente fc/);
    const disabled = parameters();
    disabled.agencyConfig!.previdenciaComplementar!.enabled = false;
    assert.deepEqual((await calculateMonthlyPensionContext(disabled)).allowed, ['nao']);
});

test('RPPS capped is independent of complementary participation and excluded benefits', async () => {
    const engine = new AgencyCalculationEngine();
    const noPlan = await engine.calculateTotal(parameters({ funprespParticipacao: 'nao', funprespAliq: 0 }));
    const plan = await engine.calculateTotal(parameters());
    assert.equal(noPlan.breakdown.pss, 500);
    assert.equal(plan.breakdown.pss, 500);
    assert.equal(plan.breakdown.funpresp, 340);
    assert.equal(plan.breakdown.funprespPatrocinador, 340);
    assert.equal(noPlan.netSalary - plan.netSalary, 272); // 340 deduction less 68 IR saving.
});

test('FC, GAS and AQ treino choices affect only complementary base', async () => {
    const engine = new AgencyCalculationEngine();
    const basic = parameters({ gratEspecificaTipo: 'gas', aqTreinoPerc: 0.01 });
    const before = await engine.calculateTotal(basic);
    const after = await engine.calculateTotal({ ...basic, funprespIncluirFC: true, funprespIncluirGAS: true, funprespIncluirAQTreino: true });
    assert.equal(before.breakdown.pss, after.breakdown.pss);
    assert.equal(after.breakdown.baseFunpresp - before.breakdown.baseFunpresp, 1660);
});

test('RPPS unlimited remains independent and accepts linked, not sponsored, participation', async () => {
    const engine = new AgencyCalculationEngine();
    const base = parameters({ regimePrev: 'antigo', funprespParticipacao: 'nao', funprespAliq: 0 });
    assert.equal((await engine.calculateTotal(base)).breakdown.pss, 900);
    await assert.rejects(engine.calculateTotal({ ...base, funprespParticipacao: 'patrocinado', funprespAliq: 0.085 }), /patrocinada exige/);
    const linked = await engine.calculateTotal({ ...base, funprespParticipacao: 'vinculado',
        funprespBaseIntegral: 1200, funprespVinculadaInicio: '2026-07', funprespAliq: 0.065 });
    assert.equal(linked.breakdown.funpresp, 78);
    assert.equal(linked.breakdown.funprespPatrocinador, 0);
    assert.equal(linked.breakdown.pss, 900);
});

test('linked requires dated URP, source, subscription date and minimum participation salary', () => {
    const base = parameters({ funprespParticipacao: 'vinculado', funprespAliq: 0.065, funprespBaseIntegral: 1200 });
    assert.throws(() => calculateComplementaryPension(base, 4000, 4000), /início/);
    assert.throws(() => calculateComplementaryPension({ ...base, funprespVinculadaInicio: '2026-06' }, 4000, 4000), /URP/);
    assert.throws(() => calculateComplementaryPension({ ...base, funprespVinculadaInicio: '2026-07', funprespBaseIntegral: 999 }, 4000, 4000), /mínimo/);
    const older = calculateComplementaryPension({ ...base, funprespVinculadaInicio: '2024-01', funprespBaseIntegral: 900 }, 4000, 4000);
    assert.equal(older.normal, 58.5);
});

test('zero, below and exact ceiling preserve RPPS and require appropriate participation category', () => {
    for (const amount of [0, 4000, 5000]) {
        const p = parameters({ funprespParticipacao: 'nao', funprespAliq: 0 });
        const memory = calculateComplementaryPension(p, amount, amount);
        assert.equal(memory.baseRpps, amount);
        assert.equal(memory.descontoFolha, 0);
        assert.throws(() => calculateComplementaryPension(parameters(), amount, amount), /acima do teto/);
    }
});

test('13th complementary contribution is deducted, returned, and reconciles net salary', async () => {
    const engine = new AgencyCalculationEngine();
    const p = parameters({ adiant13Venc: 1, segunda13Venc: 1, adiant13FC: 1, segunda13FC: 1 });
    const result = await engine.calculateTotal(p);
    assert.equal(result.breakdown.funpresp13, 340);
    assert.equal(result.pensionMemory?.thirteenth?.descontoFolha, 340);
    const ordinary = await engine.calculateTotal(parameters());
    assert.equal(result.totalDeductions - ordinary.totalDeductions,
        result.breakdown.pss13 + result.breakdown.funpresp13 + result.breakdown.imposto13 + result.breakdown.debitoPrimeiraParcela13);
    assert.equal((await engine.calculateTotal({ ...p, segunda13Venc: 0, segunda13FC: 0 })).breakdown.funpresp13, 0);
});

test('disabled configuration and includeThirteenth govern engine, independently of UI', () => {
    const p = parameters();
    p.agencyConfig!.previdenciaComplementar!.includeThirteenth = false;
    assert.equal(calculateComplementaryPension(p, 9000, 9000, '13').descontoFolha, 0);
    p.agencyConfig!.previdenciaComplementar!.enabled = false;
    assert.throws(() => calculateComplementaryPension(p, 9000, 9000), /não habilitada/);
    p.agencyConfig!.previdenciaComplementar = undefined;
    assert.throws(() => calculateComplementaryPension(p, 9000, 9000), /não habilitada/);
});

test('negative, nonfinite and out-of-grid rates are rejected by engine', () => {
    for (const rate of [-1, NaN, Infinity, 0.07 + 0.001, 0.9]) {
        assert.throws(() => calculateComplementaryPension(parameters({ funprespAliq: rate }), 9000, 9000), /Previdência/);
    }
    assert.throws(() => calculateComplementaryPension(parameters({ funprespFacul: 0.01 }), 9000, 9000), /limites/);
    for (const rate of [0.065, 0.07, 0.075, 0.08, 0.085]) {
        assert.equal(calculateComplementaryPension(parameters({ funprespAliq: rate }), 9000, 9000).normal, 4000 * rate);
    }
});

test('facultative and one-off payroll contributions do not receive employer matching; external excludes net and IR', () => {
    const payroll = calculateComplementaryPension(parameters({ funprespFacul: 0.025, funprespFaculValor: 150, funprespFaculForma: 'folha' }), 9000, 9000);
    assert.equal(payroll.descontoFolha, 590);
    assert.equal(payroll.dedutivelIRFolha, 590);
    assert.equal(payroll.patrocinador, 340);
    assert.equal(payroll.deducaoSujeitaLimiteAnual, 250);
    const external = calculateComplementaryPension(parameters({ funprespFacul: 0.025, funprespFaculValor: 150, funprespFaculForma: 'externo' }), 9000, 9000);
    assert.equal(external.descontoFolha, 340);
    assert.equal(external.aporteExterno, 150);
    assert.equal(external.facultativaExterna, 100);
    assert.equal(external.dedutivelIRFolha, 340);
});

test('linked salary maximum, supplementary one-off minimum, and nonfinite bases are validated', () => {
    assert.throws(() => calculateComplementaryPension(parameters({ funprespParticipacao: 'vinculado',
        funprespBaseIntegral: 6000, funprespVinculadaInicio: '2026-07', funprespAliq: 0.065 }), 4000, 4000), /exceder/);
    assert.throws(() => calculateComplementaryPension(parameters({ funprespFaculValor: 99 }), 9000, 9000), /mínimo/);
    assert.throws(() => calculateComplementaryPension(parameters(), NaN, 9000), /base RPPS/);
    assert.throws(() => calculateComplementaryPension(parameters(), 9000, Infinity), /base complementar/);
    assert.throws(() => calculateComplementaryPension(parameters({ funprespRevisarOpcoes: true }), 9000, 9000), /revise e confirme/);
});

test('manual rubrics have independent opt-in complementary incidence', async () => {
    const p = parameters({ rubricasExtras: [{ id: 'r', descricao: 'Teste', valor: 100, tipo: 'C', incideIR: true, pensionRubricId: 'teste_credito',
        incidePSS: false, isEA: false, pssCompetenciaSeparada: false, incideFunpresp: true }] });
    const result = await new AgencyCalculationEngine().calculateTotal(p);
    assert.equal(result.breakdown.baseRpps, 5000);
    assert.equal(result.breakdown.baseFunpresp, 4100);
});

test('historical recalculation uses historical total less actually paid, with separate 13th ceiling', () => {
    const p = parameters({ pensionRetroEntries: [{ id: 'e', competencia: '2025-07', tabelaPSS: 'anterior',
        baseRppsOriginal: 3000, baseRppsDevida: 6000, baseComplementarOriginal: 5000, baseComplementarDevida: 6000,
        contribuicaoRppsRecolhida: 240, contribuicaoComplementarRecolhida: 85,
        aliquotaNormal: 0.085 }] });
    const [result] = calculatePensionRetroactives(p);
    assert.equal(result.rpps, 80); // 4000 * 8% - 240; not today's 10% marginal.
    assert.equal(result.complementar, 85); // (6000 - 4000) * 8.5% - 85.
    p.pensionRetroEntries![0].tipo = '13';
    assert.equal(calculatePensionRetroactives(p)[0].rpps, 80);
});

test('legacy capped EA cannot silently apply current marginal rate', async () => {
    const p = parameters({ irEaContext: { mesPagamento: '2026-07' }, rubricasExtras: [{ competenciasEA: ['2025-01'], id: 'r', descricao: 'EA', valor: 100, tipo: 'C', incideIR: false,
        incidePSS: true, isEA: true, pssCompetenciaSeparada: true }] });
    await assert.rejects(new AgencyCalculationEngine().calculateTotal(p), /por competência/);
});

test('manual adjustments require documentary reason and refunds are not silently clamped', () => {
    const p = parameters({ pensionRetroEntries: [{ id: 'm', competencia: '2025-01', modo: 'manual', ajusteRpps: 10 }] });
    assert.throws(() => calculatePensionRetroactives(p), /justificativa/);
    p.pensionRetroEntries![0].justificativa = 'Valor informado na folha original';
    assert.equal(calculatePensionRetroactives(p)[0].rpps, 10);
    p.pensionRetroEntries![0].ajusteRpps = -1;
    assert.throws(() => calculatePensionRetroactives(p), /não negativo/);
});

test('anonymous August and September payroll reconciliation: capped RPPS plus opted-in GAS/training', async () => {
    const config = configuration();
    config.bases.salario = { tecnico: { C13: 4846.27 } };
    config.bases.funcoes = { fc4: 2498.33 };
    config.values.cj1_integral_base = 7715.5;
    config.payrollRules!.gajRate = 1.4;
    config.payrollRules!.specificGratificationRate = 0.35;
    config.historico_pss['2026'] = { teto_rgps: 8475.55, faixas: [
        { min: 0, max: 1621, rate: 0.075 },
        { min: 1621, max: 2902.84, rate: 0.09 },
        { min: 2902.84, max: 4354.27, rate: 0.12 },
        { min: 4354.27, max: 8475.55, rate: 0.14 },
    ] };
    const p = parameters({ agencyConfig: config, periodo: 1, cargo: 'tecnico', padrao: 'C13', funcao: 'fc4',
        tabelaPSS: '2026', gratEspecificaTipo: 'gas', aqTituloVR: 1, aqTreinoVR: 0.4,
        vpni_lei: 771.55, funprespIncluirGAS: true, funprespIncluirAQTreino: true });
    const engine = new AgencyCalculationEngine();
    const september = await engine.calculateTotal(p);
    assert.equal(Math.round(september.breakdown.pss * 100) / 100, 988.09);
    assert.equal(september.breakdown.funpresp, 569.79);
    assert.equal(Math.round((september.breakdown.pss + september.breakdown.funpresp) * 100) / 100, 1557.88);
    const august = await engine.calculateTotal({ ...p, rubricasExtras: [{ id: 'passivo', descricao: 'Passivo previdenciário EC',
        tipo: 'C', valor: 61.99, incidePSS: true, incideIR: true, isEA: false, pensionRubricId: 'teste_credito',
        pssCompetenciaSeparada: false, incideFunpresp: true }] });
    assert.equal(august.breakdown.funpresp, 575.06);
    assert.equal(Math.round((august.breakdown.pss + august.breakdown.funpresp) * 100) / 100, 1563.15);
});

test('retroactive destinations reduce only the selected IR base and flags do not double charge', async () => {
    const engine = new AgencyCalculationEngine();
    const base = parameters({ adiant13Venc: 1, segunda13Venc: 1, irEaContext: { mesPagamento: '2026-07' },
        rubricasExtras: [{ competenciasEA: ['2025-01'], id: 'r', descricao: 'Retroativo', tipo: 'C', valor: 1000,
            incideIR: true, incidePSS: false, pssCompetenciaSeparada: false, isEA: true, pensionRubricId: 'teste_excluida' }] });
    for (const destinoIR of ['mensal', 'ea', '13'] as const) {
        const result = await engine.calculateTotal({ ...base, pensionRetroEntries: [{ id: 'm', competencia: '2025-01',
            modo: 'manual', destinoIR, ajusteRpps: 100, ajusteComplementar: 50, justificativa: 'Apuração individualizada' }] });
        assert.equal(result.breakdown.pssEA, 100);
        assert.equal(result.breakdown.funprespEA, 50);
        assert.equal(result.pensionMemory?.retroativos[0].destinoIR, destinoIR);
        const noAdjustment = await engine.calculateTotal({ ...base, pensionRetroEntries: [{ id: 'm', competencia: '2025-01',
            modo: 'manual', destinoIR, ajusteRpps: 0, ajusteComplementar: 0, justificativa: 'Controle sem ajuste' }] });
        for (const [destination, field] of [['mensal', 'irrf'], ['ea', 'irEA'], ['13', 'imposto13']]) {
            assert.equal(Math.round((noAdjustment.breakdown[field] - result.breakdown[field]) * 100) / 100,
                destination === destinoIR ? (destination === 'ea' ? 20 : 30) : 0); // RRA deducts official pension only.
        }
        // Removing EA flags only changes calculation classification, never adds a second pension assessment.
        const comparison = await engine.calculateTotal({ ...base,
            rubricasExtras: base.rubricasExtras!.map(r => ({ ...r, incidePSS: false, pssCompetenciaSeparada: false })),
            pensionRetroEntries: [{ id: 'm', competencia: '2025-01', modo: 'manual', destinoIR,
                ajusteRpps: 100, ajusteComplementar: 50, justificativa: 'Apuração individualizada' }] });
        assert.equal(result.totalDeductions, comparison.totalDeductions);
    }
});

test('partial 13th below ceiling has zero complementary deduction and invalid RPPS tables always block', () => {
    assert.equal(calculateComplementaryPension(parameters(), 4000, 4000, '13').descontoFolha, 0);
    const p = parameters({ regimePrev: 'antigo', funprespParticipacao: 'nao' });
    delete p.agencyConfig!.historico_pss.atual;
    assert.throws(() => calculateComplementaryPension(p, 9000, 9000), /tabela de RPPS/);
});

test('historical linked requires its own selection and historical normal rate rather than today inputs', () => {
    const p = parameters({ regimePrev: 'antigo', funprespParticipacao: 'vinculado', funprespBaseIntegral: 2000,
        funprespVinculadaInicio: '2026-07', funprespAliq: 0.065,
        pensionRetroEntries: [{ id: 'e', competencia: '2026-07', tabelaPSS: 'atual',
            baseRppsOriginal: 3000, baseRppsDevida: 4000, baseComplementarOriginal: 3000, baseComplementarDevida: 4000,
            contribuicaoRppsRecolhida: 300, contribuicaoComplementarRecolhida: 0 }] });
    assert.throws(() => calculatePensionRetroactives(p), /alíquota normal histórica/);
    p.pensionRetroEntries![0].aliquotaNormal = 0.07;
    assert.throws(() => calculatePensionRetroactives(p), /início/);
    p.pensionRetroEntries![0].inicioVinculado = '2026-07';
    p.pensionRetroEntries![0].salarioParticipacaoVinculado = 1000;
    const result = calculatePensionRetroactives(p)[0];
    assert.equal(result.complementar, 70);
    assert.equal(result.rpps, 100);
    assert.equal(result.entrada?.salarioParticipacaoVinculado, 1000);
});

test('capped 13th honors the RPPS gratification option without changing complementary opt-ins', async () => {
    const engine = new AgencyCalculationEngine();
    const config = configuration();
    config.bases.salario.teste.A1 = 2000;
    const p = parameters({ agencyConfig: config, gratEspecificaTipo: 'gas', funprespParticipacao: 'nao',
        funprespAliq: 0, adiant13Venc: 1, segunda13Venc: 1, incidirPSSGrat: true });
    const included = await engine.calculateTotal(p);
    const excluded = await engine.calculateTotal({ ...p, incidirPSSGrat: false });
    assert.equal(included.breakdown.pss13 - excluded.breakdown.pss13, 20);
});

for (const [left, right] of [['antigo', 'novo_antigo'], ['migrado', 'rpc']] as const) {
    test('aliases produzem os mesmos resultados completos: ' + left + '/' + right, async () => {
        const engine = new AgencyCalculationEngine();
        for (const salary of [2000, 10000 / 3, 6000]) {
            const cfg = configuration();
            cfg.bases.salario.teste.A1 = salary;
            const above = salary * 1.5 > cfg.historico_pss.atual.teto_rgps;
            for (const participation of ['nao', ...(left === 'antigo' || !above ? ['vinculado'] : ['patrocinado'])] as const) {
                const p = parameters({ agencyConfig: cfg, funprespParticipacao: participation as IAgencyCalculationParams['funprespParticipacao'],
                    funprespAliq: .085, funprespBaseIntegral: 1200, funprespVinculadaInicio: '2026-07',
                    adiant13Venc: 1, segunda13Venc: 1, adiant13FC: 1, segunda13FC: 1,
                    heQtd50: 2, heQtd100: 1, recebeAbono: true });
                assert.deepEqual(await engine.calculateTotal({ ...p, regimePrev: left }), await engine.calculateTotal({ ...p, regimePrev: right }));
            }
        }
        const retro = parameters({ funprespParticipacao: 'nao', pensionRetroEntries: [{ id: 'r', competencia: '2025-07', tabelaPSS: 'anterior',
            baseRppsOriginal: 3000, baseRppsDevida: 6000, baseComplementarOriginal: 3000, baseComplementarDevida: 6000,
            contribuicaoRppsRecolhida: 240, contribuicaoComplementarRecolhida: 0 }] });
        assert.deepEqual(calculatePensionRetroactives({ ...retro, regimePrev: left }), calculatePensionRetroactives({ ...retro, regimePrev: right }));
    });
}

test('calculatePssBreakdown e calculateComplementaryPension expõem alíquota efetiva e faixas progressivas (EC 103/2019)', () => {
    const table2026 = {
        teto_rgps: 8475.55,
        faixas: [
            { min: 0, max: 1621, rate: 0.075 },
            { min: 1621, max: 2902.84, rate: 0.09 },
            { min: 2902.84, max: 4354.27, rate: 0.12 },
            { min: 4354.27, max: 8475.55, rate: 0.14 },
            { min: 8475.55, max: 14514.3, rate: 0.145 },
            { min: 14514.3, max: 29028.57, rate: 0.165 },
        ],
    };
    const breakdown = calculatePssBreakdown(16040.88, table2026);
    assert.equal(breakdown.brackets.length, 6);
    assert.equal(Math.round(breakdown.total * 100) / 100, 2115.6);
    assert.equal(Math.round(breakdown.effectiveRate * 10000) / 100, 13.19);
    assert.ok(Math.abs(breakdown.brackets[0].valor - 121.575) < 1e-9);
    assert.equal(Math.round(breakdown.brackets[5].parcela * 100) / 100, 1526.58);
    assert.equal(Math.round(breakdown.brackets[5].valor * 100) / 100, 251.89);

    const cfg = configuration();
    cfg.historico_pss['2026'] = table2026;
    const pCapped = parameters({ agencyConfig: cfg, regimePrev: 'rpc', tabelaPSS: '2026', funprespParticipacao: 'nao' });
    const cappedMemory = calculateComplementaryPension(pCapped, 16040.88, 16040.88, 'mensal');
    assert.equal(cappedMemory.baseRpps, 8475.55);
    assert.equal(cappedMemory.faixasRpps?.length, 4);
    assert.equal(cappedMemory.contribuicaoRpps, 988.09);
    assert.equal(Math.round((cappedMemory.aliquotaEfetivaRpps ?? 0) * 10000) / 100, 11.66);

    const p13 = parameters({ agencyConfig: cfg, regimePrev: 'antigo', tabelaPSS: '2026', funprespParticipacao: 'nao' });
    const thirteenthMemory = calculateComplementaryPension(p13, 16040.88, 16040.88, '13');
    assert.equal(thirteenthMemory.faixasRpps?.length, 6);
    assert.equal(thirteenthMemory.contribuicaoRpps, 2115.6);
});

test('PSS conta cada faixa desde o mínimo publicado e deixa a última aberta', () => {
    const table = {
        teto_rgps: 8475.55,
        faixas: [
            { min: 0, max: 1621, rate: 0.075 },
            { min: 1621.01, max: 2902.84, rate: 0.09 },
            { min: 2902.85, max: 4354.27, rate: 0.12 },
            { min: 4354.28, max: 8475.55, rate: 0.14 },
            { min: 8475.56, max: 14514.30, rate: 0.145 },
            { min: 14514.31, max: 29028.57, rate: 0.165 },
            { min: 29028.58, max: 56605.73, rate: 0.19 },
            { min: 56605.74, max: 999999999, rate: 0.22 },
        ],
    };
    const cfg = configuration();
    cfg.historico_pss['2026'] = table;
    const p = parameters({ agencyConfig: cfg, regimePrev: 'antigo', tabelaPSS: '2026', funprespParticipacao: 'nao' });
    assert.equal(calculateComplementaryPension(p, 16040.88, 16040.88, 'mensal').contribuicaoRpps, 2115.59);
    assert.equal(calculateComplementaryPension(p, 16040.88, 16040.88, '13').contribuicaoRpps, 2115.59);
    assert.equal(Math.round(calculatePssBreakdown(8475.55, table).total * 100), 98809);
    assert.equal(calculatePssBreakdown(1621.01, table).brackets.length, 1);
    assert.ok(Math.abs(calculatePssBreakdown(1621.02, table).brackets[1].parcela - 0.01) < 1e-9);
    assert.equal(calculatePssBreakdown(56605.75, table).brackets.at(-1)?.min, 56605.74);
    assert.equal(calculatePssBreakdown(1_000_000_000, table).brackets.at(-1)?.max, Infinity);
});

test('PSS reproduz as contribuições de dois contracheques da JMU (10/2025 e 10/2026)', () => {
    const faixas = (limits: number[]) => [0.075, 0.09, 0.12, 0.14, 0.145, 0.165].map((rate, index) => ({
        min: index ? Number((limits[index - 1] + 0.01).toFixed(2)) : 0, max: limits[index], rate,
    }));
    const tables = {
        2025: { teto_rgps: 8157.41, faixas: faixas([1518, 2793.88, 4190.83, 8157.41, 13969.49, 27938.96]) },
        2026: { teto_rgps: 8475.55, faixas: faixas([1621, 2902.84, 4354.27, 8475.55, 14514.3, 29028.57]) },
    };
    // Bases: vencimento, GAJ, AQ de pós-graduação e, em 2026, VPNI.
    for (const [year, items, paid] of [
        [2025, [5663.47, 7928.86, 424.76], 1802.23],
        [2026, [6116.55, 8563.17, 771.55, 771.55], 2145.61],
    ] as const) {
        const cfg = configuration();
        cfg.historico_pss[String(year)] = tables[year];
        const base = Number(items.reduce((sum, value) => sum + value, 0).toFixed(2));
        const p = parameters({ agencyConfig: cfg, regimePrev: 'antigo', tabelaPSS: String(year), funprespParticipacao: 'nao' });
        for (const kind of ['mensal', '13'] as const) assert.equal(calculateComplementaryPension(p, base, base, kind).contribuicaoRpps, paid);
    }
});

test('vencimento reajustado e GAJ fecham em centavos para Técnico A2', () => {
    const cfg = configuration();
    cfg.bases.salario = { tecnico: { A2: 3885.06 } };
    cfg.adjustment_schedule = [{ period: 2, percentage: 0.08 }];
    cfg.payrollRules = { ...cfg.payrollRules, gajRate: 1.4 } as CourtConfig['payrollRules'];
    const p = parameters({ agencyConfig: cfg, cargo: 'tecnico', padrao: 'A2', periodo: 2 });
    const basic = getEffectiveBasicSalary(2, cfg, 'tecnico', 'A2');
    assert.equal(basic, 4195.86);
    assert.equal(resolveSecondaryGratificationForParams(p, basic, cfg).amount, 5874.20);

    const explicit = (roundBaseBeforeGratification: boolean): CourtConfig => ({
        ...cfg,
        remunerationModel: { type: 'activity_gratification', activityGratificationRate: 1.4, roundBaseBeforeGratification },
    });
    const mpu = explicit(true);
    const mpuBasic = getEffectiveBasicSalary(2, mpu, 'tecnico', 'A2');
    assert.equal(mpuBasic, basic);
    assert.equal(resolveSecondaryGratificationForParams(p, mpuBasic, mpu).amount, 5874.20);
    const legacy = explicit(false);
    const unrounded = getEffectiveBasicSalary(2, legacy, 'tecnico', 'A2');
    assert.equal(unrounded, 3885.06 * 1.08);
    assert.equal(resolveSecondaryGratificationForParams(p, unrounded, legacy).amount, unrounded * 1.4);
});

test('calculateCareerIncomeTax expõe faixa, parcela a deduzir e redutor da Lei 15.270/2025', () => {
    const cfg = configuration();
    cfg.historico_ir_brackets['2026'] = [
        { min: 0, max: 2428.8, rate: 0, deduction: 0 },
        { min: 2428.81, max: 2826.65, rate: 0.075, deduction: 182.16 },
        { min: 2826.66, max: 3751.05, rate: 0.15, deduction: 394.16 },
        { min: 3751.06, max: 4664.68, rate: 0.225, deduction: 675.49 },
        { min: 4664.69, max: Infinity, rate: 0.275, deduction: 908.73 },
    ];
    cfg.historico_ir_metadata['2026'] = {
        validFrom: '2026-01-01',
        reference: 'Lei 15.270/2025',
        rra: { reductionApplicable: false, deductDependents: false, deductComplementaryPension: false },
        payroll: {
            simplifiedDeduction: 607.2,
            reductionApplicable: true,
            reduction: {
                status: 'verified',
                exemptIncome: 5000,
                partialIncome: 7350,
                maxReduction: 312.89,
                intercept: 978.62,
                slope: 0.133145,
                reference: 'Lei 15.270/2025',
            },
        },
    };
    const p = parameters({ agencyConfig: cfg, tabelaIR: '2026' });
    const high = calculateCareerIncomeTax(p, 16040.88, 2115.6, { preserveUnroundedWhenTopBracketWithoutReduction: true });
    assert.equal(high.rate, 0.275);
    assert.equal(high.bracketDeduction, 908.73);
    assert.equal(high.reductionApplicable, true);
    assert.equal(high.reductionPartialIncome, 7350);
    assert.equal(high.reduction, 0);
    assert.equal(Math.round((high.amount + Number.EPSILON) * 100) / 100, 2920.72);

    const exempt = calculateCareerIncomeTax(p, 4800, 500);
    assert.equal(exempt.reductionApplicable, true);
    assert.ok(exempt.reduction > 0);
    assert.equal(exempt.amount, 0);
});
