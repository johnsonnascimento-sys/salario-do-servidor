import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create } from 'react-test-renderer';
import { DynamicPayrollBenefitsSection } from '../src/components/Calculator/DynamicPayrollBenefitsSection';
import { SimplePresetFields } from '../src/components/Calculator/SimplePresetFields';
import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { calculateBenefits } from '../src/services/agency/engine/modules/benefitsCalculations';
import { calculateDailies } from '../src/services/agency/engine/modules/dailiesCalculations';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import type { PayslipResultRow } from '../src/types/user';
import { buildCalculatorSnapshot, hydrateCalculatorState } from '../src/utils/calculatorState';

// Valores sintéticos, sem dependência do catálogo em produção.
const config: CourtConfig = {
    orgSlug: 'jmu',
    bases: { salario: { tecnico: { A1: 6000 } }, funcoes: {} },
    values: { food_allowance: 900, pre_school: 250 },
    menus: {
        food_allowance: [{ label: '2026_jan', value: 1000 }, { label: '2026_nov10', value: 1440 }],
        preschool_allowance: [{ label: '2026_jan', value: 300 }, { label: '2026_nov', value: 400 }],
    },
    historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: 0.1 }] } },
    historico_ir: { teste: 100 }, historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: 0.2, deduction: 100 }] },
    payrollRules: {
        gajRate: 0.5, specificGratificationRate: 0, vrRateOnCj1: 0.05, monthDayDivisor: 30,
        overtimeMonthHours: 200, transportWorkdays: 22, transportDiscountRate: 0.06, irrfTopRate: 0.2,
    },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
    dailies: {
        rates: { tecnico: 400 },
        discountRules: { foodDivisor: 22, transportDivisor: 22, excludeWeekendsAndHolidays: true, holidays: [] },
    },
};
const initialState: CalculatorState = {
    ...INITIAL_STATE, cargo: 'tecnico', padrao: 'A1', funcao: '0',
    tabelaPSS: 'teste', tabelaIR: 'teste', mesRef: 'OUTUBRO', anoRef: 2026, auxPreEscolarQtd: 2,
};
const params = mapStateToAgencyParams(initialState, 'jmu', config);
const explicitZero = { auxAlimentacaoModo: 'manual' as const, cotaPreEscolarModo: 'manual' as const };
const engine = new AgencyCalculationEngine();
const compute = (state: CalculatorState) => engine.calculateTotal(mapStateToAgencyParams(state, 'jmu', config));
const benefitRows = (rows: PayslipResultRow[]) => rows.filter(row => /AUX[IÍ]LIO[- ](?:ALIMENTA|PR[EÉ]-ESCOLAR)/.test(row.label));

test('modo automático usa a competência, inclusive a transição proporcional', async () => {
    const october = await calculateBenefits(params);
    assert.equal(october.auxAlimentacao, 1000);
    assert.equal(october.auxPreEscolar, 600);
    const november = await calculateBenefits({ ...params, competencia: '2026-11' });
    assert.equal(november.auxAlimentacao, 1220);
    assert.match(november.auxAlimentacaoRotulo ?? '', /11\/22 ANTIGO \+ 11\/22 NOVO/);
    assert.equal(november.auxPreEscolar, 800);
    const december = await calculateBenefits({ ...params, competencia: '2026-12' });
    assert.equal(december.auxAlimentacao, 1440);
    assert.equal(december.auxAlimentacaoRotulo, undefined);
    const undated = await calculateBenefits({ ...params, competencia: undefined });
    assert.equal(undated.auxAlimentacao, 900);
    assert.equal(undated.cotaPreEscolar, 250);
});

test('motor respeita zero explícito e mantém o significado das entradas sem modo', async () => {
    const zero = await calculateBenefits({ ...params, ...explicitZero });
    assert.equal(zero.auxAlimentacao, 0);
    assert.equal(zero.auxPreEscolar, 0);
    const positive = await compute(hydrateCalculatorState({ ...initialState, auxAlimentacao: 810, cotaPreEscolar: 240 }));
    assert.equal(positive.breakdown.auxAlimentacao, 810);
    assert.equal(positive.breakdown.auxPreEscolar, 480);
    await assert.rejects(calculateBenefits({ ...params, ...explicitZero, cotaPreEscolar: -1 }), /igual ou maior que zero/);
});

