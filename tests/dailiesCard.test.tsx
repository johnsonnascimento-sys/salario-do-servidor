import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { act, create, ReactTestInstance } from 'react-test-renderer';
import { DailiesCard } from '../src/components/Calculator/cards/DailiesCard';
import { PresetInstanceCard } from '../src/components/Calculator/PresetInstanceCard';
import { buildPresetGrossLines } from '../src/components/Calculator/presetGrossLines';
import { getDailiesPresentation } from '../src/components/Calculator/dailiesPresentation';
import { styles } from '../src/components/Calculator/styles';
import { calculateDailies } from '../src/services/agency/engine/modules/dailiesCalculations';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { CalculatorState, CourtConfig, INITIAL_STATE } from '../src/types';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';

// Synthetic configuration; exercises the real module without live data or official amounts.
const config: CourtConfig = { orgSlug: 'jmu', bases: { salario: { analista: { A1: 6000 } }, funcoes: {} },
    values: {}, historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: 0.1 }] } },
    historico_ir: { teste: 0 }, historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: .1, deduction: 0 }] },
    payrollRules: { gajRate: .5, specificGratificationRate: 0, vrRateOnCj1: 0, monthDayDivisor: 30, overtimeMonthHours: 200, overtimeMultipliers: { he50: 1.5, he100: 2 }, transportWorkdays: 20, transportDiscountRate: .06, irrfTopRate: .1 },
    dailies: { normProfile: 'stm', rates: { analista: 100, tecnico: 80, cj: 120, juiz: 180 }, embarkationAdditional: { completo: 80, metade: 40 },
        embarkationLabel: 'Adicional de teste', externalGloss: { hospedagem: .2, alimentacao: .1, transporte: .1 },
        discountRules: { foodDivisor: 20, transportDivisor: 20, excludeWeekendsAndHolidays: true, holidays: [], halfDailyOnBusinessReturnDay: true, halfDiscountOnBusinessReturnDay: true },
        normativeInfo: { localRuleLabel: 'Norma local de teste', generalRuleLabel: 'Norma geral de teste', notes: ['Observação de teste'] } },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} }
};
const input = (patch: Partial<CalculatorState> = {}): CalculatorState => ({ ...INITIAL_STATE,
    cargo: 'analista', padrao: 'A1', funcao: '0', periodo: 0, tipoCalculo: 'comum', regimePrev: 'antigo', tabelaPSS: 'teste', tabelaIR: 'teste',
    funprespParticipacao: 'nao', diariasModoDesconto: 'manual', diariasQtd: 2, diariasEmbarque: 'completo',
    diariasDescontarAlimentacao: false, diariasDescontarTransporte: false, ...patch });
const textOf = (node: ReactTestInstance): string => node.children.map(child => typeof child === 'string' ? child : textOf(child)).join('');
const button = (tree: ReturnType<typeof create>, name: string) => tree.root.findAllByType('button').find(node => textOf(node) === name)!;
const check = (tree: ReturnType<typeof create>, name: string) => tree.root.findAllByType('label').find(node => textOf(node) === name)!.findByType('input');
const flush = async () => { await act(async () => { await new Promise(resolve => setTimeout(resolve, 10)); }); };
const linesFor = (state: CalculatorState, court = config) => buildPresetGrossLines({ instance: { presetId: 'diarias', key: 'diarias' }, state, courtConfig: court,
    currentTables: { funcoes: {} }, isNovoAQ: false, noFunctionCode: '0', currentFunctionValue: 0, gratificacaoEspecificaCalculada: 0 });
function setup(raw = input(), court: CourtConfig | null = config) {
    const patches: any[] = [];
    let tree!: ReturnType<typeof create>;
    const props = { state: { ...raw, diariasBruto: 280, diariasValorTotal: 280 }, inputState: raw,
        update: (...patch: any[]) => patches.push(patch), styles, courtConfig: court, calculationReady: true, competenciaReferencia: '11/2026' };
    act(() => { tree = create(<DailiesCard {...props} />); });
    return { tree, patches, raw, props };
}

