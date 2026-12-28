import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create } from 'react-test-renderer';
import { readFileSync } from 'node:fs';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import type { OccupationalPayEntry } from '../src/types/occupationalPay';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import type { EffectiveConfig } from '../src/services/config/types';
import { buildCalculatorSearchIndex, searchCalculator } from '../src/components/Calculator/calculatorSearchIndex';
import { HardshipPayCard } from '../src/components/Calculator/cards/HardshipPayCard';
import { useDynamicPresetInstances } from '../src/components/Calculator/hooks/useDynamicPresetInstances';
import { occupationalPayAuditRows } from '../src/utils/occupationalPayPresentation';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';

const entry: OccupationalPayEntry = {
    id: 'hardship-1', modality: 'hardship', tax: 'mensal', hardshipNoPssOption: true,
};
const period = { valid_from: '2025-02-01', valid_to: null, source: 'Resolução CJF nº 954/2025' };
const federal = {
    ...period, pss: false as const, pssSource: 'Resolução CJF nº 954/2025, art. 4º', incomeTaxSource: 'IR', funprespSource: 'Funpresp',
};
const config: CourtConfig = {
    orgSlug: 'cjf', powerName: 'PJU', hardshipPayEnabled: true,
    capabilities: { occupationalPay: { usesCjfCommissionReference: true } },
    federalHardshipPay: { versions: [{ ...federal, rates: { hardship: 20 } }] },
    federalOccupationalPay: { versions: [{ ...federal, rates: { minimum: 5, medium: 10, maximum: 20, xray: 10 } }] },
    federalDangerPay: { versions: [{ ...federal, rates: { danger: 10 } }] },
    dangerPayEnabled: true,
    cjfOccupationalPay: { versions: [{ ...period, externalBase: 'limited_origin', exclusiveBase: 'reference', rgpsSource: 'RGPS' }] },
    analystC13Salary: { versions: [{ ...period, amount: 10000 }] },
    pjuOccupationalCeiling: { versions: [period] },
    constitutionalCeilingReference: { versions: [{ ...period, amount: 46366.19, source: 'https://example.org/teto' }] },
    bases: { salario: { tecnico: { A1: 6000 } }, funcoes: { cj1: 5000 } }, values: {},
    historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: .1 }] } },
    historico_ir: { teste: 100 },
    historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: .2, deduction: 0 }] },
    historico_ir_metadata: { teste: { validFrom: '2026-01-01', reference: 'Tabela sintética',
        rra: { reductionApplicable: false, deductDependents: false, deductComplementaryPension: false },
        payroll: { simplifiedDeduction: 0, reductionApplicable: false } } },
    rgps: { versions: [{ validFrom: '2025-02-01', validTo: null, teto: 8000, faixas: [{ ate: 8000, aliq: 0.14 }], source: 'RGPS' }] },
    commission: {
        enabled: true,
        versions: [{ validFrom: '2025-02-01', validTo: null, cjIntegral: { cj1: 12000 }, fc: {}, cjOptionRate: 0.65, source: 'Lei 11.416' }],
    },
    payrollRules: { gajRate: .5, specificGratificationRate: .1, vrRateOnCj1: .1, monthDayDivisor: 30,
        overtimeMonthHours: 200, transportWorkdays: 22, transportDiscountRate: .06, irrfTopRate: .2 },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
};
const state: CalculatorState = { ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO', cargo: 'tecnico',
    padrao: 'A1', funcao: 'cj1', tabelaPSS: 'teste', tabelaIR: 'teste', regimePrev: 'antigo' };
const engine = new AgencyCalculationEngine();
const calculate = (entries: OccupationalPayEntry[], patch = {}, court = config) => engine.calculateTotal(
    mapStateToAgencyParams({ ...state, occupationalPayEntries: entries, ...patch }, 'cjf', court));

test('motor calcula 20% sobre vencimento com IR mensal e sem PSS', async () => {
    const baseline = await calculate([]);
    const result = await calculate([entry]);
    const pay = result.breakdown.occupationalPayMemory;
    assert.equal(pay.status, 'ready', pay.reason);
    assert.equal(pay.code, 'penosidade');
    assert.equal(pay.months[0].base, 6000);
    assert.equal(pay.months[0].percentage, 20);
    assert.equal(pay.amount, 1200);
    assert.equal(result.breakdown.pss, baseline.breakdown.pss);
    assert.equal(result.breakdown.irrf - baseline.breakdown.irrf, 240);
    assert.equal(result.netSalary - baseline.netSalary, 960);

    const rows = occupationalPayAuditRows(pay);
    assert.equal(rows.find(([field]) => field === 'Enquadramento reconhecido')?.[1], 'Penosidade');
    assert.equal(rows.find(([field]) => field === 'PSS sem incidência')?.[1], 'Resolução CJF nº 954/2025, art. 4º');
});

