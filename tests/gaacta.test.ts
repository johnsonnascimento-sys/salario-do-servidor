import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PGlite } from '@electric-sql/pglite';
import { GaactaCompensatoryLeaveCard } from '../src/components/Calculator/cards/GaactaCompensatoryLeaveCard';
import { resolveOrgCapabilities } from '../src/services/config/orgCapabilities';
import { isSpecificCreditAvailable, specificCreditParts } from '../src/utils/specificCredits';
import { buildOccupationalComposicaoBase } from '../src/services/agency/engine/modules/occupationalPayCalculations';

import { buildCalculatorSearchIndex, searchCalculator } from '../src/components/Calculator/calculatorSearchIndex';
import { CALCULATOR_STEP } from '../src/components/Calculator/calculatorSections';
import { calculateGaacta, resolveGaactaRule } from '../src/services/agency/engine/modules/gaactaCalculations';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { INITIAL_STATE, CourtConfig } from '../src/types';
import { PREDEFINED_OPTIONS, hasPresetValue } from '../src/components/Calculator/dynamicPayrollForm.helpers';

// Config mock para testes da JMU em 2026
const mockJmuConfig: any = {
    orgSlug: 'jmu',
    gaactaRules: {
        enabled: true,
        versions: [{ validFrom: '2026-06', percentage: 0.15, reference: 'Resolução STM nº 397/2026' }]
    },
    careerCatalog: {
        noFunctionCode: '0',
        noFunctionLabel: 'Sem função',
        cargoLabels: { analista: 'Analista Judiciário', tecnico: 'Técnico Judiciário' }
    },
    payrollRules: {
        gajRate: 1.4,
        monthDayDivisor: 30,
        vrRateOnCj1: 0.05,
        overtimeMonthHours: 175,
        specificGratificationRate: 0.35,
    },
    benefits: {
        auxilio_alimentacao: 0,
        auxilio_transporte: 0,
        assistencia_pre_escolar: 0
    },
    values: {
        cj1_integral_base: 10990.74,
        reajustes: [
            { period: 0, percentage: 0 },
            { period: 1, percentage: 8.0 }
        ]
    },
    bases: {
        salario: {
            analista: {
                C13: 9292.14 // reajustado em 8% = 10035.51
            }
        },
        funcoes: {
            cj3: 10029.94 // reajustado em 8% = 10832.33
        }
    },
    historico_pss: {
        '2026': {
            teto_rgps: 8475.55,
            faixas: [
                { min: 0, max: 1621.00, rate: 0.075 },
                { min: 1621.01, max: 2902.84, rate: 0.090 },
                { min: 2902.85, max: 4354.27, rate: 0.120 },
                { min: 4354.28, max: 8475.55, rate: 0.140 },
                { min: 8475.56, max: 14514.30, rate: 0.145 },
                { min: 14514.31, max: 29028.58, rate: 0.165 },
                { min: 29028.59, max: 56605.73, rate: 0.190 },
                { min: 56605.74, max: 999999999, rate: 0.220 }
            ]
        }
    },
    historico_ir: { '2025_maio': 908.73 },
    historico_ir_brackets: {
        '2025_maio': [
            { min: 0, max: 2259.20, rate: 0, deduction: 0 },
            { min: 2259.21, max: 2826.65, rate: 0.075, deduction: 169.44 },
            { min: 2826.66, max: 3751.05, rate: 0.150, deduction: 381.44 },
            { min: 3751.06, max: 4664.68, rate: 0.225, deduction: 662.77 },
            { min: 4664.69, max: Infinity, rate: 0.275, deduction: 908.73 }
        ]
    }
};

test('GAACTA: Servidor comissionado CJ-3 tem elegibilidade confirmada', async () => {
    const params: any = {
        orgSlug: 'jmu',
        agencyConfig: mockJmuConfig,
        competencia: '2026-06',
        periodo: 1,
        cargo: 'analista',
        padrao: 'C13',
        funcao: 'cj3',
        gaactaAtivo: true,
        grossSalary: 0,
        dependents: 0,
        discounts: 0
    };

    const result = await calculateGaacta(params);
    assert.equal(result.isElegivel, true);
    assert.equal(result.percentual, 0.15);
    assert.ok(result.baseCalculo > 0);
    assert.equal(result.valor, Math.round(result.baseCalculo * 0.15 * 100) / 100);
});

