import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { act, create } from 'react-test-renderer';
import { calculateOvertime } from '../src/services/agency/engine/modules/overtimeCalculations';
import { buildPresetGrossLines } from '../src/components/Calculator/presetGrossLines';
import { OvertimeCard } from '../src/components/Calculator/cards/OvertimeCard';
import { configService } from '../src/services/config/ConfigService';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import type { CourtConfig } from '../src/types';

// Mock Supabase para testar a configuração declarada do PJU.
const mockDb = {
    global_config: [
        {
            config_key: 'pss_tables',
            config_value: { '2026': { ceiling: 8475.55, rates: [{ min: 0, max: null, rate: 0.14 }] } }
        },
        {
            config_key: 'ir_deduction',
            config_value: { '2025_maio': { deduction: 908.73, brackets: [] } }
        }
    ],
    power_config: [
        {
            power_name: 'PJU',
            config_key: 'payroll_rules',
            config_value: {
                gaj_rate: 1.40,
                specific_gratification_rate: 0.35,
                vr_rate_on_cj1: 0.05,
                month_day_divisor: 30,
                overtime_month_hours: 200, overtime_multipliers: { he50: 1.5, he100: 2 },
                transport_workdays: 22,
                transport_discount_rate: 0.06,
                irrf_top_rate: 0.275
            }
        }
    ],
    org_config: [{ org_slug: 'cjf', org_name: 'Justiça Federal', power_name: 'PJU', configuration: {} }]
};

(globalThis as any).__supabaseMock = {
    from: (table: string) => {
        return {
            select: () => ({
                is: () => Promise.resolve({ data: (mockDb as any)[table] || [], error: null }),
                eq: (col: string, val: string) => ({
                    is: () => {
                        const rows = ((mockDb as any)[table] || []).filter((r: any) => r[col] === val);
                        return Promise.resolve({ data: rows, error: null });
                    },
                    maybeSingle: () => {
                        const row = ((mockDb as any)[table] || []).find((r: any) => r[col] === val);
                        return Promise.resolve({ data: row || null, error: null });
                    }
                })
            })
        };
    }
};

const makeMockConfig = (overtimeMonthHours = 200): CourtConfig => ({
    bases: {
        salario: {
            analista: { C13: 14852.66 },
            tecnico: { C13: 9052.83 }
        },
        funcoes: {
            fc1: 1000,
            fc5: 2662.06,
            cj2: 8822.98,
            sem_funcao: 0
        },
        valorVR: 357.20
    },
    historico_pss: {},
    historico_ir: {},
    values: {},
    payrollRules: {
        gajRate: 1.4,
        specificGratificationRate: 0.35,
        vrRateOnCj1: 0.05,
        monthDayDivisor: 30,
        overtimeMonthHours, overtimeMultipliers: { he50: 1.5, he100: 2 },
        transportWorkdays: 22,
        transportDiscountRate: 0.06,
        irrfTopRate: 0.275
    },
    careerCatalog: {
        noFunctionCode: 'sem_funcao',
        noFunctionLabel: 'Sem Função',
        cargoLabels: {}
    }
});

test('HE em substituição zera destinos inferiores/iguais e aceita apenas destinos superiores', async () => {
    const base = {
        periodo: 0, cargo: 'analista', padrao: 'C13', funcao: 'fc5',
        tabelaPSS: '2026', tabelaIR: '2025_maio', regimePrev: 'rpc',
        recebeAbono: false, gratEspecificaTipo: 'nenhuma',
        aqTituloVR: 0, aqTreinoVR: 0, aqTituloPerc: 0, aqTreinoPerc: 0,
        agencyConfig: makeMockConfig(200)
    };
    const calculate = (funcao: string, target: string, gratEspecificaTipo = 'nenhuma') => calculateOvertime({
        ...base, funcao, gratEspecificaTipo,
        overtimeEntries: [{ id: 'he-subst', qtd50: 9, qtd100: 9, usarSubstituicaoFuncao: true,
            horasPorFuncao: { [target]: { qtd50: 10, qtd100: 5 } }, isEA: false, excluirIR: false }]
    });
    for (const target of ['fc1', 'fc5', 'sem_funcao', 'inexistente']) {
        const result = await calculate('fc5', target);
        assert.equal(result.heTotal, 0, `Destino ${target} não deve remunerar HE nesse modo, mesmo com horas globais residuais`);
        assert.equal(result.heVal50, 0);
        assert.equal(result.heVal100, 0);
    }
    const superior = await calculate('fc5', 'cj2');
    const normalCJ = await calculateOvertime({ ...base, funcao: 'cj2', overtimeEntries: [
        { id: 'he-normal', qtd50: 10, qtd100: 5, usarSubstituicaoFuncao: false, isEA: false, excluirIR: false }
    ] });
    assert.equal(superior.heTotal, normalCJ.heTotal);
    assert.ok(superior.heTotal > 0);
    assert.deepEqual(superior.entries[0].funcoesSubstituicaoElegiveis, ['cj2']);
    const imported = await calculateOvertime({ ...base, overtimeEntries: [
        { id: 'he-antiga', qtd50: 10, qtd100: 10, usarSubstituicaoFuncao: true,
            horasPorFuncao: { fc1: { qtd50: 10, qtd100: 5 } }, valorBrutoManual: 1000, isEA: true, excluirIR: false }
    ] });
    assert.equal(imported.heTotal, 0, 'Valor manual antigo não pode contornar a elegibilidade no modo de substituição');
    assert.equal((await calculate('cj2', 'fc5')).heTotal, 0);
    assert.equal((await calculate('cj2', 'cj2')).heTotal, 0);
    assert.ok((await calculate('sem_funcao', 'fc1')).heTotal > 0);
    for (const grat of ['gae', 'gas']) {
        assert.equal((await calculate('sem_funcao', 'fc1', grat)).heTotal, 0);
        assert.ok((await calculate('sem_funcao', 'cj2', grat)).heTotal > 0);
    }
});

test('OvertimeCard bloqueia destinos sem diferença inclusive em lançamentos já preenchidos', () => {
    const tree = create(React.createElement(OvertimeCard, {
        entry: { id: 'he', qtd50: 0, qtd100: 0, usarSubstituicaoFuncao: true, isEA: false, excluirIR: false,
            horasPorFuncao: { fc1: { qtd50: 10, qtd100: 5 } } },
        updateEntry: () => {}, functionKeys: ['fc1', 'fc5', 'cj2'], eligibleFunctionKeys: ['cj2'],
        competenciaReferencia: '2026-11', styles: {}, courtConfig: makeMockConfig()
    }));
    for (const rate of ['50', '100']) {
        assert.equal(tree.root.findByProps({ 'aria-label': `FC1 — Horas (${rate}%)` }).props.disabled, true);
    }
    assert.equal(tree.root.findAllByProps({ 'aria-label': 'FC5 — Horas (50%)' }).length, 0);
    assert.equal(tree.root.findAllByProps({ 'aria-label': 'CJ2 — Horas (50%)' }).length, 0);
    tree.unmount();
});

