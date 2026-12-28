import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create, type ReactTestInstance } from 'react-test-renderer';
import { NightShiftCard } from '../src/components/Calculator/cards/NightShiftCard';
import { OvertimeCard } from '../src/components/Calculator/cards/OvertimeCard';
import { DangerPayCard } from '../src/components/Calculator/cards/DangerPayCard';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';
import { normalizeBaseIncomeTax, untaxedShare } from '../src/utils/baseIncomeTax';
import { styles } from '../src/components/Calculator/styles';

const period = { valid_from: '2025-01-01', valid_to: null, source: 'Fonte sintética' };
// IR de 20% sem dedução: o efeito do ajuste é 20% da parte retirada.
const config: CourtConfig = {
    orgSlug: 'teste', powerName: 'PJU',
    federalOccupationalPay: { versions: [{ ...period, rates: { minimum: 5, medium: 10, maximum: 20, xray: 10 },
        pss: false as const, pssSource: 'PSS', incomeTaxSource: 'IR', funprespSource: 'Funpresp' }] },
    bases: { salario: { tecnico: { A1: 6000 } }, funcoes: { cj1: 5000, cj2: 9000 } }, values: {},
    historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: .1 }] } },
    historico_ir: { teste: 0 }, historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: .2, deduction: 0 }] },
    historico_ir_metadata: { teste: { validFrom: '2026-01-01', reference: 'Tabela',
        rra: { reductionApplicable: false, deductDependents: false, deductComplementaryPension: false },
        payroll: { simplifiedDeduction: 0, reductionApplicable: false } } },
    payrollRules: { gajRate: .5, specificGratificationRate: .1, vrRateOnCj1: .1, monthDayDivisor: 30, overtimeMonthHours: 200,
        overtimeMultipliers: { he50: 1.5, he100: 2 }, transportWorkdays: 22, transportDiscountRate: .06, irrfTopRate: .2 },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
    nightShift: { enabled: true, rate: .25, reducedHourMinutes: 52.5, blockForCommissioned: false, applyToOvertime: true },
} as CourtConfig;
const state: CalculatorState = { ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO', cargo: 'tecnico', padrao: 'A1', funcao: '0',
    tabelaPSS: 'teste', tabelaIR: 'teste', regimePrev: 'antigo', auxAlimentacao: 0 } as CalculatorState;
const run = async (patch: Partial<CalculatorState>) =>
    (await new AgencyCalculationEngine().calculateTotal(mapStateToAgencyParams({ ...state, ...patch }, 'teste', config))) as any;
const near = (actual: number, expected: number, label?: string) => assert.ok(Math.abs(actual - expected) < .011, `${label}: ${actual} x ${expected}`);

const kinds = {
    he: (patch: any = {}) => ({ overtimeEntries: [{ id: 'a', qtd50: 10, qtd100: 5, isEA: false, excluirIR: false, ...patch }] }),
    noturno: (patch: any = {}) => ({ nightShiftEntries: [{ id: 'a', horasRelogio: 70, isEA: false, excluirIR: false, ...patch }] }),
    ocupacional: ({ isEA, excluirIR, ...patch }: any = {}) => ({ occupationalPayEntries: [{ id: 'a', modality: 'medium' as const, basicSalary: 6000,
        composicaoBase: { vencimento: true, gaj: true }, tax: isEA ? 'rra' as const : excluirIR ? 'excluir' as const : 'mensal' as const,
        ...(excluirIR ? { exclusionReference: 'Ato' } : {}), ...patch }] }),
};

test('IR por verba: retira só a parte da verba, sem mudar bruto e previdência', async () => {
    const gross: Record<string, number> = { he: 45 * 15 + 45 * 10, noturno: 45 * .25 * 80, ocupacional: 900 };
    for (const [name, build] of Object.entries(kinds)) {
        const before = await run(build());
        // A GAJ é 3.000 de uma base de 9.000.
        const after = await run(build({ irPorVerba: { gaj: false } }));
        near(before.breakdown.irrf - after.breakdown.irrf, gross[name] / 3 * .2, name);
        assert.ok(before.breakdown.pss > 0 && before.totalGross > 0, name);
        assert.equal(after.totalGross, before.totalGross, name);
        assert.equal(after.breakdown.pss, before.breakdown.pss, name);
        const all = await run(build({ irPorVerba: { gaj: false, vencimento: false } }));
        const excluded = await run(build({ excluirIR: true }));
        near(all.netSalary, excluded.netSalary, `${name}: todas as verbas equivalem a sem incidência`);
        assert.deepEqual(await run(build({ irPorVerba: { funcao: false, desconhecida: false } })), before, `${name}: verba fora da base não muda nada`);
    }
});

