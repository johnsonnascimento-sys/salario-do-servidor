import assert from 'node:assert/strict';
import test from 'node:test';
import { act } from 'react-test-renderer';
import { searchCalculator } from '../src/components/Calculator/calculatorSearchIndex';
import { CALCULATOR_SECTIONS } from '../src/components/Calculator/calculatorSections';
import {
    buildStateCivilSearchIndex,
    STATE_CIVIL_HASH_STEP_MAP,
    STATE_CIVIL_SECTIONS,
    STATE_CIVIL_STEP,
} from '../src/components/Calculator/stateCivilSections';
import {
    changeStateCivilCommission,
    changeStateCivilPosition,
    changeStateCivilSituation,
    changeStateCivilWorkplace,
    missingStateCivilAnswers,
    stateCivilCompetences,
    stateCivilInputsOf,
    stateCivilPositionOptions,
} from '../src/services/agency/adapters/stateCivilStateToParams';
import type { StateCivilInputs } from '../src/types/stateCivilPayroll';
import { courtConfig, ESCREVENTE, latest, money, mount, patch, textOf } from './helpers/stateCivilScreen';

const classCount = () => stateCivilPositionOptions(courtConfig, '2026-12', 'so_comissao').length;

test('a folha civil usa as mesmas 12 etapas da folha federal', () => {
    assert.equal(STATE_CIVIL_SECTIONS.length, 12);
    assert.deepEqual(STATE_CIVIL_SECTIONS.map(section => [section.Icon, section.groupId]), CALCULATOR_SECTIONS.map(section => [section.Icon, section.groupId]));
    assert.ok(STATE_CIVIL_SECTIONS.every(section => section.label && section.description));
});

test('a simulação nova já vem com o Escrevente, a previdência e o IAMSPE marcados, e o líquido', async () => {
    await mount(async ({ content, navigation, goTo, sidebar, field, tree }) => {
        assert.equal(navigation().props.sections.length, 12);
        assert.match(textOf(content()), /deseja simular\.Versão beta: cálculo ainda não conferido com contracheque real/);
        assert.doesNotMatch(textOf(content()), /Para calcular, responda|Escolha o cargo\./);
        assert.equal(latest.calculationStatus, 'ready');
        assert.doesNotMatch(sidebar(), /Falta/);
        assert.deepEqual(Object.keys(navigation().props.badges).map(Number), [STATE_CIVIL_STEP.competence]);
        const { positionId, step, limitedToRgpsCeiling, healthContributes } = latest.effectiveState.stateCivil!;
        assert.deepEqual([positionId, step, limitedToRgpsCeiling, healthContributes], [ESCREVENTE.positionId, 'A', false, false]);
        const labels = latest.resultRows.map(row => row.label).join();
        assert.match(labels, /SPPREV/);
        assert.doesNotMatch(labels, /IAMSPE/);

        await goTo(STATE_CIVIL_STEP.basic);
        assert.equal(field('Cargo').props.value, ESCREVENTE.positionId);
        await goTo(STATE_CIVIL_STEP.pension);
        const checked = content().findAllByProps({ type: 'radio' }).filter(item => item.props.checked);
        assert.deepEqual(checked.map(item => textOf(item.parent!)), ['Não, contribuo sobre toda a base', 'Não desconta']);
        assert.match(textOf(content()), /Já vem marcado “Não”.*Já vem marcado “Não desconta”/);
        assert.equal(tree.root.findAllByProps({ role: 'alert' }).length, 0);
    });
});

test('o cargo efetivo vazio volta a ser o Escrevente, e o só em comissão escolhe a classe', async () => {
    await mount(async ({ goTo, change, sidebar, field }) => {
        await goTo(STATE_CIVIL_STEP.basic);
        await change('Situação', 'so_comissao');
        assert.equal(latest.effectiveState.stateCivil?.positionId, '');
        assert.match(sidebar(), /Falta 1 resposta/);
        await change('Situação', 'efetivo');
        assert.equal(field('Cargo').props.value, ESCREVENTE.positionId);
        assert.equal(latest.calculationStatus, 'ready');
        // Limpar volta ao começo, com o cargo escolhido.
        await act(async () => patch({ stateCivil: undefined }));
        assert.equal(latest.effectiveState.stateCivil?.positionId, ESCREVENTE.positionId);
    });
});

