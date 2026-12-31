import { getPensionErrorFeedback } from '../src/utils/pensionFeedback';
import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { create, act } from 'react-test-renderer';
import { INITIAL_STATE, CalculatorState, PrevidenciaComplementarConfig } from '../src/types';
import { useFunprespForm } from '../src/components/Calculator/hooks/useFunprespForm';
import { DynamicPayrollTaxSection } from '../src/components/Calculator/DynamicPayrollTaxSection';
import { DynamicPayrollBaseSection } from '../src/components/Calculator/DynamicPayrollBaseSection';
import { ActionFooter } from '../src/components/Calculator/ActionFooter';
import { PensionRegimeSelect, pensionRegimeGroup } from '../src/components/Calculator/PensionRegimeSelect';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';
import { PensionParticipationSelect } from '../src/components/Calculator/PensionParticipationSelect';
import { PensionRetroForm } from '../src/components/Calculator/PensionRetroForm';
import { ResultsSummary } from '../src/components/Calculator/ResultsSummary';

// Deliberately synthetic parameters: tests must not define official rules.
const config: PrevidenciaComplementarConfig = {
    enabled: true, scope: 'teste', baseRule: 'excedente_teto_rgps', includeThirteenth: true,
    sponsoredRate: { min: .02, max: .04, step: .01, defaultRpc: .03 },
    linkedRate: { min: .05, max: .07, step: .01 },
    facultativeRate: { minIfPositive: .001, default: 0 },
    incidenceRules: { fc: true, gas: true, gae: true, aqTreino: true },
    urpByCompetence: { '2025-11': 7, '2026-06': 8 },
    urpSourcesByCompetence: { '2025-11': 'fonte sintética', '2026-06': 'fonte sintética' }, minimumUrpUnits: 3,
};
const state = (patch: Partial<CalculatorState> = {}): CalculatorState => ({ ...INITIAL_STATE, mesRef: 'SETEMBRO', anoRef: 2026, ...patch });
const renderTaxSection = (props: Omit<React.ComponentProps<typeof DynamicPayrollTaxSection>, 'activeSection' | 'resultRows' | 'abonoGrossLines'> &
    Partial<Pick<React.ComponentProps<typeof DynamicPayrollTaxSection>, 'activeSection' | 'resultRows' | 'abonoGrossLines'>>) =>
    React.createElement(DynamicPayrollTaxSection, { activeSection: 'pension', resultRows: [], abonoGrossLines: [], ...props });
const renderHook = (input: CalculatorState) => {
    const calls: Array<[keyof CalculatorState, any]> = [];
    let result: ReturnType<typeof useFunprespForm>;
    const Harness = () => { result = useFunprespForm({ state: input, previdenciaComplementar: config, update: (key, value) => calls.push([key, value]) }); return null; };
    let tree;
    act(() => { tree = create(React.createElement(Harness)); });
    return { get value() { return result!; }, calls, tree };
};

test('trocar enquadramento RPPS preserva adesão e opções independentes', () => {
    const hook = renderHook(state());
    assert.equal(hook.value.showFunprespSection, true);
    hook.value.handleRegimePrevChange('rpc');
    assert.deepEqual(hook.calls, [['regimePrev', 'rpc']]);
    hook.tree.unmount();
});
test('participação vinculada usa grade configurada e URP de referência com fonte', () => {
    const hook = renderHook(state({ funprespParticipacao: 'vinculado', funprespAliq: .06, funprespVinculadaInicio: '2025-07', funprespBaseIntegral: 500 }));
    assert.deepEqual(hook.value.funprespNormalOptions, [.05, .06, .07]);
    assert.equal(hook.value.funprespValidationError, null);
    hook.tree.unmount();
    const missing = renderHook(state({ funprespParticipacao: 'vinculado', funprespAliq: .06, funprespVinculadaInicio: '2026-07', funprespBaseIntegral: 500 }));
    assert.match(missing.value.funprespValidationError!, /URP.*2026-07/);
    missing.tree.unmount();
});
test('patrocinada sem teto mostra erro e facultativa sem teto artificial é aceita', () => {
    const invalid = renderHook(state({ funprespParticipacao: 'patrocinado', funprespAliq: .03 }));
    assert.match(invalid.value.funprespValidationError!, /RPPS com teto/);
    invalid.tree.unmount();
    const valid = renderHook(state({ regimePrev: 'rpc', funprespParticipacao: 'patrocinado', funprespAliq: .03, funprespFacul: .123456 }));
    assert.equal(valid.value.funprespValidationError, null);
    valid.tree.unmount();
});
test('UI oferece modalidades e opções opt-in com confirmação de simulação antiga', () => {
    const calls: any[] = [];
    const input = state({ regimePrev: 'rpc', funprespParticipacao: 'patrocinado', funprespRevisarOpcoes: true });
    const tree = create(renderTaxSection({ styles: {}, state: input, update: (key, value) => calls.push([key, value]), handleRegimePrevChange: () => {}, showFunprespSection: true, previdenciaComplementar: config, funprespNormalOptions: [.02, .03, .04], handleFunprespParticipacaoChange: () => {} }));
    assert.equal(tree.root.findAllByType('option').some(option => option.props.value === 'vinculado'), true);
    assert.equal(tree.root.findAllByType('input').filter(input => input.props.type === 'checkbox').every(input => !input.props.checked), true);
    const confirm = tree.root.findAllByType('button').find(button => button.children.join('') === 'Confirmar opções da Funpresp');
    act(() => confirm!.props.onClick());
    assert.deepEqual(calls, [['funprespRevisarOpcoes', false]]);
    tree.unmount();
});
test('rubrica histórica oferece cadastramento de competência sem preencher dados históricos automaticamente', () => {
    const calls: any[] = [];
    const tree = create(React.createElement(PensionRetroForm, { state: state({ rubricasExtras: [{ id: 'retro', descricao: 'Retroativo', tipo: 'C', valor: 100, incideIR: false, incidePSS: false, isEA: false, incideFunpresp: true, funprespCompetenciaSeparada: true }] }), styles: {}, pssTableOptions: [], update: (key, value) => calls.push([key, value]) }));
    const add = tree.root.findAllByType('button').find(button => button.children.join('') === 'Adicionar competência');
    assert.ok(add);
    act(() => add!.props.onClick());
    assert.equal(calls[0][0], 'pensionRetroEntries');
    assert.equal(calls[0][1][0].competencia, '');
    assert.deepEqual(calls[0][1][0].vinculos, []);
    assert.equal(calls[0][1][0].regimePrev, undefined);
    assert.equal(calls[0][1][0].participacao, undefined);
    tree.unmount();
});