test('HE detalha funções selecionadas, preserva entradas e mantém o agregado anterior mensal/EA', async () => {
    const config = makeMockConfig();
    const horasPorFuncao = {
        fc1: { qtd50: 1.25, qtd100: 0 },
        fc5: { qtd50: 0, qtd100: 2.75 },
        cj2: { qtd50: 3.33, qtd100: 0.125 },
        inexistente: { qtd50: 99, qtd100: 99 },
        sem_funcao: { qtd50: 11, qtd100: 12 }
    };
    const base = {
        periodo: 0, cargo: 'analista', padrao: 'C13', funcao: 'sem_funcao',
        tabelaPSS: '2026', tabelaIR: '2025_maio', regimePrev: 'rpc',
        recebeAbono: false, gratEspecificaTipo: 'nenhuma',
        aqTituloVR: 0, aqTreinoVR: 0, aqTituloPerc: 0, aqTreinoPerc: 0,
        agencyConfig: config
    };
    const expectedRaw = (rate: 50 | 100) => ['fc1', 'fc5', 'cj2'].reduce((sum, key) => {
        const hours = horasPorFuncao[key as keyof typeof horasPorFuncao];
        const remuneration = 14852.66 + 14852.66 * 1.4 + config.bases!.funcoes[key];
        return sum + remuneration / 200 * (rate === 50 ? 1.5 * hours.qtd50 : 2 * hours.qtd100);
    }, 0);
    const expected50 = Math.round(expectedRaw(50) * 100) / 100;
    const expected100 = Math.round(expectedRaw(100) * 100) / 100;
    for (const isEA of [false, true]) {
        const params = { ...base, overtimeEntries: [{ id: 'he-detail', qtd50: 999, qtd100: 999,
            usarSubstituicaoFuncao: true, horasPorFuncao, valorBrutoManual: 999999, isEA, excluirIR: false }] };
        const inputBefore = JSON.stringify(params);
        const result = await calculateOvertime(params);
        const entry = result.entries[0];
        assert.equal(entry.heVal50, expected50);
        assert.equal(entry.heVal100, expected100);
        assert.equal(entry.heTotal, Math.round((expected50 + expected100) * 100) / 100);
        assert.equal(entry.isEA, isEA);
        assert.equal(entry.excluirIR, false);
        const details = entry.detalhamentoPorFuncao!;
        assert.deepEqual(details.map(item => item.funcao), Object.keys(horasPorFuncao));
        for (const key of ['inexistente', 'sem_funcao']) {
            const detail = details.find(item => item.funcao === key)!;
            assert.equal(detail.elegivel, false);
            assert.equal(detail.heTotal, 0);
            assert.equal(detail.qtd50, horasPorFuncao[key as keyof typeof horasPorFuncao].qtd50);
        }
        for (const field of ['heVal50', 'heVal100', 'heTotal'] as const) {
            assert.equal(details.reduce((sum, item) => sum + Math.round(item[field] * 100), 0), Math.round(entry[field] * 100));
        }
        assert.equal(JSON.stringify(params), inputBefore);
    }
});

test('HE concilia centavos por maiores restos em cada modalidade com desempate pelo código', async () => {
    const config = makeMockConfig(7);
    config.bases!.salario.analista.C13 = 1;
    config.payrollRules!.gajRate = 0;
    const params = {
        periodo: 0, cargo: 'analista', padrao: 'C13', funcao: 'sem_funcao',
        tabelaPSS: '2026', tabelaIR: '2025_maio', regimePrev: 'rpc', recebeAbono: false,
        gratEspecificaTipo: 'nenhuma', aqTituloVR: 0, aqTreinoVR: 0, aqTituloPerc: 0, aqTreinoPerc: 0,
        agencyConfig: config,
        overtimeEntries: [{ id: 'he-cents', qtd50: 0, qtd100: 0, usarSubstituicaoFuncao: true,
            isEA: false, excluirIR: false, composicaoBase: { funcao: false }, horasPorFuncao: {
                fc5: { qtd50: 1, qtd100: 1 }, fc1: { qtd50: 1, qtd100: 1 }, cj2: { qtd50: 0, qtd100: 0 }
            } }]
    };
    const result = await calculateOvertime(params);
    assert.equal(result.heVal50, 0.43);
    assert.equal(result.heVal100, 0.57);
    assert.equal(result.heTotal, 1);
    assert.deepEqual(result.entries[0].detalhamentoPorFuncao, [
        { funcao: 'fc5', elegivel: true, qtd50: 1, qtd100: 1, heVal50: 0.21, heVal100: 0.28, heTotal: 0.49 },
        { funcao: 'fc1', elegivel: true, qtd50: 1, qtd100: 1, heVal50: 0.22, heVal100: 0.29, heTotal: 0.51 },
        { funcao: 'cj2', elegivel: true, qtd50: 0, qtd100: 0, heVal50: 0, heVal100: 0, heTotal: 0 }
    ]);
    params.overtimeEntries[0].horasPorFuncao = {
        cj2: { qtd50: 0, qtd100: 0 }, fc1: { qtd50: 1, qtd100: 1 }, fc5: { qtd50: 1, qtd100: 1 }
    };
    const reordered = await calculateOvertime(params);
    for (const detail of result.entries[0].detalhamentoPorFuncao!) {
        assert.deepEqual(reordered.entries[0].detalhamentoPorFuncao!.find(item => item.funcao === detail.funcao), detail);
    }
});

test('HE vazia retorna detalhe vazio e modo comum ignora funções preservadas', async () => {
    const params = {
        periodo: 0, cargo: 'analista', padrao: 'C13', funcao: 'fc5',
        tabelaPSS: '2026', tabelaIR: '2025_maio', regimePrev: 'rpc', recebeAbono: false,
        gratEspecificaTipo: 'nenhuma', aqTituloVR: 0, aqTreinoVR: 0, aqTituloPerc: 0, aqTreinoPerc: 0,
        agencyConfig: makeMockConfig(),
        overtimeEntries: [{ id: 'he-empty', qtd50: 0, qtd100: 0, usarSubstituicaoFuncao: true, isEA: false, excluirIR: false }]
    };
    const empty = await calculateOvertime(params);
    assert.deepEqual(empty.entries[0].detalhamentoPorFuncao, []);
    assert.equal(empty.heTotal, 0);
    const common = await calculateOvertime({ ...params, overtimeEntries: [{ ...params.overtimeEntries[0],
        usarSubstituicaoFuncao: false, qtd50: 1.5, horasPorFuncao: { cj2: { qtd50: 100, qtd100: 100 } } }] });
    assert.equal(common.entries[0].detalhamentoPorFuncao, undefined);
    assert.equal(common.heTotal, Math.round((14852.66 + 14852.66 * 1.4 + 2662.06) / 200 * 1.5 * 1.5 * 100) / 100);
});

