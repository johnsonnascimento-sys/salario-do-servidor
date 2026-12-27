import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import type { StateCivilPayrollInput, StateCivilPayrollMemory } from '../src/types/stateCivilPayroll';
import { stateCivilParcelCalculation, stateCivilSubstitutionText } from '../src/utils/stateCivilPayslip';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';

/** Correções da revisão independente (src/docs/tjsp/revisao/DIVERGENCIAS.md). Cada teste cita a causa. */

const read = (path: string) => readFileSync(path, 'utf8');
const engine = new AgencyCalculationEngine();
const published = stateCivilCourtConfig(read);
const cents = (value: number) => Math.round(value * 100);

const escrevente: StateCivilPayrollInput = {
    situation: 'efetivo', positionId: 'escrevente_tecnico_judiciario', workplace: 'geral', step: 'G',
    pension: { limitedToRgpsCeiling: false }, health: { contributes: true, age: 40 },
};
const chefeDeSecao = { positionId: 'chefe_de_secao_judiciario', workplace: 'geral' as const, step: '1' };
const nomeado = { situation: 'efetivo_em_comissao' as const, commission: chefeDeSecao };
const mesInteiro = { id: 1, ...chefeDeSecao, period: { modo: 'dias' as const }, quantity: 31 };

async function payroll(input: Partial<StateCivilPayrollInput> = {}, competencia = '2026-12') {
    const result = await engine.calculateTotal({ agencyConfig: published, competencia, stateCivil: { ...escrevente, ...input } } as any);
    return { result, memory: result.breakdown.stateCivilPayrollMemory as StateCivilPayrollMemory };
}
const parcel = (memory: StateCivilPayrollMemory, id: string) => memory.parcels.find(item => item.id === id);
const pendency = (memory: StateCivilPayrollMemory, id: string) => memory.pendencies.find(item => item.id === id);

test('V-12: os décimos abatem da diferença da comissão (exemplo do tutorial da SGP)', async () => {
    const plain = (await payroll(nomeado)).memory;
    const { memory } = await payroll({ ...nomeado, incorporatedAmount: 301.84 });
    // 2.184,08 de padrão + 301,84 de décimos + 201,23 de diferença = 2.687,15, a referência VI-CC.
    assert.equal(parcel(memory, 'padrao')!.amount, 2184.08);
    assert.equal(cents(parcel(plain, 'diferenca_comissao')!.amount) - cents(parcel(memory, 'diferenca_comissao')!.amount), 30184);
    assert.equal(memory.gross, plain.gross);
    // Só a GJ e a parcela fixa da classe, que o tutorial não mostra, passam disso.
    const others = cents(parcel(plain, 'diferenca_comissao')!.amount) - (268715 - 218408);
    assert.equal(cents(parcel(memory, 'diferenca_comissao')!.amount) - others, 20123);
    assert.match(stateCivilParcelCalculation(parcel(memory, 'diferenca_comissao')!)!, /menos cargo efetivo .*menos décimos .*301,84/);
    assert.match(pendency(memory, 'decimos_na_diferenca')!.message, /Gratificação Judiciária/);
});

test('V-12: a parte dos décimos que é Gratificação Judiciária não abate do salário base', async () => {
    const plain = (await payroll(nomeado)).memory;
    const { memory } = await payroll({ ...nomeado, incorporatedAmount: 401.84, incorporatedJudicialAmount: 100 });
    assert.equal(cents(plain.gross) + 10000, cents(memory.gross));
    assert.equal(parcel(memory, 'decimos')!.amount, 401.84);
    await assert.rejects(payroll({ ...nomeado, incorporatedAmount: 50, incorporatedJudicialAmount: 60 }), /não pode passar/);
});

test('V-12: na substituição, os décimos abatem na proporção dos dias', async () => {
    const plain = (await payroll({ substitutions: [mesInteiro] })).memory;
    const { memory } = await payroll({ substitutions: [mesInteiro], incorporatedAmount: 301.84 });
    assert.equal(memory.gross, plain.gross);
    const half = { ...mesInteiro, quantity: 15 };
    const [before, after] = await Promise.all([payroll({ substitutions: [half] }), payroll({ substitutions: [half], incorporatedAmount: 301.84 })]);
    assert.equal(cents(parcel(before.memory, 'substituicao')!.amount) - cents(parcel(after.memory, 'substituicao')!.amount), 15092);
    assert.match(stateCivilSubstitutionText(parcel(after.memory, 'substituicao')!.segments![0]), /menos décimos .*301,84/);
});

