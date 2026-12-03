import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create } from 'react-test-renderer';
import { readFileSync } from 'node:fs';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import type { OccupationalPayEntry } from '../src/types/occupationalPay';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { calculateMonthlyPensionContext } from '../src/services/agency/engine/modules/pensionContext';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import type { EffectiveConfig } from '../src/services/config/types';
import { buildCalculatorSearchIndex, searchCalculator } from '../src/components/Calculator/calculatorSearchIndex';
import { DangerPayCard } from '../src/components/Calculator/cards/DangerPayCard';
import { useDynamicPresetInstances } from '../src/components/Calculator/hooks/useDynamicPresetInstances';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';

const entry: OccupationalPayEntry = {
    id: 'danger-1', modality: 'danger', dangerNoPssOption: true,
};
const period = { valid_from: '2025-02-01', valid_to: null, source: 'Fonte de teste' };
const federal = {
    ...period, pss: false as const, pssSource: 'PSS', incomeTaxSource: 'IR', funprespSource: 'Funpresp',
};
const config: CourtConfig = {
    orgSlug: 'jmu', powerName: 'PJU', dangerPayEnabled: true,
    federalDangerPay: { versions: [{ ...federal, rates: { danger: 10 } }] },
    federalOccupationalPay: { versions: [{ ...federal, rates: { minimum: 5, medium: 10, maximum: 20, xray: 10 } }] },
    pjuOccupationalCeiling: { versions: [period] },
    constitutionalCeilingReference: { versions: [{ ...period, amount: 46366.19, source: 'https://example.org/teto' }] },
    bases: { salario: { tecnico: { A1: 6000 } }, funcoes: { cj1: 5000 } }, values: {},
    historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: .1 }] } },
    historico_ir: { teste: 100 },
    historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: .2, deduction: 0 }] },
    historico_ir_metadata: { teste: { validFrom: '2026-01-01', reference: 'Tabela sintética',
        rra: { reductionApplicable: false, deductDependents: false, deductComplementaryPension: false },
        payroll: { simplifiedDeduction: 0, reductionApplicable: false } } },
    payrollRules: { gajRate: .5, specificGratificationRate: .1, vrRateOnCj1: .1, monthDayDivisor: 30,
        overtimeMonthHours: 200, transportWorkdays: 22, transportDiscountRate: .06, irrfTopRate: .2 },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
};
const state: CalculatorState = { ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO', cargo: 'tecnico',
    padrao: 'A1', funcao: 'cj1', tabelaPSS: 'teste', tabelaIR: 'teste', regimePrev: 'antigo' };
const engine = new AgencyCalculationEngine();
const calculate = (entries: OccupationalPayEntry[], patch = {}, court = config) => engine.calculateTotal(
    mapStateToAgencyParams({ ...state, occupationalPayEntries: entries, ...patch }, 'jmu', court));

test('motor usa somente vencimento, com IR mensal e sem alterar PSS', async () => {
    const baseline = await calculate([]);
    const result = await calculate([{ ...entry, basicSalary: 99999 }]);
    const pay = result.breakdown.occupationalPayMemory;
    assert.equal(pay.status, 'ready', pay.reason);
    assert.equal(pay.code, 'periculosidade');
    assert.equal(pay.months[0].base, 6000);
    assert.equal(pay.amount, 600);
    assert.equal(result.breakdown.pss, baseline.breakdown.pss);
    assert.equal(result.breakdown.irrf - baseline.breakdown.irrf, 120);
    assert.equal(result.netSalary - baseline.netSalary, 480);
    const previousEntry = { ...entry, dangerGrantedForFullMonth: false };
    const restored = hydrateCalculatorState({ ...state, occupationalPayEntries: [previousEntry] });
    assert.equal((await calculate(restored.occupationalPayEntries ?? [])).breakdown.occupationalPayMemory.amount, 600);
});

