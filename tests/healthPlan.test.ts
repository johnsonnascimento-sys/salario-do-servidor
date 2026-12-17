import assert from 'node:assert/strict';
import test from 'node:test';
import { calculateHealthPlan } from '../src/services/agency/engine/modules/healthPlanCalculations';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';
import { healthPlanAuditRows } from '../src/utils/healthAndHousingExport';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';
import { sanitizeStateForOrgSwitch } from '../src/utils/orgSwitchSanitizer';
import { INITIAL_STATE, type CourtConfig } from '../src/types';

const mpuHealthConfig: CourtConfig = {
  orgSlug: 'mpu',
  powerName: 'MPU',
  remunerationModel: {
    type: 'activity_gratification',
    baseLabel: 'Vencimento Básico',
    gratificationLabel: 'GAMPU',
    activityGratificationRate: 1.4,
    roundBaseBeforeGratification: true,
  },
  capabilities: {
    healthPlan: {
      normativeProfile: 'mpu',
      planName: 'Plan-Assiste (MPU)',
      normBadge: 'Boletim de Serviço MPU (08/04/2026) · NCs nº 47 e nº 49/2026',
    },
  },
  healthPlan: {
    enabled: true,
    planName: 'Plan-Assiste (MPU)',
    versions: [
      {
        valid_from: '2026-04-01',
        valid_to: null,
        source: 'Boletim de Serviço do MPU de 08/04/2026 — Normas Complementares nº 47 e nº 49/2026',
        guarantorFundMonthly: 9.0,
        coparticipationBimonthlyLimitGeneral: 6183.0,
        coparticipationBimonthlyLimitSpecial: 30923.0,
        coparticipationLimitsEffectiveFrom: '2026-05-01',
        monthlyPayrollCap: {
          rate: 0.075,
          referenceCargo: 'analista',
          referencePadrao: 'C13',
          includeActivityGratification: true,
          label: '7,5% da remuneração do Analista C-13',
        },
        ageBands: [
          { id: '00_18', label: '00–18', holderAndDependent: 222.11, specialBeneficiary: 756.04 },
          { id: '19_23', label: '19–23', holderAndDependent: 345.09, specialBeneficiary: 776.88 },
          { id: '24_28', label: '24–28', holderAndDependent: 477.28, specialBeneficiary: 890.58 },
          { id: '29_33', label: '29–33', holderAndDependent: 480.94, specialBeneficiary: 947.42 },
          { id: '34_38', label: '34–38', holderAndDependent: 504.81, specialBeneficiary: 1155.84 },
          { id: '39_43', label: '39–43', holderAndDependent: 556.21, specialBeneficiary: 1231.64 },
          { id: '44_48', label: '44–48', holderAndDependent: 605.75, specialBeneficiary: 1477.97 },
          { id: '49_53', label: '49–53', holderAndDependent: 776.63, specialBeneficiary: 1838.0 },
          { id: '54_58', label: '54–58', holderAndDependent: 837.06, specialBeneficiary: 2501.18 },
          { id: '59_plus', label: '59 ou +', holderAndDependent: 1070.18, specialBeneficiary: 2662.25 },
        ],
      },
    ],
  },
  adjustment_schedule: [
    { period: 0, percentage: 0, date: '2025-02-01' },
    { period: 1, percentage: 0.08, date: '2026-07-01' },
  ],
  bases: {
    salario: {
      analista: { A1: 6188.61, C13: 9292.14 },
      tecnico: { A1: 3771.88 },
    },
    funcoes: {},
  },
  values: { food_allowance: 1860.51, deducao_dep: 189.59 },
  historico_pss: {
    '2026': {
      teto_rgps: 8475.55,
      faixas: [
        { min: 0, max: 1621, rate: 0.075 },
        { min: 1621.01, max: 2902.84, rate: 0.09 },
        { min: 2902.85, max: 4354.27, rate: 0.12 },
        { min: 4354.28, max: 8475.55, rate: 0.14 },
        { min: 8475.56, max: 14514.3, rate: 0.145 },
        { min: 14514.31, max: 29028.58, rate: 0.165 },
      ],
    },
  },
  historico_ir: { '2025_maio': 908.73 },
  historico_ir_brackets: {
    '2025_maio': [
      { min: 0, max: 2259.2, rate: 0, deduction: 0 },
      { min: 2259.21, max: 2826.65, rate: 0.075, deduction: 169.44 },
      { min: 2826.66, max: 3751.05, rate: 0.15, deduction: 381.44 },
      { min: 3751.06, max: 4664.68, rate: 0.225, deduction: 662.77 },
      { min: 4664.69, max: null, rate: 0.275, deduction: 908.73 },
    ],
  },
  payrollRules: {
    gajRate: 1.4,
    specificGratificationRate: 0.35,
    vrRateOnCj1: 0,
    monthDayDivisor: 30,
    overtimeMonthHours: 200,
    transportWorkdays: 22,
    transportDiscountRate: 0.06,
    irrfTopRate: 0.275,
  },
  careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
};