test('a pessoa preenche a folha básica e chega ao líquido do motor', async () => {
    await mount(async ({ content, navigation, goTo, change, check, sidebar, field, button }) => {
        await goTo(STATE_CIVIL_STEP.basic);
        const options = () => field('Cargo').findAllByType('option').map(textOf);
        assert.equal(options().length, 26);
        await change('Buscar cargo', 'escrevente tecnico');
        assert.match(textOf(content()), /1 cargo encontrado/);
        await change('Cargo', ESCREVENTE.positionId);
        assert.equal(field('Grau').props.value, 'A');
        // As parcelas aparecem antes das respostas de previdência.
        assert.match(textOf(content()), /Total da tabela.*6\.782,54/);
        // O cargo escolhido continua na lista quando a busca muda.
        await change('Buscar cargo', 'oficial');
        assert.ok(options().some(label => /Escrevente/.test(label)));

        await goTo(STATE_CIVIL_STEP.pension);
        await check('Não, contribuo sobre toda a base');
        await check('Sim, há desconto');
        assert.match(sidebar(), /Falta 1 resposta/);
        await change('Sua idade', '40');
        assert.equal(latest.calculationStatus, 'ready');
        assert.equal(latest.effectiveState.liquido, 5149.84);
        assert.match(sidebar(), /Escrevente.*Ref\. .*grau A.*Lotação geral/);
        assert.match(textOf(content()), money('849,85'));
        assert.deepEqual(Object.keys(navigation().props.badges).map(Number), [STATE_CIVIL_STEP.competence]);

        await goTo(STATE_CIVIL_STEP.incomeTax);
        assert.match(textOf(content()), money('647,20'));
        await act(async () => button('Adicionar dependente')!.props.onClick());
        assert.equal(latest.effectiveState.dependentes, 1);
        assert.ok(latest.effectiveState.liquido > 5149.84);
        await act(async () => button('Remover dependente')!.props.onClick());

        await goTo(STATE_CIVIL_STEP.notes);
        await act(async () => content().findByType('textarea').props.onChange({ target: { value: 'conferir contracheque' } }));

        await goTo(STATE_CIVIL_STEP.result);
        const result = textOf(content());
        assert.match(result, /da simulação\.Versão beta: cálculo ainda não conferido com contracheque real.*só como estimativa.*5\.149,84/);
        for (const text of ['5.149,84', '849,85', '647,20', '135,65', 'Memória de cálculo e fontes', '001.001', '004.800', 'Bases do mês']) {
            assert.match(result, new RegExp(text.replace(/[.]/g, '\\.')));
        }
        assert.doesNotMatch(result, /PSS|Funpresp|sem diárias|undefined|NaN/);
        assert.deepEqual(latest.resultRows.map(row => row.type), ['C', 'C', 'C', 'D', 'D', 'D'].slice(-latest.resultRows.length));
        const total = latest.resultRows.reduce((sum, row) => sum + Math.round(row.value * 100) * (row.type === 'C' ? 1 : -1), 0);
        assert.equal(total, 514984);
        assert.equal(latest.dailiesResultRows.length, 0);
    });
});

test('pendência aparece no cartão e nos avisos, sem rótulo de líquido não definitivo', async () => {
    await mount(async ({ content, goTo, sidebar }) => {
        // Limitada ao teto: a regra do regime complementar tem pendência aberta.
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, positionId: 'oficial_de_justica', limitedToRgpsCeiling: true, complementaryPercent: 7.5 } }));
        const memory = latest.effectiveState.stateCivilMemory!;
        await goTo(STATE_CIVIL_STEP.specialCompensation);
        assert.match(textOf(content()), /31,74% do padrão/);
        assert.doesNotMatch(sidebar(), /não definitivo/i);
        await goTo(STATE_CIVIL_STEP.result);
        for (const pendency of memory.pendencies) assert.ok(textOf(content()).includes(pendency.message), pendency.id);
        assert.doesNotMatch(textOf(content()), /não definitivo/i);
        assert.match(textOf(content()), /Tabelas usadasSPPREV:vigência de 01\/2026 a 12\/2026Teto do INSS:.*Imposto de Renda:vigência desde 01\/2026/);
        assert.ok(memory.pendencies.length > 0);
    });
});

