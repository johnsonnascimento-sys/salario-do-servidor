import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateConsignableMargin,
  computeConsignableMarginSummary,
} from '../src/services/agency/engine/modules/consignableMarginCalculations';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import type { ConsignableMarginComponents, ConsignableMarginConfig } from '../src/types/consignableMargin';

const marginConfig: ConsignableMarginConfig = {
  facultative_rate: 0.45,
  global_cap_rate: 0.70,
  slices: { loans: 0.35, credit_card: 0.05, benefit_card: 0.05 },
  default_health_plan_mode: 'global_only',
  source: 'Lei nº 14.509/2022, arts. 2º e 5º.',
};

const baseComponents: ConsignableMarginComponents = {
  vencimento: 5000,
  gaj: 7000,
  funcao: 0,
  origem: 0,
  aqTitulo: 0,
  aqTreino: 0,
  gratEspecifica: 0,
  vpni: 0,
  ats: 0,
  abono: 0,
  horaExtra: 2000,
  substituicao: 0,
  adicionalNoturno: 0,
  adicionalOcupacional: 0,
  gecc: 0,
  gaacta: 0,
  licenca: 0,
  decimoTerceiro: 0,
  ferias: 0,
  auxAlimentacao: 1500,
  auxPreEscolar: 0,
  auxTransporte: 0,
  auxNatalidade: 0,
  auxMoradia: 0,
  indenizacaoTransporte: 0,
  diarias: 0,
  irrf: 2000,
  previdencia: 1200,
  pensao: 1800,
  abateTeto: 0,
  planoSaude: 800,
  funpresp: 400,
};

test('calcula margem padrão 45% facultativo e 70% global com plano de saúde apenas nos 70%', () => {
  const summary = computeConsignableMarginSummary(
    baseComponents,
    undefined,
    [],
    [
      { id: 'l1', descricao: 'Banco A', valor: 1000 },
      { id: 'l2', descricao: 'Banco B', valor: 500 },
    ],
    marginConfig,
  );

  // Base padrão: vencimento (5000) + gaj (7000) = 12000
  assert.equal(summary.base, 12000);
  assert.equal(summary.facultativeRate, 0.45);
  assert.equal(summary.globalCapRate, 0.70);
  assert.equal(summary.facultativeLimit, 5400);
  assert.equal(summary.globalLimit, 8400);
  assert.equal(summary.loansTotal, 1500);
  assert.equal(summary.otherFacultative45, 0);
  assert.equal(summary.otherFacultativeGlobalOnly, 1200); // planoSaude (800) + funpresp (400)
  assert.equal(summary.mandatoryTotal, 5000); // irrf (2000) + previdencia (1200) + pensao (1800)
  assert.equal(summary.facultativeUsed, 1500);
  assert.equal(summary.globalUsed, 7700); // 5000 + 1500 + 1200
  assert.equal(summary.facultativeAvailable, 3900);
  assert.equal(summary.globalAvailable, 700);
  assert.equal(summary.effectiveAvailable, 700);
  assert.equal(summary.limitingFactor, 'global');
  assert.equal(summary.exceedsFacultative, false);
  assert.equal(summary.exceedsGlobal, false);
});

test('permite editar percentual facultativo para menos (30%) e para mais (50%)', () => {
  const low = computeConsignableMarginSummary(
    { ...baseComponents, pensao: 0, irrf: 0, previdencia: 0, planoSaude: 0, funpresp: 0 },
    undefined,
    [],
    [{ id: 'l1', descricao: 'Banco', valor: 2000 }],
    marginConfig,
    30,
  );
  assert.equal(low.facultativeLimit, 3600);
  assert.equal(low.facultativeAvailable, 1600);
  assert.equal(low.isCustomRate, true);

  const high = computeConsignableMarginSummary(
    { ...baseComponents, pensao: 0, irrf: 0, previdencia: 0, planoSaude: 0, funpresp: 0 },
    undefined,
    [],
    [{ id: 'l1', descricao: 'Banco', valor: 2000 }],
    marginConfig,
    50,
  );
  assert.equal(high.facultativeLimit, 6000);
  assert.equal(high.facultativeAvailable, 4000);
  assert.equal(high.isCustomRate, true);
});