test('GAACTA: Servidor sem cargo em comissao (sem CJ) nao e elegivel e recebe valor 0', async () => {
    const params: any = {
        orgSlug: 'jmu',
        agencyConfig: mockJmuConfig,
        competencia: '2026-06',
        periodo: 1,
        cargo: 'analista',
        padrao: 'C13',
        funcao: 'fc5',
        gaactaAtivo: true,
        grossSalary: 0,
        dependents: 0,
        discounts: 0
    };

    const result = await calculateGaacta(params);
    assert.equal(result.isElegivel, false);
    assert.equal(result.valor, 0);
    assert.equal(result.baseCalculo, 0);
});

test('GAACTA: Caso Real STM - Servidora Ana Cristina Pimentel Carneiro (CJ-03)', async () => {
    const params: any = {
        orgSlug: 'jmu',
        agencyConfig: mockJmuConfig,
        competencia: '2026-06',
        periodo: 1,
        cargo: 'analista',
        padrao: 'C13',
        funcao: 'cj3',
        aqTituloVR: 1.317,
        aqTreinoVR: 0.763,
        ats: 1103.91,
        vpni_lei: 5939.00,
        vpni_decisao: 0,
        gaactaAtivo: true,
        gaactaOutrasParcelas: 321.39,
        gaactaManualBase: true,
        gaactaBaseManualValor: 43516.33,
        grossSalary: 0,
        dependents: 0,
        discounts: 0
    };

    const result = await calculateGaacta(params);
    assert.equal(result.baseCalculo, 43516.33);
    assert.equal(result.valor, 6527.45);
});

test('GAACTA: Composicao flexivel por checkboxes permite desmarcar parcelas', async () => {
    const paramsComTodas: any = {
        orgSlug: 'jmu',
        agencyConfig: mockJmuConfig,
        competencia: '2026-06',
        periodo: 1,
        cargo: 'analista',
        padrao: 'C13',
        funcao: 'cj3',
        gaactaAtivo: true,
        gaactaIncideVencimento: true,
        gaactaIncideGAJ: true,
        gaactaIncideFuncao: true,
        grossSalary: 0,
        dependents: 0,
        discounts: 0
    };

    const resComTodas = await calculateGaacta(paramsComTodas);

    const paramsSemGAJ = {
        ...paramsComTodas,
        gaactaIncideGAJ: false
    };

    const resSemGAJ = await calculateGaacta(paramsSemGAJ);
    // Vencimento = 10035.51, GAJ (140%) = 14049.71
    assert.equal(Math.round((resComTodas.baseCalculo - resSemGAJ.baseCalculo) * 100) / 100, 14049.71);
    assert.equal(Math.round((resComTodas.valor - resSemGAJ.valor) * 100) / 100, 2107.45); // 15% de 14049.71 = 2107.45
});

test('GAACTA: Abono de Permanencia so incide se o servidor tiver o modulo de abono ativo', async () => {
    const engine = new AgencyCalculationEngine();

    // 1. Servidor SEM modulo de abono ativo
    const stateSemAbonoModulo: any = {
        ...INITIAL_STATE,
        periodo: 1,
        cargo: 'analista',
        padrao: 'C13',
        funcao: 'cj3',
        tabelaPSS: '2026',
        tabelaIR: '2025_maio',
        regimePrev: 'rpc',
        recebeAbono: false, // Modulo inativo ou apagado
        gaactaAtivo: true,
        gaactaIncideAbono: true // Mesmo marcado, nao deve incluir abono
    };

    const paramsSemAbonoModulo = mapStateToAgencyParams(stateSemAbonoModulo, 'jmu', mockJmuConfig);
    const resultSemAbonoModulo = await engine.calculateTotal(paramsSemAbonoModulo);

    const stateComAbonoModulo: any = {
        ...stateSemAbonoModulo,
        recebeAbono: true // Modulo ativo
    };

    const paramsComAbonoModulo = mapStateToAgencyParams(stateComAbonoModulo, 'jmu', mockJmuConfig);
    const resultComAbonoModulo = await engine.calculateTotal(paramsComAbonoModulo);

    // O PSS do servidor sobre o teto RGPS (8475.55) e R$ 988,09
    const expectedPss = resultSemAbonoModulo.breakdown.pss; // 988.09
    assert.ok(expectedPss > 0, 'PSS deve ser maior que zero');

    // Quando recebeAbono e false, o abono NAO e incluido na base da GAACTA
    const diffBase = Math.round((resultComAbonoModulo.breakdown.gaactaBase - resultSemAbonoModulo.breakdown.gaactaBase) * 100) / 100;
    assert.equal(diffBase, expectedPss);

    // E a GAACTA com abono ativo e calculada com 15% sobre a base acrescida
    const expectedGaactaComAbono = Math.round(resultComAbonoModulo.breakdown.gaactaBase * 0.15 * 100) / 100;
    assert.equal(resultComAbonoModulo.breakdown.gaacta, expectedGaactaComAbono);
    assert.ok(resultComAbonoModulo.breakdown.gaacta > resultSemAbonoModulo.breakdown.gaacta);
});

