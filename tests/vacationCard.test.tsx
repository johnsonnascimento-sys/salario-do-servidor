import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { act, create, ReactTestInstance } from 'react-test-renderer';
import { VacationOverview } from '../src/components/Calculator/VacationOverview';
import { buildPresetGrossLines } from '../src/components/Calculator/presetGrossLines';
import { VacationCard } from '../src/components/Calculator/cards/VacationCard';
import { INITIAL_STATE, CalculatorState, CourtConfig } from '../src/types';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { styles } from '../src/components/Calculator/styles';
const config: CourtConfig = {
    bases: { salario: { analista: { A1: 6000 } }, funcoes: { fc1: 1000 } },
    payrollRules: { gajRate: 0.5, specificGratificationRate: 0, vrRateOnCj1: 0, monthDayDivisor: 30, overtimeMonthHours: 200, transportWorkdays: 22, transportDiscountRate: 0.06, irrfTopRate: 0.1 },
    historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: 0.1 }] } },
    historico_ir: { teste: 0 }, historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: 0.1, deduction: 0 }] }, values: { deducao_dep: 100 },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} }
};

const input: CalculatorState = { ...INITIAL_STATE, cargo: 'analista', padrao: 'A1', funcao: 'fc1', periodo: 0,
    tipoCalculo: 'comum', tabelaIR: 'teste', tabelaPSS: 'teste', regimePrev: 'antigo', funprespParticipacao: 'nao', ferias1_3: 1 };
const textOf = (node: ReactTestInstance): string => node.children.map(c => typeof c === 'string' ? c : textOf(c)).join('');
const button = (tree: ReturnType<typeof create>, name: string) => tree.root.findAllByType('button').find(n => textOf(n) === name)!;
const checkbox = (tree: ReturnType<typeof create>, name: string) => tree.root.findAllByType('label').find(n => textOf(n).includes(name))!.findByType('input');
const flush = async () => { await act(async () => { await new Promise(resolve => setTimeout(resolve, 25)); }); };
function setup(overrides: Partial<CalculatorState> = {}) {
    const patches: any[] = [];
    const raw = { ...input, ...overrides };
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<VacationCard state={{ ...raw, ferias1_3: 3333.33 }} inputState={raw}
        update={(...patch) => patches.push(patch)} styles={styles} courtConfig={config} competenciaReferencia="11/2026" calculationReady />); });
    return { tree, patches, raw };
}
test('abrir e cancelar não gravam entradas; composição só aparece no editor', async () => {
    const { tree, patches } = setup();
    assert.equal(tree.root.findAllByType('input').length, 2);
    assert.doesNotMatch(textOf(tree.root), /Composição da remuneração/);
    act(() => button(tree, 'Personalizar cálculo').props.onClick());
    await flush();
    act(() => checkbox(tree, 'GAJ').props.onChange({ target: { checked: false } }));
    await flush();
    assert.equal(patches.length, 0);
    act(() => button(tree, 'Cancelar').props.onClick());
    assert.equal(patches.length, 0);
    act(() => button(tree, 'Personalizar cálculo').props.onClick());
    assert.equal(checkbox(tree, 'GAJ').props.checked, true);
    act(() => tree.unmount());
});
test('aplicar grava só os campos alterados e a prévia vem do motor', async () => {
    const { tree, patches } = setup();
    act(() => button(tree, 'Personalizar cálculo').props.onClick());
    await flush();
    assert.match(textOf(tree.root), /Adicional:.*3.333,33/);
    act(() => checkbox(tree, 'GAJ').props.onChange({ target: { checked: false } }));
    await flush();
    assert.match(textOf(tree.root), /Adicional:.*2.333,33/);
    act(() => button(tree, 'Aplicar ajustes').props.onClick());
    assert.deepEqual(patches, [['feriasIncideGAJ', false]]);
    act(() => tree.unmount());
});
test('valor manual usa o resultado calculado, e desconto automático acompanha a prévia', async () => {
    const { tree, patches } = setup();
    act(() => button(tree, 'Personalizar cálculo').props.onClick());
    await flush();
    act(() => checkbox(tree, 'Informar valor manual').props.onChange({ target: { checked: true } }));
    await flush();
    const manual = () => tree.root.find(node => node.type === 'input' && node.props['aria-label'] === 'Valor manual do adicional de férias');
    assert.equal(manual().props.value, '3.333,33');
    act(() => manual().props.onChange({ target: { value: '1.500,00' } }));
    await flush();
    act(() => checkbox(tree, 'Recebido 1/3').props.onChange({ target: { checked: true } }));
    await flush();
    assert.match(textOf(tree.root), /Desconto por recebimento anterior:.*1.500,00/);
    assert.equal(patches.length, 0);
    act(() => button(tree, 'Aplicar ajustes').props.onClick());
    assert.ok(patches.some(([key, value]) => key === 'ferias1_3' && value === 1500));
    assert.ok(patches.some(([key, value]) => key === 'manualFerias' && value === true));
    act(() => tree.unmount());
});
test('abrir/aplicar snapshot manual sem editar preserva o valor e as entradas', async () => {
    const { tree, patches } = setup({ manualFerias: true, ferias1_3: 0.5, feriasDescManual: true, feriasDesc: 40, feriasAntecipadas: true });
    act(() => button(tree, 'Personalizar cálculo').props.onClick());
    await flush();
    assert.equal(tree.root.find(node => node.type === 'input' && node.props['aria-label'] === 'Valor manual do adicional de férias').props.value, '0,50');
    act(() => button(tree, 'Aplicar ajustes').props.onClick());
    assert.deepEqual(patches, []);
    act(() => tree.unmount());
});