// =========================================================================
// Teste 1: Divisor 200 na Justiça Federal (Art. 46, caput e § 1º da Res. CJF 4/2008)
// =========================================================================
test('HE: composição por card, créditos por ID, abono e GAACTA sem resultado anterior', async () => {
    const agencyConfig = makeMockConfig();
    agencyConfig.historico_pss = { '2026': { teto_rgps: 8000, faixas: [{ min: 0, max: 999999, rate: 0.1 }] } };
    agencyConfig.gaactaRules = { enabled: true, versions: [{ validFrom: '2026-01', percentage: 0.15, reference: 'Regra sintética' }] };
    const off = Object.fromEntries(['vencimento', 'gaj', 'funcao', 'aqTitulo', 'aqTreino', 'grat', 'vpniLei', 'vpniDecisao', 'ats', 'abono'].map(key => [key, false]));
    const params: any = {
        periodo: 0, cargo: 'analista', padrao: 'C13', funcao: 'cj2', competencia: '2026-11',
        tabelaPSS: '2026', tabelaIR: '2025_maio', regimePrev: 'antigo', recebeAbono: true,
        pssSobreFC: true, aqTituloVR: 0, aqTreinoVR: 0, aqTituloPerc: 0, aqTreinoPerc: 0,
        gaactaAtivo: true, gaactaManualBase: true, gaactaBaseManualValor: 10000,
        agencyConfig, rubricasExtras: [{ id: 'credito', tipo: 'C', descricao: 'VPNI dinâmica', valor: 1000 }, { id: 'debito', tipo: 'D', valor: 9000 }],
        overtimeEntries: [
            { id: 'credit', qtd50: 10, qtd100: 0, composicaoBase: { ...off, 'rubrica:credito': true, 'rubrica:debito': true } },
            { id: 'gaacta', qtd50: 10, qtd100: 0, composicaoBase: { ...off, gaacta: true } },
            { id: 'abono', qtd50: 10, qtd100: 0, composicaoBase: { ...off, abono: true } },
            { id: 'zero', qtd50: 10, qtd100: 5, composicaoBase: off },
        ]
    };
    const result = await calculateOvertime(params);
    assert.equal(result.entries[0].heTotal, 75);
    assert.equal(result.entries[1].heTotal, 112.5);
    assert.equal(result.entries[2].heTotal, 333.52);
    assert.equal(result.entries[3].heTotal, 0);
    const legacyVpni = await calculateOvertime({ ...params, vpni_lei: 9999, vpni_decisao: 8888, recebeAbono: false,
        overtimeEntries: [{ ...params.overtimeEntries[0], composicaoBase: { ...off, vpniLei: true, vpniDecisao: true, 'rubrica:credito': true } }] });
    assert.equal(legacyVpni.heTotal, 75, 'VPNI entra pelo crédito dinâmico sem somar os campos legados');
    assert.equal(legacyVpni.entries[0].composicaoBase?.some(part => ['vpniLei', 'vpniDecisao'].includes(part.key)), false);
    const dynamicAts = await calculateOvertime({ ...params, ats: 9999, recebeAbono: false,
        rubricasExtras: [{ id: 'ats-dinamico', tipo: 'C', descricao: 'ATS', valor: 500 }],
        overtimeEntries: [{ ...params.overtimeEntries[0], composicaoBase: { ...off, ats: true, 'rubrica:ats-dinamico': true } }] });
    assert.equal(dynamicAts.heTotal, 37.5, 'HE usa somente o ATS dinâmico selecionado');
    assert.equal(dynamicAts.entries[0].composicaoBase?.some(part => part.key === 'ats'), false);
    assert.equal(dynamicAts.entries[0].composicaoBase?.find(part => part.key === 'rubrica:ats-dinamico')?.valor, 500);
    const unselectedAts = await calculateOvertime({ ...params, ats: 9999, recebeAbono: false,
        rubricasExtras: [{ id: 'ats-dinamico', tipo: 'C', descricao: 'ATS', valor: 500 }],
        overtimeEntries: [{ ...params.overtimeEntries[0], composicaoBase: { ...off, ats: true } }] });
    assert.equal(unselectedAts.heTotal, 0, 'ATS dinâmico não entra sem seleção, mesmo com seleção legada');
    params.gaactaManualBase = false;
    params.gaactaIncideAbono = true;
    params.rubricasExtras[0].incidePSS = true;
    const automatic = await calculateOvertime(params);
    assert.equal(automatic.entries[1].composicaoBase?.find(part => part.key === 'gaacta')?.valor, 7502.45,
        'GAACTA automática usa abono do PSS mensal, incluindo a rubrica contributiva');
    params.rubricasExtras = [];
    assert.equal((await calculateOvertime(params)).entries[0].heTotal, 0, 'Crédito removido deixa de compor a base');
    params.gaactaAtivo = false;
    assert.equal((await calculateOvertime(params)).entries[1].heTotal, 0, 'GAACTA removida não usa resultado residual');
    params.recebeAbono = false;
    assert.equal((await calculateOvertime(params)).entries[2].heTotal, 0);
});