test('GAACTA: Integracao com AgencyCalculationEngine comprova natureza indenizatoria (sem descontos)', async () => {
    const engine = new AgencyCalculationEngine();

    const state: any = {
        ...INITIAL_STATE,
        periodo: 1,
        cargo: 'analista',
        padrao: 'C13',
        funcao: 'cj3',
        tabelaPSS: '2026',
        tabelaIR: '2025_maio',
        regimePrev: 'rpc',
        gaactaAtivo: true,
        gaactaManualBase: true,
        gaactaBaseManualValor: 43516.33
    };

    const params = mapStateToAgencyParams(state, 'jmu', mockJmuConfig);
    const result = await engine.calculateTotal(params);

    assert.equal(result.breakdown.gaacta, 6527.45);
    assert.equal(result.breakdown.gaactaBase, 43516.33);

    // Comparar com o mesmo calculo sem GAACTA para provar que descontos de PSS e IRRF nao sao afetados
    const stateSemGaacta = {
        ...state,
        gaactaAtivo: false,
        gaactaManualBase: false,
        gaactaBaseManualValor: 0
    };
    const paramsSemGaacta = mapStateToAgencyParams(stateSemGaacta, 'jmu', mockJmuConfig);
    const resultSemGaacta = await engine.calculateTotal(paramsSemGaacta);

    // Deducoes identicas (GAACTA e 100% isenta)
    assert.equal(result.totalDeductions, resultSemGaacta.totalDeductions);
    assert.equal(result.breakdown.pss, resultSemGaacta.breakdown.pss);
    assert.equal(result.breakdown.irrf, resultSemGaacta.breakdown.irrf);

    // O salario liquido aumenta EXATAMENTE no valor da GAACTA
    assert.equal(
        Math.round((result.netSalary - resultSemGaacta.netSalary) * 100) / 100,
        6527.45
    );
});

test('GAACTA: Rubricas manuais de crédito (como VPNI e ATS dinâmicos) entram na base e respeitam checkboxes', async () => {
    const paramsBase: any = {
        orgSlug: 'jmu',
        agencyConfig: mockJmuConfig,
        competencia: '2026-06',
        periodo: 1,
        cargo: 'analista',
        padrao: 'C13',
        funcao: 'cj3',
        gaactaAtivo: true,
        grossSalary: 0,
        dependents: 0,
        discounts: 0,
        rubricasExtras: [
            { id: 'rub-vpni', descricao: 'VPNI (Lei 9.527/97)', valor: 2500, tipo: 'C', incideIR: false, incidePSS: false, isEA: false, pssCompetenciaSeparada: false },
            { id: 'rub-ats', descricao: 'ATS (Tempo de Serviço)', valor: 1100, tipo: 'C', incideIR: false, incidePSS: false, isEA: false, pssCompetenciaSeparada: false },
            { id: 'rub-desc', descricao: 'Desconto Avulso', valor: 600, tipo: 'D', incideIR: false, incidePSS: false, isEA: false, pssCompetenciaSeparada: false }
        ]
    };

    // 1. Sem restrição explícita (padrão ativo): os 2 créditos entram na base, o débito é ignorado
    const resPadrao = await calculateGaacta(paramsBase);

    const paramsSemRubricas = { ...paramsBase, rubricasExtras: [] };
    const resSemRubricas = await calculateGaacta(paramsSemRubricas);

    // Diferença na base deve ser exatamente 2500 + 1100 = 3600 (débito de 600 ignorado)
    const diffBase = Math.round((resPadrao.baseCalculo - resSemRubricas.baseCalculo) * 100) / 100;
    assert.equal(diffBase, 3600);
    // 15% de 3600 = 540
    assert.equal(Math.round((resPadrao.valor - resSemRubricas.valor) * 100) / 100, 540);

    // 2. Desmarcando o checkbox da VPNI dinâmica via gaactaRubricasInclusas
    const paramsDesmarcandoVPNI = {
        ...paramsBase,
        gaactaRubricasInclusas: {
            'rub-vpni': false,
            'rub-ats': true
        }
    };
    const resDesmarcandoVPNI = await calculateGaacta(paramsDesmarcandoVPNI);

    // Base deve ter apenas o ATS (+1100) em relação ao sem rubricas
    const diffBaseApenasATS = Math.round((resDesmarcandoVPNI.baseCalculo - resSemRubricas.baseCalculo) * 100) / 100;
    assert.equal(diffBaseApenasATS, 1100);
    // 15% de 1100 = 165
    assert.equal(Math.round((resDesmarcandoVPNI.valor - resSemRubricas.valor) * 100) / 100, 165);
});