test('modalidade incompatível fica bloqueada sem alerta ou botão de resolução', () => {
 const calls: any[] = [];
 const tree = create(renderTaxSection({ styles: {}, state: state({funprespParticipacao:'patrocinado'}), update:()=>{},
 handleRegimePrevChange:value=>calls.push(value), showFunprespSection:true, previdenciaComplementar:config, funprespNormalOptions:[.03],
 handleFunprespParticipacaoChange:()=>{}, selectionRequired:true }));
 assert.equal(tree.root.findAllByType('option').find(o=>o.props.value==='patrocinado')?.props.disabled,true);
 assert.equal(tree.root.findAllByType('button').every(button => button.props['aria-controls']),true);
 assert.equal(tree.root.findAllByType('dialog').length,0);
 assert.equal(tree.root.findAllByProps({role:'alert'}).length,0);
 assert.deepEqual(calls,[]);tree.unmount();
});

test('rodapé mostra a causa completa do erro e mantém salvar/exportar bloqueados', () => {
 const detail='Previdência: informe a apuração do retroativo por competência, sem alíquota marginal atual.';
 const tree=create(React.createElement(ActionFooter,{state:state(),calculationReady:false,errorDetail:detail,resultMessage:'Cálculo indisponível',onExportPDF:()=>{},onExportExcel:()=>{}}));
 assert.equal(tree.root.findByProps({role:'alert'}).children.join(''),detail);
 assert.equal(tree.root.findAllByType('button').filter(b=>['Exportar PDF/Contracheque','Exportar Excel','Salvar na minha área'].includes(b.props.title)).every(b=>b.props.disabled),true);
 tree.unmount();
});

for (const regime of ['antigo', 'novo_antigo', 'migrado', 'rpc'] as const) {
    test('seletor de dois grupos preserva snapshot e alias: ' + regime, () => {
        const input = state({ regimePrev: regime, funprespParticipacao: 'nao',
            pensionRetroEntries: [{ id: 'historico', competencia: '2025-07', regimePrev: 'migrado' }] });
        const restored = hydrateCalculatorState(JSON.parse(JSON.stringify(stripCalculatedFieldsFromCalculatorState(input))));
        const calls: any[] = [];
        const tree = create(React.createElement(PensionRegimeSelect, { value: restored.regimePrev, onChange: value => calls.push(value) }));
        assert.equal(tree.root.findAllByType('option').length, 2);
        const select = tree.root.findByType('select');
        assert.equal(select.props.value, pensionRegimeGroup(regime));
        act(() => select.props.onChange({ target: { value: select.props.value } }));
        assert.deepEqual(calls, [regime]);
        const hook = renderHook(restored);
        hook.value.handleRegimePrevChange(pensionRegimeGroup(regime));
        assert.deepEqual(hook.calls, []);
        const other = pensionRegimeGroup(regime) === 'antigo' ? 'rpc' : 'antigo';
        hook.value.handleRegimePrevChange(other);
        assert.deepEqual(hook.calls, [['regimePrev', other]]);
        assert.deepEqual(restored.pensionRetroEntries, input.pensionRetroEntries);
        assert.equal(restored.regimePrev, regime);
        hook.tree.unmount(); tree.unmount();
    });
}

test('Dados principais controla PSS sobre FC/CJ e explica a configuração separada da Funpresp', () => {
    const calls: any[] = [];
    const tree = create(React.createElement(DynamicPayrollBaseSection, {
        styles: {}, state: state({ pssSobreFC: true, funcao: 'fc1' }), resultRows: [],
        cargoOptions: [], padroes: [], salaryByCargo: {}, functionKeys: ['fc1'], functionValues: { fc1: 500 },
        noFunctionCode: 'sem', noFunctionLabel: 'Sem função', baseVencimento: 0, gaj: 0, calculationReady: false,
        handleCargoChange: () => {}, update: (key, value) => calls.push([key, value]),
    }));
    const pss = tree.root.findByProps({ type: 'checkbox' });
    const functionSelect = tree.root.findAllByType('select').find(select => select.props.id.endsWith('-funcao'))!;
    assert.equal(pss.parent?.parent, functionSelect.parent);
    assert.equal(pss.props.checked, true);
    act(() => pss.props.onChange({ target: { checked: false } }));
    assert.deepEqual(calls, [['pssSobreFC', false]]);

    const help = tree.root.findByProps({ 'aria-label': 'Explicação sobre cargos, remuneração e PSS sobre FC/CJ' });
    act(() => help.props.onClick());
    const note = tree.root.findByProps({ role: 'note' });
    assert.match(note.findAllByType('p').map(p => p.children.join('')).join(' '), /Funpresp-Jud.*Previdência e abono/);
    const links = note.findAllByType('a');
    assert.equal(links.some(link => /Lei nº 11\.416\/2006/.test(link.children.join(''))), true);
    assert.equal(links.some(link => link.props.href === '/guias/como-e-calculado-salario-pju'), true);
    assert.equal(links.some(link => link.props.href.startsWith('/tabelas/')), false);
    tree.unmount();
});

