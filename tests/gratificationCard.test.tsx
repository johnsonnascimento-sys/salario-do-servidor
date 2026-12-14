import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { act, create, type ReactTestInstance } from 'react-test-renderer';
import { GratificationCard } from '../src/components/Calculator/cards/GratificationCard';
import { styles } from '../src/components/Calculator/styles';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';

const text = (node: ReactTestInstance): string =>
    node.children.map(child => (typeof child === 'string' ? child : text(child))).join('');

const mockConfig: CourtConfig = {
    bases: {
        salario: { analista: { A1: 6000 } },
        funcoes: { '0': 0, fc4: 2000, cj1: 5000 }
    },
    historico_pss: {},
    historico_ir: {},
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
    payrollRules: {
        gajRate: 0.5,
        specificGratificationRate: 0.35,
        vrRateOnCj1: 0,
        monthDayDivisor: 30,
        overtimeMonthHours: 200,
        transportWorkdays: 22,
        transportDiscountRate: 0.06,
        irrfTopRate: 0.275
    }
};

test('GratificationCard: exibe alertas legais de GAE e GAS e destaca quando há FC/CJ ativa', () => {
    const noop = () => {};
    let tree: ReturnType<typeof create>;
    const renderCard = (patch: Partial<CalculatorState>) => (
        <GratificationCard
            state={{ ...INITIAL_STATE, ...patch }}
            update={noop}
            styles={styles}
            courtConfig={mockConfig}
        />
    );

    act(() => { tree = create(renderCard({ gratEspecificaTipo: '0', funcao: '0' })); });
    assert.equal(tree!.root.findAllByProps({ role: 'note' }).length, 0);
    assert.equal(tree!.root.findAllByProps({ role: 'alert' }).length, 0);

    // GAE sem FC/CJ -> role="note" informativo
    act(() => tree!.update(renderCard({ gratEspecificaTipo: 'gae', funcao: '0' })));
    const gaeNote = tree!.root.findByProps({ role: 'note' });
    assert.match(text(gaeNote), /art\. 16, § 2º/);

    // GAE com FC/CJ -> role="alert" com destaque da função selecionada
    act(() => tree!.update(renderCard({ gratEspecificaTipo: 'gae', funcao: 'fc4' })));
    const gaeAlert = tree!.root.findByProps({ role: 'alert' });
    assert.match(text(gaeAlert), /FC4/);
    assert.match(text(gaeAlert), /art\. 16, § 2º/);

    // GAS sem FC/CJ -> role="note" citando Lei 15.285/2025
    act(() => tree!.update(renderCard({ gratEspecificaTipo: 'gas', funcao: '0' })));
    const gasNote = tree!.root.findByProps({ role: 'note' });
    assert.match(text(gasNote), /Lei nº 15\.285\/2025/);
    assert.match(text(gasNote), /unidades de segurança/);

    // GAS com CJ ativa -> role="alert"
    act(() => tree!.update(renderCard({ gratEspecificaTipo: 'gas', funcao: 'cj1' })));
    const gasAlert = tree!.root.findByProps({ role: 'alert' });
    assert.match(text(gasAlert), /CJ1/);
    assert.match(text(gasAlert), /exceção legal/);

    act(() => tree!.unmount());
});
