import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import type { StateCivilPayrollInput, StateCivilPayrollMemory } from '../src/types/stateCivilPayroll';
import { buildStateCivilMemoryItems, buildStateCivilPayslipRows, stateCivilAuditRows, stateCivilDiscountText } from '../src/utils/stateCivilPayslip';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const engine = new AgencyCalculationEngine();
const cents = (value: number) => Math.round(value * 100);
const patched = (patch: (config: any) => void) => stateCivilCourtConfig(read, patch);
const published = patched(() => undefined);
/** Cadastro anterior a esta fase: sem matriz nem ativação. */
const before = patched(config => { delete config.abate_teto_rules; delete config.abate_teto_activation; });
/** Cópia com o abate ligado: em produção ele fica desligado. */
const activated = (patch: (config: any) => void = () => undefined) => patched(config => { config.abate_teto_activation.versions[0].enabled = true; patch(config); });

const LIMIT = 41845.49;
// Escrevente 5A: tabela de 6.782,54. Os décimos completam a remuneração até o valor pedido.
const TABLE = 6782.54;
const reach = (total: number) => ({ incorporatedAmount: (cents(total) - cents(TABLE)) / 100 });
const escrevente: StateCivilPayrollInput = {
    situation: 'efetivo', positionId: 'escrevente_tecnico_judiciario', workplace: 'geral', step: 'A',
    pension: { limitedToRgpsCeiling: false }, health: { contributes: true, age: 30 },
};
async function payroll(input: Partial<StateCivilPayrollInput>, config = published, competencia = '2026-12') {
    const result = await engine.calculateTotal({ agencyConfig: config, competencia, stateCivil: { ...escrevente, ...input } } as any);
    const memory = result.breakdown.stateCivilPayrollMemory as StateCivilPayrollMemory;
    return { result, memory, ceiling: memory.ceiling! };
}
const pendency = (memory: StateCivilPayrollMemory, id: string) => memory.pendencies.find(item => item.id === id);
const settlement = { part: 'acerto' as const, fullYear: true, advanceReceived: 0 };
const vacation = { option: 'integral' as const, entitledDays: 30, period: 1, days: 30 };

/** Tudo o que a folha paga ou desconta, sem a conferência do teto nem os avisos. */
const money = ({ result, memory }: Awaited<ReturnType<typeof payroll>>) => {
    const { ceiling: _ceiling, pendencies: _pendencies, definitive: _definitive, ...paid } = memory;
    const { stateCivilPayrollMemory: _memory, ...breakdown } = result.breakdown;
    return { ...result, breakdown, paid, rows: buildStateCivilPayslipRows(memory) };
};

test('abaixo, igual e acima do limite: a prévia mostra o excesso e o líquido não muda', async () => {
    for (const [total, excess] of [[41845.48, 0], [LIMIT, 0], [41845.5, 0.01], [50000, 8154.51]]) {
        const current = await payroll(reach(total));
        const { ceiling, memory } = current;
        assert.deepEqual([ceiling.base, ceiling.limit, ceiling.amount, ceiling.applied], [total, LIMIT, excess, false], String(total));
        const old = await payroll(reach(total), before);
        assert.equal(old.memory.ceiling, undefined);
        assert.deepEqual(money(current), money(old), String(total));
        assert.equal(memory.discounts.some(item => item.id === 'abate_teto'), false);
        // O aviso só existe com excesso.
        const notice = pendency(memory, 'T-07');
        assert.deepEqual(notice && [notice.message, notice.subjects, notice.affectsNet],
            excess > 0 ? ['O valor passa do limite. O corte não foi aplicado.', ['Abate-teto constitucional'], true] : undefined);
        assert.equal(pendency(old.memory, 'T-07'), undefined);
    }
});

test('a prévia diz que é estimativa e mostra composição, limite e bases', async () => {
    const { memory, ceiling } = await payroll(reach(50000));
    assert.deepEqual(ceiling.bases!.before, { spprev: 50000, iamspe: 50000, irrf: 50000 });
    assert.deepEqual(ceiling.bases!.after, { spprev: LIMIT, iamspe: LIMIT, irrf: LIMIT });
    assert.ok(ceiling.components.every(item => item.kind === 'monthly' && item.provision.startsWith('CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º')));
    const items = buildStateCivilMemoryItems(memory).filter(item => item.label.startsWith('Abate-teto'));
    assert.ok(items.length >= 3 && items.every(item => item.label.startsWith('Abate-teto constitucional (estimativa)')));
    assert.match(items[0].text, /^É uma estimativa\. Nada é descontado do líquido\./);
    assert.match(items[0].text, /Excesso estimado de R\$\s8\.154,51, não descontado/);
    assert.match(items[0].text, /90,25%/);
    assert.ok(stateCivilAuditRows(memory).some(([label, text]) => label === 'Fonte: Abate-teto constitucional (estimativa)' && text === ceiling.source));
    assert.equal(buildStateCivilPayslipRows(memory).some(row => /teto/i.test(row.label)), false);
});