test('opções adicionais contam apenas opções ativas e recolher não muda entradas', () => {
    const input = state({ regimePrev: 'rpc', funprespParticipacao: 'patrocinado', funprespAliq: .03,
        pssSobreFC: true, funprespIncluirFC: true, funprespFacul: .01, funprespFaculValor: 25 });
    const calls: any[] = [];
    const tree = create(renderTaxSection({ styles: {}, state: input,
        update: (k,v) => calls.push([k,v]), handleRegimePrevChange: () => {}, showFunprespSection: true,
        previdenciaComplementar: config, funprespNormalOptions: [.03], handleFunprespParticipacaoChange: () => {} }));
    const regime = tree.root.findByProps({ id: 'regime-previdenciario' });
    assert.deepEqual(regime.findAllByProps({ type: 'radio' }).map(radio => radio.props.value), [
        'antigo', 'rpc', 'nao_sei',
    ]);
    const help = regime.findByProps({ 'aria-label': 'Explicação sobre regime previdenciário' });
    assert.equal(help.props['aria-expanded'], false);
    act(() => help.props.onClick());
    const helpNote = regime.findByProps({ role: 'note' });
    const helpText = helpNote.findAllByType('p').map(paragraph => paragraph.children.join('')).join(' ');
    const helpItems = helpNote.findAllByType('strong').map(item => item.children.join('')).join(' ');
    assert.match(helpText, /FC\/CJ na base do PSS mensal.*Dados básicos/);
    assert.match(helpText, /PJU.*MPU/);
    assert.match(helpItems, /Não sei/);
    assert.equal(regime.findAllByType('input').filter(input => input.props.type === 'checkbox').length, 0);
    const funpresp = tree.root.findByProps({ id: 'funpresp-settings' });
    const details = funpresp.findAllByType('details').find(details => details.props.onToggle)!;
    assert.match(details.findByType('summary').children.join(''), /Opções adicionais da Funpresp.*3.*ativas/);
    assert.equal(details.props.open, false);
    act(() => details.props.onToggle({ currentTarget: { open: true } }));
    act(() => details.props.onToggle({ currentTarget: { open: false } }));
    assert.deepEqual(calls, []);
    tree.unmount();
});

test('pendência interna abre expansor mesmo com outro erro na seção essencial', () => {
    const input = state({ funprespParticipacao: 'patrocinado', funprespAliq: .03, funprespFacul: -.1 });
    const hook = renderHook(input);
    assert.match(hook.value.funprespValidationError!, /RPPS com teto/);
    assert.match(hook.value.funprespAdditionalValidationError!, /não negativo/);
    const props = { styles: {}, state: input, update: () => {}, handleRegimePrevChange: () => {},
        showFunprespSection: true, previdenciaComplementar: config, funprespNormalOptions: [.03], handleFunprespParticipacaoChange: () => {} };
    const tree = create(renderTaxSection(props));
    act(() => tree.update(renderTaxSection({ ...props,
        funprespValidationError: hook.value.funprespValidationError!,
        funprespAdditionalValidationError: hook.value.funprespAdditionalValidationError! })));
    assert.equal(tree.root.findAllByType('details').find(details => details.props.onToggle)!.props.open, true);
    hook.tree.unmount(); tree.unmount();
});

test('não participante oculta alíquota; vinculada mantém dados obrigatórios fora do expansor', () => {
    for (const participation of ['nao', 'vinculado'] as const) {
        const tree = create(renderTaxSection({ styles: {}, state: state({ funprespParticipacao: participation }),
            update: () => {}, handleRegimePrevChange: () => {}, showFunprespSection: true, previdenciaComplementar: config,
            funprespNormalOptions: [.05], handleFunprespParticipacaoChange: () => {} }));
        assert.equal(tree.root.findAllByType('select').some(s => s.props.value === INITIAL_STATE.funprespAliq), participation === 'vinculado');
        assert.equal(tree.root.findAllByType('input').filter(i => i.props.type === 'month').length, participation === 'vinculado' ? 1 : 0);
        const details = tree.root.findAllByType('details').find(section => section.props.onToggle);
        assert.equal(Boolean(details), participation === 'vinculado');
        assert.equal(details?.findAllByType('input').some(i => i.props.type === 'month') ?? false, false);
        tree.unmount();
    }
});

test('retroativo mantém seu alias e independe de alteração no enquadramento mensal', () => {
    const input = state({ regimePrev: 'rpc', pensionRetroEntries: [{ id: 'r', competencia: '2025-07', regimePrev: 'novo_antigo' }] });
    const tree = create(React.createElement(PensionRetroForm, { state: input, styles: {}, pssTableOptions: [], update: () => {} }));
    assert.equal(tree.root.findByType(PensionRegimeSelect).props.value, 'novo_antigo');
    assert.equal(tree.root.findByType(PensionRegimeSelect).props.disabled, true);
    tree.update(React.createElement(PensionRetroForm, { state: { ...input, regimePrev: 'antigo' }, styles: {}, pssTableOptions: [], update: () => {} }));
    assert.equal(tree.root.findByType(PensionRegimeSelect).props.value, 'novo_antigo');
    tree.unmount();
});