test('motor aplica referência Analista C13 para sem vínculo e limite para requisitado no CJF', async () => {
    const exclusive = await calculate([entry], {
        commissionProfile: { kind: 'exclusive_cj', cjCode: 'cj1' },
    });
    const exclusivePay = exclusive.breakdown.occupationalPayMemory;
    assert.equal(exclusivePay.status, 'ready', exclusivePay.reason);
    assert.equal(exclusivePay.months[0].base, 10000);
    assert.equal(exclusivePay.amount, 2000);

    const req = await calculate([{ ...entry, requisitionConfirmed: true }], {
        commissionProfile: {
            kind: 'external',
            originLink: 'statutory',
            originBasicSalary: 15000,
            originRemuneration: 18000,
            pensionRegime: 'rpps',
            withholdingMonthly: 0,
            payment: 'judiciary',
            cjOption: 'full',
        },
    });
    const reqPay = req.breakdown.occupationalPayMemory;
    assert.equal(reqPay.status, 'ready', reqPay.reason);
    assert.equal(reqPay.months[0].base, 10000);
    assert.equal(reqPay.amount, 2000);
});

test('motor permite acúmulo com insalubridade ou periculosidade, mas bloqueia duplicidade de penosidade', async () => {
    const unhealthy: OccupationalPayEntry = { id: 'insal', modality: 'medium' };
    const withUnhealthy = await calculate([entry, unhealthy]);
    assert.equal(withUnhealthy.breakdown.occupationalPayMemories.every(item => item.status === 'ready'), true);

    const duplicate = await calculate([entry, { ...entry, id: 'hardship-2' }]);
    assert.match(duplicate.breakdown.occupationalPayMemory.reason, /apenas um lançamento de penosidade/);

    const manualDup = await calculate([entry], {
        rubricasExtras: [{ id: 'r1', tipo: 'C', descricao: 'Adicional de Penosidade', valor: 500, incideIR: true, incidePSS: false }],
    });
    assert.match(manualDup.breakdown.occupationalPayMemory.reason, /atividade penosa/);
});

test('Personalizar cálculo altera base e Funpresp soma na base complementar', async () => {
    const court: CourtConfig = { ...config, previdenciaComplementar: {
        enabled: true, scope: 'patrocinado', baseRule: 'excedente_teto_rgps', includeThirteenth: true,
        sponsoredRate: { min: .065, max: .085, step: .005, defaultRpc: .085 },
        facultativeRate: { minIfPositive: .025, default: 0 },
        linkedRate: { min: .065, max: .22, step: .005 }, minimumUrpUnits: 10,
        urpByCompetence: { '2026-11': 100 }, urpSourcesByCompetence: { '2026-11': 'https://example.test/urp' },
    } };
    const payroll = { regimePrev: 'rpc', funprespParticipacao: 'patrocinado', funprespAliq: .085 };
    const customEntry: OccupationalPayEntry = { ...entry, noFunprespOption: false, composicaoBase: { gaj: true } };
    const baseline = await calculate([{ ...customEntry, noFunprespOption: true }], payroll, court);
    const full = await calculate([customEntry], payroll, court);
    assert.equal(full.breakdown.occupationalPayMemory.status, 'ready');
    // base = 6000 (vencimento) + 3000 (gaj 0.5 * 6000) = 9000 -> 20% = 1800
    assert.equal(full.breakdown.occupationalPayMemory.amount, 1800);
    assert.equal(full.pensionMemory?.mensal.componentes.penosidade, 1800);
    assert.equal(full.pensionMemory?.mensal.descontoFolha, baseline.pensionMemory!.mensal.descontoFolha + 153);

    // Insalubridade e raios X seguem a mesma opção: 20% e 10% de 6000, com alíquota de 8,5%.
    for (const [modality, amount, share] of [['maximum', 1200, 102], ['xray', 600, 51]] as const) {
        const option: OccupationalPayEntry = { id: modality, modality, noFunprespOption: false };
        const without = await calculate([{ ...option, noFunprespOption: true }], payroll, court);
        const included = await calculate([option], payroll, court);
        assert.equal(included.breakdown.occupationalPayMemory.amount, amount);
        assert.equal(Math.round((included.pensionMemory!.mensal.descontoFolha - without.pensionMemory!.mensal.descontoFolha) * 100), share * 100);
    }
});

