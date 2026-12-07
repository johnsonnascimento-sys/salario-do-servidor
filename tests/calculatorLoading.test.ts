import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { act, create } from 'react-test-renderer';
import { useCalculatorConfig } from '../src/hooks/calculator/useCalculatorConfig';
import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { CalculatorState, CourtConfig, INITIAL_STATE } from '../src/types';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { getPayrollPresentation } from '../src/utils/payrollPresentation';
import { mapCalculationResult } from '../src/utils/mapCalculationResult';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';
import { ResultsOverview } from '../src/components/Calculator/ResultsOverview';

// Synthetic but complete input for the real eligibility preflight, before the deferred engine stub.
const config = { bases: { salario: { teste: { A1: 6000 } }, funcoes: {} }, values: {},
    historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: .1 }] } },
    payrollRules: { vrRateOnCj1: 0, gajRate: .5, specificGratificationRate: .1 },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
} as CourtConfig;
const agency = { slug: 'jmu', name: 'JMU', type: 'judiciary' };
const deferred = () => {
    let resolve!: (value: any) => void, reject!: (reason?: any) => void;
    const promise = new Promise<any>((ok, fail) => { resolve = ok; reject = fail; });
    return { promise, resolve, reject };
};
const output = (netSalary: number) => ({ netSalary, totalDeductions: 0, breakdown: { vencimento: netSalary } });

 test('loading hooks: config delay, input invalidation, races, errors and manual inputs', async () => {
    const calls: Array<ReturnType<typeof deferred>> = [];
    const engine = { calculateTotal: () => { const d = deferred(); calls.push(d); return d.promise; } } as unknown as AgencyCalculationEngine;
    let latest!: ReturnType<typeof useCalculatorResults>;
    const renders: typeof latest[] = [];
    let state: CalculatorState = { ...INITIAL_STATE, cargo: 'teste', padrao: 'A1', funcao: '0', tabelaPSS: 'teste', manualFerias: true, ferias1_3: 123,
        manualAdiant13: true, adiant13Venc: 456, segunda13FC: 789 };
    function Probe({ court }: { court: CourtConfig | null }) {
        latest = useCalculatorResults(state, engine, court, agency);
        renders.push(latest); return null;
    }
    let tree!: ReturnType<typeof create>;
    await act(async () => { tree = create(React.createElement(Probe, { court: null })); });
    assert.equal(calls.length, 0);
    assert.equal(latest.calculationStatus, 'idle');
    assert.equal(latest.calculatedState.ferias1_3, 123);
    assert.equal(latest.calculatedState.adiant13Venc, 456);
    assert.equal(latest.calculatedState.segunda13FC, 789);
    await act(async () => { tree.update(React.createElement(Probe, { court: config })); });
    assert.equal(calls.length, 1);
    assert.equal(latest.calculationStatus, 'calculating');
    await act(async () => { calls[0].resolve(output(100)); });
    assert.equal(latest.calculationStatus, 'ready');
    assert.equal(latest.calculatedState.liquido, 100);
    assert.ok(latest.resultRows.length);
    state = { ...state, dependentes: 1 };
    const firstChangedRender = renders.length;
    await act(async () => { tree.update(React.createElement(Probe, { court: config })); });
    assert.equal(renders[firstChangedRender].calculationStatus, 'calculating');
    assert.deepEqual(renders[firstChangedRender].resultRows, []);
    assert.equal(renders[firstChangedRender].calculatedState.liquido, 0);
    state = { ...state, dependentes: 2 };
    await act(async () => { tree.update(React.createElement(Probe, { court: config })); });
    await act(async () => { calls[2].resolve(output(300)); calls[1].resolve(output(200)); });
    assert.equal(latest.calculatedState.liquido, 300);
    state = { ...state, dependentes: 3 };
    await act(async () => { tree.update(React.createElement(Probe, { court: config })); });
    await act(async () => { calls[3].reject(new Error('offline')); });
    assert.equal(latest.calculationStatus, 'error');
    assert.ok(latest.calculationError);
    assert.deepEqual(latest.resultRows, []);
    state = { ...state, dependentes: 4 };
    await act(async () => { tree.update(React.createElement(Probe, { court: config })); });
    await act(async () => { calls[4].resolve(output(400)); });
    assert.equal(latest.calculationStatus, 'ready');
    assert.equal(latest.calculationError, null);
    state = { ...state, mesRef: 'DEZEMBRO', anoRef: 2027 };
    const firstDateChangedRender = renders.length;
    await act(async () => { tree.update(React.createElement(Probe, { court: config })); });
    assert.equal(renders[firstDateChangedRender].calculationStatus, 'calculating');
    assert.deepEqual(renders[firstDateChangedRender].resultRows, []);
    assert.equal(renders[firstDateChangedRender].calculatedState.liquido, 0);
    await act(async () => { calls[5].resolve(output(500)); });
    assert.equal(latest.calculationStatus, 'ready');
    assert.equal(latest.calculatedState.liquido, 500);
    await act(async () => { tree.unmount(); });
});