test('OvertimeCard atualiza composição somente na instância selecionada e mantém escolhas anteriores', () => {
    let patch: any;
    const tree = create(React.createElement(OvertimeCard, {
        entry: { id: 'he-base', qtd50: 10, qtd100: 0, isEA: false, excluirIR: false, composicaoBase: { gaj: false } },
        updateEntry: (id, value) => { patch = { id, value }; }, functionKeys: [], competenciaReferencia: '2026-11', styles: {},
        baseItems: [{ key: 'abono', label: 'Abono de Permanência', valor: 100, selecionado: true }], baseTotal: 100
    }));
    const open = () => act(() => tree.root.findAllByType('button').find(button => button.children.includes('Personalizar cálculo'))!.props.onClick());
    open();
    const editor = tree.root.findByProps({ 'aria-label': 'Personalizar cálculo de Serviço Extraordinário' });
    assert.equal(editor.findAllByType('details').length, 1, 'Jornada avançada está disponível na personalização');
    assert.equal(editor.findAllByType('input').filter(input => input.props.type === 'checkbox').length, 1);
    assert.equal(JSON.stringify(tree.toJSON()).includes('Qtd. Horas (50%)'), false);
    assert.equal(JSON.stringify(tree.toJSON()).includes('Opções Tributárias'), false);
    assert.equal(JSON.stringify(tree.toJSON()).includes('Prestado no recesso forense'), false);
    act(() => tree.root.findByProps({ 'aria-label': 'Incluir Abono de Permanência na base de HE' }).props.onChange({ target: { checked: false } }));
    assert.equal(patch, undefined, 'Edição da base só é aplicada ao confirmar');
    act(() => tree.root.findAllByType('button').find(button => button.children.includes('Cancelar'))!.props.onClick());
    assert.equal(patch, undefined, 'Cancelar preserva a composição anterior');
    open();
    act(() => tree.root.findByProps({ 'aria-label': 'Incluir Abono de Permanência na base de HE' }).props.onChange({ target: { checked: false } }));
    act(() => tree.root.findAllByType('button').find(button => button.children.includes('Aplicar ajustes'))!.props.onClick());
    assert.equal(patch.id, 'he-base');
    assert.deepEqual(patch.value.composicaoBase, { gaj: false, abono: false });
    tree.unmount();
});

test('Hora Extra JF: Aplicação estrita do divisor 200 e eliminação do erro de 14.28% do divisor 175', async () => {
    const configJF = makeMockConfig(200);
    const config175 = makeMockConfig(175);

    const paramsBase = {
        periodo: 0,
        cargo: 'analista',
        padrao: 'C13',
        funcao: 'sem_funcao',
        tabelaPSS: '2026',
        tabelaIR: '2025_maio',
        regimePrev: 'rpc',
        recebeAbono: false,
        gratEspecificaTipo: 'nenhuma',
        aqTituloVR: 0,
        aqTreinoVR: 0,
        aqTituloPerc: 0,
        aqTreinoPerc: 0,
        overtimeEntries: [
            {
                id: 'he-1',
                qtd50: 10,
                qtd100: 10,
                isEA: false,
                excluirIR: false,
                usarSubstituicaoFuncao: false
            }
        ]
    };

    // Vencimento = 14.852,66 | GAJ (140%) = 20.793,724 | Remuneração = 35.646,384
    const res200 = await calculateOvertime({ ...paramsBase, agencyConfig: configJF });
    const res175 = await calculateOvertime({ ...paramsBase, agencyConfig: config175 });

    // Com divisor 200:
    // Valor hora normal = 35.646,384 / 200 = 178,23192
    // HE 50% (10h) = 178,23192 * 1.5 * 10 = 2.673,4788
    // HE 100% (10h) = 178,23192 * 2.0 * 10 = 3.564,6384
    // Total = 6.238,1172
    assert.equal(Math.round(res200.heVal50 * 100) / 100, 2673.48);
    assert.equal(Math.round(res200.heVal100 * 100) / 100, 3564.64);
    assert.equal(Math.round(res200.heTotal * 100) / 100, 6238.12);

    // Com divisor 175:
    // Valor hora normal = 35.646,384 / 175 = 203,69362
    // HE 50% = 3.055,40 | HE 100% = 4.073,87 | Total = 7.129,28
    assert.equal(Math.round(res175.heVal50 * 100) / 100, 3055.40);
    assert.equal(Math.round(res175.heVal100 * 100) / 100, 4073.87);

    // O divisor 175 cobraria ~14.28% a mais que o divisor 200 estabelecido pela Res. CJF 4/2008
    const razao = res175.heTotal / res200.heTotal;
    assert.ok(Math.abs(razao - (200 / 175)) < 0.001);
});

// =========================================================================
// Teste 2: Inclusão de Cargo em Comissão / Função de Confiança na Base da HE (Art. 46)
// =========================================================================
test('Hora Extra JF: Base de cálculo inclui retribuição de CJ/FC conforme Art. 46 da Res. CJF 4/2008', async () => {
    const configJF = makeMockConfig(200);

    const resComCJ = await calculateOvertime({
        periodo: 0,
        cargo: 'analista',
        padrao: 'C13',
        funcao: 'cj2', // CJ-2: 8.822,98
        tabelaPSS: '2026',
        tabelaIR: '2025_maio',
        regimePrev: 'rpc',
        recebeAbono: false,
        gratEspecificaTipo: 'nenhuma',
        aqTituloVR: 0,
        aqTreinoVR: 0,
        aqTituloPerc: 0,
        aqTreinoPerc: 0,
        agencyConfig: configJF,
        overtimeEntries: [
            {
                id: 'he-cj',
                qtd50: 10,
                qtd100: 0,
                isEA: false,
                excluirIR: false,
                usarSubstituicaoFuncao: false
            }
        ]
    });

    // Remuneração total = 35.646,384 + 8.822,98 = 44.469,364
    // Valor hora = 44.469,364 / 200 = 222,34682
    // HE 50% (10h) = 222,34682 * 1.5 * 10 = 3.335,2023
    assert.equal(Math.round(resComCJ.heVal50 * 100) / 100, 3335.20);
});

// =========================================================================
// Teste 3: ConfigService entrega overtime_month_hours = 200 para CJF e TRFs
// =========================================================================
test('ConfigService: lê o divisor do CJF e exige cadastro para TRF ausente', async () => {
    configService.clearCache();
    const effectiveCJF = await configService.getEffectiveConfig('cjf');
    assert.ok(effectiveCJF.payroll_rules, 'payroll_rules deve existir na configuração do CJF');
    assert.equal(effectiveCJF.payroll_rules.overtime_month_hours, 200);

    const courtConfig = mapEffectiveConfigToCourtConfig(effectiveCJF);
    assert.ok(courtConfig.payrollRules, 'courtConfig deve conter payrollRules');
    assert.equal(courtConfig.payrollRules.overtimeMonthHours, 200);

    // Um TRF ausente não herda configuração fictícia.
    configService.clearCache();
    await assert.rejects(configService.getEffectiveConfig('trf1'), { name: 'ConfigNotFoundError' });
});

