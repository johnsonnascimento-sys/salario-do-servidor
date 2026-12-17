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
        coparticipationBimonthlyLimits: [
          { valid_from: '2025-05-01', valid_to: '2026-04-30', general: 5930.23, specified: 29659.55, source: 'NC 42/2025' },
          { valid_from: '2026-05-01', valid_to: null, general: 6183, specified: 30923, source: 'NC 47/2026' },
        ],
        monthlyPayrollCap: {
          rate: 0.085, basis: 'holder_net_pay', label: '8,5% da remuneração líquida do titular',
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
  historico_ir_metadata: {
    '2025_maio': {
      validFrom: '2025-05-01',
      validTo: null,
      reference: 'Tabela IRRF vigente (teste)',
      rra: { reductionApplicable: false, deductDependents: false, deductComplementaryPension: false },
      payroll: { simplifiedDeduction: 0, reductionApplicable: false },
    },
  },
  historico_ir_brackets: {
    '2025_maio': [
      { min: 0, max: 2259.2, rate: 0, deduction: 0 },
      { min: 2259.21, max: 2826.65, rate: 0.075, deduction: 169.44 },
      { min: 2826.66, max: 3751.05, rate: 0.15, deduction: 381.44 },
      { min: 3751.06, max: 4664.68, rate: 0.225, deduction: 662.77 },
      { min: 4664.69, max: Infinity, rate: 0.275, deduction: 908.73 },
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

      },
    });
    assert.equal(specMem.status, 'ready');
    assert.equal(specMem.guarantorFundAmount, 0);
    assert.equal(specMem.specialAmount, specialAmt);
  }
});

test('Plan-Assiste: mensalidades e fundo permanecem integrais e só a coparticipação é limitada', async () => {
  const engine = new AgencyCalculationEngine();
  const state = hydrateCalculatorState({
    ...INITIAL_STATE,
    cargo: 'analista', padrao: 'C13', funcao: '0',
    tabelaPSS: '2026', tabelaIR: '2025_maio',
    mesRef: 'JULHO', anoRef: 2026, periodo: 1,
    planoSaudeAtivo: true,
    planoSaudeInput: {
      incluirTitular: true, faixaTitular: '59_plus',
      dependentesPorFaixa: { '34_38': 1, '00_18': 1 },
      especiaisPorFaixa: {}, coparticipacaoMensal: 1500,
      remuneracaoLiquidaTitular: 10000,
    },
  });
  const params = mapStateToAgencyParams(state, 'mpu', mpuHealthConfig);
  const result = await engine.calculateTotal(params);
  const baseline = await engine.calculateTotal({ ...params, planoSaudeAtivo: false });
  const memory = result.breakdown.healthPlanMemory!;
  assert.equal(memory.status, 'ready');
  assert.equal(memory.monthlyPayrollCap, 850);
  assert.equal(memory.capApplied, true);
  assert.equal(memory.payrollDiscount, 2656.10);
  assert.equal(memory.excessOverCap, 650);
  assert.equal(result.breakdown.pss, baseline.breakdown.pss);
  assert.equal(result.breakdown.irrf, baseline.breakdown.irrf);
  assert.equal(Math.round((baseline.netSalary - result.netSalary) * 100) / 100, 2656.10);

  const hydrated = hydrateCalculatorState({
    ...stripCalculatedFieldsFromCalculatorState(state),
    planoSaudeValor: result.breakdown.planoSaudeValor,
    healthPlanMemory: memory,
  });
  assert.equal(hydrated.planoSaudeInput?.remuneracaoLiquidaTitular, 10000);
  assert.ok(buildCalculatorResultRows(hydrated, mpuHealthConfig, 'mpu').resultRows.some(
    row => row.label === 'PLAN-ASSISTE (MPU)' && row.type === 'D' && row.value === 2656.10,
  ));
  assert.ok(healthPlanAuditRows(hydrated).some(([k, v]) => k === 'Desconto efetivo em folha' && v.includes('2.656,10')));

  const withNoBase = { ...state.planoSaudeInput!, remuneracaoLiquidaTitular: undefined };
  assert.equal(calculateHealthPlan({ ...params, planoSaudeInput: withNoBase }).status, 'pending');
  const statementInput = { ...withNoBase, modoCoparticipacao: 'extrato' } as const;
  assert.equal(calculateHealthPlan({ ...params, planoSaudeInput: statementInput }).status, 'pending');
  const statement = calculateHealthPlan({
    ...params, planoSaudeInput: { ...statementInput, descontoCoparticipacaoExtrato: 600 },
  });
  assert.equal(statement.payrollDiscount, 2406.10);
  const zeroBase = calculateHealthPlan({ ...params, planoSaudeInput: { ...withNoBase, remuneracaoLiquidaTitular: 0 } });
  assert.equal(zeroBase.payrollDiscount, 1806.10);
});