test('pendência exclusiva do motor abre opções adicionais', () => {
    const tree = create(renderTaxSection({ styles: {}, state: state({ funprespParticipacao: 'patrocinado' }), update: () => {},
        handleRegimePrevChange: () => {}, showFunprespSection: true, previdenciaComplementar: config, funprespNormalOptions: [],
        handleFunprespParticipacaoChange: () => {}, calculationError: 'Previdência: aporte facultativo inferior ao mínimo configurado.' }));
    assert.equal(tree.root.findAllByType('details').find(details => details.props.onToggle)!.props.open, true);
    tree.unmount();
});

test('configuração desabilitada permite revisão de flags sem botão de escolha', () => {
    const calls: any[] = [];
    const tree = create(renderTaxSection({ styles: {}, state: state({ funprespIncluirFC: true }),
        update: (key, value) => calls.push([key, value]), handleRegimePrevChange: () => {}, showFunprespSection: false,
        previdenciaComplementar: undefined, funprespNormalOptions: [], handleFunprespParticipacaoChange: () => {},
        selectionRequired: true }));
    const reset = tree.root.findAllByType('input').find(input => input.props.type === 'checkbox' && input.props.checked)!;
    act(() => reset.props.onChange({ target: { checked: false } }));
    assert.equal(tree.root.findAllByType('button').every(button => button.props['aria-controls']), true);
    assert.deepEqual(calls, [['funprespIncluirFC', false]]);
    tree.unmount();
});

const describedHelp = (root: any, select: any) => {
    const helpId = select.props['aria-describedby'];
    assert.ok(helpId);
    const help = root.findByProps({ id: helpId });
    assert.equal(help.type, 'p');
    assert.match(help.props.className, /font-normal normal-case tracking-normal/);
    assert.equal(root.findByProps({ htmlFor: select.props.id }).type, 'label');
    return help.children.join('');
};

test('legendas RPPS acompanham os quatro códigos e mudanças de seleção', () => {
    const tree = create(React.createElement(PensionRegimeSelect, { value: 'antigo', onChange: () => {} }));
    const originalId = tree.root.findByType('select').props.id;
    for (const regimePrev of ['antigo', 'novo_antigo', 'migrado', 'rpc'] as const) {
        act(() => tree.update(React.createElement(PensionRegimeSelect, { value: regimePrev, onChange: () => {} })));
        const select = tree.root.findByType('select');
        assert.equal(select.props.id, originalId);
        assert.match(describedHelp(tree.root, select), pensionRegimeGroup(regimePrev) === 'antigo' ? /sem limitação ao teto do INSS/ : /até o teto do INSS. Você continua no RPPS/);
    }
    tree.unmount();
});

test('legendas Funpresp acompanham cada participação sem alterar restrições', () => {
    const changes: any[] = [];
    const tree = create(React.createElement(PensionParticipationSelect, { value: 'nao', onChange: value => changes.push(value) }));
    for (const [value, expected] of [['nao', /Não há desconto/], ['patrocinado', /ultrapassa o teto do INSS/], ['vinculado', /O órgão não faz contribuição correspondente/]] as const) {
        act(() => tree.update(React.createElement(PensionParticipationSelect, { value, sponsoredDisabled: true, onChange: next => changes.push(next) })));
        const select = tree.root.findByType('select');
        assert.match(describedHelp(tree.root, select), expected);
        assert.equal(tree.root.findAllByType('option').find(o => o.props.value === 'patrocinado')?.props.disabled, true);
    }
    act(() => tree.root.findByType('select').props.onChange({ target: { value: 'nao' } }));
    assert.deepEqual(changes, ['nao']);
    tree.unmount();
});

test('legendas mensais e de múltiplos retroativos são independentes e têm ids únicos', () => {
    const input = state({ regimePrev: 'rpc', funprespParticipacao: 'patrocinado', pensionRetroEntries: [
        { id: 'a', competencia: '2025-07', regimePrev: 'antigo', participacao: 'vinculado' },
        { id: 'b', competencia: '2025-08', regimePrev: 'migrado', participacao: 'nao' },
    ] });
    const render = (current: CalculatorState) => React.createElement(React.Fragment, null,
        renderTaxSection({ state: current, styles: {}, update: () => {}, handleRegimePrevChange: () => {},
            showFunprespSection: true, previdenciaComplementar: config, funprespNormalOptions: [.03], handleFunprespParticipacaoChange: () => {} }),
        React.createElement(PensionRetroForm, { state: current, styles: {}, pssTableOptions: [], update: () => {} }));
    const tree = create(render(input));
    const selectors = tree.root.findAllByType('select').filter(select => select.props['aria-describedby'] && !select.props['aria-invalid']);
    assert.equal(selectors.length, 5);
    assert.equal(new Set(selectors.map(select => select.props.id)).size, selectors.length);
    assert.equal(new Set(selectors.map(select => select.props['aria-describedby'])).size, selectors.length);
    for (const select of selectors) describedHelp(tree.root, select);
    const retro = tree.root.findByType(PensionRetroForm);
    const before = retro.findAllByType('p').map(p => p.children.join(''));
    act(() => tree.update(render({ ...input, regimePrev: 'antigo', funprespParticipacao: 'nao' })));
    assert.deepEqual(tree.root.findByType(PensionRetroForm).findAllByType('p').map(p => p.children.join('')), before);
    assert.equal(tree.root.findByType(DynamicPayrollTaxSection).findByType(PensionParticipationSelect).props.value, 'nao');
    tree.unmount();
});