// =========================================================================
// Teste 4: JMU adota Resolução STM Nº 374/2025 com divisor 175 e teto 30h
// =========================================================================
test('Hora Extra JMU: Divisor 175 para jornada de 35h e teto de 30h (Resolução STM 374/2025 c/ Res. 399/2026)', async () => {
    const configJMU = makeMockConfig(175);
    configJMU.orgSlug = 'jmu';

    const params = {
        periodo: 0,
        cargo: 'tecnico',
        padrao: 'C13', // 9052.83
        funcao: 'sem_funcao',
        tabelaPSS: '2026',
        tabelaIR: '2025_maio',
        regimePrev: 'rpc',
        recebeAbono: false,
        gratEspecificaTipo: 'nenhuma',
        aqTituloVR: 0,
        aqTreinoVR: 0,
        aqTituloPerc: 0,
        aqTreinoPerc: 0,
        agencyConfig: configJMU,
        overtimeEntries: [
            {
                id: 'he-jmu',
                qtd50: 10,
                qtd100: 0,
                isEA: false,
                excluirIR: false,
                usarSubstituicaoFuncao: false
            }
        ]
    };

    // Vencimento = 9.052,83 | GAJ (140%) = 12.673,962 | Remuneração = 21.726,79
    // Divisor 175: 21.726,792 / 175 = 124,153097
    // HE 50% (10h) = 124,153097 * 1.5 * 10 = 1.862,30
    const res = await calculateOvertime(params);
    assert.equal(Math.round(res.heVal50 * 100) / 100, 1862.30);
    assert.equal(res.entries[0].divisor, 175);
    assert.equal(res.entries[0].valorHoraNormal, 124.15);
});

// =========================================================================
// Teste 5: Divisor 150 para jornada de 30h semanais (Res. STM 374/2025, art. 7º, § 1º, II)
// =========================================================================
test('Hora Extra: Divisor 150 para jornada de 30h semanais (Res. STM 374/2025, art. 7º, § 1º, II)', async () => {
    const configJMU = makeMockConfig(175);
    configJMU.orgSlug = 'jmu';

    const params = {
        periodo: 0,
        cargo: 'tecnico',
        padrao: 'C13',
        funcao: 'sem_funcao',
        tabelaPSS: '2026',
        tabelaIR: '2025_maio',
        regimePrev: 'rpc',
        recebeAbono: false,
        gratEspecificaTipo: 'nenhuma',
        aqTituloVR: 0,
        aqTreinoVR: 0,
        aqTituloPerc: 0,
        aqTreinoPerc: 0,
        agencyConfig: configJMU,
        overtimeEntries: [
            {
                id: 'he-30h',
                qtd50: 10,
                qtd100: 5,
                isEA: false,
                excluirIR: false,
                usarSubstituicaoFuncao: false,
                divisor: 150,
                jornadaSemanal: 30
            }
        ]
    };

    // Remuneração = 21.726,792
    // Divisor 150: 21.726,792 / 150 = 144,84528
    // HE 50% (10h) = 144,84528 * 1.5 * 10 = 2.172,6792 -> 2.172,68
    // HE 100% (5h) = 144,84528 * 2.0 * 5 = 1.448,4528 -> 1.448,45
    // Total = 3.621,13
    const res = await calculateOvertime(params);
    assert.equal(res.heVal50, 2172.68);
    assert.equal(res.heVal100, 1448.45);
    assert.equal(res.heTotal, 3621.13);
    assert.equal(res.entries[0].divisor, 150);
    assert.equal(res.entries[0].valorHoraNormal, 144.85);
});

// =========================================================================
// Teste 6: Divisor 100 para jornada de 20h semanais (art. 7º, § 1º, III - médicos/especial)
// =========================================================================
test('Hora Extra: Divisor 100 para jornada de 20h semanais (Res. STM 374/2025, art. 7º, § 1º, III)', async () => {
    const configJMU = makeMockConfig(175);
    configJMU.orgSlug = 'jmu';

    const params = {
        periodo: 0,
        cargo: 'tecnico',
        padrao: 'C13',
        funcao: 'sem_funcao',
        tabelaPSS: '2026',
        tabelaIR: '2025_maio',
        regimePrev: 'rpc',
        recebeAbono: false,
        gratEspecificaTipo: 'nenhuma',
        aqTituloVR: 0,
        aqTreinoVR: 0,
        aqTituloPerc: 0,
        aqTreinoPerc: 0,
        agencyConfig: configJMU,
        overtimeEntries: [
            {
                id: 'he-20h',
                qtd50: 10,
                qtd100: 0,
                isEA: false,
                excluirIR: false,
                usarSubstituicaoFuncao: false,
                divisor: 100,
                jornadaSemanal: 20
            }
        ]
    };

    // Divisor 100: 21.726,792 / 100 = 217,26792
    // HE 50% (10h) = 217,26792 * 1.5 * 10 = 3.259,0188 -> 3.259,02
    const res = await calculateOvertime(params);
    assert.equal(res.heVal50, 3259.02);
    assert.equal(res.entries[0].divisor, 100);
    assert.equal(res.entries[0].valorHoraNormal, 217.27);
});

// =========================================================================
// Teste 7: Divisor calculado pela fórmula (Jornada ÷ 6) × 30 (art. 7º, § 2º)
// =========================================================================
test('Hora Extra: Fórmula (Jornada ÷ 6) × 30 para jornada de 25h semanais (divisor 125)', async () => {
    const configJF = makeMockConfig(200);

    // Jornada 25h -> (25 / 6) * 30 = 125
    const divisor25h = Math.round(((25 / 6) * 30) * 100) / 100;
    assert.equal(divisor25h, 125);

    const params = {
        periodo: 0,
        cargo: 'tecnico',
        padrao: 'C13',
        funcao: 'sem_funcao',
        tabelaPSS: '2026',
        tabelaIR: '2025_maio',
        regimePrev: 'rpc',
        recebeAbono: false,
        gratEspecificaTipo: 'nenhuma',
        aqTituloVR: 0,
        aqTreinoVR: 0,
        aqTituloPerc: 0,
        aqTreinoPerc: 0,
        agencyConfig: configJF,
        overtimeEntries: [
            {
                id: 'he-25h',
                qtd50: 10,
                qtd100: 0,
                isEA: false,
                excluirIR: false,
                usarSubstituicaoFuncao: false,
                divisor: divisor25h,
                jornadaSemanal: 25
            }
        ]
    };

    // Remuneração = 21.726,792
    // Divisor 125: 21.726,79 / 125 = 173,81432
    // HE 50% (10h) = 173,81432 * 1.5 * 10 = 2.607,2148 -> 2.607,21
    const res = await calculateOvertime(params);
    assert.equal(res.heVal50, 2607.21);
    assert.equal(res.entries[0].divisor, 125);
    assert.equal(res.entries[0].valorHoraNormal, 173.81);
});