test('IR por verba: reduz a base de RRA e soma lançamentos em separado', async () => {
    for (const [name, build] of Object.entries(kinds)) {
        const rra = { isEA: true, competenciasEA: ['2025-05'] };
        const context = { irEaContext: { mesPagamento: '2026-11' } } as any;
        const before = await run({ ...build(rra), ...context });
        const after = await run({ ...build({ ...rra, irPorVerba: { gaj: false } }), ...context });
        assert.ok(before.breakdown.irEA > 0, name);
        near(after.breakdown.irEA, before.breakdown.irEA * 2 / 3, name);
    }
    const first = kinds.he().overtimeEntries[0];
    const two = await run({ overtimeEntries: [first, { ...first, id: 'b', irPorVerba: { gaj: false } }] });
    assert.deepEqual(two.breakdown.overtimeCalculatedEntries.map((entry: any) => entry.valorSemIR), [undefined, 375]);
});

test('IR por verba: na função substituída, a parte sem IR segue a base de cada função', async () => {
    const entry = { usarSubstituicaoFuncao: true, horasPorFuncao: { cj1: { qtd50: 10, qtd100: 0 }, cj2: { qtd50: 0, qtd100: 10 } } };
    const result = await run(kinds.he({ ...entry, irPorVerba: { funcao: false } }));
    // Só a função: 5.000 ÷ 200 × 1,5 × 10 + 9.000 ÷ 200 × 2 × 10.
    near(result.breakdown.overtimeCalculatedEntries[0].valorSemIR, 375 + 900);
});

test('IR por verba: valor bruto informado é tributado por inteiro', async () => {
    for (const build of [kinds.he, kinds.noturno]) {
        assert.deepEqual(await run(build({ valorBrutoManual: 1000, irPorVerba: { gaj: false } })), await run(build({ valorBrutoManual: 1000 })));
    }
});

test('IR por verba: dados salvos guardam só o que foi retirado', () => {
    assert.deepEqual(normalizeBaseIncomeTax({ gaj: false, funcao: true, grat: 'x' }), { gaj: false });
    for (const value of [null, [], 'x', {}, { gaj: true }]) assert.equal(normalizeBaseIncomeTax(value), undefined);
    assert.equal(untaxedShare([{ key: 'a', valor: 0, selecionado: true }], { a: false }), 0);
    const saved = { ...state, ...kinds.he({ irPorVerba: { gaj: false, funcao: true } }), ...kinds.noturno(), ...kinds.ocupacional({ irPorVerba: { gaj: false } }) };
    const restored = hydrateCalculatorState(JSON.parse(JSON.stringify(stripCalculatedFieldsFromCalculatorState(saved as CalculatorState))));
    assert.deepEqual(restored.overtimeEntries[0].irPorVerba, { gaj: false });
    assert.equal('irPorVerba' in restored.nightShiftEntries![0], false);
    assert.deepEqual(restored.occupationalPayEntries![0].irPorVerba, { gaj: false });
});

const text = (node: ReactTestInstance | string): string => typeof node === 'string' ? node : node.children.map(text).join('');
const items = [{ key: 'vencimento', label: 'Vencimento', valor: 6000, selecionado: true }, { key: 'gaj', label: 'GAJ', valor: 3000, selecionado: true },
    { key: 'funcao', label: 'FC/CJ', valor: 0, selecionado: true }];