test('verba pendente fica fora da soma e gera aviso', async () => {
    const pendingOf = ({ ceiling }: Awaited<ReturnType<typeof payroll>>) => ceiling.components.filter(item => item.kind === 'pending');
    // Longe do limite também avisa, sem tornar o líquido duvidoso por isso.
    const far = await payroll({ benefits: { disabledChildren: 1 } });
    assert.equal(far.ceiling.base, TABLE);
    assert.deepEqual(pendingOf(far).map(item => item.code), ['filho_deficiencia']);
    const notice = pendency(far.memory, 'abate_teto_pendentes')!;
    assert.match(notice.message, /falta confirmar se entram no limite: Auxílio a filho com deficiência\. Ficaram fora da soma\.$/);
    assert.equal(notice.affectsNet, false);
    assert.equal(pendency(far.memory, 'T-07'), undefined);

    // Perto do limite, o aviso traz o excesso possível.
    const input = { ...reach(LIMIT), benefits: { disabledChildren: 2 } };
    const near = await payroll(input);
    assert.deepEqual([near.ceiling.base, near.ceiling.amount, near.ceiling.amountWithPending], [LIMIT, 0, 2565]);
    assert.match(pendency(near.memory, 'abate_teto_pendentes')!.message, /Dentro dela, o excesso seria de R\$\s2\.565,00, e não de R\$\s0,00/);
    assert.equal(pendency(near.memory, 'abate_teto_pendentes')!.affectsNet, true);
    assert.deepEqual(money(near), money(await payroll(input, before)));

    const others = await payroll({ positionId: 'oficial_de_justica', permanence: {}, warrants: { informedAmount: 900 } });
    assert.deepEqual(pendingOf(others).map(item => item.code), ['abono_permanencia', 'diligencias']);
    // Verba que a matriz não cita também é pendente.
    const unlisted = await payroll({}, patched(config => { delete config.abate_teto_rules.versions[0].rubrics.gj; }));
    const [gj] = pendingOf(unlisted);
    assert.deepEqual([gj.code, gj.provision], ['gj', 'Sem enquadramento cadastrado']);
    assert.equal(cents(unlisted.ceiling.base), cents(TABLE) - cents(gj.amount));
    assert.ok(pendency(unlisted.memory, 'abate_teto_pendentes'));
});

test('verba que a Resolução CNJ nº 14/2006 exclui fica fora da soma, com o dispositivo e sem aviso', async () => {
    const { ceiling, memory } = await payroll({
        ...reach(LIMIT), benefits: { workedDays: 20, presentialDays: 20, healthAge: 30, childcareChildren: 1 },
        leaveCash: { licenca_premio: { days: 30, serviceNeed: true } },
    });
    const excluded = ceiling.components.filter(item => item.kind === 'excluded');
    assert.deepEqual(excluded.map(item => item.code), ['alimentacao', 'transporte', 'saude', 'creche', 'pecunia']);
    assert.ok(excluded.every(item => /Resolução CNJ nº 14\/2006, art\. 4º/.test(item.provision)));
    assert.deepEqual([ceiling.base, ceiling.amount, ceiling.amountWithPending], [LIMIT, 0, undefined]);
    assert.equal(pendency(memory, 'abate_teto_pendentes'), undefined);
});

test('13º e férias são comparados em separado, cada um com o seu limite', async () => {
    const input = { ...reach(LIMIT), thirteenth: settlement, vacation };
    const current = await payroll(input);
    const { ceiling, memory } = current;
    assert.equal(ceiling.base, LIMIT);
    assert.equal(ceiling.amount, 0);
    assert.deepEqual(ceiling.separate.map(item => [item.code, item.base, item.amount]), [['decimo_terceiro', LIMIT, 0], ['terco_ferias', 13948.5, 0]]);
    assert.equal(pendency(memory, 'T-07'), undefined);
    assert.deepEqual(money(current), money(await payroll(input, before)));

    // Só o evento passa: o aviso o nomeia e o mês continua sem excesso.
    const above = await payroll({ thirteenth: { ...settlement, manualGross: 41845.5 }, vacation: { ...vacation, manualGross: 50000 } });
    assert.deepEqual(above.ceiling.separate.map(item => item.amount), [0.01, 8154.51]);
    assert.equal(above.ceiling.amount, 0);
    assert.deepEqual(pendency(above.memory, 'T-07')!.subjects, above.ceiling.separate.map(item => `Abate-teto constitucional: ${item.label}`));
    const texts = buildStateCivilMemoryItems(above.memory).filter(item => item.text.startsWith('Conferido à parte.'));
    assert.equal(texts.length, 2);
    assert.match(texts[1].text, /excesso de R\$\s8\.154,51/);
});

