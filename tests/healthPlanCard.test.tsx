import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create } from 'react-test-renderer';
import { HealthPlanCard } from '../src/components/Calculator/cards/HealthPlanCard';
import { ResultsSummary } from '../src/components/Calculator/ResultsSummary';
import { buildPresetHelpContent, getPresetHeaderInfo } from '../src/components/Calculator/presetInstanceHelp';
import { computeCalculatorStepBadges } from '../src/components/Calculator/calculatorStepBadges';
import { CALCULATOR_STEP } from '../src/components/Calculator/calculatorSections';
import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import { DEFAULT_HEALTH_PLAN_INPUT } from '../src/utils/healthAndHousingState';
import { groupPayslipRowsForDisplay } from '../src/utils/payslipRows';

const config: CourtConfig = {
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
    salario: { analista: { C13: 9292.14 } },
    funcoes: {},
  },
  values: { food_allowance: 1860.51, deducao_dep: 189.59 },
  historico_pss: { '2026': { teto_rgps: 8475.55, faixas: [{ min: 0, max: 100000, rate: 0.14 }] } },
  historico_ir: { '2025_maio': 908.73 },
  historico_ir_brackets: { '2025_maio': [{ min: 0, max: null, rate: 0.275, deduction: 908.73 }] },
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

test('HealthPlanCard: altera dependentes, mostra a base da coparticipação e badge de descontos', () => {
  let latestState!: CalculatorState;
  function Form() {
    const [state, setState] = useState<CalculatorState>({
      ...INITIAL_STATE,
      cargo: 'analista',
      padrao: 'C13',
      periodo: 1,
      mesRef: 'JULHO',
      anoRef: 2026,
      planoSaudeAtivo: true,
      planoSaudeInput: { ...DEFAULT_HEALTH_PLAN_INPUT, dependentesPorFaixa: {}, especiaisPorFaixa: {} },
    });
    latestState = state;
    return (
      <HealthPlanCard
        state={state}
        update={(field, value) => setState((prev) => ({ ...prev, [field]: value }))}
        styles={{ label: '', input: '', checkboxLabel: '', checkbox: '' }}
        courtConfig={config}
        competenciaReferencia="07/2026"
      />
    );
  }

  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(<Form />);
  });

  const text = () =>
    tree.root
      .findAll((node) => typeof node.type === 'string')
      .flatMap((node) => node.children.filter((child): child is string => typeof child === 'string'))
      .join(' ');

  assert.ok(text().includes('513,81')); // 504.81 + 9.00
  assert.ok(text().includes('Remuneração líquida estimada pela folha'));
  assert.ok(text().includes('Personalizar cálculo'));
  assert.ok(!text().includes('1.806,39'));

  const addDep = tree.root.findByProps({ 'aria-label': 'Adicionar dependente 00–18' });
  act(() => addDep.props.onClick());
  assert.equal(latestState.planoSaudeInput?.dependentesPorFaixa['00_18'], 1);
  assert.ok(text().includes('735,92')); // 504.81 + 222.11 + 9.00

  // Abre "Personalizar cálculo", desmarca Vencimento Básico e aplica ajustes
  const customBtn = tree.root.findAllByType('button').find((btn) =>
    btn.children.some((child) => typeof child === 'string' && child.includes('Personalizar cálculo')),
  );
  assert.ok(customBtn);
  act(() => customBtn.props.onClick());
  assert.ok(text().includes('Personalizar remuneração líquida para o Plan-Assiste'));
  assert.ok(text().includes('NC Plan-Assiste nº 34/2023, art. 8º, §§ 1º e 2º'));

  const checkboxes = tree.root.findAllByType('input').filter((input) => input.props.type === 'checkbox');
  assert.ok(checkboxes.length > 0);
  act(() => checkboxes[0].props.onChange({ target: { checked: false } }));

  const applyBtn = tree.root.findAllByType('button').find((btn) =>
    btn.children.some((child) => typeof child === 'string' && child.includes('Aplicar ajustes')),
  );
  assert.ok(applyBtn);
  act(() => applyBtn.props.onClick());
  assert.equal(latestState.planoSaudeInput?.composicaoRemuneracaoLiquida?.incideVencimento, false);
  assert.ok(text().includes('Remuneração líquida apurada pela folha (personalizada)'));

  const badges = computeCalculatorStepBadges({
    state: latestState,
    calculationStatus: 'ready',
    calculationPending: null,
    calculationError: null,
    isCeilingPending: false,
  });
  assert.equal(badges[CALCULATOR_STEP.discounts]?.label, '1');

  const header = getPresetHeaderInfo('plano_saude', config, 'Plano de Saúde');
  assert.equal(header.title, 'Plan-Assiste (MPU)');
  const help = buildPresetHelpContent('plano_saude', header, config, latestState);
  assert.ok(help);

  act(() => tree.unmount());
});