test('URP orienta o mínimo e máximo sem substituir valores nem restaurar resumo anterior', () => {
    const calls: any[] = [];
    const input = state({ funprespParticipacao: 'vinculado', funprespAliq: .06,
        funprespVinculadaInicio: '2026-06', funprespBaseIntegral: 20 });
    const hook = renderHook(input);
    assert.match(hook.value.funprespValidationError!, /mínimo.*24,00/);
    const props = { styles: {}, state: input, update: (key: any, value: any) => calls.push([key, value]),
        handleRegimePrevChange: () => {}, showFunprespSection: true, previdenciaComplementar: config,
        funprespNormalOptions: [.06], handleFunprespParticipacaoChange: () => {},
        pensionContext: { base: 100, teto: 1000, regimePrev: 'antigo' as const, allowed: ['nao', 'vinculado'] as any, unavailableReasons: {}, componentes: {} },
        calculationReady: false };
    const tree = create(renderTaxSection(props));
    const amount = tree.root.findAllByType('input').find(input => input.props['aria-describedby'] === 'funpresp-urp-reference')!;
    assert.equal(amount.props.value, '20,00');
    assert.equal(amount.props['aria-invalid'], true);
    assert.ok(JSON.stringify(tree.toJSON()).includes('2026-06'));
    assert.match(tree.root.findByProps({ role: 'alert' }).children.join(''), /mínimo.*24,00/);
    act(() => tree.update(renderTaxSection({ ...props, state: { ...input, funprespBaseIntegral: 101 } })));
    assert.match(tree.root.findByProps({ role: 'alert' }).children.join(''), /exceder.*100,00/);
    act(() => tree.update(renderTaxSection({ ...props, state: { ...input, funprespBaseIntegral: 24 } })));
    assert.equal(tree.root.findAllByProps({ role: 'alert' }).length, 0);
    assert.equal(tree.root.findAllByProps({ 'aria-label': 'Resumo compartilhado da Funpresp' }).length, 0);
    assert.deepEqual(calls, []);
    tree.unmount(); hook.tree.unmount();
});


test('falta de tabela é apresentada como atualização do site, sem invalidar a entrada ou abrir opções adicionais', () => {
    const input = state({ funprespParticipacao: 'vinculado', funprespAliq: .06, funprespBaseIntegral: 3000, funprespVinculadaInicio: '2026-11', mesRef: 'NOVEMBRO' });
    const engineError = 'Previdência: modalidade vinculada exige URP e fonte oficial da competência 2026-11; parâmetro ausente ou inválido.';
    const calls: any[] = [];
    const tree = create(renderTaxSection({ styles: {}, state: input,
        update: (...args) => calls.push(args), handleRegimePrevChange: () => {}, showFunprespSection: true,
        previdenciaComplementar: config, funprespNormalOptions: [.06], handleFunprespParticipacaoChange: () => {}, calculationError: engineError }));
    const notice = tree.root.findByProps({ role: 'status', id: 'funpresp-urp-reference' });
    assert.match(JSON.stringify(tree.toJSON()), /equipe do site/);
    assert.equal(tree.root.findAllByType('button').some(button => button.children.join('') === 'Usar menor base permitida'), false);
    const amount = tree.root.findAllByType('input').find(input => input.props['aria-describedby'] === 'funpresp-urp-reference')!;
    assert.equal(amount.props['aria-invalid'], false);
    assert.equal(amount.props.value, '3.000,00');
    const extras = tree.root.findAllByType('details').find(details => details.props.onToggle)!;
    assert.equal(extras.props.open, false);
    assert.deepEqual(calls, []);
    tree.unmount();
});

test('usar menor base é uma ação explícita e altera somente o valor escolhido', () => {
    const calls: any[] = [];
    const input = state({ funprespParticipacao: 'vinculado', funprespAliq: .06, funprespVinculadaInicio: '2026-06', funprespBaseIntegral: 500 });
    const props = { styles: {}, state: input, update: (...args: any[]) => calls.push(args),
        handleRegimePrevChange: () => {}, showFunprespSection: true, previdenciaComplementar: config,
        funprespNormalOptions: [.06], handleFunprespParticipacaoChange: () => {},
        pensionContext: { base: 1000, teto: 5000, regimePrev: 'antigo' as const, allowed: ['nao','vinculado'] as any, unavailableReasons: {}, componentes: {} } };
    const tree = create(renderTaxSection(props));
    assert.deepEqual(calls, []);
    act(() => tree.root.findAllByType('button').find(button => button.children.join('') === 'Usar menor base permitida')!.props.onClick());
    assert.deepEqual(calls, [['funprespBaseIntegral', 24]]);
    act(() => tree.update(renderTaxSection({ ...props, pensionContext: { ...props.pensionContext, base: 20 } })));
    assert.equal(tree.root.findAllByType('button').some(button => button.children.join('') === 'Usar menor base permitida'), false);
    tree.unmount();
});

