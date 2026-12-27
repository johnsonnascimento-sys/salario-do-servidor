/** Perguntas que a revisão independente acrescentou à tela (subfase 11d). */
import assert from 'node:assert/strict';
import test from 'node:test';
import { act } from 'react-test-renderer';
import { STATE_CIVIL_STEP } from '../src/components/Calculator/stateCivilSections';
import { stateCivilInputsOf } from '../src/services/agency/adapters/stateCivilStateToParams';
import { ESCREVENTE, latest, money, mount, patch, textOf } from './helpers/stateCivilScreen';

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

test('representação: o valor do contracheque entra no lugar do percentual, e a incorporada tem cartão próprio', async () => {
    await mount(async ({ content, goTo, change }) => {
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, serviceTime: { mode: 'periods', periods: 4 }, gratifications: ['representacao'] } }));
        await goTo(STATE_CIVIL_STEP.specialCompensation);
        const before = latest.effectiveState.liquido;
        await change('Valor da representação no contracheque', '680.65');
        assert.match(textOf(content().findByProps({ id: 'gratificacoes' })), money('680,65'));
        assert.ok(latest.effectiveState.liquido < before);
        const checkbox = content().findByProps({ id: 'gratificacoes' }).findAllByProps({ type: 'checkbox' }).find(item => item.props.checked)!;
        await act(async () => checkbox.props.onChange({ target: { checked: false } }));
        assert.equal(stateCivilInputsOf(latest.effectiveState).representationAmount, undefined);

        await goTo(STATE_CIVIL_STEP.personalAdvantages);
        const plain = latest.effectiveState.liquido;
        await change('Representação incorporada por mês', '972.37');
        assert.ok(latest.effectiveState.liquido > plain);
        await goTo(STATE_CIVIL_STEP.qualification);
        await change('Título que gera o AQ', 'graduacao');
        assert.match(textOf(content()), /O AQ também incide sobre: Representação incorporada\?/);
    });
});

test('13º: a antecipação pergunta a data de ingresso, e o acerto traz o abono sobre o 13º em Personalizar', async () => {
    await mount(async ({ content, goTo, change }) => {
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, permanence: {}, thirteenth: { part: 'antecipacao' } } }));
        await goTo(STATE_CIVIL_STEP.credits);
        const card = () => content().findByProps({ id: 'decimo-terceiro' });
        const year = latest.effectiveState.anoRef;
        const before = latest.effectiveState.liquido;
        await change(`Ingresso, se foi em ${year}`, `${year}-01-10`);
        assert.equal(latest.effectiveState.liquido, before);
        assert.match(textOf(card()), /sem proporção pelos meses/);

        await act(async () => patch({ stateCivil: { ...ESCREVENTE, permanence: {}, thirteenth: { part: 'acerto', fullYear: true, advanceReceived: 0 } } }));
        assert.match(textOf(card()), /não paga abono sobre a SPPREV do 13º/);
        const settled = latest.effectiveState.liquido;
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, permanence: {}, thirteenth: { part: 'acerto', fullYear: true, advanceReceived: 0, included: { abono_sobre_13: true } } } }));
        assert.ok(latest.effectiveState.liquido > settled);
        assert.doesNotMatch(textOf(card()), /não paga abono sobre a SPPREV do 13º/);
    });
});

test('previdência limitada ao teto: a opção pelas parcelas não incorporáveis explica que vale também para a SP-PREVCOM', async () => {
    await mount(async ({ content, goTo }) => {
        const commission = { positionId: 'chefe_de_secao_judiciario', workplace: 'geral' as const, step: '1' };
        const text = () => textOf(content().findByProps({ id: 'previdencia' }));
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, situation: 'efetivo_em_comissao', commission, limitedToRgpsCeiling: true, complementaryPercent: 7.5 } }));
        await goTo(STATE_CIVIL_STEP.pension);
        assert.match(text(), /à SP-PREVCOM, no que passar dele/);
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, situation: 'efetivo_em_comissao', commission, limitedToRgpsCeiling: false } }));
        assert.doesNotMatch(text(), /no que passar dele/);
    });
});