test('quem está só em comissão vê INSS por faixa e não vê SPPREV', async () => {
    await mount(async ({ content, goTo, change, check, button }) => {
        await act(async () => patch({ stateCivil: ESCREVENTE }));
        await goTo(STATE_CIVIL_STEP.basic);
        await change('Situação', 'so_comissao');
        assert.ok(button('Desfazer'));
        assert.equal(latest.effectiveState.stateCivil?.positionId, '');
        assert.equal(latest.effectiveState.stateCivil?.age, 40);
        await change('Cargo', 'assistente_judiciario');
        await goTo(STATE_CIVIL_STEP.pension);
        assert.doesNotMatch(textOf(content().findByProps({ id: 'previdencia' })), /Sua previdência é limitada/);
        await check('Não desconta');
        assert.match(textOf(content()), money('988,09'));
        assert.doesNotMatch(latest.resultRows.map(row => row.label).join(), /SPPREV|IAMSPE/);
    });
});

test('beneficiários do IAMSPE entram com idade, e a idade em branco pede resposta', async () => {
    await mount(async ({ goTo, change, button, sidebar }) => {
        await act(async () => patch({ stateCivil: ESCREVENTE }));
        const own = latest.effectiveState.liquido;
        await goTo(STATE_CIVIL_STEP.pension);
        await act(async () => button('Adicionar beneficiário')!.props.onClick());
        assert.match(sidebar(), /Falta 1 resposta/);
        await change('Idade do beneficiário 1', '10');
        assert.ok(latest.effectiveState.liquido < own);
        await act(async () => button('Remover beneficiário 1')!.props.onClick());
        assert.equal(latest.effectiveState.liquido, own);
    });
});

test('troca de cargo e de situação remove só o incompatível, e desfazer restaura', async () => {
    const competence = '2026-12';
    const kept = changeStateCivilPosition(courtConfig, competence, { ...ESCREVENTE, step: 'F' }, 'oficial_de_justica');
    assert.deepEqual([kept.inputs.step, kept.inputs.age, kept.removed], ['F', 40, []]);
    const cabinet = stateCivilPositionOptions(courtConfig, competence, 'efetivo').find(item => !item.workplaces.gabinete)!;
    assert.deepEqual(changeStateCivilPosition(courtConfig, competence, { ...ESCREVENTE, workplace: 'gabinete' }, cabinet.id).removed, ['lotação em gabinete']);
    const commission = changeStateCivilSituation(courtConfig, competence, ESCREVENTE, 'so_comissao');
    assert.deepEqual(commission.removed, ['cargo efetivo']);
    // Só a resposta que difere do padrão da tela se perde com a troca.
    const limited = changeStateCivilSituation(courtConfig, competence, { ...ESCREVENTE, limitedToRgpsCeiling: true }, 'so_comissao');
    assert.deepEqual(limited.removed, ['cargo efetivo', 'respostas da previdência']);
    assert.deepEqual(missingStateCivilAnswers(courtConfig, competence, commission.inputs).map(item => item.id), ['cargo']);

    await mount(async ({ goTo, change, button }) => {
        await act(async () => patch({ stateCivil: ESCREVENTE }));
        await goTo(STATE_CIVIL_STEP.basic);
        await change('Situação', 'so_comissao');
        await act(async () => button('Desfazer')!.props.onClick());
        assert.deepEqual(stateCivilInputsOf(latest.effectiveState), ESCREVENTE);
        assert.equal(button('Desfazer'), undefined);
    });
});