test('resposta antiga da prévia não reaparece após nova edição ou falha', async () => {
    const original = AgencyCalculationEngine.prototype.calculateTotal;
    const pending: Array<{ resolve: (value: any) => void; reject: (error: Error) => void }> = [];
    AgencyCalculationEngine.prototype.calculateTotal = () => new Promise((resolve, reject) => pending.push({ resolve, reject }));
    const { tree } = setup();
    try {
        act(() => button(tree, 'Personalizar cálculo').props.onClick());
        act(() => checkbox(tree, 'GAJ').props.onChange({ target: { checked: false } }));
        assert.match(textOf(tree.root), /Calculando prévia/);
        await act(async () => { pending[1].reject(new Error('Configuração indisponível')); });
        assert.match(textOf(tree.root), /Configuração indisponível/);
        await act(async () => { pending[0].resolve({ breakdown: { feriasConstitucional: 9999 } }); });
        assert.doesNotMatch(textOf(tree.root), /9.999,00/);
        assert.match(textOf(tree.root), /Configuração indisponível/);
    } finally {
        act(() => tree.unmount());
        AgencyCalculationEngine.prototype.calculateTotal = original;
    }
});

test('resumo de férias concilia bruto, IR e desconto anterior, sem ocultar saldo negativo', () => {
    const params = { instance: { key: 'ferias', presetId: 'ferias' as const }, state: { ...input, ferias1_3: 3000, irFerias: 200, feriasDesc: 3100 }, courtConfig: config, currentTables: { funcoes: {} }, isNovoAQ: false, noFunctionCode: '0', currentFunctionValue: 0, gratificacaoEspecificaCalculada: 0 };
    const lines = buildPresetGrossLines(params);
    assert.equal(lines.find(line => line.label === 'Adicional 1/3 férias Liquido')?.value, -300);
    assert.equal(lines.find(line => line.label === 'Desconto de férias antecipadas')?.value, 3100);
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<VacationOverview lines={lines} calculationReady />); });
    assert.match(textOf(tree.root), /Bruto.*3.000,00.*Líquido.*300,00/);
    act(() => tree.update(<VacationOverview lines={lines} calculationReady={false} />));
    assert.doesNotMatch(textOf(tree.root), /3.000,00/);
    assert.match(textOf(tree.root), /Aguardando cálculo/);
    act(() => tree.unmount());
});