const shownLabels = (tree: ReturnType<typeof create>) => tree.root.findAllByType('label').map(textOf);
const field = (tree: ReturnType<typeof create>, name: string) => {
    const id = tree.root.findAllByType('label').find(node => textOf(node) === name)!.props.htmlFor;
    return tree.root.find(node => typeof node.type === 'string' && node.props.id === id);
};
const choose = (tree: ReturnType<typeof create>, name: string) => act(() => check(tree, name).props.onChange({ target: { checked: true } }));
/** Card com estado vivo: cada escolha volta para a tela, como no simulador. */
function live(raw = input(), court: CourtConfig = config) {
    let current = raw;
    let tree!: ReturnType<typeof create>;
    function Harness() {
        const [state, setState] = React.useState(raw);
        current = state;
        return <DailiesCard state={state} inputState={state} update={(key, value) => setState(old => ({ ...old, [key]: value }))}
            styles={styles} courtConfig={court} calculationReady competenciaReferencia="12/2026" />;
    }
    act(() => { tree = create(<Harness />); });
    return { tree, state: () => current };
}

test('tela única: tudo no lugar, sem editor, e cada escolha vale na hora', () => {
    const { tree, patches } = setup();
    for (const label of ['Quantidade de diárias', 'Nenhum', 'Só ida ou só volta', 'Ida e volta', 'Hospedagem (reduz 20%)', 'Alimentação (reduz 10%)', 'Equipe de trabalho'])
        assert.ok(shownLabels(tree).includes(label), label);
    assert.doesNotMatch(textOf(tree.root), /Personalizar cálculo|Aplicar ajustes/);
    assert.match(textOf(tree.root), /1\. Viagem.*2\. Adicional de teste.*3\. O que foi fornecido a você.*4\. Situações especiais.*5\. Desconto dos auxílios.*Total das diárias.*Ver detalhamento do cálculo/);
    assert.match(textOf(tree.root), /2 diárias × R\$\s*100,00R\$\s*200,00Adicional de testeR\$\s*80,00/);
    assert.match(textOf(tree.root), /Total das diáriasR\$\s*280,00Ver detalhamento/);
    choose(tree, 'Hospedagem (reduz 20%)');
    assert.deepEqual(patches, [['diariasExtHospedagem', true]]);
    act(() => tree.unmount());
});

test('só oferece o que reduz a diária no órgão', () => {
    const { tree } = setup(input(), { ...config, dailies: { ...config.dailies!, externalGloss: { hospedagem: .5, alimentacao: 0, transporte: 0 } } });
    assert.deepEqual(shownLabels(tree).filter(label => label.includes('reduz')), ['Hospedagem (reduz 50%)']);
    act(() => tree.unmount());
});

test('por quantidade, os dias úteis ficam ao lado e a falta deles é avisada', async () => {
    const on = { diariasDescontarAlimentacao: true, diariasDescontarTransporte: true };
    const { tree, state } = live(input(on));
    assert.match(textOf(tree.root), /Sem os dias úteis, nenhum auxílio é descontado/);
    act(() => field(tree, 'Dias úteis da viagem').props.onChange({ target: { value: '1.5' } }));
    assert.deepEqual([state().diariasDiasDescontoAlimentacao, state().diariasDiasDescontoTransporte], [1.5, 1.5]);
    assert.doesNotMatch(textOf(tree.root), /Sem os dias úteis/);
    choose(tree, 'Informar dias diferentes para cada auxílio');
    act(() => field(tree, 'Dias úteis da viagem: auxílio-transporte').props.onChange({ target: { value: '-2' } }));
    assert.deepEqual([state().diariasDiasDescontoAlimentacao, state().diariasDiasDescontoTransporte], [1.5, 0]);
    act(() => check(tree, 'Informar dias diferentes para cada auxílio').props.onChange({ target: { checked: false } }));
    assert.equal(state().diariasDiasDescontoTransporte, 1.5);
    assert.ok(shownLabels(tree).includes('Dias úteis da viagem'));
    act(() => tree.unmount());
    const off = setup();
    assert.doesNotMatch(textOf(off.tree.root), /Sem os dias úteis|Dias úteis da viagem/);
    act(() => off.tree.unmount());

    // A mesma viagem dá o mesmo valor por datas e por quantidade.
    const benefits = { ...on, auxAlimentacao: 200 };
    const byDates = await calculateDailies(mapStateToAgencyParams(input({ ...benefits, diariasModoDesconto: 'periodo', diariasDataInicio: '2026-12-14', diariasDataFim: '2026-12-16' }), 'jmu', config));
    const byQuantity = await calculateDailies(mapStateToAgencyParams(input({ ...benefits, diariasQtd: 2.5, diariasDiasDescontoAlimentacao: 2.5, diariasDiasDescontoTransporte: 2.5 }), 'jmu', config));
    assert.equal(byDates.valor, byQuantity.valor);
    assert.ok(byDates.descAlim > 0);
});