test('GAACTA: mantém identificação no cadastro interno e abre o card na etapa específica', () => {
    assert.match(PREDEFINED_OPTIONS.find(option => option.id === 'gaacta')?.label ?? '', /GAACTA/);
    assert.deepEqual(searchCalculator(buildCalculatorSearchIndex({}), 'GAACTA')[0]?.destination,
        { kind: 'element', step: CALCULATOR_STEP.specialCompensation, elementId: 'gaacta-card' });
});

test('GAACTA: hasPresetValue detecta corretamente a ativação da gratificação para preservação e restauração', () => {
    assert.equal(hasPresetValue('gaacta', INITIAL_STATE), false);
    assert.equal(hasPresetValue('gaacta', { ...INITIAL_STATE, gaactaAtivo: true }), true);
    assert.equal(hasPresetValue('gaacta', { ...INITIAL_STATE, gaactaAtivo: false }), false);
});

test('GAACTA: resolveGaactaRule resolve regra de 15% para JMU e CJF a partir de 2026-06', () => {
    const mockCjfCourtConfig: CourtConfig = {
        orgSlug: 'cjf',
        gaactaRules: {
            enabled: true,
            versions: [
                {
                    validFrom: '2026-06',
                    validTo: null,
                    percentage: 0.15,
                    reference: 'Resoluções CJF nº 986/2026 (Conselho) e nº 987/2026 (1º e 2º graus), arts. 2º, 3º e 7º'
                }
            ]
        }
    };

    const jmuRule = resolveGaactaRule(mockJmuConfig, '2026-11');
    const cjfRule = resolveGaactaRule(mockCjfCourtConfig, '2026-11');

    assert.ok(jmuRule, 'JMU deve ter regra GAACTA vigente em 2026-11');
    assert.equal(jmuRule.percentage, 0.15);

    assert.ok(cjfRule, 'CJF deve ter regra GAACTA vigente em 2026-11');
    assert.equal(cjfRule.percentage, 0.15);
});

test('GAACTA: abono de permanência fica selecionado por padrão e incide quando o abono é ativado', async () => {
    assert.equal(INITIAL_STATE.gaactaIncideAbono, true, 'gaactaIncideAbono deve ser true por padrão no INITIAL_STATE');

    const engine = new AgencyCalculationEngine();
    const stateComAbonoPadrao: any = {
        ...INITIAL_STATE,
        periodo: 1,
        cargo: 'analista',
        padrao: 'C13',
        funcao: 'cj3',
        tabelaPSS: '2026',
        tabelaIR: '2025_maio',
        regimePrev: 'rpc',
        recebeAbono: true,
        gaactaAtivo: true
        // gaactaIncideAbono omitido para testar valor padrão
    };

    const params = mapStateToAgencyParams(stateComAbonoPadrao, 'jmu', mockJmuConfig);
    assert.equal(params.gaactaIncideAbono, true, 'mapStateToAgencyParams deve propagar gaactaIncideAbono como true por padrão');

    const resComAbono = await engine.calculateTotal(params);

    // Agora desmarcando explicitamente o abono na GAACTA
    const stateComAbonoDesmarcado: any = {
        ...stateComAbonoPadrao,
        gaactaIncideAbono: false
    };
    const paramsDesmarcado = mapStateToAgencyParams(stateComAbonoDesmarcado, 'jmu', mockJmuConfig);
    const resSemAbono = await engine.calculateTotal(paramsDesmarcado);

    const diffBase = Math.round((resComAbono.breakdown.gaactaBase - resSemAbono.breakdown.gaactaBase) * 100) / 100;
    assert.equal(diffBase, resComAbono.breakdown.pss, 'A base da GAACTA deve incluir o valor do abono por padrão');
});