test('configuração habilita penosidade apenas no CJF e não na JMU', () => {
    const effectiveCjf = { org_slug: 'cjf', org_name: 'CJF', power_name: 'PJU',
        penosidade_pay: config.federalHardshipPay, penosidade_activation: { enabled: true } } as EffectiveConfig;
    const mappedCjf = mapEffectiveConfigToCourtConfig(effectiveCjf);
    assert.equal(searchCalculator(buildCalculatorSearchIndex(mappedCjf), 'penosidade')[0]?.id, 'penosidade');

    const effectiveJmu = { org_slug: 'jmu', org_name: 'JMU', power_name: 'PJU',
        penosidade_pay: config.federalHardshipPay } as EffectiveConfig;
    const mappedJmu = mapEffectiveConfigToCourtConfig(effectiveJmu);
    assert.equal(searchCalculator(buildCalculatorSearchIndex(mappedJmu), 'penosidade').length, 0);

    const snapshot = stripCalculatedFieldsFromCalculatorState({ ...state, occupationalPayEntries: [entry] });
    assert.deepEqual(hydrateCalculatorState(snapshot).occupationalPayEntries, [entry]);
});

test('card inicia com PSS Sem incidência selecionado por padrão, Funpresp e Personalizar cálculo', () => {
    let inputs: CalculatorState;
    let actions: ReturnType<typeof useDynamicPresetInstances>;
    function Harness() {
        [inputs, setInputs] = useState({ ...state });
        const update = (field: keyof CalculatorState, value: unknown) => setInputs(current => ({ ...current, [field]: value }));
        actions = useDynamicPresetInstances({ state: inputs, update, updateSubstDays: () => {}, functionKeys: [],
            transportIndemnityEnabled: false, hardshipPayEnabled: true });
        const hardship = actions.enabledPresets.find(preset => preset.presetId === 'penosidade');
        return hardship && <HardshipPayCard state={inputs} update={update} entryId={hardship.occupationalPayEntryId!}
            courtConfig={config} careerBasicSalary={6000} styles={{ checkboxLabel: '', label: '', input: '' }} />;
    }
    let setInputs: React.Dispatch<React.SetStateAction<CalculatorState>>;
    let tree: ReturnType<typeof create>;
    act(() => { tree = create(<Harness />); });
    act(() => { actions!.includePreset('penosidade'); });

    const panel = tree!.root.findAllByType('details')[0];
    assert.equal(panel.props.open, false);
    const radios = panel.findAllByType('input').filter(input => input.props.type === 'radio');
    const availableChoices = radios.filter(input => !input.props.disabled);
    assert.deepEqual(availableChoices.map(input => input.props.value), ['mensal', 'excluir']);
    assert.equal(availableChoices[0].props.checked, true);
    assert.equal(availableChoices[1].props.checked, true);
    assert.equal(inputs!.occupationalPayEntries?.find(item => item.modality === 'hardship')?.hardshipNoPssOption, true);

    act(() => { setInputs(current => ({ ...current, funprespParticipacao: 'patrocinado' })); });
    const funprespCheckbox = panel.findAllByType('input').find(input => input.props.type === 'checkbox')!;
    act(() => { funprespCheckbox.props.onChange({ target: { checked: true } }); });
    assert.equal(inputs!.occupationalPayEntries?.find(item => item.modality === 'hardship')?.noFunprespOption, false);

    const customizerButton = tree!.root.findAllByType('button').find(btn => String(btn.children.join('')).includes('Personalizar cálculo'));
    assert.ok(customizerButton);
    act(() => { tree!.unmount(); });
});

test('migration registra 20%, vigência 2025-02-01 e ativação exclusiva CJF', () => {
    const sql = readFileSync('supabase/migrations/20261203193500_penosidade_cjf.sql', 'utf8');
    assert.match(sql, /jsonb_build_object\('hardship', 20\)/);
    assert.match(sql, /'penosidade_activation'|\{penosidade_activation\}/);
    assert.match(sql, /org_slug = 'cjf'/);
    assert.match(sql, /'2025-02-01'/);
    assert.match(sql, /'subject', 'Penosidade'/);
});