test('lançamento novo começa pelas datas; dá para trocar para quantidade e voltar', () => {
    const { tree, state } = live(input({ diariasQtd: 0 }));
    assert.match(textOf(tree.root), /Preencha a viagem para calcular/);
    act(() => field(tree, 'Saída').props.onChange({ target: { value: '2026-11-13' } }));
    act(() => field(tree, 'Volta').props.onChange({ target: { value: '2026-11-16' } }));
    assert.equal(state().diariasModoDesconto, 'periodo');
    assert.match(textOf(tree.root), /3,5 diárias, com meia na volta/);
    act(() => button(tree, 'Marcar feriado').props.onClick());
    act(() => tree.root.findAllByType('button').find(node => textOf(node).includes('16/11/2026'))!.props.onClick());
    assert.deepEqual(state().diariasFeriados, ['2026-11-16']);
    act(() => field(tree, 'Saída').props.onChange({ target: { value: '2026-11-20' } }));
    assert.deepEqual([state().diariasDataFim, state().diariasFeriados], ['2026-11-20', []]);
    act(() => button(tree, 'Não sei as datas').props.onClick());
    assert.deepEqual([state().diariasModoDesconto, state().diariasDataInicio, state().diariasDataFim], ['manual', '', '']);
    assert.ok(shownLabels(tree).includes('Quantidade de diárias'));
    act(() => button(tree, 'Usar as datas da viagem').props.onClick());
    assert.ok(shownLabels(tree).includes('Saída'));
    act(() => tree.unmount());
});

test('equipe e assistência são exclusivas; magistrado não oferece essas condições', () => {
    const { tree, state } = live();
    choose(tree, 'Equipe de trabalho');
    assert.deepEqual([state().diariasEquipeTrabalho, state().diariasEquipeTrabalhoMaiorCargo], [true, 'cj']);
    assert.match(textOf(tree.root), /4\. Situações especiaisequipe de trabalho/);
    choose(tree, 'Assistência a magistrado');
    assert.deepEqual([state().diariasEquipeTrabalho, state().diariasAssessoramentoMagistrado], [false, true]);
    assert.doesNotMatch(textOf(tree.root), /Membro de TRF|Membro do CJF/);
    choose(tree, 'Acompanhamento em tempo integral, na mesma hospedagem');
    assert.equal(state().diariasAcompanhamentoIntegral, true);
    choose(tree, 'Nenhuma');
    assert.deepEqual([state().diariasAssessoramentoMagistrado, state().diariasAcompanhamentoIntegral], [false, false]);
    act(() => tree.unmount());
    const magistrate = setup(input({ cargo: 'Juiz Federal' }));
    assert.doesNotMatch(textOf(magistrate.tree.root), /Situações especiais/);
    act(() => magistrate.tree.unmount());
});

