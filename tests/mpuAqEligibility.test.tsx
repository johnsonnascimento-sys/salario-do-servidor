import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useCallback, useState } from 'react';
import { act, create } from 'react-test-renderer';
import { SimplePresetFields } from '../src/components/Calculator/SimplePresetFields';
import { usePayrollFormNormalization } from '../src/components/Calculator/hooks/usePayrollFormNormalization';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';

const config = { powerName: 'MPU', aqRules: { percentOptions: {
    titles: [{ value: 0, label: 'Nenhum' }, { value: 0.05, label: 'Graduação (5%)', careers: ['tecnico'] }, { value: 0.075, label: 'Especialização (7,5%)' },
      { value: 0.1, label: 'Mestrado (10%)' }, { value: 0.125, label: 'Doutorado (12,5%)' }],
    training: [{ value: 0, label: 'Nenhum' }, { value: 0.025, label: '120h (2,5%)' }, { value: 0.05, label: '240h (5%)' }],
  } } } as unknown as CourtConfig;
const salaryTable = { tecnico: { A1: 4073.63 }, analista: { A1: 6683.70 } };
const options = Object.keys(salaryTable);
const padroes = ['A1'];
const empty: string[] = [];

function Harness({ cargo }: { cargo: string }) {
    const [state, setState] = useState<CalculatorState>({
        ...INITIAL_STATE, cargo, padrao: 'A1', funcao: '0', aqTituloPerc: 0.05, aqTreinoPerc: 0.025,
    });
    const update = useCallback((field: keyof CalculatorState, value: unknown) => {
        setState(previous => ({ ...previous, [field]: value }));
    }, []);
    const { handleCargoChange } = usePayrollFormNormalization({
        state, update, cargoOptions: options, padroes, salaryTable, functionKeys: empty,
        noFunctionCode: '0', pssOptions: empty, irOptions: empty, aqTitleOptions: config.aqRules!.percentOptions!.titles,
    });
    return <>
        <SimplePresetFields presetId="aq" state={state} update={update} styles={{}} isNovoAQ={false} courtConfig={config} />
        <button onClick={() => handleCargoChange('analista')}>Analista</button>
        <button onClick={() => handleCargoChange('tecnico')}>Técnico</button>
    </>;
}

test('AQ de graduação some para Analista e não volta ao retornar a Técnico', () => {
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<Harness cargo="tecnico" />); });
    const title = () => tree.root.findAllByType('select')[0];
    const hasGraduacao = () => title().findAllByType('option').some(option => option.props.value === 0.05);
    assert.equal(hasGraduacao(), true);
    assert.equal(title().props.value, 0.05);
    act(() => tree.root.findAllByType('button')[0].props.onClick());
    assert.equal(hasGraduacao(), false);
    assert.equal(title().props.value, 0);
    assert.equal(tree.root.findAllByType('select')[1].props.value, 0.025);
    act(() => tree.root.findAllByType('button')[1].props.onClick());
    assert.equal(hasGraduacao(), true);
    assert.equal(title().props.value, 0);
    act(() => tree.unmount());
});

test('normaliza uma simulação antiga com AQ de graduação no Analista', () => {
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<Harness cargo="analista" />); });
    const select = () => tree.root.findAllByType('select')[0];
    assert.equal(select().props.value, 0);
    act(() => tree.root.findAllByType('button')[1].props.onClick());
    assert.equal(select().props.value, 0);
    act(() => tree.unmount());
});
