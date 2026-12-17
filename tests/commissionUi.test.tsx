import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create } from 'react-test-renderer';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import { DynamicPayrollBaseSection } from '../src/components/Calculator/DynamicPayrollBaseSection';
import { CommissionProfileFields } from '../src/components/Calculator/CommissionProfileFields';
import { CommissionGasField } from '../src/components/Calculator/CommissionGasField';
import type { CommissionGasDesignation } from '../src/types/commissionProfile';

test('seleção de perfil restringe funções e preserva dados da carreira', () => {
    let current: CalculatorState = INITIAL_STATE;
    const Harness = () => {
        const [state, setState] = useState<CalculatorState>({ ...INITIAL_STATE, cargo: 'analista', padrao: 'C13', funcao: 'fc1' });
        current = state;
        return <DynamicPayrollBaseSection styles={{}} state={state} resultRows={[]} cargoOptions={['analista']} padroes={['C13']}
            salaryByCargo={{ C13: 100 }} functionKeys={['fc1', 'cj1']} functionValues={{ fc1: 10, cj1: 20 }}
            noFunctionCode="0" noFunctionLabel="Sem função" baseVencimento={100} gaj={0} calculationReady={false}
            commissionProfilesEnabled handleCargoChange={() => {}} update={(key, value) => setState(old => ({ ...old, [key]: value }))}
            updateMany={patch => setState(old => ({ ...old, ...patch }))} />;
    };
    const tree = create(<Harness />);
    const profile = tree.root.findAllByType('select')[0];
    act(() => profile.props.onChange({ target: { value: 'exclusive_cj' } }));
    assert.equal(current.cargo, 'analista');
    assert.equal(current.padrao, 'C13');
    assert.equal(current.funcao, '0');
    const functionSelect = tree.root.findAllByType('select')[1];
    assert.deepEqual(functionSelect.findAllByType('option').map(option => option.props.value), ['0', 'cj1']);
    act(() => profile.props.onChange({ target: { value: 'career' } }));
    assert.equal(current.commissionProfile, undefined);
    assert.equal(current.cargo, 'analista');
    assert.equal(current.funcao, 'fc1');
    tree.unmount();
});

test('campos externos preservam zero informado e distinguem origem de folha pagadora', () => {
    let current: CalculatorState = INITIAL_STATE;
    const Harness = () => {
        const [state, setState] = useState<CalculatorState>({ ...INITIAL_STATE, funcao: 'fc1', commissionProfile: { kind: 'external', payment: 'judiciary' } });
        current = state;
        return <><CommissionProfileFields section="basic" state={state} styles={{}} update={(key, value) => setState(old => ({ ...old, [key]: value }))} />
            <CommissionProfileFields section="pension" state={state} styles={{}} update={(key, value) => setState(old => ({ ...old, [key]: value }))} /></>;
    };
    const tree = create(<Harness />);
    const numeric = tree.root.findAllByType('input');
    act(() => numeric[0].props.onChange({ target: { value: '0' } }));
    assert.equal(current.commissionProfile?.kind === 'external' && current.commissionProfile.originRemuneration, 0);
    const monthly = tree.root.findAllByType('input').find(item => String(item.props.id).endsWith('-desconto-mensal'));
    act(() => monthly!.props.onChange({ target: { value: '0' } }));
    assert.equal(current.commissionProfile?.kind === 'external' && current.commissionProfile.withholdingMonthly, 0);
    tree.unmount();
});

