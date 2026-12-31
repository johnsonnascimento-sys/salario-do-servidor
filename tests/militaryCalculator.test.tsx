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
        window: { requestAnimationFrame: () => 0, cancelAnimationFrame() {}, scrollTo() {}, matchMedia: () => ({ matches: false, ...events }), setTimeout, clearTimeout, ...events },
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
    const button = (name: string) => content().findAllByType('button').find(item => textOf(item) === name || item.props['aria-label'] === name)!;

    assert.deepEqual(navigation().props.sections.map((section: { label: string }) => section.label), [
        'Competência', 'Dados básicos', 'Vantagens pessoais', 'Benefícios', 'Gratificações e adicionais',
        'Previdência e assistência médica', 'Imposto de Renda', 'Créditos Eventuais', 'Descontos', 'Observações/Notas', 'Resultado',
    ]);
    assert.equal(MILITARY_SECTIONS.length, MILITARY_STEP.result + 1);

    await act(async () => patch({ anoRef: 2026, mesRef: 'NOVEMBRO' }));
    await act(async () => content().findByProps({ 'aria-label': 'Mês da folha' }).props.onChange({ target: { value: 'DEZEMBRO' } }));
    assert.equal(navigation().props.badges[MILITARY_STEP.competence].label, 'DEZ/2026');

    // Dados básicos em 3 colunas: Quadro, Posto com valor da competência (R$) e Pro labore.
    await goTo(MILITARY_STEP.basic);
    assert.equal(content().findByProps({ 'aria-label': 'Quadro ou categoria' }).props.value, 'praca');
    const rankSelect = content().findByProps({ 'aria-label': 'Posto ou graduação' });
    const soldadoOption = rankSelect.findAllByType('option').find(opt => opt.props.value === 'Soldado')!;
    assert.match(textOf(soldadoOption), /R\$\s*2\.486,11/);
    await act(async () => rankSelect.props.onChange({ target: { value: 'Soldado' } }));

    // Selecionar Oficial e Pro labore exibe a função no roleSummary do sidebar.
    await act(async () => content().findByProps({ 'aria-label': 'Quadro ou categoria' }).props.onChange({ target: { value: 'oficial' } }));
    await act(async () => content().findByProps({ 'aria-label': 'Posto ou graduação' }).props.onChange({ target: { value: 'Coronel' } }));
    await act(async () => content().findByProps({ 'aria-label': 'Função de direção ou comando' }).props.onChange({ target: { value: 'batalhao_centro' } }));
    assert.match(textOf(tree.root.findByProps({ 'aria-label': 'Resumo em tempo real do contracheque' })), /Comandante de Batalhão/);

    // Voltar para Praça limpa o pro labore automaticamente.
    await act(async () => content().findByProps({ 'aria-label': 'Quadro ou categoria' }).props.onChange({ target: { value: 'praca' } }));
    await act(async () => content().findByProps({ 'aria-label': 'Posto ou graduação' }).props.onChange({ target: { value: 'Soldado' } }));
    assert.equal(latest.effectiveState.military?.functionCode, '');

    await goTo(MILITARY_STEP.personalAdvantages);
    await act(async () => content().findByProps({ id: 'military-service-periods' }).props.onChange({ target: { value: '1' } }));
    await goTo(MILITARY_STEP.notes);
    await act(async () => content().findByType('textarea').props.onChange({ target: { value: 'conferir contracheque' } }));
    await goTo(MILITARY_STEP.personalAdvantages);
    assert.equal(content().findByProps({ id: 'military-service-periods' }).props.value, 1);
    // Permite mais de 9 quinquênios sem teto artificial.
    await act(async () => content().findByProps({ id: 'military-service-periods' }).props.onChange({ target: { value: '10' } }));
    assert.equal(content().findByProps({ id: 'military-service-periods' }).props.value, 10);
    await act(async () => content().findByProps({ id: 'military-service-periods' }).props.onChange({ target: { value: '1' } }));

    // Accordions estruturados nas etapas Previdência e Imposto de Renda.
    await goTo(MILITARY_STEP.pension);
    assert.ok(content().findByProps({ 'aria-label': 'Contribuições previdenciárias' }));
    await goTo(MILITARY_STEP.incomeTax);
    assert.ok(content().findByProps({ 'aria-label': 'Descontos de Imposto de Renda' }));

    const sidebar = () => textOf(tree.root.findByProps({ 'aria-label': 'Resumo em tempo real do contracheque' }));
    for (const label of ['Salvar', 'PDF', 'Excel', 'Contracheques', 'Limpar', 'Ver demonstrativo completo']) assert.match(sidebar(), new RegExp(label));
    await goTo(MILITARY_STEP.result);
    const result = textOf(content());
    assert.match(result, /6\.006,50/);
    for (const label of ['Resultado estimado', 'Detalhamento', 'Memória de cálculo e fontes', 'Previdência militar', 'Contribuição CBPM']) assert.match(result, new RegExp(label, 'i'));
    assert.doesNotMatch(result, /PSS|sem diárias/);

    // Créditos eventuais: atalho inclui lançamento, marcador conta, remoção exibe toast Desfazer e restaura.
    const net = latest.effectiveState.liquido;
    const thirteenth = courtConfig.militaryPayroll!.thirteenth!.label;
    await goTo(MILITARY_STEP.credits);
    assert.ok(content().findAllByType('button').some(item => textOf(item) === 'Adicionar crédito'));
    await act(async () => button(thirteenth).props.onClick());
    assert.equal(navigation().props.badges[MILITARY_STEP.credits].label, '1');
    assert.ok(latest.effectiveState.liquido > net);
    await act(async () => button(`Remover ${thirteenth}`).props.onClick());
    assert.equal(navigation().props.badges[MILITARY_STEP.credits], undefined);
    assert.equal(latest.effectiveState.liquido, net);
    // Toast Desfazer restaura o 13º.
    const undoBtn = tree.root.findAllByType('button').find(item => textOf(item) === 'Desfazer')!;
    await act(async () => undoBtn.props.onClick());
    assert.equal(navigation().props.badges[MILITARY_STEP.credits].label, '1');
    assert.ok(latest.effectiveState.liquido > net);
    await act(async () => button(`Remover ${thirteenth}`).props.onClick());

    // Cards de 13º e terço: parcelas, "Personalizar cálculo" com rascunho, Cancelar e Aplicar.
    const press = async (label: string) => act(async () => button(label).props.onClick());
    const boxes = () => content().findAllByType('input').filter(item => item.props.type === 'checkbox');
    const box = (label: string) => boxes().find(item => textOf(item.parent!).startsWith(label))!;
    await press(thirteenth);
    assert.deepEqual([box('Receber 1ª parte').props.checked, box('Receber 1ª parte').props.disabled], [true, true]);
    await act(async () => box('Receber 2ª parte').props.onChange({ target: { checked: true } }));
    assert.equal(latest.effectiveState.military!.thirteenth!.advanceReceived, 0);
    assert.match(textOf(content()), /13º inteiro nesta folha/);
    const whole = latest.effectiveState.liquido;
    await press('Personalizar cálculo');
    await act(async () => box('Padrão').props.onChange({ target: { checked: false } }));
    assert.equal(latest.effectiveState.liquido, whole);
    await press('Cancelar');
    assert.equal(latest.effectiveState.military!.thirteenth!.included, undefined);
    await press('Personalizar cálculo');
    await act(async () => box('Padrão').props.onChange({ target: { checked: false } }));
    await press('Aplicar ajustes');
    assert.equal(latest.effectiveState.military!.thirteenth!.included!.padrao, false);
    assert.ok(latest.effectiveState.liquido < whole);
    await press(`Remover ${thirteenth}`);

    // As linhas fecham com o motor, também com extras, rubricas avulsas e descontos legados.
    await act(async () => patch({
        military: {
            ...latest.effectiveState.military!,
            payMode: 'natalina_2',
            dutyShifts: 2,
            delegatedActivity: 100,
            otherDiscounts: 50.25,
            manualRubrics: [
                { id: 'c1', tipo: 'C', descricao: 'Diferença', valor: 120, incideIR: true, incidePrevidencia: false, incideAssistenciaMedica: false },
                { id: 'd1', tipo: 'D', descricao: 'Consignado', valor: 80.5, incideIR: false, incidePrevidencia: false, incideAssistenciaMedica: false },
            ],
        },
    }));
    const { effectiveState, resultRows, calculatedState } = latest;
    const sum = (type: 'C' | 'D') => resultRows.filter(row => row.type === type).reduce((total, row) => total + cents(row.value), 0);
    assert.equal(sum('C'), cents(effectiveState.totalBruto));
    assert.equal(sum('D'), cents(effectiveState.totalDescontos));
    assert.equal(sum('C') - sum('D'), cents(effectiveState.liquido));
    assert.ok(effectiveState.incomeTaxMemory?.thirteenth);

    // O holerite salvo conserva as escolhas, rubricas avulsas e memória.
    const snapshot = JSON.parse(JSON.stringify(buildCalculatorSnapshot(effectiveState, calculatedState)));
    const restored = hydrateCalculatorState(snapshot);
    assert.deepEqual(withMilitaryDefaults(restored, courtConfig).military, JSON.parse(JSON.stringify(effectiveState.military)));
    assert.deepEqual([restored.cargo, restored.padrao, restored.observacoes], ['praca', 'Soldado', 'conferir contracheque']);
    const labels = buildPayslipHeaderFields({ ...restored, ...snapshot }, null, { orgName: agency.name }).map(([label]) => label);
    assert.deepEqual(labels, ['Órgão', 'Posto / Graduação', 'Previdência', 'Dependentes (IR)', 'Tabela: Previdência militar', 'Tabela: Imposto de Renda']);
    assert.ok(militaryAuditRows(snapshot).length > 5);

    act(() => tree.unmount());
    restore();
});