test('V-17: salário base maior que o da comissão não reduz as outras parcelas da diferença', async () => {
    // Assistente Judiciário: referência IV-CC, 1.947,37 no nível 1. O Escrevente no grau G tem 2.184,08.
    const assistente = { positionId: 'assistente_judiciario', workplace: 'geral' as const, step: '1' };
    const own = (await payroll()).memory;
    const { memory } = await payroll({ situation: 'efetivo_em_comissao', commission: assistente });
    // Total da classe 12.092,10: o excesso de 236,71 do salário base não é descontado.
    assert.equal(memory.gross, 12328.81);
    assert.equal(cents(parcel(memory, 'diferenca_comissao')!.amount), 1209210 - cents(own.gross) + 23671);
    assert.match(stateCivilParcelCalculation(parcel(memory, 'diferenca_comissao')!)!, /236,71/);
    const substituted = (await payroll({ substitutions: [{ ...mesInteiro, ...assistente }] })).memory;
    assert.equal(substituted.gross, 12328.81);
    // Décimos maiores que a diferença do salário base também param em zero.
    const large = (await payroll({ ...nomeado, incorporatedAmount: 800 })).memory;
    assert.equal(cents(large.gross), cents((await payroll(nomeado)).memory.gross) + cents(218408 / 100 + 800) - 268715);
});

test('quem já está em comissão e substitui compara com o que recebe nela', async () => {
    const diretor = { ...mesInteiro, positionId: 'diretor' };
    const total = (await payroll({ situation: 'so_comissao', ...{ positionId: 'diretor', workplace: 'geral', step: '1' }, pension: undefined })).memory.gross;
    for (const incorporatedAmount of [undefined, 301.84]) {
        assert.equal((await payroll({ ...nomeado, substitutions: [diretor], incorporatedAmount })).memory.gross, total);
    }
});

test('V-08: Auxiliar e Oficial de Gabinete exigem ensino médio, e a graduação gera AQ', async () => {
    for (const positionId of ['auxiliar_de_gabinete_judiciario', 'oficial_de_gabinete_judiciario']) {
        const { memory } = await payroll({
            ...{ situation: 'efetivo_em_comissao', commission: { positionId, workplace: 'geral', step: '1' } }, qualification: { title: 'graduacao' },
        });
        assert.ok(parcel(memory, 'aq_permanente')!.amount > 0 && parcel(memory, 'aq_nao_incorporado')!.amount > 0, positionId);
    }
});

test('V-13: GDAC, Pesquisador e Estenotipista só entram na SPPREV com a opção', async () => {
    const plain = (await payroll()).memory;
    const agente = { positionId: 'agente_administrativo_judiciario' };
    const plainAgent = (await payroll(agente)).memory;
    for (const [id, base, input] of [['gdac', plainAgent, agente], ['pesquisador', plain, {}], ['estenotipista', plain, {}]] as const) {
        const { memory } = await payroll({ ...input, gratifications: [id] });
        assert.ok(parcel(memory, id)!.amount > 0);
        assert.equal(memory.bases.spprev, base.bases.spprev, id);
        const extended = (await payroll({ ...input, gratifications: [id], pension: { limitedToRgpsCeiling: false, includeOptionalParcels: true } })).memory;
        assert.equal(cents(extended.bases.spprev), cents(base.bases.spprev) + cents(parcel(memory, id)!.amount), id);
    }
});

test('V-20: a insalubridade entra na SPPREV de quem optou pela base ampliada', async () => {
    const hazard = { hazardPay: { degree: 'minimo' as const } };
    const plain = (await payroll(hazard)).memory;
    const extended = (await payroll({ ...hazard, pension: { limitedToRgpsCeiling: false, includeOptionalParcels: true } })).memory;
    assert.equal(cents(extended.bases.spprev) - cents(plain.bases.spprev), cents(parcel(plain, 'insalubridade')!.amount));
});