test('alimentação em perfil comissionado preserva o direito declarado e aceita zero manual', async () => {
    const profile = { kind: 'exclusive_cj' as const, receivesFoodAllowance: true };
    const apply = (patch: Partial<typeof params>) => calculateBenefits({ ...params, commissionProfile: profile, ...patch });
    assert.equal((await apply({})).auxAlimentacao, 1000);
    assert.equal((await apply(explicitZero)).auxAlimentacao, 0);
    assert.equal((await apply({ commissionProfile: { ...profile, receivesFoodAllowance: false }, auxAlimentacao: 800 })).auxAlimentacao, 0);
    await assert.rejects(apply({ agencyConfig: { ...config, values: {}, menus: undefined } }), /Auxílio-alimentação pendente/);
});

test('modo por dias presenciais rateia a despesa e a cota-parte e preserva o modo mensal', async () => {
    const agencyConfig: CourtConfig = {
        ...config, orgSlug: 'mpu',
        capabilities: { benefits: { transportByAttendanceFrom: '2024-10-28' } },
    };
    const dailyState = { ...initialState, auxTransporteGasto: 500, auxTransportePresencial: { gastoDiario: 30.25, dias: 10 } };
    const snapshot = buildCalculatorSnapshot(dailyState, dailyState);
    const daily = mapStateToAgencyParams(hydrateCalculatorState(JSON.parse(JSON.stringify(snapshot))), 'mpu', agencyConfig);
    const calculate = (patch: Partial<typeof daily> = {}) => calculateBenefits({ ...daily, ...patch });
    const result = await calculate();
    assert.equal(result.auxTransporte, 302.50);
    assert.equal(result.auxTransporteDebito, 120);
    assert.equal((await calculate({ auxTransportePresencial: { gastoDiario: 12, dias: 10 } })).auxTransporte, 0);
    assert.equal((await calculate({ auxTransportePresencial: { gastoDiario: 30.25, dias: 0 } })).auxTransporte, 0);
    await assert.rejects(calculate({ auxTransportePresencial: { gastoDiario: 30.25, dias: 32 } }), /dias presenciais/);
    const monthly = await calculate({ auxTransportePresencial: undefined });
    assert.equal(monthly.auxTransporte, 500);
    assert.equal(monthly.auxTransporteDebito, 264);
    assert.equal((await calculate({ competencia: '2024-10' })).auxTransporteDebito, 264);
    assert.equal((await calculate({ agencyConfig: config })).auxTransporteDebito, 264);
});

test('auxílio-transporte permite alternar de gasto mensal para o cálculo pelos dias presenciais', () => {
    const agencyConfig: CourtConfig = {
        ...config, orgSlug: 'mpu',
        capabilities: { benefits: { transportByAttendanceFrom: '2024-10-28' } },
    };
    function Harness({ courtConfig }: { courtConfig: CourtConfig }) {
        const [state, setState] = useState({ ...initialState, auxTransporteGasto: 500 });
        return React.createElement(SimplePresetFields, {
            presetId: 'aux_transporte', state, courtConfig, isNovoAQ: false, styles: {},
            update: (field, value) => setState(previous => ({ ...previous, [field]: value })),
        });
    }
    const tree = create(React.createElement(Harness, { courtConfig: agencyConfig }));
    const fields = () => tree.root.findAllByType('input');
    act(() => fields()[0].props.onChange({ target: { checked: true } }));
    act(() => fields()[1].props.onChange({ target: { value: '30.25' } }));
    act(() => fields()[2].props.onChange({ target: { value: '10' } }));
    assert.deepEqual(fields().slice(1).map(field => field.props.value), ['30.25', 10]);
    act(() => fields()[0].props.onChange({ target: { checked: false } }));
    assert.equal(fields()[1].props.value, '500,00');
    act(() => tree.update(React.createElement(Harness, { courtConfig: config })));
    assert.equal(fields().length, 1);
    assert.equal(fields()[0].props.value, '500,00');
    act(() => tree.unmount());
});

test('diárias usam o mesmo valor de alimentação aplicado pelo motor', async () => {
    const trip = { ...params, diariasQtd: 2, diariasModoDesconto: 'manual' as const,
        diariasDescontarAlimentacao: true, diariasDiasDescontoAlimentacao: 2 };
    assert.equal((await calculateDailies(trip)).descAlim, 90.91);
    assert.equal((await calculateDailies({ ...trip, ...explicitZero })).descAlim, 0);
});

