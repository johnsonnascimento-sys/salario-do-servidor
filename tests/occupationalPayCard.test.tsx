import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create } from 'react-test-renderer';
import { OccupationalPayCard } from '../src/components/Calculator/cards/OccupationalPayCard';
import { PresetInstanceCard } from '../src/components/Calculator/PresetInstanceCard';
import { PresetGrossSummary } from '../src/components/Calculator/PresetGrossSummary';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';

const render = (initial: CalculatorState, courtConfig: CourtConfig) => {
    let observed = initial;
    function Form() {
        const [state, setState] = useState(initial);
        observed = state;
        return <OccupationalPayCard state={state} styles={{}} courtConfig={courtConfig}
            competenciaReferencia="11/2026" update={(key, value) => setState(old => ({ ...old, [key]: value }))} />;
    }
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<Form />); });
    return { tree, state: () => observed };
};

test('card começa com IR mensal e usa as três opções da tributação sem alterar a base', () => {
    const { tree, state } = render({ ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO', occupationalPayEntries: undefined, occupationalPay: { modality: '', basicSalary: 5000 } },
        { orgSlug: 'cjf', powerName: 'PJU' } as CourtConfig);
    const input = (type: string) => tree.root.findAllByType('input').filter(node => node.props.type === type);
    const options = input('radio').slice(0, 3);
    assert.deepEqual(options.map(option => option.props.value), ['mensal', 'rra', 'excluir']);
    assert.equal(options[0].props.checked, true);
    act(() => tree.root.findByType('select').props.onChange({ target: { value: 'xray' } }));
    assert.equal(input('number').length, 0);
    assert(!tree.root.findAllByType('input').some(node => node.props['data-numeric-value'] !== undefined));
    act(() => options[1].props.onChange());
    assert.deepEqual(state().occupationalPay, { id: 'occupational-legacy', modality: 'xray', basicSalary: 5000, tax: 'rra', competenciasEA: [], noFunprespOption: undefined });
    const add = tree.root.findAllByType('button').find(node => node.findAllByType('span').some(span => span.children.includes('Adicionar competência')));
    assert.ok(add, 'RRA deve permitir adicionar competência de origem');
    act(() => add.props.onClick());
    const monthInput = input('month')[0];
    assert.ok(monthInput, 'adicionar competência deve criar campo mensal');
    assert.equal(monthInput.props.max, '2025-12');
    act(() => monthInput.props.onChange({ target: { value: '2025-10' } }));
    assert.deepEqual(state().occupationalPay?.competenciasEA, ['2025-10']);
    act(() => options[2].props.onChange());
    assert.equal(state().occupationalPay?.tax, 'excluir');
    assert.equal(state().occupationalPay?.basicSalary, 5000);
    assert.deepEqual(state().occupationalPay?.competenciasEA, ['2025-10']);
    assert.equal(input('text').length + tree.root.findAllByType('input').filter(node => node.props.type === undefined).length, 2);
    act(() => tree.unmount());
});

test('card CJ sem vínculo mostra referência C13 e dispensa vencimento digitado', () => {
    const noop = () => {};
    const state: CalculatorState = { ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO',
        commissionProfile: { kind: 'exclusive_cj' }, occupationalPayEntries: undefined,
        occupationalPay: { modality: 'medium' } };
    const courtConfig = { orgSlug: 'cjf', powerName: 'PJU', capabilities: { occupationalPay: { usesCjfCommissionReference: true } }, analystC13Salary: {
        versions: [{ valid_from: '2026-01-01', valid_to: null, amount: 10000, source: 'Teste' }],
    } } as CourtConfig;
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<PresetInstanceCard
        instance={{ key: 'occupational-legacy', presetId: 'insalubridade' }} presetLabel="Insalubridade"
        state={state} courtConfig={courtConfig} styles={{}} competenciaReferencia="11/2026"
        reorderMode={false} draggingPreset={null} handlePresetDragStart={noop} handlePresetDragOver={noop}
        handlePresetDrop={noop} handlePresetDragEnd={noop} removePreset={noop} update={noop}
        isNovoAQ={false} functionKeys={[]} updateOvertimeEntry={noop} updateSubstitutionEntry={noop} lines={[]} />); });
    assert(!tree.root.findAllByType('input').some(node => node.props.type === 'number'));
    assert.deepEqual(tree.root.findByType(PresetGrossSummary).props.lines, [
        { label: 'Vencimento básico do Analista Judiciário C13 · 11/2026', value: 10000 },
    ]);
    act(() => tree.unmount());
});

test('card de insalubridade com férias só mostra confirmação quando há 13º ativo', () => {
    const form: CalculatorState = { ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO', ferias1_3: 1,
        occupationalPayEntries: undefined, occupationalPay: { modality: 'medium' } };
    const config = { orgSlug: 'jmu', powerName: 'PJU' } as CourtConfig;
    const vacationOnly = render(form, config);
    const confirmationFields = (tree: ReturnType<typeof create>) => tree.root.findAllByType('fieldset')
        .filter(node => node.findByType('legend').children.some(child => typeof child === 'string' && child.startsWith('Referência')));
    assert.equal(confirmationFields(vacationOnly.tree).length, 0);
    act(() => vacationOnly.tree.unmount());

    const { tree, state } = render({ ...form, thirteenthPayroll: { version: 1, firstSelected: true,
            secondSelected: true, firstMode: 'automatico', secondMode: 'automatico', advances: [], secondEntries: [] } },
        config);
    const confirmation = () => confirmationFields(tree)[0].findByType('input');
    assert.equal(confirmationFields(tree)[0].findByType('legend').children.join(''), 'Referência do 13º salário');
    assert.equal(confirmation().props.checked, false);
    act(() => confirmation().props.onChange({ target: { checked: true } }));
    assert.ok(state().occupationalPay?.periodicReferenceExclusions?.thirteenth);
    act(() => tree.root.findByType('select').props.onChange({ target: { value: 'maximum' } }));
    assert.equal(confirmation().props.checked, false);
    act(() => tree.unmount());
});

test('card de insalubridade exibe Irradiação Ionizante apenas quando habilitada por org_capabilities', () => {
    const form: CalculatorState = { ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO',
        occupationalPayEntries: undefined, occupationalPay: { modality: '' } };
    const withoutIonizing = render(form, { orgSlug: 'cjf', powerName: 'PJU' } as CourtConfig);
    assert.equal(withoutIonizing.tree.root.findAllByType('option').some(opt => String(opt.props.value).startsWith('ionizing_')), false);
    act(() => withoutIonizing.tree.unmount());

    const withIonizing = render(form, {
        orgSlug: 'mpu',
        powerName: 'MPU',
        capabilities: { occupationalPay: { ionizingRadiationEnabled: true } },
        federalOccupationalPay: {
            versions: [{ valid_from: '2026-01-01', valid_to: null, source: 'Teste',
                rates: { minimum: 0.05, medium: 0.10, maximum: 0.20, xray: 0.10, ionizing_min: 0.075 } }],
        },
    } as CourtConfig);
    const values = withIonizing.tree.root.findAllByType('option').map(opt => opt.props.value);
    assert.ok(values.includes('ionizing_min'));
    assert.ok(values.includes('ionizing_med'));
    assert.ok(values.includes('ionizing_max'));
    assert.match(withIonizing.tree.root.findByProps({ value: 'ionizing_min' }).children.join(''), /7,5%/);
    act(() => withIonizing.tree.unmount());
});