test('AQ, quinquênios e gratificações entram pela tela e abatem no líquido', async () => {
    await mount(async ({ content, goTo, change, check, sidebar, field, button, navigation }) => {
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, limitedToRgpsCeiling: true, step: 'R' } }));
        await goTo(STATE_CIVIL_STEP.qualification);
        await change('Título que gera o AQ', 'graduacao');
        assert.match(textOf(content()), money('508,69'));
        assert.match(textOf(content()), /AQ estimado pelo grau inicial/);
        assert.match(textOf(content()), /não cita o AQ pelo nome/);
        await change('Grau usado na conta do AQ', 'current');
        assert.match(textOf(content()), money('556,87'));
        assert.doesNotMatch(textOf(content()), /AQ estimado pelo grau inicial/);

        await goTo(STATE_CIVIL_STEP.personalAdvantages);
        await change('Como informar o tempo', 'periods');
        assert.match(sidebar(), /Falta 1 resposta/);
        await change('Quinquênios completos', '4');
        assert.equal(latest.calculationStatus, 'ready');
        assert.match(textOf(content()), /4 quinquênios completos, com sexta-parte/);
        assert.match(textOf(content()), /1\/6 de/);
        // A lei contrária fica visível ao lado da opção.
        assert.match(textOf(content()), /nenhuma vantagem incide sobre ele/);
        const included = latest.effectiveState.liquido;
        await check('Incluir o AQ na conta dos quinquênios', false);
        assert.ok(latest.effectiveState.liquido < included);
        await change('Valor mensal', '100');
        assert.match(textOf(content()), /Valor informado por você/);
        await change('Valor mensal', '-1');
        assert.match(textOf(content()), /sem o sinal de menos\. Corrija para entrar no cálculo/);
        assert.equal(latest.effectiveState.stateCivil?.incorporatedAmount, null);
        await change('Valor mensal', '');

        await goTo(STATE_CIVIL_STEP.specialCompensation);
        assert.doesNotMatch(textOf(content()), /GDAC/);
        await check('Gratificação de Pesquisador');
        assert.match(sidebar(), /Falta 1 resposta/);
        assert.ok(navigation().props.badges[STATE_CIVIL_STEP.qualification]);
        await goTo(STATE_CIVIL_STEP.qualification);
        await check('Não inclui');
        assert.equal(latest.calculationStatus, 'ready');
        await goTo(STATE_CIVIL_STEP.basic);
        // As parcelas dos adicionais não entram no total da tabela.
        assert.doesNotMatch(textOf(content()), /AQ sobre|Quinquênio|Pesquisador/);

        // Oficial exige curso superior: a graduação sai, com aviso, e o resto fica.
        await change('Cargo', 'oficial_de_justica');
        assert.ok(button('Desfazer'));
        const inputs = stateCivilInputsOf(latest.effectiveState);
        assert.deepEqual([inputs.qualification, inputs.gratifications, inputs.serviceTime?.periods], [undefined, ['pesquisador'], 4]);
        await goTo(STATE_CIVIL_STEP.qualification);
        assert.doesNotMatch(field('Título que gera o AQ').findAllByType('option').map(textOf).join(), /Graduação/);
        await goTo(STATE_CIVIL_STEP.result);
        assert.doesNotMatch(textOf(content()), /undefined|NaN/);
    });
});

test('lotação, cargo e situação tiram só a verba incompatível', () => {
    const competence = '2026-12';
    const agent = { ...ESCREVENTE, positionId: 'agente_administrativo_judiciario', gratifications: ['gdac', 'pesquisador'], incorporatedAmount: 50 };
    const toClerk = changeStateCivilPosition(courtConfig, competence, agent, ESCREVENTE.positionId);
    assert.deepEqual([toClerk.inputs.gratifications, toClerk.removed.length], [['pesquisador'], 1]);
    assert.deepEqual(toClerk.removed, ['GDAC']);
    const office = changeStateCivilWorkplace(courtConfig, competence, agent, 'gabinete');
    assert.deepEqual([office.inputs.gratifications, office.inputs.workplace], [['pesquisador'], 'gabinete']);
    const commission = changeStateCivilSituation(courtConfig, competence, { ...agent, serviceTime: { mode: 'periods', periods: 2 } }, 'so_comissao');
    assert.ok(commission.removed.includes('décimos incorporados'));
    assert.equal(commission.inputs.serviceTime?.periods, 2);
    // A GDAC espera o cargo novo para sair, e o motor nunca a recebe sem cargo.
    const chosen = changeStateCivilPosition(courtConfig, competence, commission.inputs, 'assistente_judiciario');
    assert.deepEqual(chosen.inputs.gratifications, ['pesquisador']);
});

