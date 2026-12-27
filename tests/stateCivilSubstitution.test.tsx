import assert from 'node:assert/strict';
import test from 'node:test';
import { act } from 'react-test-renderer';
import { STATE_CIVIL_STEP } from '../src/components/Calculator/stateCivilSections';
import { changeStateCivilSubstitution, stateCivilInputsOf } from '../src/services/agency/adapters/stateCivilStateToParams';
import type { StateCivilSubstitutionInput } from '../src/types/stateCivilPayroll';
import { courtConfig, ESCREVENTE, latest, money, mount, patch, textOf } from './helpers/stateCivilScreen';

test('substituição pela tela: cargo, dias, períodos, segundo cargo e remoção', async () => {
    await mount(async ({ content, goTo, change, button, sidebar, tree }) => {
        await act(async () => patch({ stateCivil: { ...ESCREVENTE } }));
        const before = latest.effectiveState.liquido;
        await goTo(STATE_CIVIL_STEP.credits);
        const card = () => textOf(content().findByProps({ id: 'substituicao' }));
        const press = async (name: string) => { await act(async () => button(name)!.props.onClick()); };
        const dates = async (label: string, value: string) => {
            await act(async () => tree.root.findByProps({ 'aria-label': label }).props.onChange({ target: { value } }));
        };
        await press('Informar substituição');
        // Resposta em aberto não é erro nem vira zero.
        assert.match(card(), /Substituição: escolha o cargo substituído/);
        assert.match(sidebar(), /Falta 1 resposta/);
        await change('Cargo substituído', 'assistente_juridico');
        assert.match(card(), /informe de 1 a 31 dias/);
        await change('Dias em 12/2026', '10');
        assert.equal(latest.calculationStatus, 'ready');
        assert.match(card(), money('3.337,01'));
        assert.match(card(), /÷ 30 × 10 dias \(12\/2026\)/);
        assert.match(card(), /O Regulamento não diz como contar os dias/);
        assert.ok(latest.effectiveState.liquido > before);

        // Sem resposta marcada, a tela avisa. Na designação, a parcela muda de nome e o aviso some.
        assert.match(card(), /Diga se é designação ou substituição eventual/);
        const kind = (value: string) => content().findAllByProps({ type: 'radio' })
            .find(item => /-tipo$/.test(item.props.name) && textOf(item.parent!).includes(value))!;
        assert.equal(kind('Designação em substituição').props.checked, false);
        await act(async () => kind('Designação em substituição').props.onChange());
        assert.equal(stateCivilInputsOf(latest.effectiveState).substitutions?.[0].designated, true);
        assert.doesNotMatch(card(), /Diga se é designação/);
        assert.match(card(), money('3.337,01'));
        await act(async () => kind('Substituição eventual').props.onChange());
        assert.match(card(), /O tutorial da folha só trata da designação/);

        const mode = content().findAllByProps({ type: 'radio' }).find(item => item.props.value === 'datas')!;
        await act(async () => mode.props.onChange());
        assert.match(card(), /informe as datas de início e fim/);
        await dates('Data de início, período 1', '2026-11-30');
        await dates('Data de fim, período 1', '2026-12-01');
        assert.match(card(), money('667,40'));
        assert.match(card(), /Os dias de meses anteriores usam a tabela de cada mês/);
        await press('Adicionar período');
        await dates('Data de início, período 2', '2026-12-05');
        await dates('Data de fim, período 2', '2026-12-05');
        assert.match(card(), money('1.001,10'));

        await press('Adicionar outra substituição');
        assert.equal(stateCivilInputsOf(latest.effectiveState).substitutions?.length, 2);
        assert.match(card(), /Substituição 2: escolha o cargo substituído/);
        await press('Remover substituição 2');
        assert.equal(latest.calculationStatus, 'ready');

        await goTo(STATE_CIVIL_STEP.pension);
        assert.match(textOf(content()), /Optei por contribuir também sobre: Substituição/);
        await goTo(STATE_CIVIL_STEP.qualification);
        await change('Título que gera o AQ', 'graduacao');
        assert.match(textOf(content()), /O AQ também incide sobre: Substituição\?/);
        await change('Título que gera o AQ', '');
        await goTo(STATE_CIVIL_STEP.result);
        assert.doesNotMatch(textOf(content()), /undefined|NaN/);
        await goTo(STATE_CIVIL_STEP.credits);
        await press('Remover substituição 1');
        assert.equal(latest.effectiveState.liquido, before);
    });
});

test('trocar o cargo substituído mantém a lotação e o nível que existem na tabela dele', () => {
    const start: StateCivilSubstitutionInput = { id: 1, positionId: 'diretor', workplace: 'gabinete', step: '2', period: { modo: 'dias' }, quantity: 3 };
    const [changed] = changeStateCivilSubstitution(courtConfig, '2026-12', [start], 1, { positionId: 'assistente_judiciario' });
    assert.deepEqual([changed.workplace, changed.step, changed.quantity], ['geral', '2', 3]);
});