test('HealthPlanCard + useCalculatorResults: integra desconto no holerite e bloqueia antes de 04/2026', async () => {
  let state: CalculatorState = {
    ...INITIAL_STATE,
    anoRef: 2026,
    mesRef: 'MARÇO',
    periodo: 0,
    cargo: 'analista',
    padrao: 'C13',
    funcao: '0',
    tabelaPSS: '2026',
    tabelaIR: '2025_maio',
    planoSaudeAtivo: true,
    planoSaudeInput: { ...DEFAULT_HEALTH_PLAN_INPUT, dependentesPorFaixa: {}, especiaisPorFaixa: {} },
  };
  const engine = new AgencyCalculationEngine();
  const agency = { slug: 'mpu', name: 'MPU', type: 'mpu' };
  let latest!: ReturnType<typeof useCalculatorResults>;
  function Probe() {
    latest = useCalculatorResults(state, engine, config, agency);
    return null;
  }

  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<Probe />);
  });
  assert.equal(latest.calculationStatus, 'error');
  assert.equal(latest.effectiveState.healthPlanMemory?.status, 'pending');

  state = { ...state, mesRef: 'JULHO', periodo: 1 };
  await act(async () => {
    tree.update(<Probe />);
  });
  assert.equal(latest.calculationStatus, 'ready', latest.calculationError ?? '');
  assert.equal(latest.resultRows.find((r) => r.label === 'PLAN-ASSISTE (MPU)' && r.type === 'D')?.value, 513.81);

  // Coparticipação informada sem preencher base manual destrava automaticamente pela folha
  state = {
    ...state,
    planoSaudeInput: { ...state.planoSaudeInput!, coparticipacaoMensal: 2000 },
  };
  await act(async () => {
    tree.update(<Probe />);
  });
  assert.equal(latest.calculationStatus, 'ready', latest.calculationError ?? '');
  assert.equal(latest.effectiveState.healthPlanMemory?.netBaseSource, 'calculated');
  assert.ok((latest.effectiveState.healthPlanMemory?.monthlyPayrollCap ?? 0) > 0);
  assert.equal(latest.effectiveState.healthPlanMemory?.capApplied, true);

  await act(async () => tree.unmount());
});

const jmuCardConfig: CourtConfig = {
  ...config,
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
        ageBands: config.healthPlan!.versions[0].ageBands,
        holderGroups: [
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
            id: 'g4_classe_1',
            groupCode: 'G4',
            label: 'G4 - Classe 1 - Militar (Graduados)',
            isMilitary: true,
            ratesByTier: {
              basico: { '00_18': 133.31, '34_38': 276.43 },
              superior: { '00_18': 253.28, '34_38': 525.21 },
            },
          },
        ],
        indirectDependentRatesByTier: {
          basico: { '59_plus': 1224.05 },
          superior: { '59_plus': 2325.68 },
        },
        specialDependentRatesByTier: {
          basico: { '34_38': 780 },
          superior: { '34_38': 1482 },
        },
      },
    ],
  },
};