test('recálculo esconde o valor anterior; cálculo recusado mostra o motivo', async () => {
    const { tree, props } = setup();
    act(() => tree.update(<DailiesCard {...props} calculationReady={false} calculationPending />));
    assert.doesNotMatch(textOf(tree.root), /280,00/);
    assert.match(textOf(tree.root), /Atualizando cálculo….*Total das diárias—$/);
    const refused = { ...config, dailies: { ...config.dailies!, rates: {} } };
    const raw = input({ diariasAssessoramentoMagistrado: true });
    act(() => tree.update(<DailiesCard {...props} inputState={raw} courtConfig={refused} calculationReady={false} />));
    await flush();
    assert.match(textOf(tree.root), /Diárias pendentes: a diária da autoridade assistida/);
    act(() => tree.unmount());
});

test('painel mostra a conta uma vez só e leva as normas à Ajuda', () => {
    const raw = input({ diariasBruto: 280, diariasValorTotal: 280 });
    const props: any = { instance: { key: 'diarias', presetId: 'diarias' }, presetLabel: 'Diárias', reorderMode: false, draggingPreset: null,
        handlePresetDragStart() {}, handlePresetDragOver() {}, handlePresetDrop() {}, handlePresetDragEnd() {}, removePreset() {},
        state: raw, inputState: raw, update() {}, styles, courtConfig: config, lines: linesFor(raw), calculationReady: true, functionKeys: [], updateOvertimeEntry() {}, updateSubstitutionEntry() {} };
    let tree!: ReturnType<typeof create>;
    act(() => { tree = create(<PresetInstanceCard {...props} />); });
    assert.doesNotMatch(textOf(tree.root), /Resumo calculado|Norma local de teste/);
    assert.equal(textOf(tree.root).match(/Ver detalhamento do cálculo/g)?.length, 1);
    act(() => tree.root.findByProps({ 'aria-label': 'Informações sobre Diárias de Viagem' }).props.onClick());
    assert.match(textOf(tree.root), /Norma local de teste.*Norma geral de teste.*Observação de teste/);
    act(() => tree.update(<PresetInstanceCard {...props} calculationReady={false} calculationPending />));
    assert.doesNotMatch(textOf(tree.root), /280,00/);
    act(() => tree.unmount());
});

test('JMU ignora trechos vazios/residuais; JF concilia motor, resumo e resultado/exportação em 0..4 trechos', async () => {
    for (const org of ['jmu', 'stm', 'cjf', 'trf1']) {
        const court = { ...config, orgSlug: org, dailies: { ...config.dailies!, normProfile: ['jmu', 'stm'].includes(org) ? 'stm' : 'cjf' } as const };
        for (let count = 0; count <= 4; count++) {
            const raw = input({ diariasTrechosTransporte: ['afastamento_origem', 'afastamento_destino', 'retorno_origem', 'retorno_destino'].slice(0, count),
                diariasEmbarque: count === 4 ? 'completo' : count ? 'metade' : 'completo' });
            const expectedAdditional = ['jmu', 'stm'].includes(org) ? raw.diariasEmbarque === 'completo' ? 80 : 40 : count * 20;
            const result = await calculateDailies(mapStateToAgencyParams(raw, org, court));
            assert.equal(result.bruto, 200 + expectedAdditional);
            const calculated = { ...raw, diariasBruto: result.bruto, diariasValorTotal: result.valor };
            assert.equal(getDailiesPresentation(raw, court).additional, expectedAdditional);
            const lines = linesFor(calculated, court);
            assert.equal(lines.find(line => line.label === 'Adicional de teste')!.value, expectedAdditional);
            assert.equal(lines.find(line => line.label === 'Total diárias líquidas')!.value, result.valor);
            let latest!: ReturnType<typeof useCalculatorResults>;
            const engine = new AgencyCalculationEngine();
            const agency = { slug: org, name: org, type: 'judiciary' };
            function Harness() { latest = useCalculatorResults(raw, engine, court, agency); return null; }
            let tree!: ReturnType<typeof create>;
            await act(async () => { tree = create(<Harness />); });
            assert.equal(latest.calculationStatus, 'ready', latest.calculationError || '');
            const additional = latest.dailiesResultRows.find(row => row.label === 'ADICIONAL DE TESTE (DIÁRIAS)');
            assert.equal(additional?.value || 0, expectedAdditional);
            assert.equal(latest.dailiesResultRows.filter(row => row.type === 'C').reduce((sum, row) => sum + row.value, 0), result.bruto);
            act(() => tree.unmount());
        }
    }
});