test('a navegação por hash abre a etapa correta e o aviso de abate-teto fica só em Descontos e Resultado', async () => {
    const restore = installBrowserStubs();
    let tree!: ReturnType<typeof create>;
    await act(async () => {
        tree = create(
            <MemoryRouter initialEntries={['/simulador/pmesp#descontos']}>
                <Harness />
            </MemoryRouter>,
        );
    });
    const navigation = () => tree.root.findByType(CalculatorNavigation);
    assert.equal(navigation().props.step, MILITARY_STEP.discounts);

    // Acima do subteto: badge '!' em Descontos e card #abate-teto-card em Descontos.
    await act(async () => patch({
        anoRef: 2026,
        mesRef: 'DEZEMBRO',
        cargo: 'oficial',
        padrao: 'Comandante-Geral',
        military: { ...latest.effectiveState.military!, functionCode: 'casa_militar', servicePeriods: 9 },
    }));
    assert.equal(navigation().props.badges[MILITARY_STEP.discounts].label, '!');
    assert.ok(tree.root.findByProps({ id: 'abate-teto-card' }));

    // Em Competência não exibe alerta de abate-teto.
    await act(async () => navigation().props.onChange(MILITARY_STEP.competence));
    assert.equal(tree.root.findAllByProps({ id: 'abate-teto-card' }).length, 0);
    assert.doesNotMatch(textOf(tree.root.findByProps({ 'data-calculator-content': true })), /Revisar em Descontos/);

    // Em Resultado exibe aviso com botão 'Revisar em Descontos'.
    await act(async () => navigation().props.onChange(MILITARY_STEP.result));
    const reviewBtn = tree.root.findAllByType('button').find(item => textOf(item) === 'Revisar em Descontos');
    assert.ok(reviewBtn);
    await act(async () => reviewBtn!.props.onClick());
    assert.equal(navigation().props.step, MILITARY_STEP.discounts);

    act(() => tree.unmount());
    restore();
});