test('HealthPlanCard: renderiza seletores do PLAS/JMU (G4 Militar, Básico/Superior e Reserva Financeira)', () => {
  function JmuForm() {
    const [state, setState] = useState<CalculatorState>({
      ...INITIAL_STATE,
      cargo: 'analista',
      padrao: 'C13',
      periodo: 1,
      mesRef: 'OUTUBRO',
      anoRef: 2026,
      planoSaudeAtivo: true,
      planoSaudeInput: { ...DEFAULT_HEALTH_PLAN_INPUT, dependentesPorFaixa: {}, especiaisPorFaixa: {} },
    });
    return (
      <HealthPlanCard
        state={state}
        update={(field, value) => setState((prev) => ({ ...prev, [field]: value }))}
        styles={{ label: '', input: '', checkboxLabel: '', checkbox: '' }}
        courtConfig={jmuCardConfig}
        competenciaReferencia="10/2026"
      />
    );
  }

  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(<JmuForm />);
  });

  const text = () =>
    tree.root
      .findAll((node) => typeof node.type === 'string')
      .flatMap((node) => node.children.filter((child): child is string => typeof child === 'string'))
      .join(' ');

  assert.match(text(), /Grupo \/ cargo no plano/);
  assert.match(text(), /G4 - Classe 1 - Militar/);
  assert.match(text(), /Plano Básico/);
  assert.match(text(), /Plano Superior/);
  assert.match(text(), /Reserva Financeira/);
  assert.doesNotMatch(text(), /Adicionar coparticipação por beneficiário/);

  // Alterna para aba Plano Superior e adiciona 1 dependente indireto 59+
  const superiorTab = tree.root.find(
    (node) => node.type === 'button' && node.props.role === 'tab' && node.children.includes('Plano Superior'),
  );
  act(() => {
    superiorTab.props.onClick();
  });

  const addIndirectBtn = tree.root.find(
    (node) => node.props['aria-label'] === 'Adicionar dependente indireto Plano Superior 59 ou +',
  );
  act(() => {
    addIndirectBtn.props.onClick();
  });

  assert.match(text(), /Dependentes indiretos/);

  const headerInfo = getPresetHeaderInfo('plano_saude', jmuCardConfig, 'Plano de Saúde');
  const help = buildPresetHelpContent('plano_saude', headerInfo, jmuCardConfig, INITIAL_STATE);
  assert.ok(help);
  assert.equal(headerInfo.title, 'PLAS/JMU');

  // Abre "Personalizar cálculo" e valida título e norma do PLAS/JMU
  const customBtn = tree.root.findAllByType('button').find((btn) =>
    btn.children.some((child) => typeof child === 'string' && child.includes('Personalizar cálculo')),
  );
  assert.ok(customBtn);
  act(() => customBtn.props.onClick());
  assert.ok(text().includes('Personalizar remuneração líquida para o PLAS/JMU'));
  assert.ok(text().includes('Ato Deliberativo CDPLAS/JMU nº 142/2026'));
  assert.ok(!text().includes('Plan-Assiste'));
  assert.ok(!text().includes('34/2023'));

  act(() => tree.unmount());
});

test('Resultado: exibe Ver detalhamento no Plan-Assiste (MPU) separando mensalidades, FGC e coparticipação', async () => {
  const state: CalculatorState = {
    ...INITIAL_STATE,
    cargo: 'analista',
    padrao: 'C13',
    periodo: 1,
    mesRef: 'JULHO',
    anoRef: 2026,
    funcao: '0',
    tabelaPSS: '2026',
    tabelaIR: '2025_maio',
    planoSaudeAtivo: true,
    planoSaudeInput: {
      ...DEFAULT_HEALTH_PLAN_INPUT,
      incluirTitular: true,
      faixaTitular: '34_38',
      dependentesPorFaixa: { '00_18': 1 },
      especiaisPorFaixa: { '59_plus': 1 },
      coparticipacaoMensal: 5000,
    },
  };
  const engine = new AgencyCalculationEngine();
  const agency = { slug: 'mpu', name: 'MPU', type: 'mpu' };
  let latest!: ReturnType<typeof useCalculatorResults>;
  function Probe() {
    latest = useCalculatorResults(state, engine, config, agency);
    return null;
  }

  let probeTree!: ReturnType<typeof create>;
  await act(async () => {
    probeTree = create(<Probe />);
  });
  assert.equal(latest.calculationStatus, 'ready', latest.calculationError ?? '');

  const displayRows = groupPayslipRowsForDisplay(latest.resultRows, latest.effectiveState);
  const planRow = displayRows.find((row) => row.type === 'D' && row.label === 'PLAN-ASSISTE (MPU)');

  assert.ok(planRow);
  assert.ok(planRow.details && planRow.details.length === 5);
  assert.equal(planRow.details[0].label, 'Titular (34–38 anos)');
  assert.equal(planRow.details[0].value, 504.81);
  assert.equal(planRow.details[1].label, 'Dependente (00–18 anos)');
  assert.equal(planRow.details[1].value, 222.11);
  assert.equal(planRow.details[2].label, 'Beneficiário especial (59 ou + anos)');
  assert.equal(planRow.details[2].value, 2662.25);
  assert.equal(planRow.details[3].label, 'Fundo Garantidor de Cobertura');
  assert.equal(planRow.details[3].value, 9);
  assert.match(planRow.details[4].label, /^Coparticipação em folha \(teto aplicado; saldo remanescente:/);

  const detailsSum = Math.round(planRow.details.reduce((acc, item) => acc + item.value, 0) * 100) / 100;
  assert.equal(detailsSum, latest.effectiveState.healthPlanMemory?.payrollDiscount);

  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(
      <ResultsSummary
        state={latest.effectiveState}
        resultRows={latest.resultRows}
        courtConfig={config}
      />,
    );
  });
  const text = tree.root
    .findAll((node) => typeof node.type === 'string')
    .flatMap((node) => node.children.filter((child): child is string => typeof child === 'string'))
    .join(' ');
  assert.match(text, /PLAN-ASSISTE \(MPU\)/);
  assert.match(text, /Ver detalhamento/);
  assert.match(text, /Titular \(34–38 anos\)/);
  assert.match(text, /Fundo Garantidor de Cobertura/);
  assert.match(text, /Coparticipação em folha/);

  await act(async () => {
    probeTree.unmount();
    tree.unmount();
  });
});

