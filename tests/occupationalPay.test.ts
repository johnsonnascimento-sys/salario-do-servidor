import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { act, create } from 'react-test-renderer';
import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { usePayrollFormNormalization } from '../src/components/Calculator/hooks/usePayrollFormNormalization';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import type { OccupationalPayInput } from '../src/types/occupationalPay';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { calculateOccupationalPay, OCCUPATIONAL_RRA_KEY, occupationalConfirmationKey, occupationalPeriodicReferenceKey } from '../src/services/agency/engine/modules/occupationalPayCalculations';
import type { ThirteenthPayrollInput } from '../src/types/thirteenth';
import { deepMergeMultiple } from '../src/services/config/mergeConfig';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import type { EffectiveConfig } from '../src/services/config/types';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';
import { mapCalculationResult } from '../src/utils/mapCalculationResult';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';

const period = { valid_from: '2025-02-01', valid_to: null, source: 'Fonte sintética' };
const federal = { versions: [{ ...period, rates: { minimum: 5, medium: 10, maximum: 20, xray: 10 },
    pss: false as const, pssSource: 'Fonte PSS', incomeTaxSource: 'Fonte IR', funprespSource: 'Fonte Funpresp' }] };
const salary = { versions: [
    { ...period, valid_to: '2026-06-30', amount: 9292.14 },
    { ...period, valid_from: '2026-07-01', amount: 10035.51 },
] };
const cjfRule = { versions: [{ ...period, source: 'Fonte CJF', externalBase: 'limited_origin' as const,
    exclusiveBase: 'reference' as const, rgpsSource: 'Fonte RGPS' }] };
const config: CourtConfig = {
    orgSlug: 'jmu', powerName: 'PJU', federalOccupationalPay: federal,
    bases: { salario: { tecnico: { A1: 6000 } }, funcoes: { cj1: 5000 } }, values: {},
    historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: .1 }] } },
    historico_ir: { teste: 100 },
    historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: .2, deduction: 0 }] },
    historico_ir_metadata: { teste: { validFrom: '2026-01-01', reference: 'Tabela sintética',
        rra: { reductionApplicable: false, deductDependents: false, deductComplementaryPension: false },
        payroll: { simplifiedDeduction: 0, reductionApplicable: false } } },
    payrollRules: { gajRate: .5, specificGratificationRate: .1, vrRateOnCj1: .1, monthDayDivisor: 30,
        overtimeMonthHours: 200, overtimeMultipliers: { he50: 1.5, he100: 2 }, transportWorkdays: 22, transportDiscountRate: .06, irrfTopRate: .2 },
    careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
};
const cjf: CourtConfig = {
    ...config, orgSlug: 'cjf', cjfOccupationalPay: cjfRule, analystC13Salary: salary,
    capabilities: { occupationalPay: { usesCjfCommissionReference: true } },
    commission: { enabled: true, versions: [{ validFrom: '2026-01-01', validTo: '2027-01-01', source: 'Tabela CJ sintética',
        cjIntegral: { cj1: 5000 }, fc: { fc1: 1000 }, cjOptionRate: .65 }] },
    rgps: { versions: [{ validFrom: '2026-01-01', validTo: '2027-01-01', teto: 8000,
        faixas: [{ ate: 8000, aliq: .1 }], source: 'Tabela INSS sintética' }] },
};
const state: CalculatorState = { ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO', cargo: 'tecnico',
    padrao: 'A1', funcao: '0', tabelaPSS: 'teste', tabelaIR: 'teste', regimePrev: 'antigo' };
const input: OccupationalPayInput = { modality: 'medium', basicSalary: 6000 };
const params = (patch: Partial<CalculatorState> = {}, court = config) => mapStateToAgencyParams({
    ...state, occupationalPayEntries: undefined, occupationalPay: input, ...patch,
}, court.orgSlug, court);
const engine = new AgencyCalculationEngine();
const ready = (p = params()) => {
    const memory = calculateOccupationalPay(p);
    assert(memory?.status === 'ready', memory?.status === 'pending' ? memory.reason : 'no credit');
    return memory;
};