test('Bagé: integração não acrescenta IR/PSS e identifica o crédito fora do regime histórico', async () => {
    const config: any = { ...mockJmuConfig, compensatoryLeaveRules: { versions: [{
        id: 'lotacao_bage', label: 'Bagé', validFrom: '2025-01', acquisitionDays: 4, maxDaysPerMonth: 7,
        conversionStatus: 'confirmed', conversionDivisor: 'payroll', incidences: { ir: false, pss: false }, reference: 'Res. 366/2025'
    }] } };
    const state: any = { ...INITIAL_STATE, periodo: 1, cargo: 'analista', padrao: 'C13', funcao: 'cj3',
        tabelaPSS: '2026', tabelaIR: '2025_maio', regimePrev: 'rpc', anoRef: 2026, mesRef: 'Novembro',
        licencaModalidade: 'lotacao_bage', licencaResidenciaConfirmada: true, licencaDias: 7,
        incluirAbonoLicenca: false };
    const engine = new AgencyCalculationEngine();
    const withLeave = await engine.calculateTotal(mapStateToAgencyParams(state, 'jmu', config));
    const withoutLeave = await engine.calculateTotal(mapStateToAgencyParams({ ...state, licencaDias: 0 }, 'jmu', config));
    assert.ok(withLeave.breakdown.licencaCompensatoriaBage > 0);
    assert.equal(withLeave.breakdown.pss, withoutLeave.breakdown.pss);
    assert.equal(withLeave.breakdown.irrf, withoutLeave.breakdown.irrf);
    assert.equal(Math.round((withLeave.netSalary - withoutLeave.netSalary) * 100), Math.round(withLeave.breakdown.licencaCompensatoriaBage * 100));
});


test('GAACTA e as duas licenças somam uma vez, com bases independentes e IR/PSS preservados', async () => {
    const config: any = { ...mockJmuConfig, compensatoryLeaveRules: { versions: [{
        id: 'lotacao_bage', label: 'Bagé', validFrom: '2025-01', acquisitionDays: 4, maxDaysPerMonth: 7,
        conversionStatus: 'confirmed', conversionDivisor: 'payroll', incidences: { ir: false, pss: false }, reference: 'Res. 366/2025'
    }] } };
    const state: any = { ...INITIAL_STATE, periodo: 1, cargo: 'analista', padrao: 'C13', funcao: 'cj3',
        tabelaPSS: '2026', tabelaIR: '2025_maio', regimePrev: 'rpc', anoRef: 2026, mesRef: 'Outubro',
        gaactaAtivo: true, gaactaManualBase: true, gaactaBaseManualValor: 10000,
        licencaDias: 4, incluirAbonoLicenca: false,
        licencaBage: { dias: 7, incluirAbono: false,
            outrasParcelasBase: 300, composicaoBase: { parcelas: { funcao: false } } } };
    const engine = new AgencyCalculationEngine();
    const run = (input: any) => engine.calculateTotal(mapStateToAgencyParams(input, 'jmu', config));
    const all = await run(state);
    const none = await run({ ...state, gaactaAtivo: false, licencaDias: 0, licencaBage: undefined });
    const historical = await run({ ...state, gaactaAtivo: false, licencaBage: undefined });
    const bage = await run({ ...state, gaactaAtivo: false, licencaDias: 0 });
    const gaacta = await run({ ...state, licencaDias: 0, licencaBage: undefined });
    assert.ok(all.breakdown.licencaCompensatoria > 0);
    assert.ok(all.breakdown.licencaCompensatoriaBage > 0);
    assert.equal(all.breakdown.gaacta, 1500);
    assert.equal(all.breakdown.licencaCompensatoria, historical.breakdown.licencaCompensatoria);
    assert.equal(all.breakdown.licencaCompensatoriaBage, bage.breakdown.licencaCompensatoriaBage);
    assert.equal(all.breakdown.pss, none.breakdown.pss);
    assert.equal(all.breakdown.irrf, none.breakdown.irrf);
    const expected = historical.netSalary + bage.netSalary + gaacta.netSalary - 2 * none.netSalary;
    assert.equal(Math.round(all.netSalary * 100), Math.round(expected * 100));
    const changed = await run({ ...state, licencaBage: { ...state.licencaBage, dias: 1, outrasParcelasBase: 0 } });
    assert.equal(changed.breakdown.gaacta, all.breakdown.gaacta);
    assert.equal(changed.breakdown.licencaCompensatoria, all.breakdown.licencaCompensatoria);
    assert.notEqual(changed.breakdown.licencaCompensatoriaBage, all.breakdown.licencaCompensatoriaBage);
});