test('checkbox de 1/3 recebido em mês anterior aparece no card fechado e grava antecipação', () => {
    const { tree, patches } = setup();
    act(() => checkbox(tree, 'Já recebi o adicional de férias antes').props.onChange({ target: { checked: true } }));
    assert.ok(patches.some(([key, value]) => key === 'feriasAntecipadas' && value === true));
    assert.ok(patches.some(([key, value]) => key === 'feriasDesc' && value === 3333.33));
    act(() => tree.unmount());
});

test('perfil comissionado oculta campo técnico no card fechado e permite configurar em personalizar cálculo', async () => {
    const { tree, patches } = setup({ commissionProfile: { kind: 'exclusive_cj' } });
    assert.doesNotMatch(textOf(tree.root), /Remuneração tributável das férias/);
    act(() => button(tree, 'Personalizar cálculo').props.onClick());
    await flush();
    act(() => checkbox(tree, 'A folha inclui outra parcela tributável de férias além do 1/3').props.onChange({ target: { checked: true } }));
    const taxableInput = tree.root.find(node => node.type === 'input' && String(node.props.id).endsWith('-taxable-vacation'));
    act(() => taxableInput.props.onChange({ target: { value: '2500.5' } }));
    act(() => button(tree, 'Aplicar ajustes').props.onClick());
    const commissionPatch = patches.find(([key]) => key === 'commissionProfile');
    assert.ok(commissionPatch);
    assert.equal(commissionPatch[1].vacationTaxableRemuneration, 2500.5);
    act(() => tree.unmount());
});

test('desconto manual de férias antecipadas funciona diretamente na frente do card', () => {
    const { tree, patches } = setup({ feriasAntecipadas: true, feriasDesc: 3333.33 });
    assert.match(textOf(tree.root), /Desconto aplicado.*3\.333,33/);
    act(() => checkbox(tree, 'Alterar valor do desconto manualmente').props.onChange({ target: { checked: true } }));
    assert.ok(patches.some(([key, value]) => key === 'feriasDescManual' && value === true));
    act(() => tree.unmount());

    const manual = setup({ feriasAntecipadas: true, feriasDescManual: true, feriasDesc: 1500 });
    const input = manual.tree.root.find(node => node.type === 'input' && node.props['aria-label'] === 'Valor manual do desconto de férias antecipadas');
    assert.equal(input.props.value, '1.500,00');
    act(() => input.props.onChange({ target: { value: '2.000,00' } }));
    assert.ok(manual.patches.some(([key, value]) => key === 'feriasDesc' && value === 2000));
    act(() => manual.tree.unmount());
});

const incidenceConfig: CourtConfig = { ...config,
    creditIncidenceRules: { vacation: Object.fromEntries(['vencimento', 'gaj', 'funcao', 'abono', 'gaacta', 'licencaAcervo', 'licencaBage']
        .map(credit => [credit, [{ ir: true, reference: 'Synthetic fixture' }]])) } };
const renderIncidence = (raw: CalculatorState, courtConfig: CourtConfig = incidenceConfig) => {
    const patches: any[] = [];
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<VacationCard state={{ ...raw, vencimento: 6000, gaj: 3000 }} inputState={raw} update={(...patch) => patches.push(patch)}
        styles={styles} courtConfig={courtConfig} competenciaReferencia="11/2026" calculationReady />); });
    return { tree, patches };
};
const irOf = (tree: ReturnType<typeof create>, label: string) => tree.root.findAllByType('input').find(node => node.props['aria-label'] === `IR: ${label}`);