test('pensão alimentícia em Descontos e mês do serviço em Benefícios', async () => {
    const restore = installBrowserStubs();
    let tree!: ReturnType<typeof create>;
    await act(async () => { tree = create(<MemoryRouter><Harness /></MemoryRouter>); });
    await act(async () => patch({ anoRef: 2026, mesRef: 'JANEIRO', cargo: 'praca', padrao: 'Cabo' }));
    const goTo = async (step: number) => { await act(async () => tree.root.findByType(CalculatorNavigation).props.onChange(step)); };
    const content = () => tree.root.findByProps({ 'data-calculator-content': true });
    const change = async (node: ReactTestInstance, value: string) => { await act(async () => node.props.onChange({ target: { value } })); };

    // A simulação nova supõe serviço no mês anterior e o acompanha até a pessoa escolher outro.
    await goTo(MILITARY_STEP.benefits);
    const month = () => content().findByProps({ type: 'month' });
    assert.equal(month().props.value, '2025-12');
    assert.match(textOf(content()), /R\$\s37,02/);
    await act(async () => patch({ mesRef: 'FEVEREIRO' }));
    assert.equal(month().props.value, '2026-01');
    await change(month(), '2025-12');
    assert.equal(latest.effectiveState.military?.mealServiceCompetence, '2025-12');

    await goTo(MILITARY_STEP.discounts);
    const before = latest.effectiveState.irMensal;
    await act(async () => content().findByProps({ id: 'lancamento-pensao' }).props.onClick());
    const editor = () => content().findByProps({ id: 'lancamento-pensao-editor' });
    // Nasce em percentual, como o card da JMU; o holerite pode ser lançado como valor fixo.
    assert.equal(latest.effectiveState.military?.alimony?.percent, 30);
    await act(async () => editor().findByProps({ type: 'radio', value: 'fixo' }).props.onChange());
    await change(editor().findByProps({ inputMode: 'decimal' }), '900');
    assert.equal(latest.effectiveState.irMensal, before);
    assert.ok(latest.effectiveState.militaryMemory?.pendingWarnings?.some(text => /Pensão alimentícia: informe se ela deve ser deduzida/.test(text)));
    await change(editor().findByType('select'), 'sim');
    assert.ok(latest.effectiveState.irMensal < before);
    assert.equal(latest.effectiveState.militaryMemory?.pendingWarnings, undefined);
    assert.ok(latest.resultRows.some(row => row.label === 'Pensão alimentícia' && row.value === 900 && row.type === 'D'));

    await act(async () => editor().findByProps({ type: 'radio', value: 'percentual' }).props.onChange());
    const alimony = () => latest.effectiveState.militaryMemory!.alimony!;
    const full = alimony().amount;
    // O pagador trunca a pensão em centavos.
    assert.equal(full, Math.floor(Math.round(alimony().composition!.base * 100) * 0.3 + 1e-6) / 100);
    const button = (text: string) => editor().findAll(node => node.type === 'button' && textOf(node).includes(text))[0];
    await act(async () => button('Personalizar cálculo').props.onClick());
    assert.match(textOf(editor()), /Composição da base da pensão/);
    const first = () => editor().findAllByProps({ type: 'checkbox' })[0];
    await act(async () => first().props.onChange({ target: { checked: false } }));
    assert.equal(alimony().amount, full, 'só vale depois de aplicar');
    await act(async () => button('Aplicar ajustes').props.onClick());
    assert.equal(latest.effectiveState.military?.alimony?.included?.padrao, false);
    assert.ok(alimony().amount < full);

    await act(async () => tree.unmount());
    restore();
});