// =========================================================================
// Teste 8: Múltiplas instâncias com divisores distintos isolados (PROJECT_RULES 4.8)
// =========================================================================
test('Hora Extra: Isolamento de múltiplas instâncias com divisores distintos na mesma folha', async () => {
    const configJMU = makeMockConfig(175);
    configJMU.orgSlug = 'jmu';

    const params = {
        periodo: 0,
        cargo: 'tecnico',
        padrao: 'C13',
        funcao: 'sem_funcao',
        tabelaPSS: '2026',
        tabelaIR: '2025_maio',
        regimePrev: 'rpc',
        recebeAbono: false,
        gratEspecificaTipo: 'nenhuma',
        aqTituloVR: 0,
        aqTreinoVR: 0,
        aqTituloPerc: 0,
        aqTreinoPerc: 0,
        agencyConfig: configJMU,
        overtimeEntries: [
            {
                id: 'he-mes-anterior-30h',
                qtd50: 10,
                qtd100: 0,
                isEA: true,
                excluirIR: false,
                usarSubstituicaoFuncao: false,
                divisor: 150
            },
            {
                id: 'he-mes-atual-35h',
                qtd50: 10,
                qtd100: 0,
                isEA: false,
                excluirIR: false,
                usarSubstituicaoFuncao: false,
                divisor: 175
            }
        ]
    };

    const res = await calculateOvertime(params);
    assert.equal(res.entries.length, 2);
    // Entrada 1: divisor 150 -> 2.172,68
    assert.equal(res.entries[0].divisor, 150);
    assert.equal(res.entries[0].heVal50, 2172.68);

    // Entrada 2: divisor 175 -> 1.862,30
    assert.equal(res.entries[1].divisor, 175);
    assert.equal(res.entries[1].heVal50, 1862.30);

    // Total consolidado
    assert.equal(res.heVal50, 4034.98);
});

// =========================================================================
// Teste 9: Memória de cálculo unitária incorporada ao resumo calculado
// =========================================================================
test('PresetGrossSummary: Memória de cálculo unitária incorporada ao resumo calculado da hora extra', async () => {
    const configJMU = makeMockConfig(175);
    configJMU.orgSlug = 'jmu';

    const calculatedEntries = [
        {
            id: 'he-1',
            heVal50: 1862.30,
            heVal100: 0,
            heTotal: 1862.30,
            isEA: false,
            excluirIR: false,
            divisor: 175,
            valorHoraNormal: 124.15,
            valorHora50: 186.23,
            valorHora100: 248.30
        }
    ];

    const state = {
        overtimeCalculatedEntries: calculatedEntries,
        overtimeEntries: [{ id: 'he-1', qtd50: 10, qtd100: 0, isEA: false, excluirIR: false, divisor: 175 }]
    } as any;

    const lines = buildPresetGrossLines({
        instance: { key: 'preset-he-1', presetId: 'hora_extra', overtimeEntryId: 'he-1' },
        state,
        courtConfig: configJMU,
        currentTables: { funcoes: {} },
        isNovoAQ: true,
        noFunctionCode: '',
        currentFunctionValue: 0,
        gratificacaoEspecificaCalculada: 0
    });

    // Confere se as linhas unitárias foram incorporadas no topo do resumo calculado
    assert.equal(lines.find(l => l.label === 'Valor da Hora Normal (divisor 175)')?.value, 124.15);
    assert.equal(lines.find(l => l.label === 'Valor unitário da Hora (+50%)')?.value, 186.23);
    assert.equal(lines.find(l => l.label === 'Valor unitário da Hora (+100%)')?.value, 248.30);
    assert.equal(lines.find(l => l.label === 'Total hora extra Bruto')?.value, 1862.30);
});

// =========================================================================
// Teste 10: Seleção e persistência do modo "Outra jornada personalizada"
// =========================================================================
test('OvertimeCard: jornada personalizada é aplicada somente ao confirmar', () => {
    const entry: any = { id: 'he', qtd50: 0, qtd100: 0, divisor: 175, jornadaSemanal: 35, jornadaPersonalizada: false };
    let patch: any;
    const tree = create(React.createElement(OvertimeCard, { entry, updateEntry: (_id, value) => { patch = value; }, functionKeys: [], competenciaReferencia: '2026-11', styles: {}, courtConfig: makeMockConfig() }));
    const click = (text: string) => act(() => tree.root.findAllByType('button').find(button => button.children.includes(text))!.props.onClick());
    click('Personalizar cálculo');
    act(() => tree.root.findByType('select').props.onChange({ target: { value: 'custom' } }));
    act(() => tree.root.findAllByType('input').find(input => input.props.placeholder === 'Ex: 25')!.props.onChange({ target: { value: '25' } }));
    assert.equal(patch, undefined);
    click('Cancelar');
    assert.equal(patch, undefined);
    click('Personalizar cálculo');
    act(() => tree.root.findByType('select').props.onChange({ target: { value: 'custom' } }));
    act(() => tree.root.findAllByType('input').find(input => input.props.placeholder === 'Ex: 25')!.props.onChange({ target: { value: '25' } }));
    click('Aplicar ajustes');
    assert.equal(patch.jornadaSemanal, 25);
    assert.equal(patch.divisor, 125);
    tree.unmount();
});

test('OvertimeCard: IR mensal, EA e exclusão são exclusivos e isolados por instância', () => {
    let entries: any[] = [
        { id: 'he-a', qtd50: 2, qtd100: 0, isEA: false, excluirIR: false },
        { id: 'he-b', qtd50: 3, qtd100: 0, isEA: false, excluirIR: false },
    ];
    const patches: string[] = [];
    const updateEntry = (id: string, patch: any) => {
        patches.push(id);
        entries = entries.map(entry => entry.id === id ? { ...entry, ...patch } : entry);
    };
    const render = () => React.createElement('div', {}, ...entries.map(entry => React.createElement(OvertimeCard, {
        key: entry.id, entry, updateEntry, functionKeys: [], competenciaReferencia: '11/2026', styles: {},
        courtConfig: { orgSlug: 'cjf' } as CourtConfig,
    })));
    const tree = create(render());
    const radio = (value: string) => tree.root.findAllByType(OvertimeCard)[0].findByProps({ type: 'radio', value });
    const change = (value: string) => act(() => {
        radio(value).props.onChange();
        tree.update(render());
    });
    assert.equal(JSON.stringify(tree.toJSON()).includes('Incidências na Folha Mensal'), false);
    const advanced = () => tree.root.findAllByType(OvertimeCard)[0].findAllByType('details').find(detail => detail.props.className?.includes('group/tax'))!;
    assert.equal(advanced().props.open, false);
    assert.equal(JSON.stringify(tree.toJSON()).includes('PSS'), false);
    act(() => advanced().props.onToggle({ currentTarget: { open: true } }));
    change('rra');
    assert.deepEqual(entries[0].competenciasEA, ['2025-12']);
    assert.equal(advanced().props.open, true);
    change('mensal');
    assert.equal(entries[0].isEA, false);
    assert.equal(entries[0].excluirIR, false);
    assert.deepEqual(entries[0].competenciasEA, ['2025-12'], 'Alternar preserva meses informados');
    change('excluir');
    assert.equal(entries[0].excluirIR, true);
    change('rra');
    assert.equal(entries[0].excluirIR, false);
    change('excluir');
    assert.equal(entries[0].isEA, false);
    assert.deepEqual(entries[1], { id: 'he-b', qtd50: 3, qtd100: 0, isEA: false, excluirIR: false });
    assert.ok(patches.every(id => id === 'he-a'));
    tree.unmount();
});

