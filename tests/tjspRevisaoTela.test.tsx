/** Perguntas que a revisão independente acrescentou à tela (subfase 11d). */
import assert from 'node:assert/strict';
import test from 'node:test';
import { act } from 'react-test-renderer';
import { STATE_CIVIL_STEP } from '../src/components/Calculator/stateCivilSections';
import { stateCivilInputsOf } from '../src/services/agency/adapters/stateCivilStateToParams';
import { ESCREVENTE, latest, mount, patch, textOf } from './helpers/stateCivilScreen';

test('Oficial de Justiça: a graduação só aparece para quem entrou antes da exigência, e trocar a resposta a retira', async () => {
    await mount(async ({ content, goTo, field, change }) => {
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, positionId: 'oficial_de_justica', step: 'G' } }));
        await goTo(STATE_CIVIL_STEP.qualification);
        const titles = () => field('Título que gera o AQ').findAllByType('option').map(item => item.props.value);
        const answer = async (text: string) => {
            const radio = content().findAllByProps({ name: 'ingresso-escolaridade' }).find(item => item.type === 'input' && textOf(item.parent!).startsWith(text))!;
            await act(async () => radio.props.onChange());
        };
        assert.match(textOf(content()), /desde 18\/09\/2018/);
        assert.ok(!titles().includes('graduacao'));
        await answer('Sim');
        assert.ok(titles().includes('graduacao'));
        const before = latest.effectiveState.liquido;
        await change('Título que gera o AQ', 'graduacao');
        assert.equal(latest.calculationStatus, 'ready');
        assert.ok(latest.effectiveState.liquido > before);
        assert.match(textOf(content()), /A lei não diz se ela gera AQ nesse caso/);
        await answer('Não');
        assert.equal(stateCivilInputsOf(latest.effectiveState).qualification, undefined);
        assert.equal(latest.effectiveState.liquido, before);
    });
});