test('Plan-Assiste: usa o limite do atendimento por beneficiário antes da consignação', () => {
  const memory = calculateHealthPlan({
    ...mapStateToAgencyParams(INITIAL_STATE, 'mpu', mpuHealthConfig),
    competencia: '2026-07', planoSaudeAtivo: true,
    planoSaudeInput: {
      incluirTitular: false, faixaTitular: '34_38', dependentesPorFaixa: {}, especiaisPorFaixa: {},
      coparticipacaoMensal: 0, remuneracaoLiquidaTitular: 10000,
      coparticipacaoPorBeneficiario: [
        { mesAtendimento: '2026-04', limiteEspecial: false, acumuladoBimestre: 5900, valorSujeitoAoLimite: 100, valorForaDoLimite: 100 },
        { mesAtendimento: '2026-05', limiteEspecial: false, acumuladoBimestre: 6100, valorSujeitoAoLimite: 100, valorForaDoLimite: 0 },
        { mesAtendimento: '2026-06', limiteEspecial: true, acumuladoBimestre: 30800, valorSujeitoAoLimite: 300, valorForaDoLimite: 0 },
      ],
    },
  });
  assert.equal(memory.status, 'ready');
  assert.equal(memory.bimonthlyReduction, 263.77);
  assert.equal(memory.payrollDiscount, 336.23);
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

test('Plan-Assiste: calcula automaticamente a base líquida pela folha e aceita personalização de créditos e abatimentos', async () => {
  const engine = new AgencyCalculationEngine();
  const baseState = hydrateCalculatorState({
    ...INITIAL_STATE,
    cargo: 'analista',
    padrao: 'C13',
    funcao: '0',
    tabelaPSS: '2026',
    tabelaIR: '2025_maio',
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
    pensaoAlimenticiaAtiva: true,
    pensao: 2000,
    planoSaudeAtivo: true,
    planoSaudeInput: {
      incluirTitular: true,
      faixaTitular: '34_38',
      dependentesPorFaixa: {},
      especiaisPorFaixa: {},
      coparticipacaoMensal: 3000,
    },
  });

  const autoResult = await engine.calculateTotal(mapStateToAgencyParams(baseState, 'mpu', mpuHealthConfig));
  const autoMem = autoResult.breakdown.healthPlanMemory!;
  assert.equal(autoMem.status, 'ready');
  assert.equal(autoMem.netBaseSource, 'calculated');
  // Analista C13 jul/2026: VB 10035.51 + GAMPU 14049.71 = 24085.22; descontos: PSS + IRRF + pensão 2000
  const expectedGross = 24085.22;
  const expectedDeductions = Math.round(((autoResult.breakdown.pss ?? 0) + (autoResult.breakdown.irrf ?? 0) + 2000) * 100) / 100;
  const expectedNet = Math.round((expectedGross - expectedDeductions) * 100) / 100;
  const expectedCap = Math.round(expectedNet * 0.085 * 100) / 100;
  assert.equal(autoMem.netBaseGross, expectedGross);
  assert.equal(autoMem.netBaseDeductions, expectedDeductions);
  assert.equal(autoMem.referenceSalaryAmount, expectedNet);
  assert.equal(autoMem.monthlyPayrollCap, expectedCap);
  assert.equal(autoMem.capApplied, true);
  assert.equal(autoMem.payrollDiscount, Math.round((504.81 + 9 + expectedCap) * 100) / 100);

  // Personaliza: exclui pensão dos abatimentos, inclui rubrica de crédito e outrasParcelas
  const customState = hydrateCalculatorState({
    ...baseState,
    rubricasExtras: [
      { id: 'c1', descricao: 'Gratificação extra', valor: 1000, tipo: 'C', incideIR: false, incidePSS: false, isEA: false, pssCompetenciaSeparada: false },
    ],
    planoSaudeInput: {
      ...baseState.planoSaudeInput!,
      composicaoRemuneracaoLiquida: {
        deduzirPensao: false,
        rubricasCreditoInclusas: { c1: true },
        outrasParcelas: 500,
        outrosAbatimentos: 200,
      },
    },
  });
  const customHydratedRoundTrip = hydrateCalculatorState(JSON.parse(JSON.stringify(customState)));
  assert.equal(customHydratedRoundTrip.planoSaudeInput?.composicaoRemuneracaoLiquida?.deduzirPensao, false);
  assert.equal(customHydratedRoundTrip.planoSaudeInput?.composicaoRemuneracaoLiquida?.outrasParcelas, 500);

  const customResult = await engine.calculateTotal(mapStateToAgencyParams(customHydratedRoundTrip, 'mpu', mpuHealthConfig));
  const customMem = customResult.breakdown.healthPlanMemory!;
  assert.equal(customMem.status, 'ready');
  const expectedCustomNet = Math.round((expectedGross + 1000 + 500 - ((customResult.breakdown.pss ?? 0) + (customResult.breakdown.irrf ?? 0) + 200)) * 100) / 100;
  assert.equal(customMem.referenceSalaryAmount, expectedCustomNet);
  assert.equal(customMem.monthlyPayrollCap, Math.round(expectedCustomNet * 0.085 * 100) / 100);

  // Vínculo externo pago na origem continua pedindo base ou outrasParcelas
  const externalOriginConfig: CourtConfig = {
    ...mpuHealthConfig,
    commission: {
      enabled: true,
      versions: [
        {
          validFrom: '2025-02-01',
          validTo: null,
          cjIntegral: { cc4: 11870 },
          fc: {},
          cjOptionRate: 0.65,
          source: 'Teste',
        },
      ],
    },
  };
  const externalOriginParams = mapStateToAgencyParams(
    hydrateCalculatorState({
      ...INITIAL_STATE,
      funcao: 'cc4',
      mesRef: 'JULHO',
      anoRef: 2026,
      periodo: 1,
      tabelaIR: '2025_maio',
      commissionProfile: {
        kind: 'external',
        originLink: 'statutory',
        pensionRegime: 'rpps',
        cjOption: 'effective_plus_65',
        payment: 'origin',
        withholdingMonthly: 0,
      },
      planoSaudeAtivo: true,
      planoSaudeInput: {
        incluirTitular: true,
        faixaTitular: '34_38',
        dependentesPorFaixa: {},
        especiaisPorFaixa: {},
        coparticipacaoMensal: 1000,
      },
    }),
    'mpu',
    externalOriginConfig,
  );
  const externalPending = await engine.calculateTotal(externalOriginParams);
  assert.equal(externalPending.breakdown.healthPlanMemory?.status, 'pending');

  const externalWithOriginAmount = await engine.calculateTotal({
    ...externalOriginParams,
    planoSaudeInput: {
      ...externalOriginParams.planoSaudeInput!,
      composicaoRemuneracaoLiquida: { outrasParcelas: 8000 },
    },
  });
  assert.equal(externalWithOriginAmount.breakdown.healthPlanMemory?.status, 'ready');
});

const jmuHealthConfig: CourtConfig = {
  ...mpuHealthConfig,
  orgSlug: 'jmu',
  powerName: 'PJU',
  capabilities: {
    healthPlan: {
      normativeProfile: 'stm',
      planName: 'PLAS/JMU',
      normBadge: 'Res. STM nº 334/2023 · ADs nº 142, 151, 153 e 159/2026',
    },
  },
  healthPlan: {
    enabled: true,
    planName: 'PLAS/JMU',
    versions: [
      {
        valid_from: '2026-05-01',
        valid_to: '2026-09-30',
        source: 'Resolução STM nº 334/2023 · ADs nº 142, 151 e 153/2026',
        guarantorFundMonthly: 27.77,
        guarantorFundMode: 'per_beneficiary',
        guarantorFundLabel: 'Reserva Financeira',
        coparticipationBimonthlyLimitGeneral: 0,
        coparticipationBimonthlyLimitSpecial: 0,
        monthlyPayrollCap: { rate: 0.1, basis: 'holder_net_pay', label: '10% da remuneração líquida do titular' },
        allowIndividualTierSelection: true,
        planTiers: [
          { id: 'basico', label: 'Plano Básico' },
          { id: 'superior', label: 'Plano Superior' },
        ],
        ageBands: mpuHealthConfig.healthPlan!.versions[0].ageBands,
        holderGroups: [
          {
            id: 'g1_magistrado',
            groupCode: 'G1',
            label: 'G1 - Magistrado',
            ratesByTier: {
              basico: { '34_38': 398.06 },
              superior: { '34_38': 756.31 },
            },
          },
          {
            id: 'g1_analista',
            groupCode: 'G1',
            label: 'G1 - Analista Judiciário',
            matchCargo: ['analista'],
            ratesByTier: {
              basico: { '00_18': 159.97, '34_38': 331.71 },
              superior: { '00_18': 303.94, '34_38': 630.24 },
            },
          },
          {
            id: 'g1_tecnico',
            groupCode: 'G1',
            label: 'G1 - Técnico Judiciário',
            matchCargo: ['tecnico'],
            ratesByTier: {
              basico: { '00_18': 133.31, '34_38': 276.43 },
              superior: { '00_18': 253.28, '34_38': 525.21 },
            },
          },
          {
            id: 'g2_cj',
            groupCode: 'G2',
            label: 'G2 - Cargos em Comissão (CJ)',
            matchCommissionKind: ['cj'],
            ratesByTier: {
              basico: { '34_38': 442.83 },
              superior: { '34_38': 841.38 },
            },
          },
          {
            id: 'g2_fc',
            groupCode: 'G2',
            label: 'G2 - Funções Comissionadas (FC)',
            matchCommissionKind: ['fc'],
            ratesByTier: {
              basico: { '34_38': 320.45 },
              superior: { '34_38': 608.85 },
            },
          },
          {
            id: 'g4_classe_1',
            groupCode: 'G4',
            label: 'G4 - Classe 1 - Militar (Graduados)',
            isMilitary: true,
            ratesByTier: {
              basico: { '24_28': 191.96, '34_38': 276.43 },
              superior: { '24_28': 364.74, '34_38': 525.21 },
            },
          },
          {
            id: 'g4_classe_4',
            groupCode: 'G4',
            label: 'G4 - Classe 4 - Militar (Oficiais Generais)',
            isMilitary: true,
            ratesByTier: {
              basico: { '34_38': 477.67 },
              superior: { '34_38': 907.57 },
            },
          },
        ],
        indirectDependentRatesByTier: {
          basico: { '59_plus': 1224.05 },
          superior: { '59_plus': 2325.68 },
        },
        specialDependentRatesByTier: {
          basico: { '24_28': 802.32, '34_38': 1014.93 },
          superior: { '24_28': 1524.42, '34_38': 1928.39 },
        },
      },
      {
        valid_from: '2026-10-01',
        valid_to: null,
        source: 'Resolução STM nº 334/2023 · ADs nº 142, 151, 153 e 159/2026',
        guarantorFundMonthly: 27.77,
        guarantorFundMode: 'per_beneficiary',
        guarantorFundLabel: 'Reserva Financeira',
        coparticipationBimonthlyLimitGeneral: 0,
        coparticipationBimonthlyLimitSpecial: 0,
        monthlyPayrollCap: { rate: 0.1, basis: 'holder_net_pay', label: '10% da remuneração líquida do titular' },
        allowIndividualTierSelection: true,
        planTiers: [
          { id: 'basico', label: 'Plano Básico' },
          { id: 'superior', label: 'Plano Superior' },
        ],
        ageBands: mpuHealthConfig.healthPlan!.versions[0].ageBands,
        holderGroups: [],
        indirectDependentRatesByTier: {
          basico: { '59_plus': 1224.05 },
          superior: { '59_plus': 2325.68 },
        },
        specialDependentRatesByTier: {
          basico: { '19_23': 650, '24_28': 650, '29_33': 650, '34_38': 780, '39_43': 780 },
          superior: { '19_23': 1235, '24_28': 1235, '29_33': 1235, '34_38': 1482, '39_43': 1482 },
        },
      },
    ],
  },
};
// Copia holderGroups da versão 1 para a versão 2
jmuHealthConfig.healthPlan!.versions[1].holderGroups = jmuHealthConfig.healthPlan!.versions[0].holderGroups;

test('PLAS/JMU: inferência de grupo, adesão mista Básico/Superior e Reserva Financeira por beneficiário', () => {
  const mem = calculateHealthPlan({
    agencySlug: 'jmu',
    agencyConfig: jmuHealthConfig,
    competencia: '2026-10',
    cargo: 'analista',
    padrao: 'C13',
    funcao: '0',
    periodo: 1,
    planoSaudeAtivo: true,
    planoSaudeInput: {
      incluirTitular: true,
      planoTitular: 'superior',
      faixaTitular: '34_38',
      dependentesPorFaixa: {},
      especiaisPorFaixa: {},
      dependentesPorPlanoEFaixa: { basico: { '00_18': 1 } },
      dependentesIndiretosPorPlanoEFaixa: { basico: { '59_plus': 1 } },
      especiaisPorPlanoEFaixa: { superior: { '39_43': 1 } },
      coparticipacaoMensal: 0,
    },
  });

  assert.equal(mem.status, 'ready');
  assert.equal(mem.planName, 'PLAS/JMU');
  assert.equal(mem.holderGroupId, 'g1_analista');
  assert.equal(mem.holderTierId, 'superior');
  assert.equal(mem.titularAmount, 630.24);
  assert.equal(mem.dependentsCount, 1);
  assert.equal(mem.dependentsAmount, 159.97);
  assert.equal(mem.indirectDependentsCount, 1);
  assert.equal(mem.indirectDependentsAmount, 1224.05);
  assert.equal(mem.specialCount, 1);
  assert.equal(mem.specialAmount, 1482);
  assert.equal(mem.guarantorFundBeneficiariesCount, 4);
  assert.equal(mem.guarantorFundAmount, Math.round(4 * 27.77 * 100) / 100);
  assert.equal(mem.payrollDiscount, 3607.34);
});

test('PLAS/JMU: virada de vigência do Dependente Especial (AD 153 -> AD 159) e pendências', () => {
  const sepMem = calculateHealthPlan({
    agencySlug: 'jmu',
    agencyConfig: jmuHealthConfig,
    competencia: '2026-09',
    cargo: 'tecnico',
    padrao: 'A1',
    funcao: '0',
    periodo: 1,
    planoSaudeAtivo: true,
    planoSaudeInput: {
      incluirTitular: true,
      planoTitular: 'basico',
      faixaTitular: '34_38',
      dependentesPorFaixa: {},
      especiaisPorFaixa: {},
      especiaisPorPlanoEFaixa: { basico: { '24_28': 1 } },
      coparticipacaoMensal: 0,
    },
  });
  assert.equal(sepMem.status, 'ready');
  assert.equal(sepMem.specialAmount, 802.32);

  // Faixa 39_43 ainda não existia para Dependente Especial em 09/2026 (AD 153)
  const sepInvalidSpecial = calculateHealthPlan({
    agencySlug: 'jmu',
    agencyConfig: jmuHealthConfig,
    competencia: '2026-09',
    cargo: 'tecnico',
    padrao: 'A1',
    funcao: '0',
    periodo: 1,
    planoSaudeAtivo: true,
    planoSaudeInput: {
      incluirTitular: false,
      faixaTitular: '34_38',
      dependentesPorFaixa: {},
      especiaisPorFaixa: {},
      especiaisPorPlanoEFaixa: { basico: { '39_43': 1 } },
      coparticipacaoMensal: 0,
    },
  });
  assert.equal(sepInvalidSpecial.status, 'pending');

  // Competência anterior a 05/2026 fica pendente
  const beforeMay = calculateHealthPlan({
    agencySlug: 'jmu',
    agencyConfig: jmuHealthConfig,
    competencia: '2026-04',
    cargo: 'analista',
    padrao: 'C13',
    funcao: '0',
    periodo: 1,
    planoSaudeAtivo: true,
  });
  assert.equal(beforeMay.status, 'pending');
  assert.match(beforeMay.reason ?? '', /05\/2026/);
});

test('PLAS/JMU: G4 Militar com FC/CJ aplica maior valor (AD 153, art. 2º, § 1º) e teto de 10% na coparticipação', () => {
  const militaryWithCj = calculateHealthPlan({
    agencySlug: 'jmu',
    agencyConfig: jmuHealthConfig,
    competencia: '2026-10',
    cargo: 'tecnico',
    padrao: 'A1',
    funcao: 'cj2',
    periodo: 1,
    planoSaudeAtivo: true,
    planoSaudeInput: {
      incluirTitular: true,
      grupoTitular: 'g4_classe_1',
      planoTitular: 'basico',
      faixaTitular: '34_38',
      dependentesPorFaixa: {},
      especiaisPorFaixa: {},
      coparticipacaoMensal: 1200,
      remuneracaoLiquidaTitular: 8000,
    },
  });

  assert.equal(militaryWithCj.status, 'ready');
  // G4 Classe 1 (276.43) < G2 CJ (442.83) -> prevalece G2 CJ
  assert.equal(militaryWithCj.titularAmount, 442.83);
  assert.equal(militaryWithCj.monthlyPayrollCap, 800);
  assert.equal(militaryWithCj.capApplied, true);
  assert.equal(militaryWithCj.excessOverCap, 400);
  assert.equal(militaryWithCj.payrollDiscount, 1270.6); // 442.83 + 27.77 + 800
  assert.ok(militaryWithCj.warnings.some((w) => w.includes('Militar com FC/CJ')));

  // Sem vínculo efetivo com CJ infere G2 CJ automaticamente
  const cjAuto = calculateHealthPlan({
    agencySlug: 'jmu',
    agencyConfig: jmuHealthConfig,
    competencia: '2026-10',
    cargo: 'analista',
    padrao: 'A1',
    funcao: 'cj1',
    periodo: 1,
    commissionProfile: { kind: 'no_bond', payment: 'organ' },
    planoSaudeAtivo: true,
    planoSaudeInput: {
      incluirTitular: true,
      planoTitular: 'basico',
      faixaTitular: '34_38',
      dependentesPorFaixa: {},
      especiaisPorFaixa: {},
      coparticipacaoMensal: 0,
    },
  });
  assert.equal(cjAuto.status, 'ready');
  assert.equal(cjAuto.holderGroupId, 'g2_cj');
  assert.equal(cjAuto.titularAmount, 442.83);
});

test('PLAS/JMU: troca de órgão MPU <-> JMU redefine dados do plano de saúde anterior', () => {
  const switched = sanitizeStateForOrgSwitch(
    {
      ...INITIAL_STATE,
      planoSaudeAtivo: true,
      planoSaudeValor: 513.81,
      healthPlanMemory: {
        status: 'ready',
        planName: 'Plan-Assiste (MPU)',
        competence: '2026-10',
        titularAmount: 504.81,
        dependentsCount: 0,
        dependentsAmount: 0,
        specialCount: 0,
        specialAmount: 0,
        guarantorFundAmount: 9,
        coparticipationAmount: 0,
        totalGrossCharges: 513.81,
        monthlyPayrollCap: 0,
        monthlyPayrollCapLabel: '',
        referenceSalaryAmount: 0,
        capApplied: false,
        payrollDiscount: 513.81,
        excessOverCap: 0,
        coparticipationBimonthlyLimitGeneral: 6183,
        coparticipationBimonthlyLimitSpecial: 30923,
        items: [],
        ruleSource: 'NC 47/2026',
        warnings: [],
      },
    },
    jmuHealthConfig,
  );
  assert.equal(switched.nextState.planoSaudeInput, undefined);
  assert.equal(switched.nextState.healthPlanMemory, undefined);
  assert.equal(switched.nextState.planoSaudeValor, 0);
  assert.ok(switched.adjustments.some((msg) => msg.includes('PLAS/JMU')));
});