test('efetivo em comissão: dois cargos, diferença em rubrica própria, opções e volta', async () => {
    await mount(async ({ content, goTo, change, check, sidebar, field, button }) => {
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, limitedToRgpsCeiling: true } }));
        await goTo(STATE_CIVIL_STEP.basic);
        await change('Situação', 'efetivo_em_comissao');
        assert.match(sidebar(), /Falta 1 resposta/);
        assert.equal(field('Cargo efetivo').props.value, ESCREVENTE.positionId);
        assert.equal(field('Classe em comissão').findAllByType('option').length, classCount() + 1);
        await change('Classe em comissão', 'assistente_judiciario');
        assert.equal(latest.calculationStatus, 'ready');
        assert.equal(latest.effectiveState.liquido, 8832.3);
        const text = textOf(content().findByProps({ id: 'cargo-em-comissao' }));
        assert.match(text, /Diferença do cargo em comissão.*Total da classe.*12\.092,10.*menos cargo efetivo.*6\.782,54/);
        assert.match(text, /A divisão entre as parcelas é estimada/);
        assert.match(sidebar(), /Assistente Judiciário · Ref\. IV-CC, nível 1.*Cargo efetivo: Escrevente/);

        await goTo(STATE_CIVIL_STEP.pension);
        assert.match(textOf(content()), money('849,85'));
        await check('Optei por contribuir também sobre: Diferença do cargo em comissão');
        assert.match(textOf(content()), money('1.086,88'));

        await goTo(STATE_CIVIL_STEP.basic);
        await check('Optei pelo vencimento do meu cargo efetivo');
        assert.match(textOf(content()), /a conta paga só esse cargo/);
        assert.equal(latest.effectiveState.totalBruto, 6782.54);
        assert.ok(field('Lotação'));
        await check('Optei pelo vencimento do meu cargo efetivo', false);
        await goTo(STATE_CIVIL_STEP.result);
        assert.doesNotMatch(textOf(content()), /undefined|NaN/);

        await goTo(STATE_CIVIL_STEP.basic);
        await change('Situação', 'so_comissao');
        assert.equal(stateCivilInputsOf(latest.effectiveState).positionId, 'assistente_judiciario');
        assert.ok(button('Desfazer'));
    });
});

test('trocas do efetivo em comissão aproveitam o cargo que continua e tiram o incompatível', () => {
    const competence = '2026-12';
    const start: StateCivilInputs = { ...ESCREVENTE, gratifications: ['representacao', 'pesquisador'], qualification: { title: 'graduacao' } };
    const named = changeStateCivilSituation(courtConfig, competence, start, 'efetivo_em_comissao');
    assert.deepEqual([named.removed, named.inputs.limitedToRgpsCeiling], [[], false]);
    const chosen = changeStateCivilCommission(courtConfig, competence, named.inputs, { positionId: 'assistente_judiciario' });
    assert.deepEqual([chosen.inputs.commission?.step, chosen.inputs.qualification, chosen.inputs.gratifications], ['1', undefined, ['pesquisador']]);
    assert.equal(chosen.removed.length, 2);
    const back = changeStateCivilSituation(courtConfig, competence, chosen.inputs, 'efetivo');
    assert.deepEqual([back.inputs.commission, back.inputs.positionId, back.removed], [undefined, ESCREVENTE.positionId, ['cargo em comissão']]);
    const only = changeStateCivilSituation(courtConfig, competence, chosen.inputs, 'so_comissao');
    assert.deepEqual([only.inputs.positionId, only.inputs.step, only.inputs.commission], ['assistente_judiciario', '1', undefined]);
    const again = changeStateCivilSituation(courtConfig, competence, only.inputs, 'efetivo_em_comissao');
    assert.deepEqual([again.inputs.positionId, again.inputs.commission?.positionId, again.removed], ['', 'assistente_judiciario', []]);
    assert.deepEqual(missingStateCivilAnswers(courtConfig, competence, again.inputs).map(item => item.id), ['cargo', 'previdencia']);
    // Na tela, a previdência volta marcada, e o que a pessoa não mudou não vira aviso de perda.
    assert.equal(stateCivilInputsOf({ stateCivil: again.inputs }).limitedToRgpsCeiling, false);
    const untouched = changeStateCivilSituation(courtConfig, competence, stateCivilInputsOf({}), 'so_comissao');
    assert.deepEqual(untouched.removed, []);
});