test('config hook: the catalog gates config, route changes hide the previous org and cancel stale work', async () => {
    const catalogRequests: Record<string, ReturnType<typeof deferred>> = {};
    const configRequests: Record<string, ReturnType<typeof deferred>> = {};
    const publicOrg = (slug: string) => ({ org_slug: slug, status: 'active' });
    const effective = { org_slug: 'jmu', org_name: 'Justiça Militar da União', power_name: 'PJU' };
    (globalThis as any).__calculatorIO = {
        navigate: () => {},
        catalog: (slug: string) => (catalogRequests[slug] = deferred()).promise,
        config: (slug: string) => (configRequests[slug] = deferred()).promise,
    };
    let latest!: ReturnType<typeof useCalculatorConfig>;
    const renders: typeof latest[] = [];
    function Probe({ slug }: { slug: string }) { latest = useCalculatorConfig(slug); renders.push(latest); return null; }
    let tree!: ReturnType<typeof create>;
    await act(async () => { tree = create(React.createElement(Probe, { slug: 'stm' })); });
    assert.ok(catalogRequests.jmu);
    assert.deepEqual(Object.keys(configRequests), []);
    assert.equal(latest.loadingConfig, true);
    await act(async () => { catalogRequests.jmu.resolve(publicOrg('jmu')); });
    assert.ok(configRequests.jmu);
    await act(async () => { configRequests.jmu.resolve(effective); });
    assert.deepEqual(latest.agency, { slug: 'jmu', name: 'Justiça Militar da União', type: 'PJU' });
    assert.equal(latest.loadingConfig, false);
    const firstChangedRender = renders.length;
    await act(async () => { tree.update(React.createElement(Probe, { slug: 'cjf' })); });
    assert.equal(renders[firstChangedRender].agency, null);
    assert.equal(renders[firstChangedRender].courtConfig, null);
    await act(async () => { catalogRequests.cjf.resolve(publicOrg('cjf')); });
    await act(async () => { tree.update(React.createElement(Probe, { slug: 'missing' })); });
    await act(async () => { catalogRequests.missing.resolve(null); });
    await act(async () => { configRequests.cjf.resolve({ ...effective, org_slug: 'cjf' }); });
    assert.equal(latest.agency, null);
    assert.equal(latest.unavailableStatus, 'not_found');
    assert.match(latest.agencyError ?? '', /não encontrado/);
    assert.equal(latest.loadingConfig, false);
    assert.deepEqual(Object.keys(configRequests), ['jmu', 'cjf']);

    await act(async () => { tree.update(React.createElement(Probe, { slug: 'cjf' })); });
    assert.equal(latest.agencyError, null);
    await act(async () => { catalogRequests.cjf.resolve(publicOrg('cjf')); });
    await act(async () => { configRequests.cjf.reject(new Error('offline')); });
    assert.equal(latest.unavailableStatus, 'error');
    assert.equal(latest.configError, 'offline');
    assert.equal(latest.loadingConfig, false);
    await act(async () => { tree.unmount(); });
});

import { validatePublicSupabaseConfig } from '../src/lib/publicSupabaseConfig';