test('IR de 2026 concilia noturno, HE, substituição, GECC e ocupacionais por rubrica', async () => {
    const validity = { valid_from: '2026-01-01', valid_to: null, source: 'Teste sintético' };
    const court: CourtConfig = {
        ...config,
        bases: { salario: { tecnico: { A1: 4000 } }, funcoes: {} },
        payrollRules: { ...config.payrollRules!, gajRate: 0, irrfTopRate: .275 },
        historico_pss: { teste: { teto_rgps: 9000, faixas: [{ min: 0, max: 100000, rate: .15 }] } },
        historico_ir_brackets: { teste: [
            { min: 0, max: 2428.80, rate: 0, deduction: 0 },
            { min: 2428.81, max: 2826.65, rate: .075, deduction: 182.16 },
            { min: 2826.66, max: 3751.05, rate: .15, deduction: 394.16 },
            { min: 3751.06, max: 4664.68, rate: .225, deduction: 675.49 },
            { min: 4664.69, max: Infinity, rate: .275, deduction: 908.73 },
        ] },
        historico_ir_metadata: { teste: { ...config.historico_ir_metadata!.teste, payroll: {
            simplifiedDeduction: 607.20, reductionApplicable: true, reduction: {
                status: 'verified', exemptIncome: 5000, partialIncome: 7350, maxReduction: 312.89,
                intercept: 978.62, slope: .133145, reference: 'Lei nº 15.270/2025',
            },
        } } },
        nightShift: { enabled: true, rate: .25, reducedHourMinutes: 52.5,
            blockForCommissioned: false, applyToOvertime: true },
        federalMaxBasicSalaryReference: { versions: [{ ...validity, amount: 10000 }] },
        gecc: { enabled: true, versions: [{ ...validity, minutesPerHour: 60,
            planningMaxPercent: 30, annualHoursLimit: 120, exceptionalHoursLimit: 120,
            educationLevels: [{ id: 'medio', label: 'Médio' }],
            activities: [{ id: 'curso', label: 'Curso', kind: 'course', allowPlanning: true, rates: { medio: 2 } }],
            incidences: { ir: true, pss: false, funpresp: false, ceiling: false },
        }] },
    };
    const flags = { isEA: false, excluirIR: false };
    const form: CalculatorState = { ...state,
        nightShiftEntries: [{ id: 'noturno', horasRelogio: 20, horasJaConvertidas: true, divisor: 200, ...flags }],
        overtimeEntries: [{ id: 'he', qtd50: 0, qtd100: 0, valorBrutoManual: 550, ...flags }],
        substitutionEntries: [{ id: 'subst', dias: {}, valorBrutoManual: 500, pssIsEA: false, ...flags }],
        geccEntries: [{ id: 'gecc', activityId: 'curso', educationLevelId: 'medio', competence: '2026-11', hours: 1, planningPercent: 0 }],
        occupationalPayEntries: [{ id: 'ocup', modality: 'medium', basicSalary: 4000 }],
    };
    const result = await engine.calculateTotal(mapStateToAgencyParams(form, 'jmu', court));
    const { breakdown } = result;
    // Base tributável de 4.550 (22,5%) sem GECC/ocupacional e 5.150 (27,5%) com as duas.
    // IR com redutor: 55,34 (sem ambas), 131,23 (só GECC), 212,85 (só ocupacional), 294,48 (ambas).
    assert.equal(breakdown.pss, 600);
    assert.deepEqual([breakdown.adicionalNoturnoTotal, breakdown.heTotal, breakdown.substituicao,
        breakdown.geccValor, breakdown.occupationalPayMemories[0].amount], [100, 550, 500, 200, 400]);
    assert.equal(breakdown.geccMemory.irMensal, 78.76);
    assert.equal(breakdown.occupationalPayMemories[0].irMensal, 160.38);
    const effectiveState = { ...form, ...mapCalculationResult(result, undefined) };
    const taxRows = buildCalculatorResultRows(effectiveState, court).resultRows
        .filter(row => row.type === 'D' && row.label.startsWith('IMPOSTO DE RENDA'));
    assert.equal(taxRows.find(row => row.label === 'IMPOSTO DE RENDA-EC (DEMAIS RUBRICAS)')?.value, 55.34);
    assert.deepEqual(taxRows.map(row => Math.round(row.value * 100)).sort((a, b) => a - b), [5534, 7876, 16038]);
    assert.equal(effectiveState.irMensal, 294.48);
    assert.equal(taxRows.reduce((sum, row) => sum + Math.round(row.value * 100), 0), 29448);
});