test('GAS comissionada exige escolha explícita e vincula a concessão à função selecionada', () => {
    const config = {
        powerName: 'MPU',
        specificGratificationRates: { gas_pesquisa: 0.25 },
        commission: { enabled: true, versions: [], gas: {
            source: 'Portaria PGR/MPU 61/2016', references: [{ functions: ['cc1', 'cc2'], cargo: 'analista', padrao: 'A1' }],
        } },
    } as CourtConfig;
    let designation: CommissionGasDesignation | undefined;
    const state = { ...INITIAL_STATE, funcao: 'cc1', commissionProfile: { kind: 'exclusive_cj' as const } };
    const tree = create(<CommissionGasField state={state} config={config} styles={{}} onChange={value => { designation = value; }} />);
    const select = tree.root.findByType('select');
    assert.equal(select.props.value, '');
    assert.deepEqual(select.findAllByType('option').map(option => option.props.value), ['', 'gas', 'gas_pesquisa']);
    act(() => select.props.onChange({ target: { value: 'gas_pesquisa' } }));
    assert.deepEqual(designation, { type: 'gas_pesquisa', functionCode: 'cc1' });
    act(() => tree.update(<CommissionGasField state={{ ...state, funcao: 'cc2', commissionProfile: { ...state.commissionProfile, gasDesignation: designation } }}
        config={config} styles={{}} onChange={() => {}} />));
    assert.equal(tree.root.findByType('select').props.value, '');
    tree.unmount();
});

test('MPU mantém CC-1..CC-7 e CNE em exclusive_cj, oculta FCs e adapta rótulos de carreira e opção', () => {
    const mpuUiConfig = {
        commission: {
            enabled: true,
            versions: [{
                validFrom: '2026-07-01',
                cjIntegral: { cc1: 4458.57, cc4: 11870.0, cc7: 18812.93, cne: 19753.6 },
                fc: { fc1: 1312.57, fc2: 1526.19, fc3: 2176.91 },
                cjOptionRate: 0.65,
                source: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/L15373.htm',
            }],
        },
        capabilities: {
            career: {
                normativeProfile: 'mpu',
                functionFieldLabel: 'Função / Cargo (FC/CC)',
                functionShortLabel: 'FC/CC',
            },
        },
    } as unknown as CourtConfig;

    let current: CalculatorState = INITIAL_STATE;
    const Harness = () => {
        const [state, setState] = useState<CalculatorState>({ ...INITIAL_STATE, cargo: 'analista', padrao: 'C13', funcao: 'fc1' });
        current = state;
        return <>
            <DynamicPayrollBaseSection styles={{}} state={state} courtConfig={mpuUiConfig} resultRows={[]}
                cargoOptions={['analista', 'tecnico']} padroes={['C13']}
                salaryByCargo={{ C13: 10035.51 }} functionKeys={['fc1', 'cc1', 'cc4', 'cne']}
                functionValues={{ fc1: 1312.57, cc1: 2898.07, cc4: 7715.5, cne: 12839.84 }}
                noFunctionCode="0" noFunctionLabel="Sem função" baseVencimento={10035.51} gaj={14049.71} calculationReady={false}
                commissionProfilesEnabled handleCargoChange={() => {}}
                update={(key, value) => setState(old => ({ ...old, [key]: value }))}
                updateMany={patch => setState(old => ({ ...old, ...patch }))} />
            <CommissionProfileFields section="basic" state={state} courtConfig={mpuUiConfig} styles={{}}
                update={(key, value) => setState(old => ({ ...old, [key]: value }))} />
        </>;
    };

    const tree = create(<Harness />);
    const profileSelect = tree.root.findAllByType('select')[0];
    assert.deepEqual(
        profileSelect.findAllByType('option').map(o => o.children.join('')),
        [
            'Carreira do Ministério Público da União (MPU/CNMP)',
            'Cargo em comissão sem vínculo efetivo',
            'Cargo efetivo ou emprego público fora do MPU',
        ]
    );

    act(() => profileSelect.props.onChange({ target: { value: 'exclusive_cj' } }));
    const functionSelect = tree.root.findAllByType('select')[1];
    assert.deepEqual(functionSelect.findAllByType('option').map(o => o.props.value), ['0', 'cc1', 'cc4', 'cne']);

    act(() => profileSelect.props.onChange({ target: { value: 'external' } }));
    act(() => tree.root.findAllByType('select')[1].props.onChange({ target: { value: 'cne' } }));
    assert.equal(current.funcao, 'cne');
    const labels = tree.root.findAllByType('label').map(l => l.children.join(''));
    assert.ok(labels.includes('Opção de remuneração do CC/CNE'));
    const optionTexts = tree.root.findAllByType('option').map(o => o.children.join(''));
    assert.ok(optionTexts.includes('Remuneração de origem acrescida de 65% do CC/CNE'));
    tree.unmount();
});