test('production public Supabase config rejects missing values, insecure URLs and privileged keys', () => {
    const url = 'https://example.supabase.co';
    const jwt = (role: string) => 'header.' + Buffer.from(JSON.stringify({ role })).toString('base64url') + '.signature';
    const secret = jwt('service_role');
    const bad: Array<[string | undefined, string | undefined]> = [
        [undefined, undefined], [url, undefined], [undefined, jwt('anon')],
        ['http://example.supabase.co', jwt('anon')], ['https://user:password@example.supabase.co', jwt('anon')],
        [url, secret], [url, 'sb_secret_sensitive'], [url, 'invalid-sensitive-key']
    ];
    for (const [candidateUrl, key] of bad) {
        assert.throws(() => validatePublicSupabaseConfig(candidateUrl, key), error => {
            assert.ok(error instanceof Error);
            if (key) assert.ok(!error.message.includes(key));
            return true;
        });
    }
    assert.deepEqual(validatePublicSupabaseConfig(url, jwt('anon')), { url, key: jwt('anon') });
    assert.deepEqual(validatePublicSupabaseConfig(url, 'sb_publishable_test'), { url, key: 'sb_publishable_test' });
});
import { readFileSync } from 'node:fs';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';

test('anonymized November snapshot preserves stored inputs and engine calculation when reopened', async () => {
    const fixture = JSON.parse(readFileSync(new URL('./fixtures/november-2026.json', import.meta.url), 'utf8'));
    const config = mapEffectiveConfigToCourtConfig(fixture.effectiveConfig);
    const originalSnapshot = JSON.stringify(fixture);
    const restored = hydrateCalculatorState(fixture.calculatorState, fixture.resultRows);
    const engine = new AgencyCalculationEngine();
    const direct = await engine.calculateTotal(mapStateToAgencyParams(restored, 'jmu', config));
    assert.ok(Math.abs(direct.netSalary - fixture.expectedNetSalary) <= 0.01, `net ${direct.netSalary} expected ${fixture.expectedNetSalary}`);
    const roundTrip = hydrateCalculatorState(JSON.parse(JSON.stringify(stripCalculatedFieldsFromCalculatorState(restored))));
    const recalculated = await engine.calculateTotal(mapStateToAgencyParams(roundTrip, 'jmu', config));
    assert.deepEqual(recalculated, direct);
    let latest!: ReturnType<typeof useCalculatorResults>;
    function Probe() { latest = useCalculatorResults(roundTrip, engine, config, agency); return null; }
    let tree!: ReturnType<typeof create>;
    await act(async () => { tree = create(React.createElement(Probe)); });
    assert.equal(latest.calculationStatus, 'ready');
    assert.equal(latest.calculatedState.liquido, 14170.86);
    assert.equal(JSON.stringify(fixture), originalSnapshot);
    assert.ok(latest.resultRows.length > 0);
    assert.equal(roundTrip.manualAdiant13, restored.manualAdiant13);
    assert.deepEqual(roundTrip.rubricasExtras, restored.rubricasExtras);
    assert.equal(roundTrip.tabelaIR, restored.tabelaIR);
    assert.equal(roundTrip.tabelaPSS, restored.tabelaPSS);
    await act(async () => { tree.unmount(); });
});


