import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create } from 'react-test-renderer';
import { GeccCard } from '../src/components/Calculator/cards/GeccCard';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';

const config = { gecc: { enabled: true, versions: [{ valid_from: '2026-01-01', valid_to: null, source: 'teste', minutesPerHour: 60,
    planningMaxPercent: 30, annualHoursLimit: 120, exceptionalHoursLimit: 120,
    educationLevels: [{ id: 'superior', label: 'Superior' }],
    activities: [{ id: 'docencia', label: 'Docência', kind: 'course', allowPlanning: true, rates: { superior: 1 } }],
    incidences: { ir: true, pss: false, funpresp: false, ceiling: false } }] } } as CourtConfig;

test('card adiciona atividades independentes e conserva seleção no snapshot', () => {
    let last!: CalculatorState;
    function Form() {
        const [state, setState] = useState<CalculatorState>({ ...INITIAL_STATE, geccEntries: [] });
        last = state;
        return <GeccCard state={state} update={(field, value) => setState(old => ({ ...old, [field]: value }))}
            styles={{ label: '', input: '' }} courtConfig={config} competenciaReferencia="11/2026" />;
    }
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<Form />); });
    const button = () => tree.root.findAllByType('button').find(node => node.children.includes('Adicionar atividade'))!;
    act(() => button().props.onClick());
    act(() => button().props.onClick());
    assert.equal(last.geccEntries?.length, 2);
    const selects = tree.root.findAllByType('select');
    act(() => selects[0].props.onChange({ target: { value: 'docencia' } }));
    const inputs = tree.root.findAllByType('input');
    act(() => inputs.find(node => node.props['aria-label'] === 'Horas realizadas')!.props.onChange({ target: { value: '3.5' } }));
    assert.equal(last.geccEntries?.[0].hours, 3.5);
    assert.equal(last.geccEntries?.[1].hours, 0);
    const radios = tree.root.findAllByType('input').filter(node => node.props.type === 'radio');
    assert.deepEqual(radios.map(radio => radio.props.value), ['mensal', 'rra', 'mensal', 'rra']);
    assert.notEqual(radios[0].props.name, radios[2].props.name);
    act(() => radios[1].props.onChange());
    assert.equal(last.geccEntries?.[0].isEA, true);
    assert.equal(last.geccEntries?.[1].isEA, undefined);
    assert.equal(tree.root.findAllByType('input').some(node => node.props.type === 'month'), false);
    const addMonth = tree.root.findAllByType('button').find(node =>
        node.findAllByType('span').some(span => span.children.includes('Adicionar competência')))!;
    act(() => addMonth.props.onClick());
    const monthInput = tree.root.findAllByType('input').find(node => node.props.type === 'month')!;
    assert.equal(monthInput.props.value, '');
    act(() => monthInput.props.onChange({ target: { value: '2025-09' } }));
    assert.deepEqual(last.geccEntries?.[0].competenciasEA, ['2025-09']);
    const restored = hydrateCalculatorState(stripCalculatedFieldsFromCalculatorState(last));
    assert.deepEqual(restored.geccEntries, last.geccEntries);
    act(() => tree.unmount());
});

import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';