const dezDias = { ...mesInteiro, quantity: 10 };
const quatroQuinquenios = { serviceTime: { periods: 4 } };
const amountOf = (memory: StateCivilPayrollMemory, id: string) => cents(parcel(memory, id)?.amount ?? 0);

test('V-02: a designação entra nos quinquênios e na sexta-parte; a eventual e a sem resposta, não', async () => {
    const semResposta = (await payroll({ ...quatroQuinquenios, substitutions: [dezDias] })).memory;
    const eventual = (await payroll({ ...quatroQuinquenios, substitutions: [{ ...dezDias, designated: false }] })).memory;
    const designacao = (await payroll({ ...quatroQuinquenios, substitutions: [{ ...dezDias, designated: true }] })).memory;
    assert.equal(eventual.gross, semResposta.gross);
    assert.equal(parcel(eventual, 'quinquenio_nao_incorporado'), undefined);
    assert.match(pendency(semResposta, 'substituicao_tipo')!.message, /Diga se é designação/);
    assert.match(pendency(eventual, 'substituicao_eventual')!.message, /fora dos quinquênios/);
    const difference = amountOf(designacao, 'designacao');
    assert.equal(difference, amountOf(eventual, 'substituicao'));
    assert.equal(amountOf(designacao, 'quinquenio_nao_incorporado'), Math.round(difference * 0.2));
    assert.equal(amountOf(designacao, 'sexta_nao_incorporada'), Math.round((difference + amountOf(designacao, 'quinquenio_nao_incorporado')) / 6));
    assert.equal(designacao.bases.spprev, eventual.bases.spprev);
    assert.ok(!designacao.pendencies.some(item => ['substituicao_tipo', 'substituicao_eventual'].includes(item.id)));
    // As duas no mesmo mês saem em rubricas separadas.
    const both = (await payroll({ ...quatroQuinquenios, substitutions: [{ ...dezDias, designated: true }, { ...dezDias, id: 2 }] })).memory;
    assert.deepEqual([amountOf(both, 'designacao'), amountOf(both, 'substituicao')], [difference, difference]);
    assert.equal(amountOf(both, 'quinquenio_nao_incorporado'), amountOf(designacao, 'quinquenio_nao_incorporado'));
});

test('V-02: a média do 13º inclui os quinquênios e a sexta-parte da designação', async () => {
    const thirteenth = { part: 'acerto' as const, fullYear: true, advanceReceived: 0 };
    const of = async (id: string) => {
        const { memory } = await payroll({ ...quatroQuinquenios, thirteenth: { ...thirteenth, averages: { [id]: { total: 3000 } } } });
        return memory.events!.find(item => item.id === 'decimo_terceiro')!;
    };
    const [eventual, designacao] = await Promise.all([of('substituicao'), of('designacao')]);
    const average = (event: typeof eventual) => event.thirteenth!.averages[0];
    assert.deepEqual([average(eventual).used, average(eventual).addons], [250, undefined]);
    // 3.000 ÷ 12 = 250, mais 20% (50) e 1/6 de 300 (50).
    assert.deepEqual([average(designacao).average, average(designacao).addons, average(designacao).used], [250, 100, 350]);
    assert.equal(cents(designacao.gross) - cents(eventual.gross), 10000);
});

test('V-02: no terço e nas férias em dinheiro, a designação entra ou sai com os adicionais dela', async () => {
    const designated = { ...quatroQuinquenios, substitutions: [{ ...dezDias, designated: true }] };
    const eventOf = async (input: Partial<StateCivilPayrollInput>, id: string) => (await payroll(input)).memory.events!.find(item => item.id === id)!;
    const added = async (input: (included?: Record<string, boolean>) => Partial<StateCivilPayrollInput>, id: string) => {
        const plain = await eventOf({ ...input(), substitutions: undefined }, id);
        assert.equal((await eventOf(input(), id)).gross, plain.gross, id);
        return cents((await eventOf(input({ designacao: true }), id)).gross) - cents(plain.gross);
    };
    const { memory } = await payroll(designated);
    const whole = amountOf(memory, 'designacao') + amountOf(memory, 'quinquenio_nao_incorporado') + amountOf(memory, 'sexta_nao_incorporada');
    const third = await added(included => ({ ...designated, vacation: { option: 'integral', entitledDays: 30, included } }), 'terco_ferias');
    assert.ok(Math.abs(third - whole / 3) <= 1);
    const cash = await added(included => ({ ...designated, leaveCash: { ferias: { days: 30, serviceNeed: true, thirdPaid: true, included } } }), 'pecunia_ferias');
    assert.equal(cash, whole);
});

