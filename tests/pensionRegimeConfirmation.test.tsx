import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import React from 'react';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { PensionRegimeQuestion } from '../src/components/Calculator/PensionRegimeQuestion';
import { PensionRegimeSelect } from '../src/components/Calculator/PensionRegimeSelect';
import { usePensionSelection, type PensionSelectionPatch } from '../src/components/Calculator/hooks/usePensionSelection';
import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { useRegimeNets, type RegimeNet } from '../src/hooks/calculator/useRegimeNets';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { buildPensionContext } from '../src/services/agency/engine/modules/pensionContext';
import { buildComparisonState } from '../src/services/compare/careerComparison';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { deepMergeMultiple } from '../src/services/config/mergeConfig';
import { INITIAL_STATE, type CalculatorState } from '../src/types';
import { buildCalculatorSnapshot, hydrateCalculatorState } from '../src/utils/calculatorState';
import { describePensionRegime, pensionRegimeAssumption, pensionRegimeText, type PensionRegimeAnswer } from '../src/utils/pensionRegimeStatus';
import { NET_BASELINE } from './fixtures/tstNetBaseline';

const read = (path: string) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const frozen = read('tests/fixtures/pju-config-2026-12-29.json');
const sheet = read('supabase/catalogs/pju/tst.json');
const config = mapEffectiveConfigToCourtConfig({
    ...deepMergeMultiple<any>(frozen.global_config, frozen.power_config, sheet.configuration),
    org_slug: sheet.org_slug, org_name: sheet.org_name, power_name: sheet.power_name,
    org_sphere: sheet.sphere, org_branch: sheet.branch, org_status: sheet.status,
} as any);
const agency = { slug: 'tst', name: 'Justiça do Trabalho', type: 'judiciary' };

const profileState = (cargo: string, padrao: string, patch: Partial<CalculatorState> = {}): CalculatorState => ({
    ...buildComparisonState(config, { cargo, padrao, funcao: '0' }, { regimePrev: 'antigo', dependentes: 0 }, '2026-12-29'), ...patch,
});

/** Mesma composição de `useCalculator`: resultado em uso mais a conta do outro regime. */
const renderCalculator = async (initial: CalculatorState) => {
    const engine = new AgencyCalculationEngine();
    let current = initial;
    let results!: ReturnType<typeof useCalculatorResults>;
    let nets: RegimeNet[] | null = null;
    const Probe = () => {
        results = useCalculatorResults(current, engine, config, agency);
        nets = useRegimeNets({ ...results, state: current, agencyService: engine, courtConfig: config, orgSlug: 'tst',
            calculationReady: results.calculationStatus === 'ready' });
        return null;
    };
    let tree!: ReactTestRenderer;
    await act(async () => { tree = create(<Probe />); });
    return {
        get results() { return results; }, get nets() { return nets; }, tree,
        set: async (patch: Partial<CalculatorState>) => {
            current = { ...current, ...patch };
            await act(async () => { tree.update(<Probe />); });
        },
    };
};

for (const { nome, cargo, padrao, liquido } of NET_BASELINE) {
    test(`"Não sei" mostra os dois líquidos de referência sem mudar o cálculo: ${nome}`, async () => {
        for (const regimePrev of ['antigo', 'novo_antigo', 'migrado', 'rpc'] as const) {
            const inUse = regimePrev === 'migrado' || regimePrev === 'rpc' ? 'rpc' : 'antigo';
            const calculator = await renderCalculator(profileState(cargo, padrao, { regimePrev }));
            assert.equal(calculator.nets, null, 'sem resposta, só o líquido em uso');
            assert.equal(calculator.results.effectiveState.liquido, liquido[inUse]);
            await calculator.set({ regimePrevConfirmacao: 'nao_sei' });
            assert.equal(calculator.results.effectiveState.liquido, liquido[inUse]);
            assert.equal(calculator.results.effectiveState.regimePrev, regimePrev);
            assert.deepEqual(calculator.nets, [
                { group: 'antigo', net: liquido.antigo, inUse: inUse === 'antigo', funprespExcluded: false },
                { group: 'rpc', net: liquido.rpc, inUse: inUse === 'rpc', funprespExcluded: true },
            ]);
            await calculator.set({ regimePrevConfirmacao: 'confirmado' });
            assert.equal(calculator.nets, null);
            calculator.tree.unmount();
        }
    });
}