test('insalubridade em cargo com parcela em reais pede confirmação', async () => {
    await mount(async ({ content, goTo, change, check, sidebar }) => {
        const position = stateCivilPositionOptions(courtConfig, '2026-12', 'efetivo').find(item => item.workplaces.geral?.fixed_amount !== undefined)!;
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, positionId: position.id } }));
        await goTo(STATE_CIVIL_STEP.specialCompensation);
        await change('Grau do laudo', 'medio');
        assert.match(sidebar(), /Falta 1 resposta/);
        assert.match(textOf(content()), /pode ser a própria insalubridade/);
        await check('Meu contracheque paga a insalubridade além');
        assert.equal(latest.calculationStatus, 'ready');
        assert.ok(latest.resultRows.some(row => /nsalubridade/.test(row.label) && row.value === 392.81));
    });
});

test('meses futuros abrem sem as tabelas da previdência, e o resultado mostra a vigência', async () => {
    const { available, next } = stateCivilCompetences(courtConfig, 2026);
    assert.deepEqual([available[0], available.at(-1), next], ['2026-07', '2027-12', undefined]);
    await mount(async ({ content, goTo }) => {
        await act(async () => patch({ stateCivil: ESCREVENTE }));
        const net = latest.effectiveState.liquido;
        await act(async () => patch({ anoRef: 2027, mesRef: 'JANEIRO' }));
        assert.equal(latest.calculationStatus, 'ready');
        assert.equal(latest.effectiveState.liquido, net);
        const month = content().findByProps({ 'aria-label': 'Mês da folha' });
        assert.ok(month.findAllByType('option').every(option => !option.props.disabled));
        await goTo(STATE_CIVIL_STEP.result);
        assert.match(textOf(content()), /SPPREV:vigência de 01\/2026 a 12\/2026.*Ainda não há tabela de previdência para 01\/2027: a conta usa a última publicada/);
        assert.doesNotMatch(textOf(content()), /não definitivo/i);
        // Antes do começo da folha continua sem cálculo.
        await goTo(STATE_CIVIL_STEP.competence);
        await act(async () => patch({ anoRef: 2026, mesRef: 'MARÇO' }));
        assert.match(textOf(content().findByProps({ id: 'calculator-error' })), /começa em 07\/2026/);
    });
});

test('verba que a versão não calcula aparece como fora da conta em cada etapa', async () => {
    await mount(async ({ content, goTo }) => {
        for (const step of [STATE_CIVIL_STEP.credits, STATE_CIVIL_STEP.discounts]) {
            await goTo(step);
            assert.match(textOf(content()), /Ainda não entra na conta/);
        }
    });
});

test('auxílios entram no líquido pela tela, e presencial maior que trabalhado é recusado', async () => {
    await mount(async ({ content, goTo, change, check, sidebar }) => {
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, limitedToRgpsCeiling: true, age: 30 } }));
        await goTo(STATE_CIVIL_STEP.benefits);
        await change('Dias trabalhados no mês', '22');
        await change('Dias presenciais', '23');
        assert.match(textOf(content()), /não podem passar dos dias trabalhados/);
        await change('Dias presenciais', '22');
        await check('Recebo auxílio-saúde');
        const text = textOf(content());
        assert.match(text, money('2.090,00'));
        assert.match(text, /22 dias × R\$\s18,80/);
        assert.match(text, /Faixa de 29 a 33 anos/);
        assert.match(sidebar(), money('8.499,44'));
    });
});

test('diligências aparecem em quadro próprio e não mudam o líquido; trocar de cargo as retira', async () => {
    await mount(async ({ content, goTo, change, check, sidebar }) => {
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, positionId: 'oficial_de_justica', limitedToRgpsCeiling: true, age: 30 } }));
        await goTo(STATE_CIVIL_STEP.credits);
        const before = sidebar();
        await check('Simular diligências');
        await change('Mês de cumprimento', '2026-11');
        assert.match(textOf(content()), /Sem comunicado deste mês/);
        await change('Mês de cumprimento', '2026-10');
        await change('Cotas da justiça gratuita', '100');
        assert.match(textOf(content()), money('9.783,00'));
        assert.match(textOf(content()), /Fora do líquido do contracheque/);
        assert.equal(sidebar(), before);
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, limitedToRgpsCeiling: true, age: 30 } }));
        assert.doesNotMatch(textOf(content()), /Simular diligências/);
        assert.match(textOf(content()), /Só o Oficial de Justiça/);
    });
});

