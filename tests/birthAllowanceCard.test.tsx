import assert from 'node:assert/strict';
import test from 'node:test';
import React, { useState } from 'react';
import { act, create } from 'react-test-renderer';
import { BirthAllowanceCard } from '../src/components/Calculator/cards/BirthAllowanceCard';
import { buildCalculatorSearchIndex } from '../src/components/Calculator/calculatorSearchIndex';
import { computeCalculatorStepBadges } from '../src/components/Calculator/calculatorStepBadges';
import { useCalculatorResults } from '../src/hooks/calculator/useCalculatorResults';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';

const config: CourtConfig = {
  orgSlug: 'jmu',
  powerName: 'PJU',
  capabilities: {
    birthAllowance: {
      normativeProfile: 'stm',
      normBadge: 'Ato Normativo STM nº 613/2023, art. 17',
    },
  },
  birthAllowance: {
    enabled: true,
    versions: [
      {
        valid_from: '2023-05-01',
        valid_to: null,
        additionalChildPercent: 50,
        source: 'Ato Normativo STM nº 613/2023, art. 17',
        incidences: { ir: false, pss: false, funpresp: false, ceiling: false },
      },
    ],
  },
  federalMinBasicSalaryReference: {
    versions: [
      {
        valid_from: '2023-05-01',
        valid_to: null,
        amount: 718.58,
        source: 'https://in.gov.br/web/dou/-/portaria-sgp/mgi-n-3.887-de-6-de-maio-de-2026-704094312',
      },
    ],
  },
  bases: { salario: { tecnico: { A1: 6000 } }, funcoes: {} },
  values: { food_allowance: 1000, deducao_dep: 189.59 },
  historico_pss: { teste: { teto_rgps: 8000, faixas: [{ min: 0, max: 100000, rate: 0.1 }] } },
  historico_ir: { teste: 189.59 },
  historico_ir_brackets: { teste: [{ min: 0, max: null, rate: 0.2, deduction: 400 }] },
  payrollRules: {
    gajRate: 1.4,
    specificGratificationRate: 0.35,
    vrRateOnCj1: 0.065,
    monthDayDivisor: 30,
    overtimeMonthHours: 175,
    transportWorkdays: 22,
    transportDiscountRate: 0.06,
    irrfTopRate: 0.275,
  },
  careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
};

test('BirthAllowanceCard: contador no padrão Dependentes para IR inicia em 1, bloqueia < 1 e preserva snapshot', () => {
  let latestState!: CalculatorState;
  function Form() {
    const [state, setState] = useState<CalculatorState>({
      ...INITIAL_STATE,
      auxilioNatalidadeAtivo: true,
      auxilioNatalidadeQtd: 1,
    });
    latestState = state;
    return (
      <BirthAllowanceCard
        state={state}
        update={(field, value) => setState((prev) => ({ ...prev, [field]: value }))}
        styles={{ label: '', input: '' }}
        courtConfig={config}
        competenciaReferencia="11/2026"
      />
    );
  }

  let tree!: ReturnType<typeof create>;
  act(() => {
    tree = create(<Form />);
  });

  const decButton = () => tree.root.findByProps({ 'aria-label': 'Reduzir número de nascituros' });
  const incButton = () => tree.root.findByProps({ 'aria-label': 'Adicionar nascituro' });
  const numberInput = () => tree.root.findByType('input');
  const renderedText = () =>
    tree.root
      .findAll((node) => typeof node.type === 'string')
      .flatMap((node) => node.children.filter((child): child is string => typeof child === 'string'))
      .join(' ');

  assert.equal(numberInput().props.value, 1);
  assert.equal(decButton().props.disabled, true);
  assert.equal(tree.root.findAllByType('p').length, 0);
  assert.ok(renderedText().includes('Menor vencimento básico federal'));
  assert.ok(renderedText().includes('Valor na simulação'));
  assert.ok(renderedText().includes('718,58'));

  act(() => incButton().props.onClick());
  assert.equal(latestState.auxilioNatalidadeQtd, 2);
  assert.equal(decButton().props.disabled, false);
  assert.ok(renderedText().includes('Acréscimo parto/adoção múltipla'));
  assert.ok(renderedText().includes('1.077,87'));

  act(() => decButton().props.onClick());
  assert.equal(latestState.auxilioNatalidadeQtd, 1);
  assert.equal(decButton().props.disabled, true);

  act(() => numberInput().props.onChange({ target: { value: '0' } }));
  assert.equal(latestState.auxilioNatalidadeQtd, 1);

  act(() => numberInput().props.onChange({ target: { value: '3' } }));
  assert.equal(latestState.auxilioNatalidadeQtd, 3);
  assert.ok(renderedText().includes('1.437,16'));

  const restored = hydrateCalculatorState(stripCalculatedFieldsFromCalculatorState(latestState));
  assert.equal(restored.auxilioNatalidadeAtivo, true);
  assert.equal(restored.auxilioNatalidadeQtd, 3);

  const badges = computeCalculatorStepBadges({
    state: latestState,
    calculationStatus: 'ready',
    calculationPending: null,
    calculationError: null,
    isCeilingPending: false,
  });
  assert.equal(badges[8]?.label, '1');

  act(() => tree.unmount());
});

test('Auxílio-Natalidade: visibilidade condicional no índice de busca e integração com holerite/pendência', async () => {
  const enabledSearch = buildCalculatorSearchIndex(config);
  assert.equal(enabledSearch.some((item) => item.id === 'auxilio_natalidade'), true);

  const disabledSearch = buildCalculatorSearchIndex({ ...config, birthAllowance: undefined });
  assert.equal(disabledSearch.some((item) => item.id === 'auxilio_natalidade'), false);

  let state: CalculatorState = {
    ...INITIAL_STATE,
    anoRef: 2023,
    mesRef: 'ABRIL',
    cargo: 'tecnico',
    padrao: 'A1',
    funcao: '0',
    tabelaPSS: 'teste',
    tabelaIR: 'teste',
    auxilioNatalidadeAtivo: true,
    auxilioNatalidadeQtd: 2,
  };
  const engine = new AgencyCalculationEngine();
  const agency = { slug: 'jmu', name: 'JMU', type: 'judiciary' };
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
  assert.equal(latest.effectiveState.birthAllowanceMemory?.status, 'pending');
  assert.equal(latest.resultRows.length, 0);

  state = { ...state, anoRef: 2026, mesRef: 'NOVEMBRO' };
  await act(async () => {
    tree.update(<Probe />);
  });
  assert.equal(latest.calculationStatus, 'ready', latest.calculationError ?? '');
  assert.equal(latest.resultRows.find((row) => row.label === 'AUXÍLIO-NATALIDADE')?.value, 1077.87);

  await act(async () => tree.unmount());
});