test('o outro regime tira a Funpresp patrocinada, como na troca de regime da tela, e mantém o que é aceito', async () => {
    const sponsored = await renderCalculator(profileState('analista', 'C13', {
        regimePrev: 'rpc', regimePrevConfirmacao: 'nao_sei', funprespParticipacao: 'patrocinado', funprespAliq: .085,
    }));
    assert.equal(sponsored.results.calculationStatus, 'ready', sponsored.results.calculationError ?? '');
    assert.ok(sponsored.results.effectiveState.valFunpresp > 0);
    assert.deepEqual(sponsored.nets, [
        { group: 'antigo', net: 17734.91, inUse: false, funprespExcluded: false },
        { group: 'rpc', net: sponsored.results.effectiveState.liquido, inUse: true, funprespExcluded: false },
    ]);
    sponsored.tree.unmount();
});

test('os dois líquidos são do contracheque, sem as diárias', async () => {
    const calculator = await renderCalculator(profileState('analista', 'C13', { regimePrevConfirmacao: 'nao_sei', diariasQtd: 2 }));
    assert.equal(calculator.results.calculationStatus, 'ready', calculator.results.calculationError ?? '');
    assert.ok(calculator.results.dailiesResultRows.length > 0);
    assert.ok(calculator.results.effectiveState.liquido > calculator.nets![0].net);
    const switched = await renderCalculator(profileState('analista', 'C13', { regimePrev: 'rpc', regimePrevConfirmacao: 'nao_sei', diariasQtd: 2 }));
    assert.deepEqual(calculator.nets!.map(({ net }) => net), switched.nets!.map(({ net }) => net), 'cada regime dá o mesmo valor em uso ou não');
    calculator.tree.unmount();
    switched.tree.unmount();
});

test('responder não refaz o cálculo nem entra nos parâmetros do motor', () => {
    const base = profileState('analista', 'C13');
    for (const regimePrevConfirmacao of ['confirmado', 'nao_sei'] as const) {
        assert.deepEqual(mapStateToAgencyParams({ ...base, regimePrevConfirmacao }, 'tst', config), mapStateToAgencyParams(base, 'tst', config));
    }
});

test('contracheque salvo abre com o mesmo regime e não confirmado; a confirmação salva depois é mantida', async () => {
    for (const regimePrev of ['antigo', 'novo_antigo', 'migrado', 'rpc'] as const) {
        const legacy = { ...profileState('tecnico', 'C13', { regimePrev }) };
        delete legacy.regimePrevConfirmacao;
        const reopened = hydrateCalculatorState(legacy);
        assert.equal(reopened.regimePrev, regimePrev);
        assert.equal(reopened.regimePrevConfirmacao, undefined);
        assert.equal(describePensionRegime(reopened)?.confirmation, 'nao_confirmado');
        assert.deepEqual(mapStateToAgencyParams(reopened, 'tst', config), mapStateToAgencyParams(hydrateCalculatorState({ ...legacy, regimePrevConfirmacao: 'confirmado' }), 'tst', config));
    }
    const calculator = await renderCalculator(profileState('tecnico', 'C13', { regimePrevConfirmacao: 'confirmado' }));
    const snapshot = JSON.parse(JSON.stringify(buildCalculatorSnapshot(calculator.results.effectiveState, calculator.results.calculatedState)));
    assert.equal(hydrateCalculatorState(snapshot).regimePrevConfirmacao, 'confirmado');
    for (const invalid of [true, 'sim', '', null, 1]) {
        assert.equal(hydrateCalculatorState({ ...snapshot, regimePrevConfirmacao: invalid }).regimePrevConfirmacao, undefined);
    }
    calculator.tree.unmount();
});

const renderSelection = (state: CalculatorState, withContext = true) => {
    const params = mapStateToAgencyParams(state, 'tst', config);
    const patches: PensionSelectionPatch[] = [];
    let selection!: ReturnType<typeof usePensionSelection>;
    const Probe = () => {
        selection = usePensionSelection({ params, context: withContext ? buildPensionContext(params, 20000) : null, onApply: patch => patches.push(patch) });
        return null;
    };
    act(() => { create(<Probe />); });
    return { patches, answer: (value: PensionRegimeAnswer) => act(() => selection.handleRegimeAnswer(value)) };
};