test('evita dupla contagem de card manual de débito marcado como obrigatório', () => {
  const rubricas = [
    { id: 'c1', descricao: 'Adicional manual', valor: 1000, tipo: 'C' as const, incideIR: false, incidePSS: false, isEA: false },
    { id: 'd1', descricao: 'Desconto manual', valor: 500, tipo: 'D' as const, incideIR: false, incidePSS: false, isEA: false },
  ];

  const summary = computeConsignableMarginSummary(
    { ...baseComponents, irrf: 0, previdencia: 0, pensao: 0, planoSaude: 0, funpresp: 0 },
    {
      rubricasCreditoInclusas: { c1: true },
      rubricasDebitoObrigatorias: { d1: true },
      rubricasDebitoFacultativas: { d1: 'both' }, // deve ser ignorado porque d1 já é obrigatório
    },
    rubricas,
    [],
    marginConfig,
  );

  assert.equal(summary.base, 13000);
  assert.equal(summary.mandatoryTotal, 500);
  assert.equal(summary.otherFacultative45, 0);
  assert.equal(summary.globalUsed, 500);
});

test('sinaliza margem excedida sem bloquear quando empréstimos ultrapassam o limite', () => {
  const memory = calculateConsignableMargin(
    {
      grossSalary: 0,
      dependents: 0,
      discounts: 0,
      otherDeductions: 0,
      emprestimosConsignadosAtivo: true,
      emprestimosConsignadosLista: [{ id: 'l1', descricao: 'Contrato Alto', valor: 6000 }],
      agencyConfig: {
        consignableMargin: marginConfig,
      } as any,
    } as any,
    { ...baseComponents, irrf: 0, previdencia: 0, pensao: 0, planoSaude: 0, funpresp: 0 },
  );

  assert.equal(memory.status, 'ready');
  if (memory.status === 'ready') {
    assert.equal(memory.exceedsFacultative, true);
    assert.equal(memory.facultativeAvailable, -600);
    assert.equal(memory.warnings.length > 0, true);
  }
});

test('retorna pending quando configuração global consignable_margin está ausente', () => {
  const memory = calculateConsignableMargin(
    {
      grossSalary: 0,
      dependents: 0,
      discounts: 0,
      otherDeductions: 0,
      emprestimosConsignadosAtivo: true,
      emprestimosConsignadosLista: [{ id: 'l1', descricao: 'Banco', valor: 500 }],
      agencyConfig: {} as any,
    } as any,
    baseComponents,
  );

  assert.equal(memory.status, 'pending');
  assert.equal(memory.loansTotal, 500);
});

test('stateToParams evita dupla contagem com state.emprestimos legado e buildCalculatorResultRows gera linhas individuais', () => {
  const courtConfig: CourtConfig = {
    orgSlug: 'jmu',
    powerName: 'PJU',
    bases: { salario: {}, funcoes: {} },
    historico_pss: {},
    historico_ir: {},
    values: { deducao_dep: 189.59 },
    consignableMargin: marginConfig,
  } as CourtConfig;

  const state: CalculatorState = {
    ...INITIAL_STATE,
    emprestimos: 999,
    emprestimosConsignadosAtivo: true,
    emprestimosConsignadosLista: [
      { id: '1', descricao: 'Banco do Brasil', valor: 450 },
      { id: '2', descricao: '', valor: 250 },
    ],
  };

  const params = mapStateToAgencyParams(state, 'jmu', courtConfig);
  assert.equal(params.discounts, 0);

  const { resultRows } = buildCalculatorResultRows(
    {
      ...state,
      consignableMarginMemory: {
        status: 'ready',
        loans: [
          { id: '1', descricao: 'Banco do Brasil', valor: 450 },
          { id: '2', descricao: '', valor: 250 },
        ],
        ruleSource: marginConfig.source,
        warnings: [],
        base: 10000,
        facultativeRate: 0.45,
        defaultFacultativeRate: 0.45,
        globalCapRate: 0.70,
        facultativeLimit: 4500,
        globalLimit: 7000,
        loansTotal: 700,
        otherFacultative45: 0,
        otherFacultativeGlobalOnly: 0,
        facultativeUsed: 700,
        mandatoryTotal: 0,
        globalUsed: 700,
        facultativeAvailable: 3800,
        globalAvailable: 6300,
        effectiveAvailable: 3800,
        exceedsFacultative: false,
        exceedsGlobal: false,
        limitingFactor: 'facultative',
        isCustomRate: false,
      },
    },
    courtConfig,
    'jmu',
  );

  const loanRows = resultRows.filter(r => r.label.startsWith('EMPRÉSTIMO CONSIGNADO'));
  assert.deepEqual(loanRows, [
    { label: 'EMPRÉSTIMO CONSIGNADO — BANCO DO BRASIL', value: 450, type: 'D' },
    { label: 'EMPRÉSTIMO CONSIGNADO #2', value: 250, type: 'D' },
  ]);
  assert.equal(resultRows.some(r => r.label === 'CONSIGNAÇÕES / EMPRÉSTIMOS'), false);
});