test('IR por verba nas férias: padrão, prévia do motor, gravação ao aplicar e aviso no card fechado', async () => {
    const { tree, patches } = renderIncidence(input);
    act(() => button(tree, 'Personalizar cálculo').props.onClick()); await flush();
    assert.equal(irOf(tree, 'GAJ')!.props.checked, true);
    assert.match(textOf(tree.root), /IR: R\$\s333,33/);
    assert.ok(!tree.root.findAllByType('input').some(node => String(node.props['aria-label']).startsWith('Previdência')));
    act(() => irOf(tree, 'GAJ')!.props.onChange({ target: { checked: false } })); await flush();
    assert.match(textOf(tree.root), /Adicional: R\$\s3.333,33IR: R\$\s233,33/);
    assert.deepEqual(patches, []);
    act(() => button(tree, 'Aplicar ajustes').props.onClick());
    assert.deepEqual(patches, [['feriasIncidencias', { gaj: { ir: false } }]]);
    act(() => tree.unmount());

    const changed = { ...input, feriasIncidencias: { gaj: { ir: false } } };
    const closed = renderIncidence(changed);
    assert.match(textOf(closed.tree.root), /IR alterado por você nas férias: GAJ\./);
    act(() => button(closed.tree, 'Personalizar cálculo').props.onClick()); await flush();
    act(() => button(closed.tree, 'Restaurar IR padrão').props.onClick()); await flush();
    act(() => button(closed.tree, 'Aplicar ajustes').props.onClick());
    assert.deepEqual(closed.patches, [['feriasIncidencias', {}]]);
    act(() => closed.tree.unmount());
});

test('IR por verba nas férias: oculto com valor manual e sem cadastro', async () => {
    const manual = renderIncidence({ ...input, manualFerias: true, ferias1_3: 5000, feriasIncidencias: { gaj: { ir: false } } });
    assert.doesNotMatch(textOf(manual.tree.root), /IR alterado/);
    act(() => button(manual.tree, 'Personalizar cálculo').props.onClick()); await flush();
    assert.equal(irOf(manual.tree, 'GAJ'), undefined);
    assert.match(textOf(manual.tree.root), /Com valor manual, o IR incide sobre o adicional inteiro/);
    assert.match(textOf(manual.tree.root), /IR: R\$\s500,00/);
    act(() => manual.tree.unmount());
    const plain = renderIncidence(input, config);
    act(() => button(plain.tree, 'Personalizar cálculo').props.onClick()); await flush();
    assert.equal(irOf(plain.tree, 'GAJ'), undefined);
    act(() => plain.tree.unmount());
});

test('JMU e CJF avisam que a norma deixa a GAACTA fora do terço; regra geral não', async () => {
    for (const [normativeProfile, pattern] of [['stm', /Resolução STM nº 397\/2026/], ['cjf', /Resoluções CJF nº 986 e 987\/2026/], ['generic', null]] as const) {
        const { tree } = renderIncidence({ ...input, funcao: 'cj3' }, { ...incidenceConfig,
            bases: { ...config.bases, funcoes: { fc1: 1000, cj3: 2000 } },
            capabilities: { specialCompensation: { normativeProfile } },
            gaactaRules: { enabled: true, versions: [{ validFrom: '2026-06', percentage: 0.15, reference: 'Synthetic fixture' }] } });
        act(() => button(tree, 'Personalizar cálculo').props.onClick()); await flush();
        const text = textOf(tree.root);
        if (pattern) { assert.match(text, pattern); assert.match(text, /só para simulação/); }
        else assert.doesNotMatch(text, /só para simulação/);
        act(() => tree.unmount());
    }
});

test('Personalizar cálculo de férias oculta licenças indisponíveis no órgão', async () => {
    const { tree } = renderIncidence(input, {
        ...incidenceConfig,
        capabilities: { specialCompensation: { gaactaAvailable: false, historicalLicenseAvailable: false } },
    });
    act(() => button(tree, 'Personalizar cálculo').props.onClick()); await flush();
    const text = textOf(tree.root);
    assert.doesNotMatch(text, /Bagé/);
    assert.doesNotMatch(text, /cumulação de acervo/);
    assert.doesNotMatch(text, /GAACTA/);
    act(() => tree.unmount());
});