test('escolher o regime confirma na mesma mudança e preserva o código salvo; "Não sei" não troca o regime', () => {
    const same = renderSelection(profileState('analista', 'C13', { regimePrev: 'migrado' }));
    same.answer('rpc');
    same.answer('nao_sei');
    assert.deepEqual(same.patches, [{ regimePrevConfirmacao: 'confirmado' }, { regimePrevConfirmacao: 'nao_sei' }]);

    const sponsored = renderSelection(profileState('analista', 'C13', { regimePrev: 'rpc', funprespParticipacao: 'patrocinado', funprespAliq: .085 }));
    sponsored.answer('antigo');
    assert.deepEqual(sponsored.patches, [{ regimePrev: 'antigo', funprespParticipacao: 'nao', regimePrevConfirmacao: 'confirmado' }]);

    const calculating = renderSelection(profileState('analista', 'C13'), false);
    calculating.answer('rpc');
    assert.deepEqual(calculating.patches, [{ regimePrev: 'rpc', regimePrevConfirmacao: 'confirmado' }], 'nunca confirma um regime que não ficou em uso');
});

const styles = { formSection: '', checkboxLabel: '', label: '', input: '' };
const text = (tree: ReactTestRenderer) => JSON.stringify(tree.toJSON());

test('a pergunta de Dados básicos e o campo de Previdência mostram a mesma resposta', () => {
    const cases: Array<[Partial<CalculatorState>, string | null]> = [
        [{}, null], [{ regimePrevConfirmacao: 'nao_sei' }, 'nao_sei'],
        [{ regimePrevConfirmacao: 'confirmado' }, 'antigo'], [{ regimePrev: 'migrado', regimePrevConfirmacao: 'confirmado' }, 'rpc'],
    ];
    for (const [patch, expected] of cases) {
        const state = { ...INITIAL_STATE, ...patch };
        const answers: PensionRegimeAnswer[] = [];
        let question!: ReactTestRenderer;
        let select!: ReactTestRenderer;
        act(() => {
            question = create(<PensionRegimeQuestion state={state} nets={null} onAnswer={value => answers.push(value)} styles={styles} />);
            select = create(<PensionRegimeSelect compact value={state.regimePrev} onChange={() => assert.fail('a resposta tem caminho único')}
                answer={{ confirmation: state.regimePrevConfirmacao, onAnswer: value => answers.push(value) }} />);
        });
        const checked = question.root.findAllByProps({ type: 'radio' }).filter(input => input.props.checked).map(input => input.props.value);
        assert.deepEqual(checked, expected ? [expected] : []);
        assert.equal(select.root.findByType('select').props.value, expected ?? '');
        act(() => question.root.findByProps({ type: 'radio', value: 'nao_sei' }).props.onChange());
        act(() => select.root.findByType('select').props.onChange({ target: { value: 'antigo' } }));
        assert.deepEqual(answers, ['nao_sei', 'antigo']);
        assert.equal(/14\/10\/2013.*Vínculo anterior.*Migração/.test(text(question)), expected === 'nao_sei', 'orientação só com "Não sei"');
    }
});

test('o regime indicado segue o vínculo, e a Funpresp só é lembrada no regime limitado sem participação', () => {
    const describe = (patch: Partial<CalculatorState>) => {
        const status = describePensionRegime({ ...INITIAL_STATE, ...patch });
        return status && pensionRegimeText(status);
    };
    assert.equal(describe({}), 'Regime: sem limite do teto do INSS (não confirmado)');
    assert.equal(describe({ regimePrev: 'rpc' }), 'Regime: limitado ao teto do INSS (não confirmado). Funpresp não incluída.');
    assert.equal(describe({ regimePrev: 'rpc', funprespParticipacao: 'patrocinado', regimePrevConfirmacao: 'confirmado' }), 'Regime: limitado ao teto do INSS (confirmado)');
    assert.equal(describe({ commissionProfile: { kind: 'exclusive_cj' } as CalculatorState['commissionProfile'] }), 'Regime: INSS (RGPS)');
    assert.equal(describe({ commissionProfile: { kind: 'external', pensionRegime: 'rpps' } as CalculatorState['commissionProfile'] }), 'Regime: RPPS do órgão de origem');
    assert.equal(describe({ military: {} as CalculatorState['military'] }), null);
    assert.equal(pensionRegimeAssumption({ regimePrev: 'rpc' }), 'Regime: limitado ao teto do INSS. Funpresp não incluída.');

    let tree!: ReactTestRenderer;
    act(() => { tree = create(<PensionRegimeQuestion state={{ commissionProfile: { kind: 'exclusive_cj' } as CalculatorState['commissionProfile'] }} nets={null} onAnswer={() => {}} styles={styles} />); });
    assert.equal(tree.toJSON(), null, 'só comissionado não responde sobre o teto');
});