test('V-15: o AQ sobre a substituição usa o grau inicial, como na nomeação', async () => {
    const qualification = { title: 'especializacao' as const, parcels: { designacao: true } };
    const nomeacao = (await payroll({ ...nomeado, qualification })).memory;
    const substituicao = (await payroll({ substitutions: [{ ...mesInteiro, designated: true }], qualification })).memory;
    // O mês inteiro de substituição paga o mesmo que a nomeação, e o AQ também.
    assert.equal(parcel(substituicao, 'designacao')!.amount, parcel(nomeacao, 'diferenca_comissao')!.amount);
    assert.equal(parcel(substituicao, 'aq_nao_incorporado')!.amount, parcel(nomeacao, 'aq_nao_incorporado')!.amount);
    assert.equal(substituicao.qualification!.substitutionAtInitialStep, true);
    assert.ok(pendency(substituicao, 'T-01'));
    // Com a leitura do grau atual, a base é a diferença paga.
    const atual = (await payroll({ substitutions: [{ ...mesInteiro, designated: true }], qualification: { ...qualification, gradeReference: 'current' } })).memory;
    assert.equal(parcel(atual, 'aq_nao_incorporado')!.percentBase, parcel(atual, 'designacao')!.amount);
    assert.equal(atual.qualification!.substitutionAtInitialStep, undefined);
    // No grau A, só o nível do cargo substituído fica acima do inicial.
    const nivel = (await payroll({ step: 'A', substitutions: [{ ...mesInteiro, step: '2', designated: true }], qualification })).memory;
    assert.ok(parcel(nivel, 'aq_nao_incorporado')!.percentBase! < parcel(nivel, 'designacao')!.amount);
});

test('V-09: o Oficial de Justiça que entrou antes da exigência de curso superior recebe AQ de graduação, com aviso', async () => {
    const oficial = { positionId: 'oficial_de_justica', qualification: { title: 'graduacao' as const } };
    for (const joinedBeforeRequirement of [undefined, false]) {
        await assert.rejects(payroll({ ...oficial, joinedBeforeRequirement }), /já exige curso superior/);
    }
    const { memory } = await payroll({ ...oficial, joinedBeforeRequirement: true });
    assert.equal(cents(parcel(memory, 'aq_permanente')!.amount), Math.round(cents(parcel(memory, 'aq_permanente')!.percentBase!) * 0.075));
    assert.match(pendency(memory, 'aq_graduacao_anterior')!.message, /antes da exigência de curso superior/);
    // A resposta não vale para outro cargo, e na comissão que exige curso superior a graduação não conta.
    await assert.rejects(payroll({ positionId: 'assistente_social_judiciario', qualification: oficial.qualification, joinedBeforeRequirement: true }), /curso superior/);
    await assert.rejects(payroll({ ...oficial, joinedBeforeRequirement: true, situation: 'efetivo_em_comissao',
        commission: { positionId: 'assistente_juridico', workplace: 'geral', step: '1' } }), /curso superior/);
});

test('V-06: a representação incorporada tem rubrica própria e entra nos quinquênios, na sexta-parte e na SPPREV', async () => {
    const plain = (await payroll(quatroQuinquenios)).memory;
    const { memory } = await payroll({ ...quatroQuinquenios, incorporatedRepresentation: 600 });
    assert.deepEqual(parcel(memory, 'representacao_incorporada')!.code, ['005.001']);
    assert.equal(amountOf(memory, 'quinquenio_permanente') - amountOf(plain, 'quinquenio_permanente'), 12000);
    assert.equal(amountOf(memory, 'sexta_permanente') - amountOf(plain, 'sexta_permanente'), 12000);
    assert.equal(cents(memory.bases.spprev) - cents(plain.bases.spprev), 84000);
    // Nenhum ato lido trata o AQ sobre ela: a pessoa responde.
    await assert.rejects(payroll({ incorporatedRepresentation: 600, qualification: { title: 'graduacao' } }), /Diga se o AQ incide sobre: Representação incorporada/);
    await assert.rejects(payroll({ incorporatedRepresentation: -1 }), /maior que zero/);
    await assert.rejects(payroll({ situation: 'so_comissao', ...chefeDeSecao, pension: undefined, incorporatedRepresentation: 600 }), /titular de cargo efetivo/);
});

