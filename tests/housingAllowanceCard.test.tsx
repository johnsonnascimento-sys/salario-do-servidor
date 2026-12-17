import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create } from 'react-test-renderer';
import { HousingAllowanceCard } from '../src/components/Calculator/cards/HousingAllowanceCard';
import { buildPresetHelpContent, getPresetHeaderInfo } from '../src/components/Calculator/presetInstanceHelp';
import { computeCalculatorStepBadges } from '../src/components/Calculator/calculatorStepBadges';
import { CALCULATOR_STEP } from '../src/components/Calculator/calculatorSections';
import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import { DEFAULT_HOUSING_ALLOWANCE_INPUT } from '../src/utils/healthAndHousingState';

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
    housingAllowance: {
      normativeProfile: 'mpu',
      normBadge: 'Portaria PGR/MPU nº 7/2025 (Anexo I) · Portaria PGR/MPU nº 653/2013 · Lei nº 8.112/1990',
    },
  },
  housingAllowance: {
    enabled: true,
    versions: [
      {
        valid_from: '2025-02-01',
        valid_to: null,
        source: 'Portaria PGR/MPU nº 7/2025 (Anexo I) · Portaria PGR/MPU nº 653/2013',
        rateOnCommissionCargo: 0.25,
        eligibleCargoCodes: ['cc4', 'cc5', 'cc6', 'cc7', 'cne'],
        hybridEnabled: true,
        defaultBusinessDays: 22,
        minimumGuaranteedCap: 1800,
        hybridFormulaLabel: 'Nº de dias presenciais × (25% do valor integral do cargo) ÷ Nº de dias úteis no mês',
        incidences: { ir: false, pss: false, funpresp: false, ceiling: false },
      },
    ],
  },
  commission: {
    enabled: true,
    versions: [
      {
        validFrom: '2026-07-01',
        validTo: null,
        cjIntegral: { cc4: 11870.0, cc5: 14659.71, cc6: 16665.13, cc7: 18812.93, cne: 19753.6 },
        fc: { fc1: 1312.57 },
        cjOptionRate: 0.65,
        source: 'Lei nº 15.373/2026',
      },
    ],
  },
  adjustment_schedule: [
    { period: 0, percentage: 0, date: '2025-02-01' },
    { period: 1, percentage: 0.08, date: '2026-07-01' },
  ],
  bases: {
    salario: { analista: { C13: 9292.14 } },
    funcoes: { cc4: 7143.98 },
    funcoesByPeriod: { 1: { cc4: 7715.5 } },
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

test('HousingAllowanceCard: renderiza modalidade híbrida, fórmula do Anexo I e atualiza despesa/dias', () => {
  let latestState!: CalculatorState;
  function Form() {
    const [state, setState] = useState<CalculatorState>({
      ...INITIAL_STATE,
      cargo: 'analista',
      padrao: 'C13',
      funcao: 'cc4',
      periodo: 1,
      mesRef: 'JULHO',
      anoRef: 2026,
      auxilioMoradiaAtivo: true,
      auxilioMoradiaInput: {
        ...DEFAULT_HOUSING_ALLOWANCE_INPUT,
        despesaComprovada: 2000,
        diasPresenciais: 11,
        diasUteisMes: 22,
      },
    });
    latestState = state;
    return (
      <HousingAllowanceCard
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

  assert.ok(text().includes('Anexo I'));
  assert.ok(text().includes('11.870,00'));
  assert.ok(text().includes('2.967,50'));
  assert.ok(text().includes('1.483,75')); // 11/22 * 2967.50

  const badges = computeCalculatorStepBadges({
    state: latestState,
    calculationStatus: 'ready',
    calculationPending: null,
    calculationError: null,
    isCeilingPending: false,
  });
  assert.equal(badges[CALCULATOR_STEP.credits]?.label, '1');

  const header = getPresetHeaderInfo('auxilio_moradia', config, 'Auxílio-Moradia');
  const help = buildPresetHelpContent('auxilio_moradia', header, config, latestState);
  assert.ok(help);

  act(() => tree.unmount());
});

test('HousingAllowanceCard + useCalculatorResults: exibe pendência e integra crédito no holerite', async () => {
  let state: CalculatorState = {
    ...INITIAL_STATE,
    anoRef: 2026,
    mesRef: 'JULHO',
    periodo: 1,
    cargo: 'analista',
    padrao: 'C13',
    funcao: 'cc4',
    tabelaPSS: '2026',
    tabelaIR: '2025_maio',
    auxilioMoradiaAtivo: true,
    auxilioMoradiaInput: {
      ...DEFAULT_HOUSING_ALLOWANCE_INPUT,
      despesaComprovada: 2000,
      diasPresenciais: 25,
      diasUteisMes: 22,
    },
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
  assert.equal(latest.effectiveState.housingAllowanceMemory?.status, 'pending');

  state = {
    ...state,
    auxilioMoradiaInput: { ...state.auxilioMoradiaInput!, diasPresenciais: 11 },
  };
  await act(async () => {
    tree.update(<Probe />);
  });
  assert.equal(latest.calculationStatus, 'ready', latest.calculationError ?? '');
  assert.equal(latest.resultRows.find((r) => r.label === 'AUXÍLIO-MORADIA' && r.type === 'C')?.value, 1483.75);

  await act(async () => tree.unmount());
});
