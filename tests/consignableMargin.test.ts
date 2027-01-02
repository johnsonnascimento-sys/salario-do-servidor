import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateConsignableMargin,
  computeConsignableMarginSummary,
  splitFunprespDiscount,
} from '../src/services/agency/engine/modules/consignableMarginCalculations';
import { consignableMarginAlerts, temporaryMarginAlert } from '../src/services/agency/engine/modules/consignableMarginAlerts';
import { consignableMarginAuditRows } from '../src/utils/consignableMarginExport';
import { alimonyForConsignableMargin } from '../src/utils/alimonyParts';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';
import { consignableLoanRowLabel, hydrateConsignableMarginComposition, normalizeConsignableLoans } from '../src/utils/consignableMarginState';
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
  pensaoVoluntaria: 0,
  abateTeto: 0,
  planoSaude: 800,
  funpresp: 400,
  funprespVoluntaria: 0,
  cotaTransporte: 0,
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
  assert.equal(summary.otherFacultativeGlobalOnly, 800); // planoSaude
  assert.equal(summary.mandatoryTotal, 5400); // irrf (2000) + previdencia (1200) + pensao (1800) + funpresp normal (400)
  assert.equal(summary.facultativeUsed, 1500);
  assert.equal(summary.globalUsed, 7700); // 5400 + 1500 + 800
  assert.equal(summary.facultativeAvailable, 3900);
  assert.equal(summary.globalAvailable, 700);
  assert.equal(summary.effectiveAvailable, 699.99);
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
        loansSlice: { rate: 0.35, limit: 3500, used: 700, available: 2800 },
        creditCardSlice: { rate: 0.05, limit: 500, used: 0, available: 500 },
        benefitCardSlice: { rate: 0.05, limit: 500, used: 0, available: 500 },
        reachesGlobal: false,
        unclassifiedDebits: { count: 0, total: 0 },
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

const noDeductions = { ...baseComponents, irrf: 0, previdencia: 0, pensao: 0, planoSaude: 0, funpresp: 0 };
const alertKeys = (summary: ReturnType<typeof computeConsignableMarginSummary>) =>
  consignableMarginAlerts(summary).map(alert => alert.key);

test('empréstimo usa 35%, e não os 45% que incluem a reserva dos cartões', () => {
  const summary = computeConsignableMarginSummary(noDeductions, undefined, [],
    [{ id: 'l1', descricao: 'Banco', valor: 5000 }], marginConfig);
  assert.deepEqual(summary.loansSlice, { rate: 0.35, limit: 4200, used: 5000, available: -800 });
  assert.equal(summary.effectiveAvailable, -800);
  assert.equal(summary.exceedsFacultative, false);
  assert.deepEqual(alertKeys(summary), ['loans']);
});

test('cada cartão usa a própria reserva de 5% e não consome a margem de empréstimo', () => {
  const summary = computeConsignableMarginSummary(noDeductions, undefined, [], [
    { id: 'l1', descricao: 'Banco', valor: 1000 },
    { id: 'c1', descricao: 'Cartão', valor: 700, tipo: 'credit_card' },
    { id: 'b1', descricao: 'Benefício', valor: 600, tipo: 'benefit_card' },
  ], marginConfig);
  assert.equal(summary.loansTotal, 2300);
  assert.equal(summary.loansSlice.used, 1000);
  assert.equal(summary.loansSlice.available, 3200);
  // O excesso de 100 do cartão ainda conta no teto total de 45%: 5400 - 2300.
  assert.equal(summary.effectiveAvailable, 3100);
  assert.equal(summary.creditCardSlice.available, -100);
  assert.equal(summary.benefitCardSlice.available, 0);
  assert.deepEqual(alertKeys(summary), ['credit_card']);
});

test('sem fatias cadastradas, cartões e empréstimos disputam o teto facultativo', () => {
  const summary = computeConsignableMarginSummary(noDeductions, undefined, [],
    [{ id: 'c1', descricao: '', valor: 1000, tipo: 'credit_card' }], { ...marginConfig, slices: undefined });
  assert.equal(summary.loansSlice.limit, 5400);
  assert.equal(summary.loansSlice.used, 1000);
  assert.deepEqual(alertKeys(summary), []);
});

test('Funpresp normal é obrigatória, a parcela voluntária consome a margem e a cota do transporte entra na trava', () => {
  assert.deepEqual(splitFunprespDiscount(500, 400), { funpresp: 400, funprespVoluntaria: 100 });
  assert.deepEqual(splitFunprespDiscount(500, undefined), { funpresp: 500, funprespVoluntaria: 0 });
  const summary = computeConsignableMarginSummary(
    { ...noDeductions, funpresp: 400, funprespVoluntaria: 100, cotaTransporte: 300 }, undefined, [], [], marginConfig);
  assert.equal(summary.mandatoryTotal, 700);
  assert.equal(summary.loansSlice.used, 100);
  assert.equal(summary.globalUsed, 800);
});