test('motor bloqueia duplicata e coincidência de competência com insalubridade', async () => {
    const unhealthy: OccupationalPayEntry = { id: 'insal', modality: 'medium' };
    const same = await calculate([entry, unhealthy]);
    assert.match(same.breakdown.occupationalPayMemory.reason, /mesma competência/);
    const duplicate = await calculate([entry, { ...entry, id: 'danger-2' }]);
    assert.match(duplicate.breakdown.occupationalPayMemory.reason, /apenas um lançamento/);
    const otherMonth = await calculate([entry, { ...unhealthy, tax: 'rra', competenciasEA: ['2025-11'] }]);
    assert.equal(otherMonth.breakdown.occupationalPayMemories.find(pay => pay.entryId === entry.id)?.status, 'ready');
});

test('Periculosidade integra a Funpresp mensal documentada sem alterar o PSS', async () => {
    const court: CourtConfig = { ...config, previdenciaComplementar: {
        enabled: true, scope: 'patrocinado', baseRule: 'excedente_teto_rgps', includeThirteenth: true,
        sponsoredRate: { min: .065, max: .085, step: .005, defaultRpc: .085 },
        facultativeRate: { minIfPositive: .025, default: 0 },
        linkedRate: { min: .065, max: .22, step: .005 }, minimumUrpUnits: 10,
        urpByCompetence: { '2026-11': 100 }, urpSourcesByCompetence: { '2026-11': 'https://example.test/urp' },
    } };
    const payroll = { regimePrev: 'rpc', funprespParticipacao: 'patrocinado', funprespAliq: .085 };
    const election = { ...entry, noFunprespOption: false, funprespOptionReference: 'PROTOCOLO-TESTE',
        funprespOptionDate: '2026-10-20' };
    const baseline = await calculate([{ ...entry, noFunprespOption: true }], payroll, court);
    const full = await calculate([election], payroll, court);
    assert.equal(full.breakdown.occupationalPayMemory.status, 'ready');
    assert.equal(full.pensionMemory?.mensal.componentes.periculosidade, 600);
    assert.equal(full.pensionMemory?.mensal.descontoFolha, baseline.pensionMemory!.mensal.descontoFolha + 51);
    assert.equal(full.breakdown.pss, baseline.breakdown.pss);
    assert.equal(full.breakdown.irrf, baseline.breakdown.irrf - 10.2);
    const partial = { ...election, funprespOptionDate: '2026-11-15', funprespEligibleAmount: 300,
        funprespEligibleBasicSalary: 6000 };
    const partialResult = await calculate([partial], payroll, court);
    assert.equal(partialResult.pensionMemory?.mensal.componentes.periculosidade, 300);
    assert.equal(partialResult.breakdown.occupationalPayMemory.amount, 600);
    const linked = await calculate([election], { ...payroll, regimePrev: 'antigo',
        funprespParticipacao: 'vinculado', funprespBaseIntegral: 9500, funprespVinculadaInicio: '2026-11' }, court);
    assert.equal(linked.pensionMemory?.mensal.componentes.periculosidade, 600);
    assert.equal(linked.pensionMemory?.mensal.baseComplementar, 9500);
    assert.equal(linked.pensionMemory?.mensal.patrocinador, 0);
    const crossCeiling = { ...court, historico_pss: { teste: { ...config.historico_pss!.teste, teto_rgps: 9200 } } };
    const selectionParams = mapStateToAgencyParams({ ...state, regimePrev: 'rpc',
        funprespParticipacao: 'nao', occupationalPayEntries: [election] }, 'jmu', crossCeiling);
    const selection = await calculateMonthlyPensionContext(selectionParams);
    assert.deepEqual(selection.allowed, ['nao', 'patrocinado']);
    for (const invalid of [{ ...partial, funprespEligibleBasicSalary: 5000 },
        { ...partial, funprespEligibleAmount: 601 }, { ...election, funprespOptionDate: '2026-12-01' },
        { ...election, funprespOptionReference: '' }]) {
        const result = await calculate([invalid], payroll, court);
        assert.equal(result.breakdown.occupationalPayMemory.status, 'pending');
    }
});

test('confirmações, cobertura e hipóteses fora do recorte são validadas pelo motor', async () => {
    for (const result of [
        await calculate([{ ...entry, dangerNoPssOption: false }]),
        await calculate([{ ...entry, tax: 'rra', competenciasEA: ['2025-10'] }]),
        await calculate([entry], { funprespParticipacao: 'patrocinado' }),
        await calculate([entry], { anoRef: 2025, mesRef: 'JANEIRO' }),
        await calculate([entry], {}, { ...config, dangerPayEnabled: false }),
    ]) assert.equal(result.breakdown.occupationalPayMemory.status, 'pending');
});