test('V-16: o valor da representação no contracheque prevalece sobre o do cadastro', async () => {
    const padrao = (await payroll({ gratifications: ['representacao'] })).memory;
    assert.equal(parcel(padrao, 'representacao')!.amount, 972.37);
    assert.ok(pendency(padrao, 'representacao_valor'));
    const { memory } = await payroll({ gratifications: ['representacao'], representationAmount: 680.65 });
    assert.equal(parcel(memory, 'representacao')!.amount, 680.65);
    assert.equal(parcel(memory, 'representacao')!.percent, undefined);
    assert.equal(pendency(memory, 'representacao_valor'), undefined);
    assert.equal(cents(padrao.gross) - cents(memory.gross), 97237 - 68065);
});

const acerto = { part: 'acerto' as const, fullYear: true, advanceReceived: 0 };

test('V-01: o abono não cobre a SPPREV do 13º, com aviso e opção de incluir', async () => {
    const settled = (await payroll({ permanence: {}, thirteenth: acerto })).memory;
    assert.match(pendency(settled, 'decimo_terceiro_abono')!.message, /não paga abono sobre a SPPREV do 13º/);
    const row = settled.events![0].composition.find(item => item.key === 'abono_sobre_13')!;
    const spprev = settled.events![0].discounts.find(item => item.id === 'spprev')!;
    assert.deepEqual([row.included, row.amount], [false, spprev.amount]);

    const { memory } = await payroll({ permanence: {}, thirteenth: { ...acerto, included: { abono_sobre_13: true } } });
    const [before, after] = [settled.events![0], memory.events![0]];
    assert.equal(cents(after.gross) - cents(before.gross), cents(row.amount));
    // Entra no IAMSPE e no imposto do 13º; a própria SPPREV não muda.
    assert.equal(after.discounts.find(item => item.id === 'spprev')!.amount, spprev.amount);
    assert.equal(cents(after.bases.iamspe) - cents(before.bases.iamspe), cents(row.amount));
    assert.equal(cents(after.bases.irrf) - cents(before.bases.irrf), cents(row.amount));
    assert.equal(pendency(memory, 'decimo_terceiro_abono'), undefined);
    assert.ok(after.net > before.net);
    assert.equal(memory.net, settled.net);
    // Sem abono no mês, a opção e o aviso não aparecem.
    const without = (await payroll({ thirteenth: acerto })).memory;
    assert.equal(pendency(without, 'decimo_terceiro_abono'), undefined);
    assert.equal(without.events![0].composition.some(item => item.key === 'abono_sobre_13'), false);
});

test('V-03: a antecipação do 13º avisa que inclui a diferença de comissão', async () => {
    const { memory } = await payroll({ ...nomeado, thirteenth: { part: 'antecipacao' } });
    assert.match(pendency(memory, 'decimo_terceiro_nao_incorporadas')!.message, /Diferença/);
    const removed = (await payroll({ ...nomeado, thirteenth: { part: 'antecipacao', included: { diferenca_comissao: false } } })).memory;
    assert.equal(pendency(removed, 'decimo_terceiro_nao_incorporadas'), undefined);
    assert.equal(pendency((await payroll({ thirteenth: { part: 'antecipacao' } })).memory, 'decimo_terceiro_nao_incorporadas'), undefined);
});

