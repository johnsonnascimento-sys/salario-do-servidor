import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create, type ReactTestInstance } from 'react-test-renderer';
import { readInputValue } from '../src/components/Calculator/fieldCalculatorInput';
import { DecimalField, HoursField, MoneyField } from '../src/components/Calculator/NumericTextField';
import { formatHoursReading, formatNumericText, readNumericText, type NumericKind } from '../src/utils/localizedNumber';

const valueOf = (kind: NumericKind, text: string) => {
    const reading = readNumericText(kind, text);
    return reading.status === 'ok' ? reading.value : reading.status;
};
const check = (kind: NumericKind, cases: Record<string, number | string>) => {
    for (const [text, expected] of Object.entries(cases)) assert.equal(valueOf(kind, text), expected, `${kind}: "${text}"`);
};

test('Reais: tabela do plano e formas equivalentes', () => {
    check('money', {
        '1.234,56': 1234.56, '1234,56': 1234.56, '1234.56': 1234.56, '1.234': 1234,
        'R$ 1.234,56': 1234.56, 'R$\u00a01.234,56': 1234.56, ' 1 234,56 ': 1234.56, '12.345.678,9': 12345678.9,
        '1.5': 1.5, '0,5': 0.5, ',5': 0.5, '10': 10, '1,': 1, '0': 0,
        // Apagar um dígito no meio de um valor formatado não pode invalidar o campo.
        '1.34,56': 134.56,
    });
});

test('Reais: o que não é claro pede correção, sem adivinhar', () => {
    check('money', {
        '': 'empty', '   ': 'empty', '-5': 'invalid', 'R$ -5': 'invalid', '−5': 'invalid', abc: 'invalid', '12a': 'invalid', '1e3': 'invalid',
        '1,234.56': 'invalid', '1,234': 'invalid', '1.2345': 'invalid', '0.500': 'invalid', '1,2,3': 'invalid',
        ',': 'incomplete', '.': 'incomplete', 'R$': 'incomplete', '1.234.5': 'incomplete',
    });
});

test('Horas: tabela do plano e formas equivalentes', () => {
    check('hours', {
        '1:30': 1.5, '1,5': 1.5, '1.5': 1.5, '02:45': 2.75, 130: 130, '1h30': 1.5, '1h30min': 1.5, '1 h 30 min': 1.5, '2h': 2,
        '1:20': 80 / 60, '0:45': 0.75, '7,33': 7.33, '100:00': 100,
        '1:75': 'invalid', '1:60': 'invalid', '1:300': 'invalid', '-1:30': 'invalid', '1,234': 'invalid', '1:30:00': 'invalid', x: 'invalid',
        '1:': 'incomplete', '1:3': 'incomplete', ',': 'incomplete', '': 'empty',
    });
    assert.match((readNumericText('hours', '1:75') as { message: string }).message, /00 a 59/);
});

test('Percentuais e quantidades: vírgula e ponto são sempre decimais', () => {
    check('decimal', { '12,5': 12.5, '12.5': 12.5, '12,5%': 12.5, '5.4321': 5.4321, '1.234': 1.234, '-1': 'invalid', '1,2,3': 'invalid', '%': 'incomplete' });
});

test('O texto exibido volta ao mesmo valor', () => {
    for (const value of [0, 1.5, 1234.56, 9004.21, 1e6]) assert.equal(valueOf('money', formatNumericText('money', value)), value);
    for (const value of [1.5, 80 / 60, 7.33, 130, 0.75, 1000]) assert.equal(valueOf('hours', formatNumericText('hours', value)), value);
    for (const value of [0.5, 8.5, 5.4321, 33.333333]) assert.equal(valueOf('decimal', formatNumericText('decimal', value)), value);
    assert.deepEqual([1, 2, 1.5, 80 / 60, 0.5, 7.33, 130].map(formatHoursReading),
        ['1 hora', '2 horas', '1h30', '1h20', '0h30', 'cerca de 7h20', '130 horas']);
});

const textOf = (node: ReactTestInstance): string => node.children.map(child => typeof child === 'string' ? child : textOf(child)).join('');
const mount = (Field: typeof MoneyField, initial: number | undefined, adapt = (value: number | undefined) => value, props: object = {}) => {
    const received: (number | undefined)[] = [];
    let setExternally!: (value: number | undefined) => void;
    const Wrapper = () => {
        const [value, setValue] = useState(initial);
        setExternally = setValue;
        return <div><Field {...props} value={value} onValue={next => { received.push(next); setValue(adapt(next)); }} /></div>;
    };
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<Wrapper />); });
    const input = () => tree.root.findByType('input');
    return {
        received, input, note: () => textOf(tree.root),
        set: (value: number | undefined) => act(() => setExternally(value)),
        focus: () => act(() => input().props.onFocus({})),
        blur: () => act(() => input().props.onBlur({})),
        /** Uma mudança por tecla, como no navegador. */
        type: (text: string) => {
            for (const key of text) act(() => input().props.onChange({ target: { value: input().props.value + key } }));
        },
        unmount: () => act(() => tree.unmount()),
    };
};