test('feedback usa mês legível e preserva erros não reconhecidos para a apresentação original', () => {
    const detail = 'Previdência: modalidade vinculada exige URP e fonte oficial da competência 2026-11; parâmetro ausente ou inválido.';
    const feedback = getPensionErrorFeedback(detail)!;
    assert.equal(feedback.configuration, true);
    assert.match(feedback.message, /novembro de 2026/);
    assert.equal(getPensionErrorFeedback('Previdência: tabela histórica de RPPS indisponível.'), null);
    assert.equal(getPensionErrorFeedback('Apuração pendente (2026-11): ' + detail), null);
    assert.equal(getPensionErrorFeedback(null), null);
    assert.equal(getPensionErrorFeedback('informe o início da participação vinculada (inscrição ou eleição da base), anterior ou igual à competência.')?.configuration, false);
});

for (const regimePrev of ['antigo', 'novo_antigo', 'migrado', 'rpc'] as const) {
    test(`resumo da previdência cobre ${regimePrev} sem Funpresp e remove valores durante pendência`, () => {
        const props = { styles: {}, state: state({ regimePrev, funprespParticipacao: 'nao', pssMensal: 321 }),
            resultRows: [{ label: 'CONTRIBUIÇÃO RPPS (PSS)', value: 321, type: 'D' as const }],
            update: () => {}, handleRegimePrevChange: () => {}, showFunprespSection: true,
            previdenciaComplementar: config, funprespNormalOptions: [], handleFunprespParticipacaoChange: () => {}, calculationReady: true };
        const tree = create(renderTaxSection(props));
        const summary = () => tree.root.findByProps({ 'aria-label': 'Contribuições previdenciárias' });
        const text = () => JSON.stringify(summary().findAllByType('dd').map(item => item.children));
        assert.match(text(), regimePrev === 'migrado' || regimePrev === 'rpc' ? /Limitado ao teto do INSS/ : /Sem limite do teto do INSS/);
        assert.match(text(), /Não participa/);
        assert.match(text(), /321,00/);
        act(() => tree.update(renderTaxSection({ ...props, calculationReady: false, calculationError: 'pendência de configuração' })));
        assert.doesNotMatch(text(), /321,00/);
        assert.equal(summary().findAllByProps({ role: 'status' }).length, 1);
        tree.unmount();
    });
}

test('resumo da previdência exibe alíquota efetiva, faixas progressivas (mensal e 13º), teto do INSS e link da EC 103/2019 apenas na ajuda', () => {
    const mensalMemory = {
        competencia: '2026-07',
        tipo: 'mensal' as const,
        participacao: 'nao' as const,
        teto: 8475.55,
        baseRppsIntegral: 16040.88,
        baseRpps: 8475.55,
        contribuicaoRpps: 988.09,
        aliquotaEfetivaRpps: 988.09 / 8475.55,
        faixasRpps: [
            { min: 0, max: 1621, rate: 0.075, parcela: 1621, valor: 121.575 },
            { min: 1621, max: 2902.84, rate: 0.09, parcela: 1281.84, valor: 115.3656 },
            { min: 2902.84, max: 4354.27, rate: 0.12, parcela: 1451.43, valor: 174.1716 },
            { min: 4354.27, max: 8475.55, rate: 0.14, parcela: 4121.28, valor: 576.9792 },
        ],
        baseComplementarIntegral: 16040.88,
        baseComplementar: 0,
        aliquotaNormal: 0,
        aliquotaFacultativa: 0,
        normal: 0,
        facultativa: 0,
        facultativaExterna: 0,
        aporteFolha: 0,
        aporteExterno: 0,
        patrocinador: 0,
        descontoFolha: 0,
        dedutivelIRFolha: 0,
        deducaoSujeitaLimiteAnual: 0,
        componentes: {},
    };
    const thirteenthMemory = {
        ...mensalMemory,
        tipo: '13' as const,
        baseRppsIntegral: 5000,
        baseRpps: 5000,
        contribuicaoRpps: 501.66,
        aliquotaEfetivaRpps: 501.66 / 5000,
        faixasRpps: [{ min: 0, max: 1621, rate: 0.075, parcela: 1621, valor: 121.575 }],
    };
    const props = {
        styles: {},
        state: state({
            regimePrev: 'rpc',
            funprespParticipacao: 'nao',
            pssMensal: 988.09,
            pensionMemory: { mensal: mensalMemory, thirteenth: thirteenthMemory, retroativos: [] },
        }),
        resultRows: [{ label: 'CONTRIBUIÇÃO RPPS (PSS)', value: 988.09, type: 'D' as const }],
        update: () => {},
        handleRegimePrevChange: () => {},
        showFunprespSection: true,
        previdenciaComplementar: config,
        funprespNormalOptions: [],
        handleFunprespParticipacaoChange: () => {},
        calculationReady: true,
    };
    const tree = create(renderTaxSection(props));
    const summary = tree.root.findByProps({ 'aria-label': 'Contribuições previdenciárias' });
    const summaryText = summary.findAll((node) => typeof node.type === 'string')
        .flatMap((node) => node.children.filter((child): child is string => typeof child === 'string'))
        .join(' ');

    assert.match(summaryText, /Alíquota efetiva RPPS mensal/);
    assert.match(summaryText, /11,66% \(efetiva\)/);
    assert.match(summaryText, /Limitada ao teto do INSS/);
    assert.match(summaryText, /Detalhamento por faixas \(EC nº 103\/2019\)/);
    assert.match(summaryText, /Faixa .* × 7,5%/);
    assert.match(summaryText, /Contribuição ao RPPS \(mensal\)/);
    assert.match(summaryText, /Base de contribuição RPPS \(13º salário\)/);
    assert.match(summaryText, /Detalhamento por faixas do 13º \(EC nº 103\/2019\)/);
    // Sem links externos dentro do card Contribuições previdenciárias
    assert.equal(summary.findAllByType('a').length, 0);

    // Ajuda de "Regime previdenciário" cita e aponta para o art. 11 da EC nº 103/2019
    const regimeSection = tree.root.findByProps({ id: 'regime-previdenciario' });
    const helpHeading = regimeSection.findAll((node) => node.props?.help?.label === 'Explicação sobre regime previdenciário')[0];
    assert.ok(helpHeading);
    const helpTree = create(helpHeading.props.help.content);
    const helpLinks = helpTree.root.findAllByType('a').map((link) => ({
        href: link.props.href,
        label: link.children.join(''),
    }));
    assert.ok(helpLinks.some((link) =>
        /Emenda Constitucional nº 103\/2019, art\. 11/.test(link.label) && /emc103\.htm/.test(String(link.href)),
    ));
    helpTree.unmount();

    tree.unmount();
});