test('HE em substituição: descontarGratEspecifica controla elegibilidade de GAE/GAS por card', async () => {
    const config = makeMockConfig(200);
    const result = await calculateOvertime({
        periodo: 0, cargo: 'analista', padrao: 'C13', funcao: 'fc1',
        tabelaPSS: '2026', tabelaIR: '2025_maio', regimePrev: 'rpc',
        recebeAbono: false, gratEspecificaTipo: 'gas',
        aqTituloVR: 0, aqTreinoVR: 0, aqTituloPerc: 0, aqTreinoPerc: 0,
        agencyConfig: config,
        overtimeEntries: [
            {
                id: 'he-padrao', qtd50: 0, qtd100: 0, isEA: false, excluirIR: false,
                usarSubstituicaoFuncao: true, horasPorFuncao: { fc5: { qtd50: 10, qtd100: 0 } }
            },
            {
                id: 'he-sem-desconto', qtd50: 0, qtd100: 0, isEA: false, excluirIR: false,
                usarSubstituicaoFuncao: true, descontarGratEspecifica: false,
                horasPorFuncao: { fc5: { qtd50: 10, qtd100: 0 } }
            }
        ]
    } as any);

    const [padrao, semDesconto] = result.entries;
    assert.deepEqual(padrao.funcoesSubstituicaoElegiveis, ['cj2']);
    assert.equal(padrao.detalhamentoPorFuncao?.[0].elegivel, false);
    assert.equal(padrao.heTotal, 0);

    assert.deepEqual(semDesconto.funcoesSubstituicaoElegiveis, ['fc5', 'cj2']);
    assert.equal(semDesconto.detalhamentoPorFuncao?.[0].elegivel, true);
    assert.ok(semDesconto.heTotal > 0);
});

test('OvertimeCard: exibe alerta e checkbox de desconto de GAE/GAS apenas no modo de substituição', () => {
    let entry: any = { id: 'he-subst', qtd50: 0, qtd100: 0, isEA: false, excluirIR: false, usarSubstituicaoFuncao: false };
    let gratTipo = '0';
    const updateEntry = (_id: string, patch: any) => { entry = { ...entry, ...patch }; };
    const render = () => React.createElement(OvertimeCard, {
        entry, updateEntry, functionKeys: ['fc5', 'cj2'], eligibleFunctionKeys: ['cj2'],
        competenciaReferencia: '11/2026', styles: {}, gratEspecificaTipo: gratTipo,
        courtConfig: { orgSlug: 'cjf' } as CourtConfig,
    });
    const tree = create(render());
    const findGratCheckbox = () => tree.root.findAllByType('input').find(
        node => node.props.type === 'checkbox' && node.props.id?.endsWith('-deduct-grat')
    );

    assert.equal(findGratCheckbox(), undefined);

    // GAE ativa sem substituição marcada -> não exibe
    gratTipo = 'gae';
    act(() => tree.update(render()));
    assert.equal(findGratCheckbox(), undefined);

    // Marca substituição -> exibe alerta da GAE e checkbox marcado por padrão
    entry = { ...entry, usarSubstituicaoFuncao: true };
    act(() => tree.update(render()));
    assert.match(JSON.stringify(tree.toJSON()), /art\. 16, § 2º/);
    assert.equal(findGratCheckbox()?.props.checked, true);

    // Troca para GAS e desmarca checkbox
    gratTipo = 'gas';
    act(() => tree.update(render()));
    assert.match(JSON.stringify(tree.toJSON()), /Lei nº 15\.285\/2025/);
    act(() => {
        findGratCheckbox()!.props.onChange({ target: { checked: false } });
    });
    act(() => tree.update(render()));
    assert.equal(entry.descontarGratEspecifica, false);
    assert.equal(findGratCheckbox()?.props.checked, false);

    tree.unmount();
});

test('HE por função substituída: limite da GAS de pesquisa usa a alíquota configurada', async () => {
    const config: CourtConfig = { ...makeMockConfig(), powerName: 'MPU', specificGratificationRates: { gas_pesquisa: 0.25 } };
    const eligible = async (gratEspecificaTipo: 'gas' | 'gas_pesquisa') => (await calculateOvertime({
        agencyConfig: config, periodo: 0, cargo: 'tecnico', padrao: 'C13', funcao: 'sem_funcao', gratEspecificaTipo,
        aqTituloPerc: 0, aqTreinoPerc: 0, aqTituloVR: 0, aqTreinoVR: 0,
        overtimeEntries: [{ id: 'gas', qtd50: 0, qtd100: 0, divisor: 200, isEA: false, excluirIR: false,
            usarSubstituicaoFuncao: true, horasPorFuncao: { fc5: { qtd50: 1, qtd100: 0 } } }],
    } as any)).entries[0].detalhamentoPorFuncao?.[0].elegivel;
    // Vencimento 9.052,83: 25% = 2.263,21 e 35% = 3.168,49; a FC-5 paga 2.662,06.
    assert.equal(await eligible('gas_pesquisa'), true);
    assert.equal(await eligible('gas'), false);
});

