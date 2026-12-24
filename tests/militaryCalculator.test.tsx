import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { act, create, type ReactTestInstance } from 'react-test-renderer';
import { CalculatorNavigation } from '../src/components/Calculator/CalculatorNavigation';
import { MilitaryCalculator } from '../src/components/Calculator/MilitaryCalculator';
import { buildMilitarySearchIndex, MILITARY_SECTIONS, MILITARY_STEP, militaryEvents } from '../src/components/Calculator/militarySections';
import { searchCalculator } from '../src/components/Calculator/calculatorSearchIndex';
import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { useCalculatorState } from '../src/hooks/calculator/useCalculatorState';
import { availableMilitaryCompetences, withMilitaryDefaults } from '../src/services/agency/adapters/militaryStateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { INITIAL_STATE } from '../src/types';
import { buildCalculatorSnapshot, hydrateCalculatorState } from '../src/utils/calculatorState';
import { buildPayslipHeaderFields } from '../src/utils/exportHeader';
import { militaryAuditRows } from '../src/utils/militaryPayslip';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const courtConfig = mapEffectiveConfigToCourtConfig(militaryEffectiveConfig(path => readFileSync(path, 'utf8')) as any);
const agency = { slug: courtConfig.orgSlug!, name: courtConfig.orgName!, type: '' };
const engine = new AgencyCalculationEngine();

let latest: ReturnType<typeof useCalculatorResults>;
let patch: ReturnType<typeof useCalculatorState>['updateMany'];

/** Mesma ligação de estado, cálculo e tela feita por `useCalculator` e pela página. */
function Harness() {
    const { state: formState, update, updateMany } = useCalculatorState();
    const state = React.useMemo(() => withMilitaryDefaults(formState, courtConfig), [formState]);
    latest = useCalculatorResults(state, engine, courtConfig, agency);
    patch = updateMany;
    return (
        <MilitaryCalculator courtConfig={courtConfig} agencyName={agency.name} state={latest.effectiveState} resultRows={latest.resultRows}
            calculationStatus={latest.calculationStatus} calculationError={latest.calculationError} resultMessage="Calculando..."
            update={update} updateMany={updateMany} barHeight={72}
            actions={{ canSaveOrExport: true, savingPayslip: false, onExportPDF() {}, onExportExcel() {}, onSavePayslip() {}, onOpenPayslips() {}, onClearCalculator() {} }} />
    );
}

/** Só o que os componentes compartilhados tocam fora do React. */
function installBrowserStubs() {
    const events = { addEventListener() {}, removeEventListener() {} };
    const stubs: Record<string, unknown> = {
        window: { requestAnimationFrame: () => 0, scrollTo() {}, matchMedia: () => ({ matches: false, ...events }), setTimeout, clearTimeout, ...events },
        document: { body: { style: {} }, documentElement: { style: {} }, activeElement: null, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], ...events },
        fetch: () => new Promise(() => {}),
    };
    const previous = Object.fromEntries(Object.keys(stubs).map(key => [key, (globalThis as any)[key]]));
    Object.assign(globalThis, stubs);
    return () => { Object.assign(globalThis, previous); };
}

const textOf = (node: ReactTestInstance): string => node.children.map(child => typeof child === 'string' ? child : textOf(child)).join('');
const cents = (value: number) => Math.round(value * 100);