test('resumo de IR exibe base, alíquota da faixa, alíquota efetiva, memória (mensal, 13º e férias) e redutor Lei 15.270/2025', () => {
    const irMensalMemory = {
        tipo: 'mensal' as const,
        rendimentosTributaveis: 16040.88,
        deducoes: { pss: 2115.6, total: 2115.6 },
        baseCalculo: 13925.28,
        aliquotaFaixa: 0.275,
        parcelaDeduzir: 908.73,
        impostoTabela: 2920.72,
        redutorAplicavel: true,
        redutorLimiteSuperior: 7350,
        redutorValor: 0,
        impostoRetido: 2920.72,
        aliquotaEfetiva: 2920.72 / 16040.88,
    };
    const ir13Memory = {
        ...irMensalMemory,
        tipo: '13' as const,
        rendimentosTributaveis: 6000,
        deducoes: { pss: 600, total: 600 },
        baseCalculo: 5400,
        impostoTabela: 576.27,
        redutorValor: 179.75,
        impostoRetido: 396.52,
        aliquotaEfetiva: 396.52 / 6000,
    };
    const irFeriasMemory = {
        ...irMensalMemory,
        tipo: 'ferias' as const,
        rendimentosTributaveis: 3000,
        deducoes: { dependentes: 189.59, total: 189.59 },
        baseCalculo: 2810.41,
        aliquotaFaixa: 0.075,
        parcelaDeduzir: 182.16,
        impostoTabela: 28.62,
        redutorValor: 28.62,
        impostoRetido: 0,
        aliquotaEfetiva: 0,
    };
    const props = {
        activeSection: 'incomeTax' as const,
        styles: {},
        state: state({
            regimePrev: 'antigo',
            funprespParticipacao: 'nao',
            incomeTaxMemory: {
                mensal: irMensalMemory,
                thirteenth: ir13Memory,
                vacation: irFeriasMemory,
            },
        }),
        resultRows: [{ label: 'IMPOSTO DE RENDA-EC (EXERCÍCIO CORRENTE)', value: 2920.72, type: 'D' as const }],
        update: () => {},
        handleRegimePrevChange: () => {},
        showFunprespSection: true,
        previdenciaComplementar: config,
        funprespNormalOptions: [],
        handleFunprespParticipacaoChange: () => {},
        calculationReady: true,
    };
    const tree = create(renderTaxSection(props));
    const summary = tree.root.findByProps({ 'aria-label': 'Descontos de Imposto de Renda' });
    const summaryText = summary.findAll((node) => typeof node.type === 'string')
        .flatMap((node) => node.children.filter((child): child is string => typeof child === 'string'))
        .join(' ');

    assert.match(summaryText, /Base de cálculo IRRF mensal/);
    assert.match(summaryText, /Alíquota da faixa/);
    assert.match(summaryText, /27,5%/);
    assert.match(summaryText, /Alíquota efetiva/);
    assert.match(summaryText, /18,21% \(efetiva\)/);
    assert.match(summaryText, /Memória de cálculo do IRRF \(mensal\)/);
    assert.match(summaryText, /Fórmula: Base × alíquota da faixa − parcela a deduzir/);
    assert.match(summaryText, /\(−\) Previdência oficial \(PSS\)/);
    assert.match(summaryText, /Imposto pela tabela: base × 27,5% − R\$\s*908,73/);
    assert.match(summaryText, /Redutor Lei 15\.270\/2025 \(rendimentos acima de R\$\s*7\.350,00: sem redução\)/);
    assert.match(summaryText, /Imposto retido \(mensal\)/);
    assert.match(summaryText, /Base de cálculo IRRF \(13º salário\)/);
    assert.match(summaryText, /Memória de cálculo do IRRF \(13º salário\)/);
    assert.match(summaryText, /Base de cálculo IRRF \(férias\)/);
    assert.match(summaryText, /Memória de cálculo do IRRF \(férias\)/);
    assert.equal(summary.findAllByType('a').length, 0);

    // Ajuda de "Dependentes para IR" cita e aponta para a Lei nº 15.270/2025 (redutor do IRRF)
    const irSection = tree.root.findByProps({ id: 'dependentes-ir' });
    const helpHeading = irSection.findAll((node) => node.props?.help?.label === 'Explicação sobre dependentes para IR')[0];
    assert.ok(helpHeading);
    const helpTree = create(helpHeading.props.help.content);
    const helpLinks = helpTree.root.findAllByType('a').map((link) => ({
        href: link.props.href,
        label: link.children.join(''),
    }));
    assert.ok(helpLinks.some((link) =>
        /Lei nº 15\.270\/2025/.test(link.label) && /L15270\.htm/.test(String(link.href)),
    ));
    helpTree.unmount();

    tree.unmount();
});