test('holerite legado preserva o auxílio proporcional e o total pré-escolar em centavos', async () => {
    const snapshot = { ...initialState, auxPreEscolarQtd: 3 };
    const label = 'AUXILIO-ALIMENTACAO PROPORCIONAL (12/22 ANTIGO + 10/22 NOVO)';
    const rows: PayslipResultRow[] = [
        { label, value: 941.55, type: 'C' },
        { label: 'AUXÍLIO PRÉ-ESCOLAR', value: 1000, type: 'C' },
    ];
    const restored = hydrateCalculatorState(snapshot, rows);
    assert.equal(restored.cotaPreEscolar, 333.33);
    assert.equal(restored.auxPreEscolarTotalSalvo, 1000);
    const result = await compute(restored);
    assert.equal(result.breakdown.auxPreEscolar, 1000);
    assert.equal(result.breakdown.auxAlimentacao, 941.55);
    assert.equal(result.breakdown.auxAlimentacaoRotulo, label);
    const saved = buildCalculatorSnapshot(restored, restored);
    assert.deepEqual(await compute(hydrateCalculatorState(JSON.parse(JSON.stringify(saved)), rows)), result);
    const withoutQuantity = hydrateCalculatorState({ ...snapshot, auxPreEscolarQtd: 0 }, rows);
    assert.equal((await compute(withoutQuantity)).breakdown.auxPreEscolar, 1000);
});

test('legado distingue rubricas manuais homônimas e snapshots sem linhas de resultado', async () => {
    const snapshot = { ...initialState, rubricasExtras: [
        { id: 'manual', descricao: 'Auxílio-alimentação', valor: 250, tipo: 'C' as const,
            incideIR: false, incidePSS: false, isEA: false, pssCompetenciaSeparada: false },
    ] };
    const rows: PayslipResultRow[] = [
        { label: 'VENCIMENTO BÁSICO', value: 6000, type: 'C' },
        { label: 'AUXÍLIO-ALIMENTAÇÃO', value: 250, type: 'C' },
        { label: 'AUXÍLIO PRÉ-ESCOLAR', value: 600, type: 'D' },
    ];
    const restored = hydrateCalculatorState(snapshot, rows);
    assert.equal(restored.rubricasExtras[0].valor, 250);
    assert.equal((await compute(restored)).breakdown.auxAlimentacao, 0);
    assert.equal((await compute(restored)).breakdown.auxPreEscolar, 0);
    const noRows = await compute(hydrateCalculatorState(snapshot));
    assert.equal(noRows.breakdown.auxAlimentacao, 1000);
    assert.equal(noRows.breakdown.auxPreEscolar, 600);
    const withoutDependents = hydrateCalculatorState({ ...snapshot, auxPreEscolarQtd: 0 }, rows);
    assert.equal((await compute({ ...withoutDependents, auxPreEscolarQtd: 1 })).breakdown.auxPreEscolar, 300);
    const saved = buildCalculatorSnapshot(snapshot, restored);
    assert.equal(saved.auxAlimentacaoModo, 'auto');
    assert.equal(saved.cotaPreEscolarModo, 'auto');
    assert.equal((await compute(hydrateCalculatorState(saved, rows))).breakdown.auxAlimentacao, 1000);
    assert.equal((await compute(hydrateCalculatorState({ ...saved, ...explicitZero }, rows))).breakdown.auxAlimentacao, 0);
});

test('cartões exibem os benefícios da competência sem campos de valor', async () => {
    const agency = { slug: 'jmu', name: 'Teste', type: 'judiciary' };
    let latest: ReturnType<typeof useCalculatorResults>;
    let changeMonth: () => void;
    function Harness() {
        const [inputs, setInputs] = useState(initialState);
        changeMonth = () => setInputs(previous => ({ ...previous, mesRef: 'NOVEMBRO' }));
        latest = useCalculatorResults(inputs, engine, config, agency);
        return React.createElement(DynamicPayrollBenefitsSection, {
            hidden: false, state: latest.effectiveState, currentInputs: inputs, courtConfig: config,
            calculationReady: latest.calculationStatus === 'ready',
            update: () => {}, updateMany: patch => setInputs(previous => ({ ...previous, ...patch })),
            renderPreset: () => null, getPresetGrossLines: () => [], styles: {},
        });
    }
    let tree: ReturnType<typeof create>;
    await act(async () => { tree = create(React.createElement(Harness)); });
    try {
        assert.equal(latest!.calculationStatus, 'ready');
        assert.deepEqual(benefitRows(latest!.resultRows).map(row => row.value), [1000, 600]);
        assert.deepEqual(tree.root.findAllByType('input').map(node => node.props.id).filter(
            id => id === 'aux-alimentacao-manual' || id === 'cota-pre-escolar-manual'
        ), []);
        await act(async () => { changeMonth!(); });
        assert.equal(latest!.calculationStatus, 'ready');
        assert.deepEqual(benefitRows(latest!.resultRows).map(row => row.value), [1220, 800]);
    } finally {
        act(() => tree!.unmount());
    }
});

