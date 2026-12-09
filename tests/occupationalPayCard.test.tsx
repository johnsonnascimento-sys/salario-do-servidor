import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create } from 'react-test-renderer';
import { OccupationalPayCard } from '../src/components/Calculator/cards/OccupationalPayCard';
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
    const { tree, state } = render({ ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO', occupationalPay: { modality: '' } },
        { orgSlug: 'cjf', powerName: 'PJU' } as CourtConfig);
    const input = (type: string) => tree.root.findAllByType('input').filter(node => node.props.type === type);
    const options = input('radio');
    assert.deepEqual(options.map(option => option.props.value), ['mensal', 'rra', 'excluir']);
    assert.equal(options[0].props.checked, true);
    act(() => tree.root.findByType('select').props.onChange({ target: { value: 'xray' } }));
    act(() => input('number')[0].props.onChange({ target: { value: '5000', valueAsNumber: 5000 } }));
    act(() => options[1].props.onChange());
    assert.deepEqual(state().occupationalPay, { modality: 'xray', basicSalary: 5000, tax: 'rra', noFunprespOption: undefined });
    act(() => input('checkbox')[0].props.onChange({ target: { checked: true } }));
    const add = tree.root.findAllByType('button').find(node => node.findAllByType('span').some(span => span.children.includes('Adicionar competência')))!;
    act(() => add.props.onClick());
    assert.equal(input('month')[0].props.max, '2026-11');
    act(() => input('month')[0].props.onChange({ target: { value: '2025-10' } }));
    assert.deepEqual(state().occupationalPay?.competenciasEA, ['2025-10']);
    act(() => options[2].props.onChange());
    assert.equal(state().occupationalPay?.basicSalary, 5000);
    assert.deepEqual(state().occupationalPay?.competenciasEA, ['2025-10']);
    assert.equal(input('text').length + tree.root.findAllByType('input').filter(node => node.props.type === undefined).length, 1);
    act(() => tree.unmount());
});

test('card CJ sem vínculo mostra referência C13 e dispensa vencimento digitado', () => {
    const { tree } = render({ ...INITIAL_STATE, commissionProfile: { kind: 'exclusive_cj' }, occupationalPay: { modality: 'medium' } },
        { orgSlug: 'cjf', powerName: 'PJU' } as CourtConfig);
    assert(!tree.root.findAllByType('input').some(node => node.props.type === 'number'));
    assert(JSON.stringify(tree.toJSON()).includes('Analista Judiciário C13'));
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
