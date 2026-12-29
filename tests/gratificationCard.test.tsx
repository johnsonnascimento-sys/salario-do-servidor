import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { act, create, type ReactTestInstance } from 'react-test-renderer';
import { GratificationCard } from '../src/components/Calculator/cards/GratificationCard';
import { buildPresetHelpContent, getPresetHeaderInfo } from '../src/components/Calculator/presetInstanceHelp';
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

test('GratificationCard: oculta alerta na frente do card sem FC/CJ e destaca quando há FC/CJ ativa', () => {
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

    // GAE sem FC/CJ -> não exibe alerta na frente do card
    act(() => tree!.update(renderCard({ gratEspecificaTipo: 'gae', funcao: '0' })));
    assert.equal(tree!.root.findAllByProps({ role: 'note' }).length, 0);
    assert.equal(tree!.root.findAllByProps({ role: 'alert' }).length, 0);

    // GAE com FC/CJ -> role="alert" com destaque da função selecionada
    act(() => tree!.update(renderCard({ gratEspecificaTipo: 'gae', funcao: 'fc4' })));
    const gaeAlert = tree!.root.findByProps({ role: 'alert' });
    assert.match(text(gaeAlert), /FC4/);
    assert.match(text(gaeAlert), /art\. 16, § 2º/);

    // GAS sem FC/CJ -> não exibe alerta na frente do card
    act(() => tree!.update(renderCard({ gratEspecificaTipo: 'gas', funcao: '0' })));
    assert.equal(tree!.root.findAllByProps({ role: 'note' }).length, 0);
    assert.equal(tree!.root.findAllByProps({ role: 'alert' }).length, 0);

    // GAS com CJ ativa -> role="alert"
    act(() => tree!.update(renderCard({ gratEspecificaTipo: 'gas', funcao: 'cj1' })));
    const gasAlert = tree!.root.findByProps({ role: 'alert' });
    assert.match(text(gasAlert), /CJ1/);
    assert.match(text(gasAlert), /exceção legal/);

    act(() => tree!.unmount());
});

test('GratificationCard: texto da vedação legal de GAE e GAS fica no ícone de ajuda', () => {
    const headerInfo = getPresetHeaderInfo('gratificacao', mockConfig, 'Gratificação Específica');
    const help = buildPresetHelpContent('gratificacao', headerInfo, mockConfig, INITIAL_STATE);
    assert.ok(help);
    let tree: ReturnType<typeof create>;
    act(() => { tree = create(<>{help.content}</>); });
    const contentText = text(tree!.root);
    assert.match(contentText, /Lei nº 11\.416\/2006, art\. 16, § 2º/);
    assert.match(contentText, /Lei nº 11\.416\/2006, art\. 17, § 2º — Lei nº 15\.285\/2025/);
    assert.match(contentText, /unidades de segurança do Poder Judiciário/);
    act(() => tree!.unmount());
});

test('GratificationCard MPU/CNMP: oferece as duas modalidades de GAS no mesmo card', () => {
    const config: CourtConfig = {
        ...mockConfig,
        powerName: 'MPU',
        capabilities: { specificGratification: { options: ['gas', 'pericia', 'projeto'], normativeProfile: 'mpu' } },
        specificGratificationRates: { gas_pesquisa: 0.25 },
    };
    let tree: ReturnType<typeof create>;
    act(() => { tree = create(<GratificationCard state={INITIAL_STATE} update={() => {}} styles={styles} courtConfig={config} />); });
    const content = text(tree!.root);
    assert.match(content, /Gratificação de Atividade de Segurança \(GAS\) \(35%\)/);
    assert.match(content, /GAS — Pesquisa e análise \(25%\)/);
    const header = getPresetHeaderInfo('gratificacao', config, 'Gratificação Específica');
    const help = buildPresetHelpContent('gratificacao', header, config, INITIAL_STATE);
    assert.ok(help);
    act(() => tree!.update(<>{help.content}</>));
    assert.match(text(tree!.root), /designação formal/);
    assert.doesNotMatch(text(tree!.root), /porte de arma|trabalho desarmado/i);
    act(() => tree!.unmount());
});

test('GratificationCard MPU: oculta Perícia para Técnico e exibe para Analista', () => {
    const config: CourtConfig = {
        ...mockConfig,
        powerName: 'MPU',
        capabilities: { specificGratification: { options: ['gas', 'pericia', 'projeto'], normativeProfile: 'mpu' } },
    };
    let tree: ReturnType<typeof create>;
    act(() => { tree = create(<GratificationCard state={{ ...INITIAL_STATE, cargo: 'tecnico' }} update={() => {}} styles={styles} courtConfig={config} />); });
    assert.doesNotMatch(text(tree!.root), /Gratificação de Perícia/);
    act(() => { tree!.update(<GratificationCard state={{ ...INITIAL_STATE, cargo: 'analista' }} update={() => {}} styles={styles} courtConfig={config} />); });
    assert.match(text(tree!.root), /Gratificação de Perícia/);
    act(() => tree!.unmount());
});

test('GratificationCard MPU: Perícia e Projeto bloqueiam a opção de previdência; a GAS mantém', () => {
    const config: CourtConfig = {
        ...mockConfig,
        powerName: 'MPU',
        capabilities: { specificGratification: { options: ['gas', 'pericia', 'projeto'], normativeProfile: 'mpu' } },
        creditIncidenceRules: { gratificationsOutsideBases: ['pericia', 'projeto'] },
    };
    const locked = (patch: Partial<CalculatorState>) => {
        let tree: ReturnType<typeof create>;
        act(() => { tree = create(<GratificationCard state={{ ...INITIAL_STATE, ...patch }} update={() => {}} styles={styles} courtConfig={config} />); });
        const open = tree!.root.findAllByType('button').find(button => text(button).includes('Personalizar cálculo'))!;
        act(() => open.props.onClick());
        const option = tree!.root.findAllByType('label').find(label => text(label).includes('contribuição previdenciária (PSS)'))!;
        const { disabled } = option.findByType('input').props;
        act(() => tree!.unmount());
        return disabled;
    };
    assert.equal(locked({ gratEspecificaTipo: 'projeto', incidirPSSGrat: false }), true);
    assert.equal(locked({ gratEspecificaTipo: 'projeto', incidirPSSGrat: true }), false, 'simulação antiga pode desmarcar');
    assert.equal(locked({ gratEspecificaTipo: 'gas', incidirPSSGrat: false }), false);
});