test('a competência oferece só meses com regra e a busca leva ao cartão certo', () => {
    const months = availableMilitaryCompetences(courtConfig, 2026);
    assert.ok(months.includes('2026-12') && !months.includes('2024-01'));

    const state = withMilitaryDefaults(INITIAL_STATE, courtConfig);
    const index = buildMilitarySearchIndex(courtConfig, state);
    const find = (query: string) => searchCalculator(index, query)[0]?.destination;
    assert.deepEqual(find('patente'), { kind: 'element', step: MILITARY_STEP.basic, elementId: 'dados-principais' });
    assert.deepEqual(find('pro labore'), { kind: 'element', step: MILITARY_STEP.basic, elementId: 'pro-labore' });
    assert.deepEqual(find('pensão alimentícia'), { kind: 'element', step: MILITARY_STEP.discounts, elementId: 'lancamento-pensao' });
    assert.deepEqual(find('consignado'), { kind: 'element', step: MILITARY_STEP.discounts, elementId: 'descontos' });
    assert.deepEqual(find('dependentes'), { kind: 'element', step: MILITARY_STEP.incomeTax, elementId: 'dependentes-ir' });
    assert.deepEqual(find('abate teto'), { kind: 'element', step: MILITARY_STEP.discounts, elementId: 'abate-teto-card' });

    const [excluded] = courtConfig.militaryPayroll!.duty_shift!.excluded_padroes;
    assert.ok(!militaryEvents(courtConfig.militaryPayroll!, { ...state, padrao: excluded }).some(event => event.id === 'jornada'));
    assert.equal(withMilitaryDefaults(INITIAL_STATE, null), INITIAL_STATE);
});