test('IR mensal conserva o INSS da verba ocupacional com exclusão documentada', async () => {
    const result = await engine.calculateTotal(params({
        commissionProfile: { kind: 'exclusive_cj' }, funcao: 'cj1', occupationalPayEntries: [
            { id: 'tributavel', modality: 'xray' },
            { id: 'excluida', modality: 'minimum', tax: 'excluir', exclusionReference: 'Ato sintético' },
        ],
    }, { ...cjf, historico_ir_metadata: { teste: { ...cjf.historico_ir_metadata!.teste,
        payroll: { simplifiedDeduction: 0, reductionApplicable: false } } } }));
    const { breakdown } = result;
    assert.equal(breakdown.rgpsMemory.amount, 650.53);
    assert.equal(breakdown.irrf, 1070.60);
    // Sem a verba tributável, o INSS ainda incide sobre CJ + parcela excluída: 550,18.
    assert.deepEqual(breakdown.occupationalPayMemories.map((pay: { amount: number; irMensal: number }) =>
        [pay.amount, pay.irMensal]), [[1003.55, 180.64], [501.78, 0]]);
});

test('percentuais e vencimento básico informados alimentam o motor mesmo com FC/CJ', () => {
    for (const [modality, percentage] of [['minimum', 5], ['medium', 10], ['maximum', 20], ['xray', 10]] as const) {
        const result = ready(params({ funcao: 'cj1', occupationalPay: { modality, basicSalary: 1234.56 } }, cjf));
        assert.equal(result.months[0].base, 1234.56);
        assert.equal(result.months[0].percentage, percentage);
        assert.equal(result.amount, Math.round(1234.56 * percentage) / 100);
        assert.equal(result.months[0].cjfSource, 'Fonte CJF');
    }
});

test('vencimento C13 por competência limita a origem e é a base do CJ exclusivo', async () => {
    const external = { kind: 'external' as const, originLink: 'statutory' as const, pensionRegime: 'rpps' as const };
    const high = { modality: 'maximum' as const, basicSalary: 20000, requisitionConfirmed: true };
    const requisitioned = { ...input, requisitionConfirmed: true };
    const below = ready(params({ commissionProfile: external, occupationalPay: requisitioned }, cjf));
    assert.equal(below.amount, 600);
    assert.equal(ready(params({ commissionProfile: external, occupationalPay: high, mesRef: 'JUNHO' }, cjf)).amount, 1858.43);
    assert.equal(ready(params({ commissionProfile: external, occupationalPay: high, mesRef: 'JULHO' }, cjf)).amount, 2007.10);
    // STF: o cedido usa o vencimento de origem inteiro, sem depender da tabela C13. O CJ exclusivo continua nela.
    const uncapped: CourtConfig = { ...cjf, capabilities: { occupationalPay: { usesCjfCommissionReference: true, externalBaseWithoutLimit: true } } };
    assert.equal(ready(params({ commissionProfile: external, occupationalPay: high }, uncapped)).amount, 4000);
    assert.equal(ready(params({ commissionProfile: external, occupationalPay: high }, { ...uncapped, analystC13Salary: undefined })).amount, 4000);
    assert.equal(ready(params({ commissionProfile: { kind: 'exclusive_cj' }, funcao: 'cj1', occupationalPay: high }, uncapped)).amount, 2007.10);
    const exclusive = { commissionProfile: { kind: 'exclusive_cj' as const }, funcao: 'cj1' };
    const before = await engine.calculateTotal(params({ ...exclusive, occupationalPay: undefined }, cjf));
    const after = await engine.calculateTotal(params({ ...exclusive, occupationalPay: { modality: 'xray', basicSalary: 10 } }, cjf));
    assert.equal(after.breakdown.occupationalPayMemory.amount, 1003.55);
    assert.equal(after.breakdown.occupationalPayMemory.inss, 100.36);
    assert.equal(after.breakdown.pss, 0);
    assert.equal(Math.round((after.breakdown.rgpsMemory.base - before.breakdown.rgpsMemory.base) * 100), 100355);
    const externalRgps = { ...external, pensionRegime: 'rgps' as const, withholdingMonthly: 120 };
    const key = occupationalConfirmationKey(
        params({ commissionProfile: externalRgps, occupationalPay: requisitioned }, cjf).occupationalPayEntries!,
        '2026-11', cjf, externalRgps
    );
    const confirmed = { ...requisitioned, externalRgpsConfirmation: key };
    assert.equal(ready(params({ commissionProfile: externalRgps, occupationalPay: confirmed }, cjf)).amount, 600);
    assert.match((calculateOccupationalPay(params({ commissionProfile: { ...externalRgps, withholdingMonthly: 121 },
        occupationalPay: confirmed }, cjf)) as { reason: string }).reason, /INSS documentado/);
});