test('GAACTA: a vedação com horas extras só cita a norma do STM na JMU', () => {
    const reference = (normativeProfile: 'stm' | 'cjf') => resolveOrgCapabilities({
        capabilities: { specialCompensation: { normativeProfile, gaactaAvailable: true } } } as any).overtime.gaactaIncompatibilityReference;
    assert.equal(reference('stm'), 'Res. STM nº 397/2026, art. 6º');
    assert.equal(reference('cjf'), undefined);
    const card = (normativeProfile: 'stm' | 'cjf') => renderToStaticMarkup(createElement(GaactaCompensatoryLeaveCard, {
        state: { ...INITIAL_STATE, mesRef: 'NOVEMBRO', anoRef: 2026, funcao: 'cj1', gaactaAtivo: true,
            overtimeEntries: [{ id: 'h', qtd50: 2, qtd100: 0, isEA: false, excluirIR: false }] },
        courtConfig: { ...mockJmuConfig, capabilities: { specialCompensation: { normativeProfile, gaactaAvailable: true, historicalLicenseAvailable: false } } },
        updateMany: () => undefined, calculationReady: true, functionValues: {}, styles: {} } as any));
    assert.match(card('stm'), /só podem ser acumuladas no recesso/);
    assert.doesNotMatch(card('cjf'), /só podem ser acumuladas no recesso/);
    assert.match(card('cjf'), /não traz regra sobre o acúmulo com horas extras/);
});

test('GAACTA: a migration troca só as referências do CJF e é idempotente', async () => {
    const db = new PGlite();
    try {
        const sql = readFileSync(new URL('../supabase/migrations/20261230170000_cjf_gaacta_references.sql', import.meta.url), 'utf8');
        await db.exec('CREATE TABLE public.org_config (org_slug text PRIMARY KEY, configuration jsonb)');
        await db.exec(sql);
        const jmu = { org_capabilities: { overtime: { gaactaIncompatibilityReference: 'Res. STM nº 397/2026, art. 6º' } } };
        const cjf = { gaacta_rules: { enabled: true, versions: [{ validTo: null, validFrom: '2026-06', percentage: 0.15,
                reference: 'Resolução STM nº 397/2026 / JF (CJ-1 a CJ-4); efeitos a partir de 01/06/2026' }] },
            commission_rules: { enabled: true, gaacta_source: { url: 'u', label: 'Resolução CJF nº 986/2026, arts. 2º e 3º; limitada às estruturas do Conselho da Justiça Federal' } },
            org_capabilities: { overtime: { defaultDivisor: 200, ...jmu.org_capabilities.overtime } } };
        await db.query("INSERT INTO org_config VALUES ('cjf', $1), ('jmu', $2)", [cjf, jmu]);
        const read = async () => (await db.query<any>('SELECT configuration AS c FROM org_config ORDER BY org_slug')).rows.map(row => row.c);
        await db.exec(sql);
        const expected = structuredClone(cjf) as any;
        expected.gaacta_rules.versions[0].reference = 'Resoluções CJF nº 986/2026 (Conselho) e nº 987/2026 (1º e 2º graus), arts. 2º, 3º e 7º';
        expected.commission_rules.gaacta_source.label = 'Resoluções CJF nº 986/2026 (Conselho) e nº 987/2026 (1º e 2º graus), arts. 2º e 3º';
        delete expected.org_capabilities.overtime.gaactaIncompatibilityReference;
        assert.deepEqual(await read(), [expected, jmu]);
        await db.exec(sql);
        assert.deepEqual(await read(), [expected, jmu]);
    } finally {
        await db.close();
    }
});

test('licença histórica do CJF avisa sobre o nível do CJ e a ajuda segue o texto das normas', () => {
    const card = (orgSlug: string, funcao: string, extra = {}) => renderToStaticMarkup(createElement(GaactaCompensatoryLeaveCard, {
        state: { ...INITIAL_STATE, anoRef: 2026, mesRef: 'MARÇO', funcao, licencaDias: 4 }, updateMany: () => {}, calculationReady: false,
        functionValues: {}, styles: {} as any,
        courtConfig: { ...mockJmuConfig, orgSlug, ...extra, commission: { compensatoryLeave: {
            validFrom: '2026-01-01', validTo: '2026-06-01', source: 'Res.', maxDays: 4, eligibleFunctions: ['cj2', 'cj3', 'cj4'] } } },
    } as any));
    const cjf = { capabilities: { specialCompensation: { normativeProfile: 'cjf' } } };
    assert.match(card('cjf', 'cj1', cjf), /só para CJ-2, CJ-3 e CJ-4/);
    assert.doesNotMatch(card('cjf', 'cj3', cjf), /só para CJ-2/);
});