test('payroll presentation uses origin for daily rows and hides previous totals while recalculating', async () => {
    const calls: Array<ReturnType<typeof deferred>> = [];
    const engine = { calculateTotal: () => { const pending = deferred(); calls.push(pending); return pending.promise; } } as unknown as AgencyCalculationEngine;
    let state: CalculatorState = { ...INITIAL_STATE, cargo: 'teste', padrao: 'A1', funcao: '0', tabelaPSS: 'teste', auxAlimentacao: 0,
        rubricasExtras: ['Deslocamento', 'Embarque', 'DIÁRIAS (SEM ADICIONAL DE EMBARQUE)'].map((descricao, index) => ({
            id: `manual-${index}`, tipo: 'C', descricao, valor: 100, incideIR: false, incidePSS: false, isEA: false,
        })) };
    let latest!: ReturnType<typeof useCalculatorResults>;
    function Probe() { latest = useCalculatorResults(state, engine, config, agency); return null; }
    let tree!: ReturnType<typeof create>;
    await act(async () => { tree = create(React.createElement(Probe)); });
    await act(async () => { calls[0].resolve({ netSalary: 7100, totalDeductions: 200,
        breakdown: { vencimento: 6000, diariasBruto: 1000, diariasValor: 800, diariasDescAlim: 200 } }); });
    assert.equal(latest.calculationStatus, 'ready');
    assert.equal(latest.dailiesResultRows.length, 2);
    assert.ok(latest.dailiesResultRows.every(row => latest.resultRows.includes(row)));
    assert.ok(latest.dailiesResultRows.every(row => row.paymentGroup === 'dailies'));
    const restoredRows = JSON.parse(JSON.stringify(latest.resultRows));
    assert.equal(getPayrollPresentation(latest.effectiveState, restoredRows).dailiesNet, 800);
    const presentation = getPayrollPresentation({ ...state, ...latest.calculatedState }, latest.resultRows, latest.dailiesResultRows);
    assert.equal(presentation.payrollCredits, 6300);
    assert.equal(presentation.payrollDebits, 0);
    assert.equal(presentation.payrollNet, 6300);
    assert.equal(presentation.dailiesNet, 800);
    assert.equal(presentation.totalNet, 7100);
    assert.equal(presentation.dailiesCredits, 1000);
    assert.equal(presentation.dailiesDebits, 200);
    for (const description of state.rubricasExtras.map(row => row.descricao.toUpperCase())) {
        assert.ok(presentation.payrollRows.some(row => row.label === description && row.value === 100));
    }
    let overview!: ReturnType<typeof create>;
    await act(async () => { overview = create(React.createElement(ResultsOverview, {
        state: { ...state, ...latest.calculatedState }, resultRows: latest.resultRows, dailiesResultRows: latest.dailiesResultRows,
        calculationReady: false, resultMessage: 'Apuração pendente',
    })); });
    const markup = JSON.stringify(overview.toJSON());
    assert.ok(markup.includes('Apuração pendente'));
    assert.ok(!markup.includes('6.300'));
    assert.ok(!markup.includes('7.100'));
    state = { ...state, dependentes: 1 };
    await act(async () => { tree.update(React.createElement(Probe)); });
    assert.equal(latest.calculationStatus, 'calculating');
    assert.deepEqual(latest.resultRows, []);
    assert.deepEqual(latest.dailiesResultRows, []);
    await act(async () => { tree.unmount(); overview.unmount(); });
});


test('December 2026 Technician A1 and A2 use the same posted cents in the result and footer', async () => {
    const fixture = JSON.parse(readFileSync(new URL('./fixtures/november-2026.json', import.meta.url), 'utf8'));
    const cases = [
        { padrao: 'A1', engineNet: 9004.20946358, posted: [4073.63, 5703.08, 1860.51, 1176.76, 1456.26], net: 9004.20 },
        { padrao: 'A2', engineNet: 9186.05758046, posted: [4195.86, 5874.21, 1860.51, 1219.29, 1525.24], net: 9186.05 },
    ];
    const engine = new AgencyCalculationEngine();
    for (const orgSlug of ['jmu', 'cjf']) {
        const config = mapEffectiveConfigToCourtConfig({ ...fixture.effectiveConfig, org_slug: orgSlug });
        const organization = { ...agency, slug: orgSlug };
        for (const { padrao, engineNet, posted, net } of cases) {
            const state: CalculatorState = {
                ...INITIAL_STATE, cargo: 'tecnico', padrao, funcao: '0', mesRef: 'DEZEMBRO', anoRef: 2026, periodo: 2,
                tabelaPSS: '2026', tabelaIR: '2025_maio', auxAlimentacao: 1860.51,
            };
            const official = await engine.calculateTotal(mapStateToAgencyParams(state, orgSlug, config));
            assert.ok(Math.abs(official.netSalary - engineNet) < 1e-8);
            let latest!: ReturnType<typeof useCalculatorResults>;
            function Probe() {
                latest = useCalculatorResults(state, engine, config, organization);
                return null;
            }
            let tree!: ReturnType<typeof create>;
            await act(async () => { tree = create(React.createElement(Probe)); });
            assert.equal(latest.calculationStatus, 'ready');
            assert.deepEqual(latest.resultRows.map(row => row.value), posted);
            const presentation = getPayrollPresentation(latest.effectiveState, latest.resultRows);
            assert.equal(presentation.payrollNet, net);
            assert.equal(presentation.totalNet, net);
            assert.equal(latest.calculatedState.liquido, net);
            assert.equal(latest.effectiveState.liquido, net);
            assert.equal(latest.effectiveState.pssMensal, official.breakdown.pss);
            assert.equal(latest.effectiveState.irMensal, official.breakdown.irrf);
            await act(async () => { tree.unmount(); });
        }
    }
});