test('todo campo tem rótulo e a busca leva a um cartão que existe', async () => {
    await mount(async ({ tree, content, goTo }) => {
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, positionId: 'oficial_de_justica', limitedToRgpsCeiling: true, beneficiaryAges: [null], aggregateAges: [70],
            qualification: { title: 'especializacao' }, serviceTime: { mode: 'admission' }, gratifications: ['pesquisador'], hazardPay: { degree: 'medio' },
            benefits: { healthAge: null }, warrants: { month: '2026-10', deposits: [{ id: 1, date: '' }] }, substitutions: [{ id: 1, positionId: '', workplace: 'geral', step: '', period: { modo: 'dias' } },
                { id: 2, positionId: 'diretor', workplace: 'geral', step: '1', period: { modo: 'datas', intervalos: [{ dataInicio: '', dataFim: '' }] } }] } }));
        for (let step = 0; step < STATE_CIVIL_STEP.result; step += 1) {
            await goTo(step);
            const form = content().findByType('form');
            const labels = form.findAllByType('label');
            for (const control of form.findAll(item => ['input', 'select', 'textarea'].includes(item.type as string))) {
                const labelled = control.props['aria-label'] || control.props['aria-labelledby']
                    || labels.some(label => label.props.htmlFor === control.props.id && control.props.id)
                    || labels.some(label => label.findAll(item => item === control).length > 0);
                assert.ok(labelled, `campo sem rótulo na etapa ${step}`);
            }
        }
        const targets = [
            ...buildStateCivilSearchIndex(courtConfig).map(entry => entry.destination),
            ...Object.entries(STATE_CIVIL_HASH_STEP_MAP).filter(([, step]) => step !== STATE_CIVIL_STEP.result)
                .map(([hash, step]) => ({ kind: 'element' as const, step, elementId: hash.slice(1) })),
        ];
        for (const target of targets) {
            if (target.kind !== 'element') continue;
            await goTo(target.step);
            if (target.elementId === 'cargo-em-comissao') await act(async () => patch({ stateCivil: { ...ESCREVENTE, situation: 'efetivo_em_comissao' } }));
            assert.ok(tree.root.findAllByProps({ id: target.elementId }).length > 0, target.elementId);
        }
    });
    const [first] = searchCalculator(buildStateCivilSearchIndex(courtConfig), 'iamspe');
    assert.equal(first.destination.step, STATE_CIVIL_STEP.pension);
});

test('abate-teto: a etapa Descontos mostra a estimativa e o resultado só a repete quando há excesso', async () => {
    await mount(async ({ content, goTo }) => {
        await goTo(STATE_CIVIL_STEP.discounts);
        const card = () => textOf(content().findAll(node => node.type === 'section' && node.props.id === 'abate-teto')[0]);
        await act(async () => patch({ stateCivil: { ...ESCREVENTE, age: null } }));
        assert.match(card(), /depois de responder às perguntas em aberto/);
        await act(async () => patch({ stateCivil: { ...ESCREVENTE } }));
        const net = latest.effectiveState.liquido;
        assert.match(card(), /É uma estimativa\. Nada é descontado do líquido\./);
        assert.match(card(), money('41.845,49'));
        assert.match(card(), /Excesso estimado\s*R\$\s0,00/);
        await goTo(STATE_CIVIL_STEP.result);
        assert.equal(content().findAll(node => node.type === 'section' && node.props.id === 'abate-teto').length, 0);

        await act(async () => patch({ stateCivil: { ...ESCREVENTE, incorporatedAmount: 43217.46 } }));
        assert.ok(latest.effectiveState.liquido > net);
        assert.match(card(), money('8.154,51'));
        assert.match(card(), /Aviso:\s*O valor passa do limite\. O corte não foi aplicado\./);
        assert.equal(latest.resultRows.some(row => /teto/i.test(row.label)), false);
    });
    assert.equal(STATE_CIVIL_HASH_STEP_MAP['#abate-teto'], STATE_CIVIL_STEP.discounts);
    assert.ok(searchCalculator(buildStateCivilSearchIndex(courtConfig), 'subteto').length > 0);
});