test('migration das pendências do PJU troca só os campos conferidos e é reaplicável', async () => {
    const migration = readFileSync(new URL('../supabase/migrations/20261230270000_pju_normative_followups.sql', import.meta.url), 'utf8');
    const db = new PGlite();
    try {
        const old = 'no art. 6º, § 1º da Resolução STM Nº 374/2025 para período de recesso forense';
        await db.exec(`CREATE TABLE org_config (org_slug text, configuration jsonb);
            CREATE TABLE normative_acts (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), revision integer DEFAULT 1, document jsonb, updated_at timestamptz DEFAULT now());`);
        for (const slug of ['jmu', 'outro']) await db.query('INSERT INTO org_config VALUES ($1, $2)', [slug,
            { org_capabilities: { overtime: { capNoticeRecess: old, capNoticeRegular: 'x' } } }]);
        const act = (issuer: string, kind: string, number: string, year: string, applications: object[]) =>
            db.query('INSERT INTO normative_acts (document) VALUES ($1)', [{ issuer, kind, number, year, summary: 'mantém', relations: [], applications }]);
        await act('STM', 'Resolução', '374', '2025', [{ id: 'c92c7e33-3d83-4ae7-bcb8-0c31701267e2', org: 'jmu', status: 'review', rule: 'mantém' }]);
        await act('União', 'Lei', '12.618', '2012', [
            { id: 'a', org: 'cjf', subject: 'Penosidade', status: 'update' }, { id: 'b', org: 'jmu', subject: 'Penosidade', status: 'update' },
            { id: 'c', org: 'pju', subject: 'Insalubridade e raios X', status: 'update' }]);
        await act('STM', 'Resolução', '313', '2022', [{ id: 'd', status: 'review' }]);
        const acts = async () => (await db.query<any>("SELECT id, revision, document FROM normative_acts ORDER BY document->>'number'")).rows;
        await db.exec(migration);
        const saved = await acts();
        const find = (number: string) => saved.find(row => row.document.number === number);
        assert.deepEqual(find('12.618').document.applications.map((item: any) => item.status), ['implemented', 'update', 'implemented']);
        assert.deepEqual([find('313').revision, find('313').document.applications[0].status], [1, 'review']);
        const stm374 = find('374').document;
        assert.deepEqual([stm374.publication, stm374.summary, stm374.applications[0].rule, stm374.applications[0].status], ['2025-08-15', 'mantém', 'mantém', 'implemented']);
        assert.deepEqual(find('399').document.relations.map((item: any) => [item.kind, item.targetId]), [['amends', find('374').id]]);
        const notices = (await db.query<any>("SELECT org_slug, configuration #>> '{org_capabilities,overtime,capNoticeRecess}' AS text FROM org_config ORDER BY 1")).rows;
        assert.deepEqual(notices.map(row => row.text), [old.replace('§ 1º', '§ 3º'), old]);
        await db.exec(migration);
        assert.deepEqual(await acts(), saved);

        const ceded = readFileSync(new URL('../supabase/migrations/20261230280000_jmu_ceded_overtime_base.sql', import.meta.url), 'utf8');
        await db.exec(ceded);
        const rules = (await db.query<any>("SELECT configuration #> '{org_capabilities,overtime,cededOriginBase}' AS rule FROM org_config ORDER BY org_slug")).rows;
        assert.deepEqual(rules.map(row => row.rule?.validFrom ?? null), ['2026-09', null]);
        const after = await acts();
        assert.deepEqual(after.find(row => row.document.number === '399').document.applications.map((item: any) => item.status), ['implemented', 'implemented', 'review']);
        assert.deepEqual(after.filter(row => row.document.number !== '399'), saved.filter(row => row.document.number !== '399'));
        await db.exec(ceded);
        assert.deepEqual(await acts(), after);
    } finally {
        await db.close();
    }
});