test('HE usa os acréscimos do banco e avisa quando faltam', async () => {
    const config = makeMockConfig(200);
    const run = (overtimeMultipliers?: { he50: number; he100: number }, overtimeEntries: any[] = [
        { id: 'he', qtd50: 1, qtd100: 1, divisor: 200, isEA: false, excluirIR: false, composicaoBase: { gaj: false } }
    ]) => calculateOvertime({
        agencyConfig: { ...config, payrollRules: { ...config.payrollRules!, overtimeMultipliers } },
        periodo: 0, cargo: 'tecnico', padrao: 'C13', funcao: 'sem_funcao', gratEspecificaTipo: '0',
        aqTituloPerc: 0, aqTreinoPerc: 0, aqTituloVR: 0, aqTreinoVR: 0, overtimeEntries,
    } as any);
    const { mapEffectiveConfigToCourtConfig: map } = await import('../src/services/config/mapEffectiveConfig');
    assert.deepEqual(map({ payroll_rules: { overtime_multipliers: { he50: 1.6, he100: 2.2 } } } as any).payrollRules?.overtimeMultipliers,
        { he50: 1.6, he100: 2.2 });
    // 9.052,83 ÷ 200 = 45,26415
    const usual = await run({ he50: 1.5, he100: 2 });
    assert.deepEqual([usual.heVal50, usual.heVal100], [67.9, 90.53]);
    const other = await run({ he50: 1.6, he100: 2.2 });
    assert.deepEqual([other.heVal50, other.heVal100], [72.42, 99.58]);
    await assert.rejects(run(undefined), /acréscimos de 50% e 100% não estão cadastrados/);
    assert.equal((await run(undefined, [])).heTotal, 0, 'sem hora extra, a folha não depende da regra');
    const saved = { id: 'he', qtd50: 1, qtd100: 1, divisor: 200, isEA: false, excluirIR: false };
    const { entries: [entry] } = await run({ he50: 1.5, he100: 2 }, [{ ...saved, irPorVerba: { gaj: false } }]);
    assert.equal('valorSemIR' in entry, false, 'IR por verba de simulação antiga não reduz mais a base do imposto');
});

// =========================================================================
// Cedido à JMU: remuneração do órgão de origem na base (Res. STM 374/2025, art. 7º, § 5º)
// =========================================================================
const cededConfig = (cededOriginBase: { validFrom: string; reference: string } | undefined = { validFrom: '2026-09', reference: 'art. 7º, § 5º' }) => {
    const base = makeMockConfig(175);
    return { ...base, orgSlug: 'jmu', powerName: 'PJU',
        capabilities: { ...base.capabilities, overtime: { ...base.capabilities?.overtime, cededOriginBase } },
        commission: { enabled: true, versions: [{ validFrom: '2026-01-01', validTo: '2027-01-01', cjIntegral: { cj2: 10000 },
            fc: { fc5: 3000 }, cjOptionRate: 0.65, source: 'Tabela' }] } } as CourtConfig;
};
const cededProfile = { kind: 'external', originLink: 'statutory', pensionRegime: 'rpps', payment: 'origin', withholdingMonthly: 0,
    overtimeOriginRemuneration: 14500 } as const;
const cededOvertime = (profile: object, funcao = 'fc5', entry: object = {}, competencia = '2026-09', agencyConfig = cededConfig()) => calculateOvertime({
    periodo: 0, cargo: '', padrao: '', funcao, competencia, aqTituloVR: 0, aqTreinoVR: 0, aqTituloPerc: 0, aqTreinoPerc: 0,
    gratEspecificaTipo: '0', recebeAbono: false, agencyConfig, commissionProfile: { ...cededProfile, ...profile },
    overtimeEntries: [{ id: 'he', qtd50: 10, qtd100: 0, isEA: false, excluirIR: false, ...entry }],
} as any);

test('Cedido à JMU soma a remuneração do órgão de origem à FC ou aos 65% do CJ', async () => {
    const fc = await cededOvertime({});
    assert.equal(fc.entries[0].baseRemuneracao, 17500); // 14.500 + FC-5 de 3.000.
    assert.equal(fc.heTotal, 1500); // 17.500 / 175 × 1,5 × 10.
    assert.equal(fc.entries[0].composicaoBase?.[0].label, 'Remuneração do órgão de origem');
    assert.equal((await cededOvertime({ cjOption: 'effective_plus_65' }, 'cj2')).entries[0].baseRemuneracao, 21000); // 14.500 + 6.500.
});

test('Cedido à JMU: sem a remuneração de origem o cálculo fica pendente, salvo escolha expressa', async () => {
    const missing = { overtimeOriginRemuneration: undefined };
    await assert.rejects(cededOvertime(missing), /remuneração do órgão de origem/);
    assert.equal((await cededOvertime(missing, 'fc5', { composicaoBase: { vencimento: false } })).entries[0].baseRemuneracao, 3000);
    assert.equal((await cededOvertime(missing, 'fc5', { valorBrutoManual: 900 })).heTotal, 900);
    assert.equal((await cededOvertime(missing, 'fc5', { qtd50: 0 })).heTotal, 0);
});

test('Regra do cedido respeita competência, pagador, CJ integral e órgão', async () => {
    const base = async (...args: Parameters<typeof cededOvertime>) => (await cededOvertime(...args)).entries[0].baseRemuneracao;
    assert.equal(await base({}, 'fc5', {}, '2026-08'), 3000);
    assert.equal(await base({}, 'fc5', { isEA: true, competenciasEA: ['2025-12'] }), 3000);
    assert.equal(await base({ payment: 'judiciary', originRemuneration: 9000 }), 12000); // Usa só o valor pago nesta folha.
    assert.equal(await base({ cjOption: 'full' }, 'cj2'), 10000); // Norma não esclarece; mantém só o CJ.
    const other = cededConfig();
    delete other.capabilities!.overtime!.cededOriginBase;
    assert.equal(await base({}, 'fc5', {}, '2026-09', other), 3000);
});

test('Card de horas extras pede a remuneração de origem só ao cedido abrangido', () => {
    let saved: any;
    const render = (commissionProfile: any, competenciaReferencia = '09/2026') => create(React.createElement(OvertimeCard, {
        entry: { id: 'he', qtd50: 0, qtd100: 0, isEA: false, excluirIR: false }, updateEntry: () => {}, functionKeys: [],
        competenciaReferencia, styles: { input: '', label: '', checkboxLabel: '' }, courtConfig: cededConfig(),
        funcao: 'fc5', commissionProfile, updateCommissionProfile: (value: any) => { saved = value; },
    }));
    const field = (tree: ReturnType<typeof create>) => tree.root.findAll(node => node.type === 'input' && String(node.props.id).endsWith('-ceded-origin'));
    const [input] = field(render(cededProfile));
    assert.equal(input.props.value, '14.500,00');
    act(() => input.props.onChange({ target: { value: '15000.5' } }));
    assert.deepEqual(saved, { ...cededProfile, overtimeOriginRemuneration: 15000.5 });
    act(() => input.props.onChange({ target: { value: '' } }));
    assert.equal(saved.overtimeOriginRemuneration, undefined);
    for (const tree of [render(cededProfile, '08/2026'), render({ ...cededProfile, payment: 'judiciary' }), render(undefined)]) assert.equal(field(tree).length, 0);
});