test('Resultado: exibe Ver detalhamento no PLAS/JMU separando modalidades, Reserva Financeira e coparticipação', async () => {
  const state: CalculatorState = {
    ...INITIAL_STATE,
    cargo: 'analista',
    padrao: 'C13',
    periodo: 1,
    mesRef: 'OUTUBRO',
    anoRef: 2026,
    funcao: '0',
    tabelaPSS: '2026',
    tabelaIR: '2025_maio',
    planoSaudeAtivo: true,
    planoSaudeInput: {
      ...DEFAULT_HEALTH_PLAN_INPUT,
      incluirTitular: true,
      faixaTitular: '34_38',
      planoTitular: 'basico',
      dependentesPorFaixa: {},
      especiaisPorFaixa: {},
      dependentesPorPlanoEFaixa: {
        basico: { '00_18': 2 },
      },
      dependentesIndiretosPorPlanoEFaixa: {
        superior: { '59_plus': 1 },
      },
      coparticipacaoMensal: 300,
    },
  };
  const engine = new AgencyCalculationEngine();
  const agency = { slug: 'jmu', name: 'JMU', type: 'jmu' };
  let latest!: ReturnType<typeof useCalculatorResults>;
  function Probe() {
    latest = useCalculatorResults(state, engine, jmuCardConfig, agency);
    return null;
  }

  let probeTree!: ReturnType<typeof create>;
  await act(async () => {
    probeTree = create(<Probe />);
  });
  assert.equal(latest.calculationStatus, 'ready', latest.calculationError ?? '');

  const displayRows = groupPayslipRowsForDisplay(latest.resultRows, latest.effectiveState);
  const planRow = displayRows.find((row) => row.type === 'D' && row.label === 'PLAS/JMU');

  assert.ok(planRow);
  assert.ok(planRow.details && planRow.details.length === 5);
  assert.equal(planRow.details[0].label, 'Titular · Plano Básico (34–38 anos)');
  assert.equal(planRow.details[1].label, 'Dependente direto · Plano Básico (00–18 anos · 2x)');
  assert.equal(planRow.details[2].label, 'Dependente indireto · Plano Superior (59 ou + anos)');
  assert.equal(planRow.details[3].label, 'Reserva Financeira (4 benef.)');
  assert.equal(planRow.details[3].value, 111.08);
  assert.equal(planRow.details[4].label, 'Coparticipação em folha');
  assert.equal(planRow.details[4].value, 300);

  const detailsSum = Math.round(planRow.details.reduce((acc, item) => acc + item.value, 0) * 100) / 100;
  assert.equal(detailsSum, latest.effectiveState.healthPlanMemory?.payrollDiscount);

  await act(async () => probeTree.unmount());
});