test('IR mensal inicial e exclusão documentada preservam bruto e PSS', async () => {
    const baseline = await engine.calculateTotal(params({ occupationalPay: undefined }));
    const monthly = await engine.calculateTotal(params());
    assert.equal(monthly.breakdown.occupationalPayMemory.irMensal, 120);
    assert.equal(monthly.breakdown.pss, baseline.breakdown.pss);
    assert.equal(monthly.breakdown.baseRpps, baseline.breakdown.baseRpps);
    assert.equal(monthly.breakdown.irrf - baseline.breakdown.irrf, 120);
    assert.equal(monthly.netSalary - baseline.netSalary, 480);
    const exempt = await engine.calculateTotal(params({ occupationalPay: { ...input, tax: 'excluir', exclusionReference: 'Ato de teste' } }));
    assert.equal(exempt.breakdown.irrf, baseline.breakdown.irrf);
    assert.equal(exempt.breakdown.occupationalPayMemory.amount, monthly.breakdown.occupationalPayMemory.amount);
    assert.equal(exempt.netSalary - baseline.netSalary, 600);
    assert.equal(calculateOccupationalPay(params({ occupationalPay: { ...input, tax: 'excluir' } }))?.status, 'pending');
});

test('RRA usa os meses documentados, preserva bruto e não duplica competência de HE', async () => {
    const historic = { ...input, competenciasEA: ['2025-09', '2025-10'] };
    const overtimeEntries = [{ id: 'he', qtd50: 0, qtd100: 0, valorBrutoManual: 1000, isEA: true, competenciasEA: ['2025-09'] }];
    const rra = await engine.calculateTotal(params({ occupationalPay: { ...historic, tax: 'rra' }, overtimeEntries }));
    assert.equal(rra.breakdown.occupationalPayMemory.amount, ready(params({ occupationalPay: historic })).amount);
    assert.equal(rra.breakdown.irEaMemory.baseBruta, 2200);
    assert.equal(rra.breakdown.irEaMemory.meses, 2);
    assert.equal(rra.breakdown.irEaEntryTax[OCCUPATIONAL_RRA_KEY], 240);
    assert.equal(rra.breakdown.occupationalPayMemory.irMensal, 0);
    assert.equal(calculateOccupationalPay(params({ occupationalPay: historic, mesRef: 'OUTUBRO' }))?.status, 'ready');
    const current = { ...input, tax: 'rra' as const, competenciasEA: ['2026-09'] };
    const sameYear = await engine.calculateTotal(params({ occupationalPay: current }));
    assert.equal(sameYear.breakdown.occupationalPayMemory.tax, 'mensal');
    assert(sameYear.breakdown.irEaCurrentYearKeys.includes(OCCUPATIONAL_RRA_KEY));
});

test('configuração efetiva respeita hierarquia, vigência e ausência de dados', () => {
    const effective = deepMergeMultiple<EffectiveConfig>(
        { occupational_pay: federal },
        { cjf_occupational_pay: cjfRule, analyst_c13_salary: salary },
        { org_slug: 'cjf', org_name: 'Justiça Federal', power_name: 'PJU', org_capabilities: { occupationalPay: { usesCjfCommissionReference: true } } },
    );
    const mapped = { ...mapEffectiveConfigToCourtConfig(effective), payrollRules: config.payrollRules };
    assert.equal(mapped.federalOccupationalPay, federal);
    assert.equal(mapped.cjfOccupationalPay, cjfRule);
    assert.equal(mapped.analystC13Salary, salary);
    assert.equal(calculateOccupationalPay(params({ anoRef: 2025, mesRef: 'JANEIRO' }, mapped))?.status, 'pending');
    assert.equal(calculateOccupationalPay(params({}, { ...mapped, cjfOccupationalPay: undefined }))?.status, 'pending');
    const overlapping = { versions: [federal.versions[0], { ...federal.versions[0], valid_from: '2026-11-15' }] };
    assert.equal(calculateOccupationalPay(params({}, { ...mapped, federalOccupationalPay: overlapping }))?.status, 'pending');
    const incomplete = { versions: [{ ...federal.versions[0], valid_from: '2026-11-15' }] };
    assert.equal(calculateOccupationalPay(params({}, { ...mapped, federalOccupationalPay: incomplete }))?.status, 'pending');
});

