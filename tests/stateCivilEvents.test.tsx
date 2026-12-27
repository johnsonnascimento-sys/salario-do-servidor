import assert from 'node:assert/strict';
import test from 'node:test';
import { act } from 'react-test-renderer';
import { STATE_CIVIL_STEP } from '../src/components/Calculator/stateCivilSections';
import { stateCivilInputsOf } from '../src/services/agency/adapters/stateCivilStateToParams';
import { ESCREVENTE, latest, money, mount, patch, textOf } from './helpers/stateCivilScreen';

test('13º pela tela: perguntas, acerto, antecipação recebida, Personalizar e retirada', async () => {
    await mount(async ({ content, goTo, change, button, sidebar, check }) => {
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, hazardPay: { degree: 'medio' } } }));
        const before = latest.effectiveState.liquido;
        await goTo(STATE_CIVIL_STEP.credits);
        const card = () => textOf(content().findByProps({ id: 'decimo-terceiro' }));
        const press = async (name: string) => { await act(async () => button(name)!.props.onClick()); };
        const answer = async (label: string) => {
            const wrapper = content().findAllByType('label').find(item => textOf(item) === label)!;
            await act(async () => wrapper.findByType('input').props.onChange());
        };
        await change('13º nesta folha', 'acerto');
        // Pergunta em aberto não vira zero nem ano inteiro.
        assert.match(card(), /diga se você trabalhou o ano inteiro de 2026/);
        assert.match(sidebar(), /Falta 1 resposta/);
        await answer('Sim, o ano inteiro');
        assert.match(card(), /Se não recebeu, informe 0/);
        await change('Antecipação já recebida em 2026', '3391.27');
        assert.match(card(), /em quantos meses de 2026 você recebeu Adicional de insalubridade/);
        await change('Adicional de insalubridade: meses recebidos em 2026', '6');
        assert.equal(latest.calculationStatus, 'ready');
        assert.match(card(), money('7.175,35'));
        assert.match(card(), /SPPREV \(13º\)/);
        assert.match(card(), /Antecipação do 13º já recebida/);

        await press('Personalizar cálculo');
        assert.match(card(), /Composição da remuneração de referência/);
        await check('Adicional de insalubridade: média do ano', false);
        await press('Aplicar ajustes');
        assert.match(card(), money('6.782,54'));
        assert.equal(stateCivilInputsOf(latest.effectiveState).thirteenth!.included!.insalubridade, false);

        await answer('Não, só parte do ano');
        assert.match(card(), /informe o ingresso, o último dia de serviço ou o afastamento/);
        await change('Ingresso, se foi em 2026', '2026-07-17');
        assert.match(card(), /6 avos de 12/);
        await press('Informar afastamento sem vencimentos');
        assert.match(card(), /informe o início e o fim do afastamento/);
        await press('Remover afastamento 1');

        await goTo(STATE_CIVIL_STEP.result);
        assert.match(textOf(content()), /IRRF \(13º\)/);
        assert.doesNotMatch(textOf(content()), /undefined|NaN/);
        await goTo(STATE_CIVIL_STEP.credits);
        await change('13º nesta folha', 'antecipacao');
        assert.match(card(), money('3.391,27'));
        assert.match(card(), /Os descontos saem no acerto/);
        await change('13º nesta folha', '');
        assert.equal(latest.effectiveState.liquido, before);
        assert.equal(stateCivilInputsOf(latest.effectiveState).thirteenth, undefined);
    });
});

test('terço e abono pela tela: opção, períodos, Personalizar, cargo com restrição e troca de situação', async () => {
    await mount(async ({ content, goTo, change, button, check, sidebar }) => {
        await act(async () => patch({ stateCivil: ESCREVENTE }));
        await goTo(STATE_CIVIL_STEP.pension);
        const card = (id: string) => textOf(content().findByProps({ id }));
        await check('Recebo abono de permanência', true);
        assert.match(card('abono-permanencia'), /100% de/);
        assert.match(card('abono-permanencia'), money('849,85'));
        await goTo(STATE_CIVIL_STEP.credits);
        await change('Terço nesta folha', 'integral');
        assert.match(card('ferias'), /a quantos dias de férias você tem direito/);
        assert.match(sidebar(), /Falta 1 resposta/);
        await change('Dias de férias no exercício', '30');
        assert.match(card('ferias'), money('2.260,85'));
        await change('Terço nesta folha', 'proporcional');
        await change('Período desta folha', '2');
        await change('Dias deste período', '18');
        await change('Dias já gozados nos anteriores', '12');
        assert.match(card('ferias'), money('1.356,51'));
        assert.match(card('ferias'), /2º período/);
        await act(async () => button('Personalizar cálculo')!.props.onClick());
        await check('Abono de permanência', true);
        await act(async () => button('Aplicar ajustes')!.props.onClick());
        assert.equal(stateCivilInputsOf(latest.effectiveState).vacation!.included!.abono_permanencia, true);
        assert.match(card('ferias'), money('1.526,48'));
        await goTo(STATE_CIVIL_STEP.result);
        assert.match(textOf(content()), /IAMSPE \(férias\)/);
        assert.doesNotMatch(textOf(content()), /undefined|NaN/);

        await goTo(STATE_CIVIL_STEP.basic);
        await act(async () => patch({ stateCivil: { ...stateCivilInputsOf(latest.effectiveState), positionId: 'agente_operacional_judiciario' } }));
        await goTo(STATE_CIVIL_STEP.pension);
        assert.match(card('abono-permanencia'), /vedado para este cargo/);
        await check('Meu direito vem de regra de aposentadoria anterior', true);
        assert.equal(latest.calculationStatus, 'ready');
    });
});