test('Campo de reais: abrir, focar e sair não altera o valor salvo', () => {
    for (const value of [undefined, 0, 1234.56, 10.12345]) {
        const field = mount(MoneyField, value);
        field.focus(); field.blur();
        assert.deepEqual(field.received, []);
        field.unmount();
    }
    for (const [legacy, shown] of [[null, ''], ['', ''], ['1234.5', '1.234,50'], [NaN, '']] as unknown as [number, string][]) {
        const field = mount(MoneyField, legacy);
        assert.equal(field.input().props.value, shown);
        field.unmount();
    }
    const saved = mount(MoneyField, 1234.5);
    assert.equal(saved.input().props.value, '1.234,50');
    saved.unmount();
});

test('Campo de reais: mantém o texto durante a digitação e formata ao sair', () => {
    const field = mount(MoneyField, 0);
    assert.equal(field.input().props.value, '0,00');
    field.focus();
    field.type('1.234,5');
    assert.equal(field.input().props.value, '1.234,5');
    assert.equal(field.received.at(-1), 1234.5);
    assert.match(field.note(), /Entendido: R\$\s1\.234,50/);
    field.blur();
    assert.equal(field.input().props.value, '1.234,50');
    field.set(20);
    assert.equal(field.input().props.value, '20,00');
    field.unmount();
});

test('Campo de horas: minuto inválido pede correção e fica fora do cálculo', () => {
    const field = mount(HoursField, undefined, value => value ?? 0);
    field.focus();
    field.type('1:7');
    assert.equal(field.note(), '');
    field.type('5');
    assert.equal(field.received.at(-1), undefined);
    assert.equal(field.input().props['aria-invalid'], true);
    assert.match(field.note(), /minutos vão de 00 a 59\. Corrija para entrar no cálculo/);
    field.blur();
    assert.equal(field.input().props.value, '1:75');
    field.unmount();
});

test('Campo de horas: texto incompleto só vira erro ao sair, e 130 horas pede conferência', () => {
    const field = mount(HoursField, undefined);
    field.focus();
    field.type('1:');
    assert.equal(field.input().props['aria-invalid'], undefined);
    field.blur();
    assert.equal(field.input().props['aria-invalid'], true);
    field.focus();
    act(() => field.input().props.onChange({ target: { value: '' } }));
    field.type('130');
    assert.equal(field.received.at(-1), 130);
    assert.match(field.note(), /130 horas.*digite 1:30/);
    field.unmount();
});

test('Limite aplicado pela tela aparece ao sair; texto inválido não some quando há valor padrão', () => {
    const field = mount(DecimalField, 10, value => value === undefined ? 10 : Math.min(10, value));
    field.focus();
    act(() => field.input().props.onChange({ target: { value: '' } }));
    field.type('15');
    assert.equal(field.input().props.value, '15');
    field.blur();
    assert.equal(field.input().props.value, '10');
    field.focus();
    act(() => field.input().props.onChange({ target: { value: '1x' } }));
    field.blur();
    assert.equal(field.input().props.value, '1x');
    assert.equal(field.input().props['aria-invalid'], true);
    field.unmount();
});

test('O bloqueio durante o recálculo não interrompe quem está digitando', () => {
    let readOnly = false;
    const Wrapper = () => {
        const [value, setValue] = useState<number>();
        return <HoursField value={value} readOnly={readOnly} onValue={next => { readOnly = true; setValue(next); }} />;
    };
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<Wrapper />); });
    const input = () => tree.root.findByType('input');
    act(() => input().props.onFocus({}));
    act(() => input().props.onChange({ target: { value: '1' } }));
    assert.equal(input().props.readOnly, false);
    act(() => input().props.onBlur({}));
    assert.equal(input().props.readOnly, true);
    act(() => tree.unmount());
});

test('Calculadora rápida usa o número lido pelo campo, não o texto', () => {
    const input = (value: string, numericValue?: string) => ({ value, type: 'text', dataset: { numericValue } }) as unknown as HTMLInputElement;
    assert.equal(readInputValue(input('1.234', '1234')), 1234);
    assert.equal(readInputValue(input('1:30', '1.5')), 1.5);
    assert.equal(readInputValue(input('', '')), null);
    assert.equal(readInputValue(input('1.234,56')), 1234.56);
});