test('V-10: a antecipação do 13º avisa quem entrou no ano que a conta não é proporcional', async () => {
    const plain = (await payroll({ thirteenth: { part: 'antecipacao' } })).memory;
    const joined = (await payroll({ thirteenth: { part: 'antecipacao', startDate: '2026-04-10' } })).memory;
    const earlier = (await payroll({ thirteenth: { part: 'antecipacao', startDate: '2025-04-10' } })).memory;
    assert.equal(joined.events![0].net, plain.events![0].net);
    assert.match(pendency(joined, 'decimo_terceiro_proporcao')!.message, /sem proporção/);
    assert.equal(pendency(plain, 'decimo_terceiro_proporcao'), undefined);
    assert.equal(pendency(earlier, 'decimo_terceiro_proporcao'), undefined);
});

test('V-04 e V-05: a comissão avisa quando a GJ é menor e quando a RETEJ é descontada da diferença', async () => {
    const oficial = { positionId: 'oficial_de_justica' };
    const retej = (await payroll({ ...oficial, ...nomeado })).memory;
    assert.match(pendency(retej, 'comissao_retej')!.message, /RETEJ/);
    assert.equal(pendency((await payroll(nomeado)).memory, 'comissao_retej'), undefined);
    assert.equal(pendency((await payroll(nomeado)).memory, 'comissao_gj_menor'), undefined);
    // Quem substitui recebe o mesmo aviso; quem já está em comissão tem o dela.
    assert.ok(pendency((await payroll({ ...oficial, substitutions: [{ ...mesInteiro, designated: true }] })).memory, 'substituicao_retej'));
    const advogado = (await payroll({ positionId: 'medico_judiciario', step: 'A', ...nomeado })).memory;
    assert.match(pendency(advogado, 'comissao_gj_menor')!.message, /Gratificação Judiciária/);
});

test('L-13: o abono de permanência em cargo em extinção tem aviso, sem mudar o valor', async () => {
    for (const positionId of ['enfermeiro_judiciario', 'executivo_publico_judiciario', 'medico_judiciario', 'auxiliar_de_saude_judiciario', 'auxiliar_de_administracao_publica_judiciario']) {
        const { memory } = await payroll({ positionId, permanence: {} });
        assert.match(pendency(memory, 'abono_permanencia_extincao')!.message, /em extinção/, positionId);
        assert.equal(parcel(memory, 'abono_permanencia')!.amount, memory.discounts.find(item => item.id === 'spprev')!.amount);
        assert.equal(pendency((await payroll({ positionId })).memory, 'abono_permanencia_extincao'), undefined);
    }
    assert.equal(pendency((await payroll({ permanence: {} })).memory, 'abono_permanencia_extincao'), undefined);
});

test('V-21: as diligências calculadas avisam o que fica fora da conta', async () => {
    const oficial = { positionId: 'oficial_de_justica' };
    const { memory } = await payroll({ ...oficial, warrants: { month: '2026-10', freeQuotas: 10 } });
    const notice = pendency(memory, 'diligencias_nao_calculadas')!;
    assert.match(notice.message, /a distância, plantão nem acumulação/);
    assert.equal(notice.affectsNet, false);
    assert.equal(pendency((await payroll({ ...oficial, warrants: { informedAmount: 900 } })).memory, 'diligencias_nao_calculadas'), undefined);
});

test('SP-PREVCOM: as parcelas não incorporáveis só entram com a opção expressa (Lei 14.653/2011, art. 29, § 2º, item 2)', async () => {
    const limited = { ...nomeado, positionId: 'escrevente_tecnico_judiciario', ...quatroQuinquenios };
    const pension = { limitedToRgpsCeiling: true, complementaryPercent: 7.5 };
    const discount = (memory: StateCivilPayrollMemory, id: string) => memory.discounts.find(item => item.id === id);
    const plain = (await payroll({ ...limited, pension })).memory;
    const { memory } = await payroll({ ...limited, pension: { ...pension, includeOptionalParcels: true } });
    const ceiling = published.rgps!.versions[published.rgps!.versions.length - 1].teto;
    assert.equal(cents(discount(memory, 'previdencia_complementar')!.base), cents(memory.gross) - cents(ceiling));
    assert.ok(discount(memory, 'previdencia_complementar')!.base > (discount(plain, 'previdencia_complementar')?.base ?? 0));
    assert.equal(discount(memory, 'spprev')!.base, ceiling);
});