test('resumo das diárias e restituição usam o desconto líquido calculado para o retorno', async () => {
    const raw = input({
        auxTransporteGasto: 640, diariasEmbarque: 'nenhum', diariasDescontarTransporte: true,
        diariasModoDesconto: 'periodo', diariasDataInicio: '2026-11-09', diariasDataFim: '2026-11-10'
    });
    for (const org of ['jmu', 'cjf']) {
        const court = { ...config, orgSlug: org, dailies: { ...config.dailies!, normProfile: ['jmu', 'stm'].includes(org) ? 'stm' : 'cjf' } as const };
        const engine = new AgencyCalculationEngine();
        const agency = { slug: org, name: org, type: 'judiciary' };
        let latest!: ReturnType<typeof useCalculatorResults>;
        function Harness() { latest = useCalculatorResults(raw, engine, court, agency); return null; }
        let tree!: ReturnType<typeof create>;
        await act(async () => { tree = create(<Harness />); });
        assert.equal(latest.calculationStatus, 'ready', latest.calculationError || '');
        const lines = linesFor(latest.effectiveState, court);
        assert.equal(lines.find(line => line.label === 'Desconto aux. transporte (diária inteira)')?.value, 20);
        assert.equal(lines.find(line => line.label === 'Desconto aux. transporte (meia diária)')?.value, 10);
        assert.equal(latest.dailiesResultRows.find(row => row.label === 'RESTITUIÇÃO AUX. TRANSP. (DIÁRIAS)')?.value, 30);
        act(() => tree.unmount());
    }
});

test('ausência legada de trechos na JF preserva seletor; [] explícito significa nenhum', async () => {
    const court = { ...config, orgSlug: 'cjf', dailies: { ...config.dailies!, normProfile: 'cjf' } as const };
    for (const [selection, expected] of [['completo', 80], ['metade', 40], ['nenhum', 0]] as const) {
        const legacy = JSON.parse(JSON.stringify(input({ diariasEmbarque: selection, diariasTrechosTransporte: undefined })));
        const raw = hydrateCalculatorState(legacy);
        assert.equal((await calculateDailies(mapStateToAgencyParams(raw, 'cjf', court))).bruto, 200 + expected);
        assert.equal(getDailiesPresentation(raw, court).additional, expected);
        const restored = hydrateCalculatorState(JSON.parse(JSON.stringify(stripCalculatedFieldsFromCalculatorState(raw))));
        assert.equal((await calculateDailies(mapStateToAgencyParams(restored, 'cjf', court))).bruto, 200 + expected);
    }
    assert.equal(getDailiesPresentation(hydrateCalculatorState(input({ diariasTrechosTransporte: [] })), court).additional, 0);
    for (const selection of ['completo', 'metade', 'nenhum'] as const) {
        for (const legs of [[], ['residual']]) {
            const raw = input({ diariasEmbarque: selection, diariasTrechosTransporte: legs });
            assert.equal((await calculateDailies(mapStateToAgencyParams(raw, 'jmu', config))).bruto, 200 + ({ completo: 80, metade: 40, nenhum: 0 }[selection]));
        }
    }
});