test('avisa ao alcançar exatamente a trava global', () => {
  const at = (irrf: number) => computeConsignableMarginSummary({ ...noDeductions, irrf }, undefined, [], [], marginConfig);
  assert.deepEqual(alertKeys(at(8399.99)), []);
  assert.deepEqual(alertKeys(at(8400)), ['global']);
  assert.equal(at(8400).exceedsGlobal, false);
  assert.equal(at(8400.01).exceedsGlobal, true);
});

test('avisa sobre desconto avulso sem classificação até a pessoa escolher', () => {
  const rows = [{ id: 'd1', descricao: 'Sindicato', valor: 120, tipo: 'D' as const, incideIR: false, incidePSS: false, isEA: false }];
  const run = (composition?: Parameters<typeof computeConsignableMarginSummary>[1]) =>
    computeConsignableMarginSummary(noDeductions, composition, rows, [], marginConfig);
  assert.deepEqual(run().unclassifiedDebits, { count: 1, total: 120 });
  assert.deepEqual(alertKeys(run()), ['unclassified']);
  assert.deepEqual(alertKeys(run({ rubricasDebitoFacultativas: { d1: 'none' } })), []);
  const mandatory = run({ rubricasDebitoObrigatorias: { d1: true } });
  assert.deepEqual(alertKeys(mandatory), []);
  assert.equal(mandatory.mandatoryTotal, 120);
});

test('restaura o tipo do consignado e converte a escolha antiga da Funpresp', () => {
  assert.deepEqual(normalizeConsignableLoans([
    { id: 'a', descricao: 'X', valor: 10, tipo: 'credit_card' }, { id: 'b', descricao: '', valor: 20, tipo: 'outro' },
  ]), [{ id: 'a', descricao: 'X', valor: 10, tipo: 'credit_card' }, { id: 'b', descricao: '', valor: 20 }]);
  assert.deepEqual(hydrateConsignableMarginComposition({ facultativoFunpresp: 'none', incide13: true }),
    { facultativoFunprespVoluntaria: 'none', obrigatorioFunpresp: false, incide13: true });
  assert.equal(consignableLoanRowLabel({ id: 'a', descricao: 'X', valor: 1, tipo: 'credit_card' }, 0), 'CARTÃO DE CRÉDITO CONSIGNADO — X');
});

test('usar exatamente a parcela que ainda cabe não alcança a trava', () => {
  const first = computeConsignableMarginSummary(baseComponents, undefined, [], [], marginConfig, 90);
  assert.equal(first.limitingFactor, 'global');
  const loan = { id: 'x', descricao: '', valor: first.effectiveAvailable };
  const second = computeConsignableMarginSummary(baseComponents, undefined, [], [loan], marginConfig, 90);
  assert.equal(second.reachesGlobal, false);
  assert.deepEqual(consignableMarginAlerts(second), []);
});

test('pensão: judicial é obrigatória, voluntária consome a margem e 13º/férias ficam fora', () => {
  const state = { ...INITIAL_STATE, pensaoAlimenticiaAtiva: true, pensaoTipo: 'percentual' as const, pensao: 9000, pensaoParcela13: 4000, pensaoParcelaFerias: 1000 };
  assert.deepEqual(alimonyForConsignableMargin({ ...state, pensaoTituloJudicial: true }), { pensao: 4000, pensaoVoluntaria: 0 });
  assert.deepEqual(alimonyForConsignableMargin(state), { pensao: 4000, pensaoVoluntaria: 0 });
  assert.deepEqual(alimonyForConsignableMargin({ ...state, pensaoTituloJudicial: false }), { pensao: 0, pensaoVoluntaria: 4000 });
  assert.deepEqual(mapStateToAgencyParams({ ...state, pensaoTituloJudicial: false }, 'tst').pensaoMargemConsignavel, { pensao: 0, pensaoVoluntaria: 4000 });
  const summary = computeConsignableMarginSummary({ ...noDeductions, pensaoVoluntaria: 1000 }, undefined, [], [], marginConfig);
  assert.equal(summary.loansSlice.used, 1000);
  assert.equal(summary.mandatoryTotal, 0);
});

test('excesso de cartão é aviso e não esconde excesso maior do teto total', () => {
  const { base } = computeConsignableMarginSummary(noDeductions, undefined, [], [], marginConfig);
  const cards = (['credit_card', 'benefit_card'] as const).map(tipo => ({ id: tipo, descricao: '', valor: base * 0.06, tipo }));
  const keys = (percent?: number) => consignableMarginAlerts(computeConsignableMarginSummary(noDeductions, undefined, [], cards, marginConfig, percent)).map(a => `${a.key}:${a.severity}`);
  assert.deepEqual(keys(), ['credit_card:warning', 'benefit_card:warning']);
  assert.deepEqual(keys(5), ['credit_card:warning', 'benefit_card:warning', 'facultative:error']);
});