const mount = (render: (entry: any, save: (patch: any) => void) => React.ReactElement, initial: any) => {
    let current = initial;
    const Wrapper = () => { const [entry, setEntry] = useState(initial); current = entry; return render(entry, patch => setEntry((old: any) => ({ ...old, ...patch }))); };
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<Wrapper />); });
    const click = (label: string) => act(() => tree.root.findAllByType('button').find(node => text(node).includes(label))!.props.onClick());
    const box = (label: string) => tree.root.findAllByType('input').find(node => node.props['aria-label'] === label);
    const toggle = (label: string, checked: boolean) => act(() => box(label)!.props.onChange({ target: { checked } }));
    return { tree, click, box, toggle, current: () => current, status: () => tree.root.findAll(node => node.type === 'p' && node.props.role === 'status').map(text).join('') };
};
const base = { id: 'a', isEA: false, excluirIR: false };
const cards = {
    he: mountable((entry, save) => <OvertimeCard entry={entry} updateEntry={(_, patch) => save(patch)} functionKeys={[]} baseItems={items}
        styles={styles} competenciaReferencia="2026-11" courtConfig={config} />, { ...base, qtd50: 1, qtd100: 0 }),
    noturno: mountable((entry, save) => <NightShiftCard entry={entry} updateEntry={(_, patch) => save(patch)}
        calculated={{ composicaoBase: items } as any} styles={styles} competenciaReferencia="2026-11" courtConfig={config} />, { ...base, horasRelogio: 1 }),
    periculosidade: mountable((entry, save) => <DangerPayCard entryId="a" courtConfig={config} styles={styles as any}
        state={{ ...state, occupationalPayEntries: [entry], occupationalPayMemories: [{ status: 'ready', entryId: 'a', composicaoBase: items }] } as any}
        update={(_, entries) => save(entries![0])} />, { id: 'a', modality: 'danger', dangerNoPssOption: true }),
};
function mountable(render: Parameters<typeof mount>[0], initial: any) { return (patch: any = {}) => mount(render, { ...initial, ...patch }); }

test('cards: ajuste só vale ao aplicar, avisa no card fechado e pode ser desfeito', () => {
    for (const [name, open] of Object.entries(cards)) {
        const card = open();
        assert.equal(card.status(), '', name);
        card.click('Personalizar cálculo');
        assert.equal(card.box('IR: GAJ')!.props.checked, true, name);
        assert.equal(card.box('IR: FC/CJ'), undefined, `${name}: verba sem valor não mostra IR`);
        assert.equal(card.tree.root.findAllByType('input').some(node => /^(PSS|Previdência)/.test(node.props['aria-label'] ?? '')), false);
        card.toggle('IR: GAJ', false);
        assert.match(text(card.tree.root), /alterado/);
        assert.equal(card.current().irPorVerba, undefined, `${name}: rascunho não altera a simulação`);
        card.click('Cancelar');
        assert.equal(card.current().irPorVerba, undefined);
        card.click('Personalizar cálculo'); card.toggle('IR: GAJ', false); card.click('Aplicar');
        assert.deepEqual(card.current().irPorVerba, { gaj: false }, name);
        assert.match(card.status(), /IR retirado por você nesta parcela: GAJ\./, name);
        card.click('Personalizar cálculo'); card.click('Restaurar IR padrão'); card.click('Aplicar');
        assert.equal(card.current().irPorVerba, undefined, name);
        act(() => card.tree.unmount());
    }
});

test('cards: sem incidência e valor informado explicam por que não há IR por verba', () => {
    for (const [patch, message] of [[{ excluirIR: true }, /está sem IR em Ajustar tributação/], [{ valorBrutoManual: 10 }, /valor bruto informado/]] as const) {
        const card = cards.noturno({ ...patch, irPorVerba: { gaj: false } });
        assert.equal(card.status(), '');
        card.click('Personalizar cálculo');
        assert.equal(card.box('IR: GAJ'), undefined);
        assert.match(text(card.tree.root), message);
        act(() => card.tree.unmount());
    }
    const byFunction = cards.he({ usarSubstituicaoFuncao: true });
    byFunction.click('Personalizar cálculo');
    assert.ok(byFunction.box('IR: FC/CJ'), 'na substituição, a FC/CJ vale por função mesmo sem função titular');
    act(() => byFunction.tree.unmount());
});