test('licença de Bagé aparece como card padrão, sem details/summary recolhível', () => {
    const html = renderToStaticMarkup(createElement(GaactaCompensatoryLeaveCard, {
        state: { ...INITIAL_STATE, anoRef: 2026, mesRef: 'DEZEMBRO', licencaBage: undefined },
        courtConfig: {
            ...mockJmuConfig,
            orgSlug: 'jmu',
            capabilities: { specialCompensation: { normativeProfile: 'stm', localCompensatoryLeaveId: 'lotacao_bage' } },
            compensatoryLeaveRules: { versions: [{ id: 'lotacao_bage', label: 'Bagé', validFrom: '2025-01', acquisitionDays: 4, maxDaysPerMonth: 7, reference: 'Res. STM nº 366/2025' }] },
        },
        updateMany: () => {},
        calculationReady: false,
        functionValues: {},
        styles: {} as any,
    } as any));
    assert.match(html, /<section[^>]*id="licenca-bage-card"/);
    assert.match(html, /Licença compensatória — Bagé \(Resolução STM nº 366\/2025\)/);
    assert.match(html, /Incluir licença de Bagé/);
    assert.doesNotMatch(html, /<details\b/);
    assert.doesNotMatch(html, /<summary\b/);
});

test('specificCreditParts e bases personalizadas filtram GAACTA e licenças pela configuração do órgão', () => {
    const jmuCfg: CourtConfig = {
        ...mockJmuConfig,
        orgSlug: 'jmu',
        capabilities: { specialCompensation: { normativeProfile: 'stm', gaactaAvailable: true, localCompensatoryLeaveId: 'lotacao_bage' } },
        compensatoryLeaveRules: { versions: [{ id: 'lotacao_bage', label: 'Bagé', validFrom: '2025-01', acquisitionDays: 4, maxDaysPerMonth: 7, reference: 'Res. STM nº 366/2025' }] },
    };
    const cjfCfg: CourtConfig = {
        ...mockJmuConfig,
        orgSlug: 'cjf',
        capabilities: { specialCompensation: { normativeProfile: 'cjf', gaactaAvailable: true } },
    };
    const noHistoricalCfg: CourtConfig = {
        ...mockJmuConfig,
        orgSlug: 'stj',
        capabilities: { specialCompensation: { gaactaAvailable: true, historicalLicenseAvailable: false } },
    };
    const noneCfg: CourtConfig = {
        ...mockJmuConfig,
        orgSlug: 'mpu',
        gaactaRules: undefined,
        capabilities: { specialCompensation: { gaactaAvailable: false, historicalLicenseAvailable: false } },
    };

    assert.deepEqual(specificCreditParts({}, jmuCfg).map(p => p.key), ['gaacta', 'licencaAcervo', 'licencaBage']);
    assert.deepEqual(specificCreditParts({}, cjfCfg).map(p => p.key), ['gaacta', 'licencaAcervo']);
    assert.deepEqual(specificCreditParts({}, noHistoricalCfg).map(p => p.key), ['gaacta']);
    assert.deepEqual(specificCreditParts({}, noneCfg).map(p => p.key), []);

    assert.equal(isSpecificCreditAvailable('licencaBage', jmuCfg), true);
    assert.equal(isSpecificCreditAvailable('licencaBage', cjfCfg), false);
    assert.equal(isSpecificCreditAvailable('licencaAcervo', noHistoricalCfg), false);
    assert.equal(isSpecificCreditAvailable('gaacta', noneCfg), false);

    // Compatibilidade com holerites salvos que já possuem valor apurado > 0
    assert.deepEqual(specificCreditParts({ licencaBage: 500 }, noneCfg).map(p => p.key), ['licencaBage']);
    assert.deepEqual(specificCreditParts({ licencaAcervo: 300 }, noHistoricalCfg).map(p => p.key), ['gaacta', 'licencaAcervo']);

    // buildOccupationalComposicaoBase respeita a configuração do órgão
    const occKeys = (cfg: CourtConfig) => buildOccupationalComposicaoBase(
        { agencyConfig: cfg, cargo: 'analista', padrao: 'A1', periodo: 0, funcao: '0' },
        7000,
    ).map(item => item.key);
    assert.ok(occKeys(jmuCfg).includes('licencaBage'));
    assert.ok(occKeys(jmuCfg).includes('licencaAcervo'));
    assert.ok(!occKeys(cjfCfg).includes('licencaBage'));
    assert.ok(occKeys(cjfCfg).includes('licencaAcervo'));
    assert.ok(!occKeys(noHistoricalCfg).includes('licencaBage'));
    assert.ok(!occKeys(noHistoricalCfg).includes('licencaAcervo'));
    assert.ok(occKeys(noHistoricalCfg).includes('gaacta'));
    assert.ok(!occKeys(noneCfg).includes('gaacta'));
    assert.ok(!occKeys(noneCfg).includes('licencaAcervo'));
    assert.ok(!occKeys(noneCfg).includes('licencaBage'));
});