test('Plan-Assiste: verifica todas as 10 faixas etárias e FGC R$ 9,00', () => {
  const expected: Array<[string, number, number]> = [
    ['00_18', 222.11, 756.04],
    ['19_23', 345.09, 776.88],
    ['24_28', 477.28, 890.58],
    ['29_33', 480.94, 947.42],
    ['34_38', 504.81, 1155.84],
    ['39_43', 556.21, 1231.64],
    ['44_48', 605.75, 1477.97],
    ['49_53', 776.63, 1838.0],
    ['54_58', 837.06, 2501.18],
    ['59_plus', 1070.18, 2662.25],
  ];

  for (const [bandId, holderAmt, specialAmt] of expected) {
    const holderMem = calculateHealthPlan({
      ...mapStateToAgencyParams(INITIAL_STATE, 'mpu', mpuHealthConfig),
      competencia: '2026-07',
      periodo: 1,
      planoSaudeAtivo: true,
      planoSaudeInput: {
        incluirTitular: true,
        faixaTitular: bandId as any,
        dependentesPorFaixa: {},
        especiaisPorFaixa: {},
        coparticipacaoMensal: 0,
        aplicarTetoFolha: false,
      },
    });
    assert.equal(holderMem.status, 'ready');
    assert.equal(holderMem.titularAmount, holderAmt);
    assert.equal(holderMem.guarantorFundAmount, 9.0);
    assert.equal(holderMem.payrollDiscount, Math.round((holderAmt + 9.0) * 100) / 100);

    const specMem = calculateHealthPlan({
      ...mapStateToAgencyParams(INITIAL_STATE, 'mpu', mpuHealthConfig),
      competencia: '2026-07',
      periodo: 1,
      planoSaudeAtivo: true,
      planoSaudeInput: {
        incluirTitular: false,
        faixaTitular: '34_38',
        dependentesPorFaixa: {},
        especiaisPorFaixa: { [bandId]: 1 },
        coparticipacaoMensal: 0,
        aplicarTetoFolha: false,
      },
    });
    assert.equal(specMem.status, 'ready');
    assert.equal(specMem.guarantorFundAmount, 0);
    assert.equal(specMem.specialAmount, specialAmt);
  }
});