test('recálculo acompanha o adaptador e preserva o resultado ao editar dados de impressão', async () => {
    const agency = { slug: 'jmu', name: 'Teste', type: 'judiciary' };
    const countingEngine = new AgencyCalculationEngine();
    const calculate = countingEngine.calculateTotal.bind(countingEngine);
    const calls: Parameters<typeof calculate>[0][] = [];
    countingEngine.calculateTotal = async params => {
        calls.push(params);
        return calculate(params);
    };
    let latest!: ReturnType<typeof useCalculatorResults>;
    function Harness({ input }: { input: CalculatorState }) {
        latest = useCalculatorResults(input, countingEngine, config, agency);
        return null;
    }
    let tree!: ReturnType<typeof create>;
    await act(async () => { tree = create(React.createElement(Harness, { input: initialState })); });
    try {
        assert.equal(latest.calculationStatus, 'ready');
        assert.equal(calls.length, 1);
        const print = {
            ...initialState, nome: 'Novo nome', lotacao: 'Nova lotação', observacoes: 'Nova nota',
            dadosBancarios: { ...initialState.dadosBancarios, banco: '000' },
            rubricasExtras: initialState.rubricasExtras.map(row => ({ ...row })),
        };
        await act(async () => { tree.update(React.createElement(Harness, { input: print })); });
        assert.equal(latest.calculationStatus, 'ready');
        assert.equal(latest.effectiveState.observacoes, 'Nova nota');
        assert.equal(calls.length, 1);

        const changed = { ...print, abonoPermanencia: 123 };
        await act(async () => { tree.update(React.createElement(Harness, { input: changed })); });
        assert.equal(latest.calculationStatus, 'ready');
        assert.equal(calls.length, 2);
        assert.equal(calls[1].abonoPermanencia, 123);

        const nextMonth = { ...changed, mesRef: 'NOVEMBRO' };
        await act(async () => { tree.update(React.createElement(Harness, { input: nextMonth })); });
        assert.equal(latest.calculationStatus, 'ready');
        assert.equal(calls.length, 3);
        assert.deepEqual(benefitRows(latest.resultRows).map(row => row.value), [1220, 800]);
    } finally {
        act(() => tree.unmount());
    }
});

test('ignora cálculo anterior que termina após a edição de uma nova competência', async () => {
    const agency = { slug: 'jmu', name: 'Teste', type: 'judiciary' };
    const engineWithDeferredResults = new AgencyCalculationEngine();
    const calculate = engineWithDeferredResults.calculateTotal.bind(engineWithDeferredResults);
    const finish: (() => Promise<void>)[] = [];
    engineWithDeferredResults.calculateTotal = params => new Promise((resolve, reject) => {
        finish.push(async () => { await calculate(params).then(resolve, reject); });
    });
    let latest!: ReturnType<typeof useCalculatorResults>;
    function Harness({ input }: { input: CalculatorState }) {
        latest = useCalculatorResults(input, engineWithDeferredResults, config, agency);
        return null;
    }
    let tree!: ReturnType<typeof create>;
    await act(async () => { tree = create(React.createElement(Harness, { input: initialState })); });
    try {
        assert.equal(finish.length, 1);
        const next = { ...initialState, mesRef: 'NOVEMBRO' };
        await act(async () => { tree.update(React.createElement(Harness, { input: next })); });
        assert.equal(finish.length, 2);
        await act(async () => { await finish[1](); });
        assert.equal(latest.calculationStatus, 'ready');
        assert.deepEqual(benefitRows(latest.resultRows).map(row => row.value), [1220, 800]);
        await act(async () => { await finish[0](); });
        assert.equal(latest.calculationStatus, 'ready');
        assert.deepEqual(benefitRows(latest.resultRows).map(row => row.value), [1220, 800]);
    } finally {
        act(() => tree.unmount());
    }
});