test('a folha militar segue as etapas, o resumo e o resultado da folha federal', async () => {
    const restore = installBrowserStubs();
    let tree!: ReturnType<typeof create>;
    await act(async () => { tree = create(<MemoryRouter><Harness /></MemoryRouter>); });
    const navigation = () => tree.root.findByType(CalculatorNavigation);
    const goTo = async (step: number) => { await act(async () => navigation().props.onChange(step)); };
    const content = () => tree.root.findByProps({ 'data-calculator-content': true });
    const selects = () => content().findAllByType('select');
    const button = (name: string) => content().findAllByType('button').find(item => textOf(item) === name || item.props['aria-label'] === name)!;

    assert.deepEqual(navigation().props.sections.map((section: { label: string }) => section.label), [
        'Competência', 'Dados básicos', 'Vantagens pessoais', 'Benefícios', 'Gratificações e adicionais',
        'Previdência e assistência médica', 'Imposto de Renda', 'Créditos Eventuais', 'Descontos', 'Observações/Notas', 'Resultado',
    ]);
    assert.equal(MILITARY_SECTIONS.length, MILITARY_STEP.result + 1);

    await act(async () => patch({ anoRef: 2026, mesRef: 'NOVEMBRO' }));
    await act(async () => content().findByProps({ 'aria-label': 'Mês da folha' }).props.onChange({ target: { value: 'DEZEMBRO' } }));
    assert.equal(navigation().props.badges[MILITARY_STEP.competence].label, 'DEZ/2026');
    await goTo(MILITARY_STEP.basic);
    await act(async () => selects()[0].props.onChange({ target: { value: 'praca|Soldado' } }));
    await goTo(MILITARY_STEP.personalAdvantages);
    await act(async () => selects()[0].props.onChange({ target: { value: '1' } }));
    await goTo(MILITARY_STEP.notes);
    await act(async () => content().findByType('textarea').props.onChange({ target: { value: 'conferir holerite' } }));
    await goTo(MILITARY_STEP.personalAdvantages);
    assert.equal(selects()[0].props.value, 1);

    const sidebar = () => textOf(tree.root.findByProps({ 'aria-label': 'Resumo em tempo real do holerite' }));
    for (const label of ['Salvar', 'PDF', 'Excel', 'Holerites', 'Limpar', 'Ver demonstrativo completo']) assert.match(sidebar(), new RegExp(label));
    await goTo(MILITARY_STEP.result);
    const result = textOf(content());
    assert.match(result, /6\.006,50/);
    for (const label of ['Resultado estimado', 'Detalhamento', 'Memória de cálculo e fontes', 'Previdência militar']) assert.match(result, new RegExp(label, 'i'));
    assert.doesNotMatch(result, /PSS|sem diárias/);

    // Créditos eventuais: o atalho inclui o lançamento, o marcador conta e a remoção devolve o valor anterior.
    const net = latest.effectiveState.liquido;
    const thirteenth = courtConfig.militaryPayroll!.thirteenth!.label;
    await goTo(MILITARY_STEP.credits);
    await act(async () => button(thirteenth).props.onClick());
    assert.equal(navigation().props.badges[MILITARY_STEP.credits].label, '1');
    assert.ok(latest.effectiveState.liquido > net);
    assert.equal(button(courtConfig.militaryPayroll!.vacation!.label).props.disabled, true);
    await act(async () => button(`Remover ${thirteenth}`).props.onClick());
    assert.equal(navigation().props.badges[MILITARY_STEP.credits], undefined);
    assert.equal(latest.effectiveState.liquido, net);

    // As linhas fecham com o motor, também com extras e descontos.
    await act(async () => patch({ military: { ...latest.effectiveState.military!, payMode: 'natalina_2', dutyShifts: 2, delegatedActivity: 100, otherDiscounts: 50.25 } }));
    const { effectiveState, resultRows, calculatedState } = latest;
    const sum = (type: 'C' | 'D') => resultRows.filter(row => row.type === type).reduce((total, row) => total + cents(row.value), 0);
    assert.equal(sum('C'), cents(effectiveState.totalBruto));
    assert.equal(sum('D'), cents(effectiveState.totalDescontos));
    assert.equal(sum('C') - sum('D'), cents(effectiveState.liquido));

    // O holerite salvo conserva as escolhas e a memória, e o cabeçalho exportado não usa campos federais.
    const snapshot = JSON.parse(JSON.stringify(buildCalculatorSnapshot(effectiveState, calculatedState)));
    const restored = hydrateCalculatorState(snapshot);
    assert.deepEqual(withMilitaryDefaults(restored, courtConfig).military, JSON.parse(JSON.stringify(effectiveState.military)));
    assert.deepEqual([restored.cargo, restored.padrao, restored.observacoes], ['praca', 'Soldado', 'conferir holerite']);
    const labels = buildPayslipHeaderFields({ ...restored, ...snapshot }, null, { orgName: agency.name }).map(([label]) => label);
    assert.deepEqual(labels, ['Órgão', 'Posto / Graduação', 'Previdência', 'Dependentes (IR)']);
    assert.ok(militaryAuditRows(snapshot).length > 5);

    act(() => tree.unmount());
    restore();
});

test('a competência oferece só meses com regra e a busca leva ao cartão certo', () => {
    const months = availableMilitaryCompetences(courtConfig, 2026);
    assert.ok(months.includes('2026-12') && !months.includes('2024-01'));

    const state = withMilitaryDefaults(INITIAL_STATE, courtConfig);
    const index = buildMilitarySearchIndex(courtConfig, state);
    const find = (query: string) => searchCalculator(index, query)[0]?.destination;
    assert.deepEqual(find('patente'), { kind: 'element', step: MILITARY_STEP.basic, elementId: 'dados-principais' });
    assert.deepEqual(find('consignado'), { kind: 'element', step: MILITARY_STEP.discounts, elementId: 'lancamento-outros' });
    assert.deepEqual(find('dependentes'), { kind: 'element', step: MILITARY_STEP.incomeTax, elementId: 'dependentes-ir' });

    const [excluded] = courtConfig.militaryPayroll!.duty_shift!.excluded_padroes;
    assert.ok(!militaryEvents(courtConfig.militaryPayroll!, { ...state, padrao: excluded }).some(event => event.id === 'jornada'));
    assert.equal(withMilitaryDefaults(INITIAL_STATE, null), INITIAL_STATE);
});