test('GECC pendente bloqueia resultado, mantém entradas e volta a calcular após correção', async () => {
    const court: CourtConfig = { ...config, orgSlug: 'jmu',
        federalMaxBasicSalaryReference: { versions: [{ valid_from: '2026-01-01', valid_to: null, amount: 30000, source: 'teste' }] },
        bases: { salario: { tecnico: { A1: 6000 } }, funcoes: {} }, values: { food_allowance: 1000 },
        historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: .1 }] } },
        historico_ir: { teste: 100 },
        historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: .2, deduction: 0 }] },
        historico_ir_metadata: { teste: { validFrom: '2026-01-01', reference: 'Tabela sintética',
            rra: { reductionApplicable: false, deductDependents: false, deductComplementaryPension: false } } },
        payrollRules: { gajRate: .5, specificGratificationRate: .1, vrRateOnCj1: .1, monthDayDivisor: 30,
            overtimeMonthHours: 200, transportWorkdays: 22, transportDiscountRate: .06, irrfTopRate: .2 },
        careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
    };
    let state: CalculatorState = { ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO', cargo: 'tecnico', padrao: 'A1', funcao: '0',
        tabelaPSS: 'teste', tabelaIR: 'teste', geccEntries: [{ id: '1', activityId: 'docencia', educationLevelId: 'superior',
            competence: '2026-12', hours: 0, planningPercent: 0 }] };
    const engine = new AgencyCalculationEngine();
    const agency = { slug: 'jmu', name: 'JMU', type: 'judiciary' };
    let latest!: ReturnType<typeof useCalculatorResults>;
    function Probe() { latest = useCalculatorResults(state, engine, court, agency); return null; }
    let tree!: ReturnType<typeof create>;
    await act(async () => { tree = create(<Probe />); });
    assert.equal(latest.calculationStatus, 'error');
    assert.equal(latest.effectiveState.geccMemory?.status, 'pending');
    assert.equal(latest.resultRows.length, 0);
    assert.equal(latest.effectiveState.geccEntries?.[0].competence, '2026-12');
    state = { ...state, geccEntries: [{ ...state.geccEntries![0], hours: 2 }] };
    await act(async () => { tree.update(<Probe />); });
    assert.equal(latest.calculationStatus, 'ready', latest.calculationError ?? '');
    assert.equal(latest.resultRows.find(row => row.label.includes('ENCARGO DE CURSO'))?.value, 600);
    state = { ...state, geccEntries: [...state.geccEntries!, { ...state.geccEntries![0], id: '2',
        isEA: true, competenciasEA: ['2025-09'] }] };
    await act(async () => { tree.update(<Probe />); });
    assert.equal(latest.calculationStatus, 'ready', latest.calculationError ?? '');
    assert.deepEqual(latest.resultRows.filter(row => row.label.includes('ENCARGO DE CURSO')).map(row => row.value), [600, 600]);
    assert.equal(latest.resultRows.find(row => row.label.includes('ENCARGO DE CURSO') && row.label.includes('RRA'))?.value, 600);
    assert.equal(latest.resultRows.find(row => row.label === 'IMPOSTO DE RENDA-EA (GECC)')?.value, 120);
    await act(async () => tree.unmount());
});

test('card GECC exibe unidade em questões e limite máximo configurado na atividade', () => {
    const mpuGeccConfig = {
        ...config,
        gecc: {
            enabled: true,
            versions: [{
                ...config.gecc!.versions[0],
                activities: [{
                    id: 'mpu_examinador_objetiva',
                    label: 'Examinador de prova objetiva (estagiários)',
                    kind: 'exam' as const,
                    allowPlanning: false,
                    unitLabel: 'questões',
                    hoursPerUnit: 0.5,
                    maxUnitsPerEntry: 40,
                    rates: { superior: 0.4 },
                }],
            }],
        },
    } as CourtConfig;
    const state: CalculatorState = {
        ...INITIAL_STATE,
        geccEntries: [{ id: 'q1', activityId: 'mpu_examinador_objetiva', educationLevelId: 'superior', hours: 10, planningPercent: 0 }],
    };
    let tree!: ReturnType<typeof create>;
    act(() => {
        tree = create(
            <GeccCard state={state} update={() => {}} styles={{ label: '', input: '' }} courtConfig={mpuGeccConfig} competenciaReferencia="07/2026" />
        );
    });
    const labels = tree.root.findAllByType('label').map(node => node.children.filter(c => typeof c === 'string').join(''));
    assert.ok(labels.some(text => text.includes('Quantidade (questões)')));
    assert.ok(tree.root.findAllByType('input').some(node => node.props['aria-label'] === 'Quantidade (questões)'));
    act(() => tree.unmount());
});