test('the payslip posts RRA withheld on night work and counts overlapping monthly IR effects once', async () => {
    const fixture = JSON.parse(readFileSync(new URL('./fixtures/november-2026.json', import.meta.url), 'utf8'));
    const state: CalculatorState = {
        ...INITIAL_STATE, cargo: 'tecnico', padrao: 'A2', funcao: '0', mesRef: 'DEZEMBRO', anoRef: 2026, periodo: 2,
        tabelaPSS: '2026', tabelaIR: '2025_maio', auxAlimentacao: 1860.51,
    };
    const config = mapEffectiveConfigToCourtConfig(fixture.effectiveConfig);
    config.nightShift = { enabled: true, rate: .25, reducedHourMinutes: 52.5, blockForCommissioned: false, applyToOvertime: true };
    config.historico_ir_metadata = {
        synthetic: {
            validFrom: '2026-01-01', reference: 'Tabela sintética para regressão',
            rra: { deductDependents: false, deductComplementaryPension: false, reductionApplicable: false },
        },
    };
    config.historico_ir_brackets = { synthetic: [{ min: 0, max: Infinity, rate: .275, deduction: 908.73 }] };
    const engine = new AgencyCalculationEngine();
    const calculate = async (input: CalculatorState, activeConfig = config) => {
        const result = await engine.calculateTotal(mapStateToAgencyParams(input, 'jmu', activeConfig));
        const effective = { ...input, ...mapCalculationResult(result, result.breakdown.abateTeto) };
        const { resultRows } = buildCalculatorResultRows(effective, activeConfig, 'jmu');
        return { result, resultRows, presentation: getPayrollPresentation(effective, resultRows) };
    };
    const night = await calculate({
        ...state,
        nightShiftEntries: [
            { id: 'night-ea', horasRelogio: 200, valorBrutoManual: 10000, isEA: true, excluirIR: false, competenciasEA: ['2025-12'] },
        ],
    });
    assert.equal(night.result.breakdown.irEA, 1841.27);
    assert.equal(night.resultRows.find(row => row.label === 'IMPOSTO DE RENDA-EA (ADICIONAL NOTURNO)')?.value, 1841.27);
    assert.equal(night.presentation.payrollNet, 17344.78);

    const lowerBaseConfig = {
        ...config,
        bases: { ...config.bases, salario: { ...config.bases.salario, tecnico: { ...config.bases.salario.tecnico, A2: 1000 } } },
    };
    const combined = await calculate({
        ...state,
        overtimeEntries: [{ id: 'he', qtd50: 0, qtd100: 0, valorBrutoManual: 10000, isEA: false, excluirIR: false }],
        substitutionEntries: [{ id: 'subst', dias: {}, valorBrutoManual: 10000, isEA: false, excluirIR: false, pssIsEA: false }],
    }, lowerBaseConfig);
    assert.equal(combined.result.breakdown.heIrMensal + combined.result.breakdown.substituicaoIrMensal, 5500);
    assert.equal(combined.presentation.payrollRows.find(row => row.label === 'IMPOSTO DE RENDA-EC (EXERCÍCIO CORRENTE)')?.value, 5246.60);
    assert.equal(combined.presentation.payrollNet, 18996.95);
});