test('todo número e todo enquadramento vêm da configuração', async () => {
    const limit = await payroll(reach(LIMIT), patched(config => { config.constitutional_ceiling_reference.versions.forEach((item: any) => { item.amount = 40000; }); }));
    assert.deepEqual([limit.ceiling.limit, limit.ceiling.amount], [36100, 5745.49]);
    const benefits = { disabledChildren: 1 };
    const included = await payroll({ benefits }, patched(config => { config.abate_teto_rules.versions[0].rubrics.filho_deficiencia = { kind: 'monthly', provision: 'teste' }; }));
    assert.ok(included.ceiling.base > TABLE);
    assert.equal(pendency(included.memory, 'abate_teto_pendentes'), undefined);
    const excluded = await payroll({ benefits }, patched(config => { config.abate_teto_rules.versions[0].rubrics.filho_deficiencia = { kind: 'excluded', provision: 'teste' }; }));
    assert.equal(excluded.ceiling.base, TABLE);
    assert.equal(pendency(excluded.memory, 'abate_teto_pendentes'), undefined);
    // Ligado sem a matriz não é o mesmo que sem teto.
    await assert.rejects(payroll({}, activated(config => { delete config.abate_teto_rules; })), /sem regra ou teto/);
});

test('ligar a ativação basta para descontar: reduz as bases uma vez e o evento separado também', async () => {
    const on = activated();
    const { result, memory, ceiling } = await payroll(reach(50000), on);
    const atLimit = await payroll(reach(LIMIT));
    assert.equal(ceiling.applied, true);
    const [cut, ...taxes] = memory.discounts;
    assert.deepEqual([cut.id, cut.label, cut.base, cut.amount], ['abate_teto', 'Abate-teto constitucional', 50000, 8154.51]);
    assert.match(stateCivilDiscountText(cut), /R\$\s50\.000,00, menos o limite de R\$\s41\.845,49 = R\$\s8\.154,51/);
    assert.deepEqual(taxes, atLimit.memory.discounts);
    assert.equal(result.netSalary, atLimit.result.netSalary);
    assert.equal(pendency(memory, 'T-07'), undefined);
    // Sem excesso, ligado e desligado dão o mesmo.
    assert.deepEqual(money(await payroll(reach(LIMIT), on)), money(atLimit));

    const event = await payroll({ thirteenth: { ...settlement, manualGross: 50000 } }, on);
    const eventAtLimit = await payroll({ thirteenth: { ...settlement, manualGross: LIMIT } });
    const [eventCut, ...eventTaxes] = event.memory.events![0].discounts;
    assert.deepEqual([eventCut.id, eventCut.amount], ['abate_teto', 8154.51]);
    assert.deepEqual(eventTaxes, eventAtLimit.memory.events![0].discounts);
    assert.equal(event.result.netSalary, eventAtLimit.result.netSalary);
    assert.equal(new Set(buildStateCivilPayslipRows(event.memory).map(row => row.label)).size, buildStateCivilPayslipRows(event.memory).length);

    // O abono acompanha a previdência menor.
    const allowance = await payroll({ ...reach(50000), permanence: {} }, on);
    const allowanceAtLimit = await payroll({ ...reach(LIMIT), permanence: {} });
    const amountOf = (value: typeof allowance) => value.memory.parcels.find(item => item.id === 'abono_permanencia')!.amount;
    assert.equal(amountOf(allowance), amountOf(allowanceAtLimit));
    assert.equal(allowance.result.netSalary, allowanceAtLimit.result.netSalary);

    // Evento marcado como mensal não tem cálculo definido: recusa, nunca paga errado.
    const wrong = activated(config => { config.abate_teto_rules.versions[0].rubrics.decimo_terceiro.kind = 'monthly'; });
    await assert.rejects(payroll({ ...reach(LIMIT), thirteenth: settlement }, wrong), /apurada em separado ou pendente/);
});
