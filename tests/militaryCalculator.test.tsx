import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { act, create } from 'react-test-renderer';
import { CalculatorNavigation } from '../src/components/Calculator/CalculatorNavigation';
import { MilitaryCalculator } from '../src/components/Calculator/MilitaryCalculator';
import { MILITARY_SECTIONS, MILITARY_STEP } from '../src/components/Calculator/militarySections';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const courtConfig = mapEffectiveConfigToCourtConfig(militaryEffectiveConfig(path => readFileSync(path, 'utf8')) as any);

test('a folha militar segue as etapas da folha federal e mantém os dados entre elas', async () => {
    (globalThis as any).window = { requestAnimationFrame: () => 0, scrollTo: () => {} };
    let tree: ReturnType<typeof create>;
    await act(async () => { tree = create(<MilitaryCalculator courtConfig={courtConfig} />); });
    const navigation = () => tree.root.findByType(CalculatorNavigation);
    const goTo = async (step: number) => { await act(async () => navigation().props.onChange(step)); };
    const selects = () => tree.root.findAllByType('select');

    assert.deepEqual(navigation().props.sections.map((section: { label: string }) => section.label), [
        'Competência', 'Dados básicos', 'Vantagens pessoais', 'Benefícios', 'Gratificações e adicionais',
        'Previdência e assistência médica', 'Imposto de Renda', 'Créditos Eventuais', 'Descontos', 'Observações/Notas', 'Resultado',
    ]);
    assert.equal(MILITARY_SECTIONS.length, MILITARY_STEP.result + 1);

    await act(async () => tree.root.findByProps({ type: 'month' }).props.onChange({ target: { value: '2026-12' } }));
    await goTo(MILITARY_STEP.basic);
    await act(async () => selects()[0].props.onChange({ target: { value: 'praca|Soldado' } }));
    await goTo(MILITARY_STEP.personalAdvantages);
    await act(async () => selects()[0].props.onChange({ target: { value: '1' } }));
    await goTo(MILITARY_STEP.notes);
    await act(async () => tree.root.findByType('textarea').props.onChange({ target: { value: 'conferir holerite' } }));
    await goTo(MILITARY_STEP.personalAdvantages);
    assert.equal(selects()[0].props.value, 1);

    await goTo(MILITARY_STEP.result);
    const text = JSON.stringify(tree.toJSON());
    assert.match(text, /6\.006,50/);
    assert.match(text, /conferir holerite/);
    act(() => tree.unmount());
    delete (globalThis as any).window;
});