test('bloqueia duplicidade, incidências sem informação e excesso misto; preserva snapshots antigos', async () => {
    const rubric = { id: 'p1', descricao: 'Adicional de Periculosidade', valor: 50, tipo: 'C' as const,
        incideIR: true, incidePSS: false, isEA: false, pssCompetenciaSeparada: false };
    for (const patch of [{ rubricasExtras: [rubric] }, { funprespParticipacao: 'patrocinado' as const }, { tipoCalculo: 'nov' as const }]) {
        const result = await engine.calculateTotal(params(patch));
        assert.equal(result.breakdown.occupationalPayMemory.status, 'pending');
        assert.equal(result.netSalary, 0);
    }
    const ceiling: CourtConfig = { ...config, pjuOccupationalCeiling: { versions: [period] },
        constitutionalCeilingReference: { versions: [{ ...period, source: 'https://example.org/teto', amount: 9200 }] },
        abateTetoRules: { versions: [{ ...period, rubrics: {
            vencimento: { kind: 'monthly', provision: 'Fonte' }, gaj: { kind: 'monthly', provision: 'Fonte' },
        } }] },
        abateTetoActivation: { versions: [{ ...period, enabled: true }] } };
    const result = await engine.calculateTotal(params({}, ceiling));
    assert.equal(result.breakdown.abateTeto.status, 'pending');
    assert.equal(result.breakdown.abateTeto.unallocatedExcess, 400);
    assert.equal(hydrateCalculatorState({ nome: 'Contracheque arquivado' }).occupationalPay, undefined);
    const saved = stripCalculatedFieldsFromCalculatorState({ ...state, occupationalPay: input, occupationalPayMemory: ready() });
    assert.deepEqual(hydrateCalculatorState(saved).occupationalPay, input);
    assert.equal(saved.occupationalPayMemory, undefined);
});

test('resultado oficial invalida a pendência e concilia crédito, IR e total', async () => {
    let form = { ...state, occupationalPayEntries: undefined, occupationalPay: { modality: '' as OccupationalPayInput['modality'] } as OccupationalPayInput };
    let latest!: ReturnType<typeof useCalculatorResults>;
    const agency = { slug: 'jmu', name: 'JMU', type: 'judiciary' };
    const Probe = () => { latest = useCalculatorResults(form, engine, config, agency); return null; };
    let tree!: ReturnType<typeof create>;
    await act(async () => { tree = create(React.createElement(Probe)); });
    assert.equal(latest.calculationStatus, 'error');
    assert.equal(latest.resultRows.length, 0);
    assert.equal(latest.effectiveState.occupationalPayMemory?.status, 'pending');
    form = { ...form, occupationalPay: input };
    await act(async () => { tree.update(React.createElement(Probe)); });
    assert.equal(latest.calculationStatus, 'ready', latest.calculationError ?? '');
    assert.deepEqual(latest.resultRows.filter(row => row.label === 'ADICIONAL DE INSALUBRIDADE').map(row => row.value), [600]);
    assert.equal(latest.resultRows.find(row => row.label === 'IMPOSTO DE RENDA (ADICIONAL DE INSALUBRIDADE)')?.value, 120);
    for (const [type, amount] of [['C', latest.effectiveState.totalBruto], ['D', latest.effectiveState.totalDescontos]] as const) {
        const rowTotal = latest.resultRows.filter(row => row.type === type).reduce((sum, row) => sum + row.value, 0);
        assert.equal(Math.round(rowTotal * 100), Math.round(amount * 100));
    }
    form = { ...form, tabelaIR: 'fora_da_vigencia' };
    await act(async () => { tree.update(React.createElement(Probe)); });
    assert.equal(latest.calculationStatus, 'error');
    assert.match(latest.calculationError ?? '', /confirmar a vigência da tabela de IR mensal/);
    assert.equal(latest.resultRows.length, 0);
    await act(async () => tree.unmount());
});