test('ResultsSummary exibe Memória de cálculo dentro de Ver detalhamento para RPPS, IR-EC, IR-EA, 13º e férias (sem links externos)', () => {
    const mensalRpps = {
        competencia: '2026-07',
        tipo: 'mensal' as const,
        participacao: 'nao' as const,
        teto: 8475.55,
        baseRppsIntegral: 16040.88,
        baseRpps: 16040.88,
        contribuicaoRpps: 2115.6,
        aliquotaEfetivaRpps: 2115.6 / 16040.88,
        faixasRpps: [{ min: 0, max: 1621, rate: 0.075, parcela: 1621, valor: 121.575 }],
        baseComplementarIntegral: 16040.88,
        baseComplementar: 0,
        aliquotaNormal: 0,
        aliquotaFacultativa: 0,
        normal: 0,
        facultativa: 0,
        facultativaExterna: 0,
        aporteFolha: 0,
        aporteExterno: 0,
        patrocinador: 0,
        descontoFolha: 0,
        dedutivelIRFolha: 0,
        deducaoSujeitaLimiteAnual: 0,
        componentes: {},
    };
    const irMensal = {
        tipo: 'mensal' as const,
        rendimentosTributaveis: 16040.88,
        deducoes: { pss: 2115.6, total: 2115.6 },
        baseCalculo: 13925.28,
        aliquotaFaixa: 0.275,
        parcelaDeduzir: 908.73,
        impostoTabela: 2920.72,
        redutorAplicavel: true,
        redutorLimiteSuperior: 7350,
        redutorValor: 0,
        impostoRetido: 2920.72,
        aliquotaEfetiva: 2920.72 / 16040.88,
    };
    const irEa = {
        status: 'ready' as const,
        mesPagamento: '2026-07',
        competencias: ['2025-10', '2025-11'],
        meses: 2,
        tabela: 'y2026',
        baseBruta: 12000,
        deducoes: 1000,
        baseCalculo: 11000,
        impostoAntesReducao: 1207.54,
        reducao: 0,
        imposto: 1207.54,
        aliquotaFaixa: 0.275,
        parcelaDeduzirUnitaria: 908.73,
        parcelaDeduzir: 1817.46,
        redutorAplicavel: true,
        redutorLimiteSuperior: 7350,
        aliquotaEfetiva: 1207.54 / 12000,
        avisos: [],
    };
    const testState = state({
        vencimento: 6683.7,
        gaj: 9357.18,
        pssMensal: 2115.6,
        irMensal: 2920.72,
        irEA: 1207.54,
        ir13: 500,
        irFerias: 120,
        pss13: 988.09,
        pensionMemory: { mensal: mensalRpps, thirteenth: { ...mensalRpps, tipo: '13' }, retroativos: [] },
        incomeTaxMemory: {
            mensal: irMensal,
            thirteenth: { ...irMensal, tipo: '13', impostoRetido: 500 },
            vacation: { ...irMensal, tipo: 'ferias', impostoRetido: 120 },
        },
        irEaMemory: irEa,
    });
    const resultRows = [
        { label: 'CONTRIBUIÇÃO RPPS (PSS)', value: 2115.6, type: 'D' as const },
        { label: 'CONTRIBUIÇÃO RPPS-GN(13º) ATIVO EC', value: 988.09, type: 'D' as const },
        { label: 'IMPOSTO DE RENDA-EC (VENCIMENTO-ATIVO EC)', value: 1200, type: 'D' as const },
        { label: 'IMPOSTO DE RENDA-EC (GRAT. ATIV. JUD. (GAJ))', value: 1720.72, type: 'D' as const },
        { label: 'IMPOSTO DE RENDA-EA (HORA EXTRA)', value: 1207.54, type: 'D' as const },
        { label: 'IMPOSTO DE RENDA-GN(13º) EC', value: 500, type: 'D' as const },
        { label: 'IMPOSTO DE RENDA (FÉRIAS)', value: 120, type: 'D' as const },
    ];
    const tree = create(React.createElement(ResultsSummary, { state: testState, resultRows }));
    const text = tree.root.findAll((node) => typeof node.type === 'string')
        .flatMap((node) => node.children.filter((child): child is string => typeof child === 'string'))
        .join(' ');

    assert.match(text, /Memória de cálculo/);
    assert.match(text, /Contribuição ao RPPS \(mensal\)/);
    assert.match(text, /Contribuição ao RPPS \(13º salário\)/);
    assert.match(text, /13,19% \(efetiva\)/);
    assert.match(text, /Faixa .* × 7,5%/);
    assert.match(text, /Imposto retido \(mensal\)/);
    assert.match(text, /Imposto pela tabela: base × 27,5% − R\$\s*908,73/);
    assert.match(text, /2025-10, 2025-11/);
    assert.match(text, /Número de meses \(NM\)/);
    assert.match(text, /Imposto pela tabela RRA: base × 27,5% − R\$\s*1\.817,46/);
    assert.match(text, /Imposto retido \(EA \/ RRA\)/);
    assert.match(text, /Imposto retido \(13º salário\)/);
    assert.match(text, /Imposto retido \(férias\)/);
    assert.equal(tree.root.findAllByType('a').length, 0);

    tree.unmount();
});