test('Plan-Assiste: aplica teto mensal em folha (R$ 1.672,59 em 04/2026 e R$ 1.806,39 em 07/2026+) e alerta coparticipação', async () => {
  const engine = new AgencyCalculationEngine();
  const baseState = hydrateCalculatorState({
    ...INITIAL_STATE,
    cargo: 'analista',
    padrao: 'C13',
    funcao: '0',
    tabelaPSS: '2026',
    tabelaIR: '2025_maio',
    mesRef: 'ABRIL',
    anoRef: 2026,
    periodo: 0,
  });

  const baseline = await engine.calculateTotal(mapStateToAgencyParams(baseState, 'mpu', mpuHealthConfig));

  const aprilState = hydrateCalculatorState({
    ...baseState,
    planoSaudeAtivo: true,
    planoSaudeInput: {
      incluirTitular: true,
      faixaTitular: '59_plus',
      dependentesPorFaixa: { '34_38': 1, '00_18': 1 },
      especiaisPorFaixa: {},
      coparticipacaoMensal: 0,
      aplicarTetoFolha: true,
    },
  });
  const aprilResult = await engine.calculateTotal(mapStateToAgencyParams(aprilState, 'mpu', mpuHealthConfig));
  const aprilMem = aprilResult.breakdown.healthPlanMemory!;
  assert.equal(aprilMem.status, 'ready');
  // 1070.18 + 504.81 + 222.11 + 9.00 = 1806.10 > 1672.59
  assert.equal(aprilMem.totalGrossCharges, 1806.1);
  assert.equal(aprilMem.monthlyPayrollCap, 1672.59);
  assert.equal(aprilMem.capApplied, true);
  assert.equal(aprilMem.payrollDiscount, 1672.59);
  assert.equal(aprilMem.excessOverCap, 133.51);
  assert.ok(aprilMem.warnings.some((w) => w.includes('maio/2026')));
  // Não altera IRRF nem PSS
  assert.equal(aprilResult.breakdown.pss, baseline.breakdown.pss);
  assert.equal(aprilResult.breakdown.irrf, baseline.breakdown.irrf);
  assert.equal(
    Math.round((baseline.netSalary - aprilResult.netSalary) * 100) / 100,
    1672.59,
  );

  // Julho/2026: teto sobe para R$ 1.806,39
  const julyState = hydrateCalculatorState({
    ...aprilState,
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
    planoSaudeInput: {
      incluirTitular: true,
      faixaTitular: '34_38',
      dependentesPorFaixa: {},
      especiaisPorFaixa: { '59_plus': 1 },
      coparticipacaoMensal: 6500,
      aplicarTetoFolha: true,
    },
  });
  const julyResult = await engine.calculateTotal(mapStateToAgencyParams(julyState, 'mpu', mpuHealthConfig));
  const julyMem = julyResult.breakdown.healthPlanMemory!;
  assert.equal(julyMem.monthlyPayrollCap, 1806.39);
  assert.equal(julyMem.payrollDiscount, 1806.39);
  assert.equal(julyMem.capApplied, true);
  // Sem limite excedido se houver beneficiário especial (30923), mas se tirar especial deve alertar > 6183
  const generalCopart = calculateHealthPlan({
    ...mapStateToAgencyParams(julyState, 'mpu', mpuHealthConfig),
    planoSaudeInput: {
      incluirTitular: true,
      faixaTitular: '34_38',
      dependentesPorFaixa: {},
      especiaisPorFaixa: {},
      coparticipacaoMensal: 6500,
      aplicarTetoFolha: false,
    },
  });
  assert.ok(generalCopart.warnings.some((w) => w.includes('6.183,00')));
  assert.equal(generalCopart.payrollDiscount, 7013.81);

  const hydrated = hydrateCalculatorState({
    ...stripCalculatedFieldsFromCalculatorState(julyState),
    planoSaudeValor: julyResult.breakdown.planoSaudeValor,
    healthPlanMemory: julyMem,
  });
  const rows = buildCalculatorResultRows(hydrated, mpuHealthConfig, 'mpu').resultRows;
  assert.ok(rows.some((row) => row.label === 'PLAN-ASSISTE (MPU)' && row.type === 'D' && row.value === 1806.39));
  const auditRows = healthPlanAuditRows(hydrated);
  assert.ok(auditRows.some(([k, v]) => k === 'Desconto efetivo em folha' && v.includes('1.806,39')));
});

test('Plan-Assiste: competência anterior a 04/2026 gera pendência e troca para órgão sem plano limpa estado', async () => {
  const engine = new AgencyCalculationEngine();
  const marchState = hydrateCalculatorState({
    ...INITIAL_STATE,
    cargo: 'analista',
    padrao: 'C13',
    funcao: '0',
    tabelaPSS: '2026',
    tabelaIR: '2025_maio',
    mesRef: 'MARÇO',
    anoRef: 2026,
    periodo: 0,
    planoSaudeAtivo: true,
  });
  const marchResult = await engine.calculateTotal(mapStateToAgencyParams(marchState, 'mpu', mpuHealthConfig));
  assert.equal(marchResult.breakdown.healthPlanMemory?.status, 'pending');
  assert.match(marchResult.breakdown.healthPlanMemory?.reason ?? '', /04\/2026/);

  const sanitized = sanitizeStateForOrgSwitch(marchState, { ...mpuHealthConfig, healthPlan: undefined });
  assert.equal(sanitized.nextState.planoSaudeAtivo, false);
  assert.ok(sanitized.adjustments.some((msg) => msg.includes('Plano de saúde')));
});