test('avisa sobre a MP nº 1.355/2026 só de maio a agosto de 2026', () => {
  const notice = (mesRef: string, anoRef: number, facultativeRate = 0.45) => temporaryMarginAlert({ mesRef, anoRef }, { facultativeRate });
  assert.match(notice('MAIO', 2026)!.title, /40%/);
  assert.ok(notice('AGOSTO', 2026));
  assert.equal(notice('SETEMBRO', 2026), undefined);
  assert.equal(notice('JUNHO', 2027), undefined);
  assert.equal(notice('JUNHO', 2026, 0.4), undefined);
});

test('memória exportada mantém o rótulo antigo sem fatias e nomeia o cartão', () => {
  const loans = [{ id: 'c', descricao: '', valor: 100, tipo: 'credit_card' as const }];
  const memory = { status: 'ready' as const, loans, ruleSource: 'x', warnings: [], ...computeConsignableMarginSummary(noDeductions, undefined, [], loans, marginConfig) };
  const labels = (item: unknown) => consignableMarginAuditRows({ ...INITIAL_STATE, consignableMarginMemory: item as typeof memory }).map(row => row[0]);
  assert.ok(labels(memory).includes('Parcela — Cartão de crédito consignado #1'));
  assert.ok(labels(memory).includes('Ainda cabe de parcela de empréstimo'));
  assert.ok(labels({ ...memory, loansSlice: undefined }).includes('Margem disponível efetiva'));
});

test('imposto de crédito fora da base conta na trava e gera aviso', () => {
  const components = { ...noDeductions, irrf: 900, irrfPorCredito: { horaExtra: 300, abono: 100, gecc: 0 } };
  const run = (composition = {}, rows: Parameters<typeof computeConsignableMarginSummary>[2] = []) =>
    computeConsignableMarginSummary(components, composition, rows, [], marginConfig);
  const summary = run();
  assert.equal(summary.mandatoryTotal, 900);
  const alert = consignableMarginAlerts(summary).find(item => item.key === 'off_base_tax');
  assert.equal(alert?.severity, 'warning');
  assert.match(alert!.title, /hora extra e abono de permanência conta na trava de 70%/);
  assert.deepEqual(run({ incideHoraExtra: true }).offBaseTaxedCredits, ['abono de permanência']);
  assert.deepEqual(run({ obrigatorioIRRF: false }).offBaseTaxedCredits, []);
  const row = { id: 'c', descricao: '', valor: 500, tipo: 'C' as const, incideIR: true, incidePSS: false, isEA: false };
  const taxedRows = (patch: Partial<typeof row>) => run({ incideHoraExtra: true, incideAbono: true }, [{ ...row, ...patch }]).offBaseTaxedCredits;
  assert.deepEqual(taxedRows({}), ['crédito avulso']);
  assert.deepEqual(taxedRows({ incideIR: false }), []);
  assert.deepEqual(taxedRows({ isEA: true }), []);
});

test('compara a trava global antes de descartar a fração de centavo', () => {
  const at = (irrf: number) => computeConsignableMarginSummary(
    { ...noDeductions, vencimento: 1000.02, gaj: 0, irrf }, undefined, [], [], marginConfig,
  );

  assert.equal(at(700).effectiveAvailable, 0.01);
  assert.equal(at(700.01).reachesGlobal, false);
  assert.equal(at(700.02).exceedsGlobal, true);
});

test('percentual menor que as reservas deixa a margem pendente e mantém o desconto', () => {
  const params = {
    agencyConfig: { consignableMargin: marginConfig },
    emprestimosConsignadosAtivo: true,
    emprestimosConsignadosLista: [{ id: 'loan', descricao: '', valor: 100 }],
  } as Parameters<typeof calculateConsignableMargin>[0];

  const under = calculateConsignableMargin({ ...params, margemConsignavelPercentual: 8 }, noDeductions);
  assert.equal(under.status, 'pending');
  assert.equal(under.loansTotal, 100);
  assert.equal(calculateConsignableMargin({ ...params, margemConsignavelPercentual: 10 }, noDeductions).status, 'ready');
});

test('as reservas arredondadas cabem no teto mesmo em uma base de dez centavos', () => {
  const result = computeConsignableMarginSummary(
    { ...noDeductions, vencimento: 0.10, gaj: 0 }, undefined, [], [], marginConfig, 10,
  );
  assert.equal(result.facultativeLimit, 0.01);
  assert.equal(result.creditCardSlice.limit + result.benefitCardSlice.limit, result.facultativeLimit);
});