test('configuração e busca exigem habilitação; snapshot preserva o lançamento', () => {
    const effective = { org_slug: 'jmu', org_name: 'JMU', power_name: 'PJU',
        periculosidade_pay: config.federalDangerPay, periculosidade_activation: { enabled: true } } as EffectiveConfig;
    const mapped = mapEffectiveConfigToCourtConfig(effective);
    assert.equal(mapped.federalDangerPay, config.federalDangerPay);
    assert.equal(searchCalculator(buildCalculatorSearchIndex(mapped), 'periculosidade')[0]?.id, 'periculosidade');
    assert.equal(searchCalculator(buildCalculatorSearchIndex({ ...mapped, dangerPayEnabled: false }), 'periculosidade').length, 0);
    const snapshot = stripCalculatedFieldsFromCalculatorState({ ...state, occupationalPayEntries: [entry] });
    assert.deepEqual(hydrateCalculatorState(snapshot).occupationalPayEntries, [entry]);
});

test('card inicia sem incidência de PSS e preserva os demais lançamentos', () => {
    const other: OccupationalPayEntry = { id: 'insal', modality: 'medium' };
    let inputs: CalculatorState;
    let actions: ReturnType<typeof useDynamicPresetInstances>;
    function Harness() {
        [inputs, setInputs] = useState({ ...state, occupationalPayEntries: [other] });
        const update = (field: keyof CalculatorState, value: unknown) => setInputs(current => ({ ...current, [field]: value }));
        actions = useDynamicPresetInstances({ state: inputs, update, updateSubstDays: () => {}, functionKeys: [],
            transportIndemnityEnabled: false, dangerPayEnabled: true });
        const danger = actions.enabledPresets.find(preset => preset.presetId === 'periculosidade');
        return danger && <DangerPayCard state={inputs} update={update} entryId={danger.occupationalPayEntryId!}
            styles={{ checkboxLabel: '', label: '', input: '' }} />;
    }
    let setInputs: React.Dispatch<React.SetStateAction<CalculatorState>>;
    let tree: ReturnType<typeof create>;
    act(() => { tree = create(<Harness />); });
    act(() => { actions!.includePreset('periculosidade'); });
    const panel = tree!.root.findAllByType('details')[0];
    assert.equal(panel.props.open, false);
    const radios = panel.findAllByType('input').filter(input => input.props.type === 'radio');
    const availableChoices = radios.filter(input => !input.props.disabled);
    assert.deepEqual(availableChoices.map(input => input.props.value), ['mensal', 'excluir']);
    const pssExclusion = availableChoices[1];
    assert.equal(pssExclusion.props.checked, true);
    act(() => { panel.props.onToggle({ currentTarget: { open: true } }); });
    assert.equal(panel.props.open, true);
    assert.equal(inputs!.occupationalPayEntries?.find(input => input.modality === 'danger')?.dangerNoPssOption, true);
    act(() => { actions!.removePreset(actions!.enabledPresets.find(item => item.presetId === 'insalubridade')!); });
    assert.deepEqual(inputs!.occupationalPayEntries?.map(item => item.modality), ['danger']);
    act(() => { actions!.removePreset(actions!.enabledPresets.find(item => item.presetId === 'periculosidade')!); });
    assert.deepEqual(inputs!.occupationalPayEntries, []);
    act(() => { tree!.unmount(); });
});

test('migration registra cobertura, fases de configuração e evidência normativa', () => {
    const sql = readFileSync('supabase/migrations/20261203155000_periculosidade_jmu.sql', 'utf8');
    assert.match(sql, /jsonb_build_object\('danger', 10\)/);
    assert.match(sql, /'periculosidade_activation'|\{periculosidade_activation\}/);
    assert.match(sql, /'2025-02-01'/);
    assert.match(sql, /'1991-12-01'/);
    assert.match(sql, /'subject', 'Periculosidade'/);
});