test('insalubridade com férias calcula sem confirmação e respeita o ajuste da base', async () => {
    const entry = { ...input, id: 'occupational-1' };
    const form = { ferias1_3: 1, occupationalPayEntries: [entry] };
    const base = await engine.calculateTotal(params(form));
    const adjusted = await engine.calculateTotal(params({ ...form, feriasOutrasParcelas: 300 }));
    assert.equal(base.breakdown.occupationalPayMemory.amount, 600);
    assert.equal(adjusted.breakdown.occupationalPayMemory.amount, 600);
    assert.equal(adjusted.breakdown.feriasConstitucional - base.breakdown.feriasConstitucional, 100);
    assert.ok(base.netSalary > 0);
});

test('insalubridade com férias só exige confirmação se houver parcela de 13º ativa', async () => {
    const thirteenth: ThirteenthPayrollInput = { version: 1, firstSelected: false, secondSelected: false,
        firstMode: 'automatico', secondMode: 'automatico', advances: [], secondEntries: [] };
    const entry = { ...input, id: 'occupational-1' };
    const inactive = await engine.calculateTotal(params({ thirteenthPayroll: thirteenth, adiant13Venc: 50, occupationalPayEntries: [entry] }));
    assert.equal(inactive.breakdown.occupationalPayMemory.amount, 600);

    const form = { ferias1_3: 1, thirteenthPayroll: { ...thirteenth, firstSelected: true, secondSelected: true } };
    const confirmation = occupationalPeriodicReferenceKey('2026-11', 'jmu', 'medium');
    const pending = await engine.calculateTotal(params({ ...form, occupationalPayEntries: [entry] }));
    assert.equal(pending.breakdown.occupationalPayMemory.status, 'pending');
    assert.match(pending.breakdown.occupationalPayMemory.reason, /13º salário/);
    assert.doesNotMatch(pending.breakdown.occupationalPayMemory.reason, /férias/);

    const confirmed = { ...entry, periodicReferenceExclusions: { thirteenth: confirmation } };
    const combined = await engine.calculateTotal(params({ ...form, occupationalPayEntries: [confirmed] }));
    const reference = await engine.calculateTotal(params({ ...form, occupationalPayEntries: [] }));
    assert.equal(combined.breakdown.occupationalPayMemory.amount, 600);
    assert.ok(combined.netSalary > reference.netSalary);
    assert.equal(combined.breakdown.feriasConstitucional, reference.breakdown.feriasConstitucional);
    assert.deepEqual(combined.breakdown.thirteenthMemory, reference.breakdown.thirteenthMemory);
    const changedMonth = await engine.calculateTotal(params({ ...form, mesRef: 'DEZEMBRO', occupationalPayEntries: [confirmed] }));
    assert.equal(changedMonth.breakdown.occupationalPayMemory.status, 'pending');
});