test('trechos: JF escolhe o caminho ou cada trecho; limite por dia guarda o sentido', () => {
    const cjf = { ...config, orgSlug: 'cjf', dailies: { ...config.dailies!, normProfile: 'cjf' } as const };
    const { tree, state } = live(input({ diariasTrechosTransporte: [], diariasEmbarque: 'nenhum' }), cjf);
    choose(tree, 'Só ida');
    assert.deepEqual([state().diariasEmbarque, state().diariasTrechosTransporte, state().diariasEmbarqueSentido], ['metade', ['afastamento_origem', 'afastamento_destino'], undefined]);
    act(() => button(tree, 'Usei veículo oficial em parte do caminho').props.onClick());
    act(() => check(tree, 'Ida: desembarque → trabalho ou hospedagem').props.onChange({ target: { checked: false } }));
    assert.deepEqual(state().diariasTrechosTransporte, ['afastamento_origem']);
    assert.match(textOf(tree.root), /Valor: R\$\s*20,00/);
    choose(tree, 'Assistência a magistrado');
    assert.match(textOf(tree.root), /Membro de TRF|Membro do CJF/);
    assert.doesNotMatch(textOf(tree.root), /Ministro do STM/);
    act(() => tree.unmount());

    const byDay = { ...config.dailies!, ldoCap: { enabled: true, perDiemLimit: 1000, allocateEmbarkationByDay: true } };
    for (const court of [{ ...cjf, dailies: { ...byDay, normProfile: 'cjf' } }, { ...config, dailies: byDay }] as CourtConfig[]) {
        const card = live(input({ diariasTrechosTransporte: [], diariasEmbarque: 'nenhum' }), court);
        choose(card.tree, 'Só volta');
        assert.deepEqual([card.state().diariasEmbarque, card.state().diariasEmbarqueSentido], ['metade', 'volta']);
        choose(card.tree, 'Ida e volta');
        assert.deepEqual([card.state().diariasEmbarque, card.state().diariasEmbarqueSentido], ['completo', undefined]);
        act(() => card.tree.unmount());
    }
    const saved = setup(input({ diariasEmbarque: 'metade' }), { ...config, dailies: byDay });
    assert.match(textOf(saved.tree.root), /Sentido do trecho indenizado/);
    act(() => saved.tree.unmount());
});

test('perfil MPU exibe veículo próprio com limite de 1.000 km e opções normativas do MPU', async () => {
    const mpuDailiesConfig: CourtConfig = {
        ...config,
        orgSlug: 'mpu',
        dailies: {
            ...config.dailies!,
            normProfile: 'mpu',
            assistedAuthorities: [
                { id: 'pgr_subprocurador', label: 'PGR / PG de Ramo / Subprocurador-Geral (100% PGR)' },
                { id: 'procurador_regional', label: 'Procurador Regional / Procurador de Justiça (95% PGR)' },
            ],
            defaultAssistedAuthority: 'pgr_subprocurador',
            ownVehicle: { enabled: true, ratePerKm: 1.53, maxKmPerTrip: 1000 },
            derivedFromMinister: {
                enabled: false, ministerPerDiem: 1545.53, ratesPercentages: {}, embarkationPercentageFull: 0.3,
                assistancePercentage: 0.6, fullTimeAccompanimentPercentage: 0.8,
            },
        },
    };
    const { tree, patches } = setup(input({ cargo: 'Analista do MPU', diariasVeiculoProprioKm: 1200 }), mpuDailiesConfig);
    assert.match(textOf(tree.root), /Deslocamento em veículo próprio \(km ida e volta\)/);
    assert.match(textOf(tree.root), /Aplicado o limite máximo de 1\.000 km \(R\$\s*1\.530,00\)/);
    act(() => field(tree, 'Deslocamento em veículo próprio (km ida e volta)').props.onChange({ target: { value: '250' } }));
    assert.ok(patches.some(([key, value]) => key === 'diariasVeiculoProprioKm' && value === 250));
    act(() => tree.unmount());
    const assisted = live(input({ cargo: 'Analista do MPU' }), mpuDailiesConfig);
    choose(assisted.tree, 'Assessoramento a membro');
    assert.match(textOf(assisted.tree.root), /PGR \/ PG de Ramo \/ Subprocurador-Geral/);
    assert.match(textOf(assisted.tree.root), /60% da diária da autoridade/);
    assert.match(textOf(assisted.tree.root), /Assessoramento técnico especial, em tempo integral e na mesma hospedagem \(80%\)/);
    act(() => assisted.tree.unmount());
});