test('contracheque reaberto troca tabela de IR vencida pela única tabela confirmada para a competência', async () => {
    const current = config.historico_ir_metadata!.teste;
    const expired = { ...current, validFrom: '2025-05-01', validTo: '2025-12-31' };
    const baseTaxConfig = { ...config, historico_ir: { '2025_maio': 100, '2026_jan': 100 }, historico_ir_brackets: { '2025_maio': [{ min: 0, max: Infinity, rate: .2, deduction: 100 }], '2026_jan': [{ min: 0, max: Infinity, rate: .2, deduction: 100 }] },
        historico_ir_metadata: { '2025_maio': expired, '2026_jan': current } };
    const agency = { slug: 'jmu', name: 'JMU', type: 'judiciary' };
    const scenarios = [
        { saved: '2025_maio', extra: {}, expected: '2026_jan', status: 'ready' },
        { saved: '2026_alternativa', extra: { '2026_alternativa': current }, expected: '2026_alternativa', status: 'ready' },
        { saved: '2025_maio', extra: { '2026_alternativa': current }, expected: '2025_maio', status: 'error' },
    ];
    for (const { saved, extra, expected, status } of scenarios) {
        const activeConfig = { ...baseTaxConfig,
            historico_ir: { ...baseTaxConfig.historico_ir, ...Object.fromEntries(Object.keys(extra).map(key => [key, 100])) },
            historico_ir_brackets: { ...baseTaxConfig.historico_ir_brackets,
                ...Object.fromEntries(Object.keys(extra).map(key => [key, baseTaxConfig.historico_ir_brackets['2026_jan']])) },
            historico_ir_metadata: { ...baseTaxConfig.historico_ir_metadata, ...extra },
        } as CourtConfig;
        let selected: string | undefined;
        let result: ReturnType<typeof useCalculatorResults> | undefined;
        function Form() {
            const [restored, setRestored] = React.useState({ ...state, mesRef: 'DEZEMBRO', tabelaIR: saved, ferias1_3: 1,
                occupationalPayEntries: [{ ...input, id: 'occupational-1' }] });
            selected = restored.tabelaIR;
            usePayrollFormNormalization({ state: restored, update: (key, value) => setRestored(s => ({ ...s, [key]: value })),
                cargoOptions: [], padroes: [], functionKeys: [], noFunctionCode: '0', pssOptions: [],
                irOptions: Object.keys(activeConfig.historico_ir), irConfig: activeConfig,
                salaryTable: activeConfig.bases.salario, preserveRestoredGlobals: true });
            result = useCalculatorResults(restored, engine, activeConfig, agency);
            return null;
        }
        let tree!: ReturnType<typeof create>;
        await act(async () => { tree = create(React.createElement(Form)); });
        assert.equal(selected, expected);
        assert.equal(result?.calculationStatus, status, result?.calculationError ?? '');
        if (status === 'ready') assert.equal(result?.effectiveState.occupationalPayMemory?.status, 'ready');
        await act(async () => tree.unmount());
    }
});

test('base personalizada usa a função e o AQ em VR da tabela do período', () => {
    const court: CourtConfig = { ...config, values: { cj1_integral_base: 10000 },
        adjustment_schedule: [{ period: 0, percentage: 0 }, { period: 1, percentage: 0 }, { period: 2, percentage: 0.08 }] };
    const amountFor = (patch: Partial<CalculatorState>, composicaoBase?: Record<string, boolean>) =>
        ready(params({ funcao: 'cj1', aqTituloVR: 5, aqTreinoVR: 0.6, ...patch,
            occupationalPay: { ...input, basicSalary: 6000, composicaoBase } }, court));
    const valueOf = (memory: ReturnType<typeof amountFor>, key: string) =>
        memory.composicaoBase?.find(item => item.key === key)?.valor;

    const standard = amountFor({ periodo: 2 });
    const standardBase = valueOf(standard, 'vencimento')!;
    assert.equal(standard.amount, Math.round(standardBase * 10) / 100, 'sem personalização, só o vencimento');
    assert.equal(valueOf(standard, 'funcao'), 5400);
    // VR = 10% de 10.800
    assert.equal(valueOf(standard, 'aqTitulo'), 5400);
    assert.equal(valueOf(standard, 'aqTreino'), 648);

    const custom = amountFor({ periodo: 2 }, { funcao: true, aqTitulo: true, aqTreino: true });
    assert.equal(custom.amount, Math.round((standardBase + 11448) * 10) / 100);

    // Percentual antigo guardado no estado não vale no período em VR.
    assert.equal(valueOf(amountFor({ periodo: 1, aqTituloVR: 0, aqTituloPerc: 0.1 }), 'aqTitulo'), 0);
    // Antes da mudança, vale o percentual.
    assert.equal(valueOf(amountFor({ periodo: 0, aqTituloPerc: 0.1 }), 'aqTitulo'), 600);
});

test('base personalizada do comissionado usa a retribuição da opção e não soma AQ de carreira', () => {
    const memory = ready(params({ funcao: 'cj1', periodo: 1, aqTituloVR: 5,
        commissionProfile: { kind: 'exclusive_cj' }, occupationalPay: { modality: 'medium', composicaoBase: { funcao: true } },
    }, { ...cjf, values: { cj1_integral_base: 10000 } }));
    const valueOf = (key: string) => memory.composicaoBase?.find(item => item.key === key)?.valor;
    assert.equal(valueOf('funcao'), 5000);
    assert.equal(valueOf('aqTitulo'), 0);
    assert.equal(memory.amount, 1503.55); // 10% de 10.035,51 + 5.000
});
