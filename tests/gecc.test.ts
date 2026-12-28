import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import type { GeccEntry, GeccRuleVersion } from '../src/types/gecc';
import { calculateGecc, resolveFederalMaxBasicSalary, resolveGeccRule } from '../src/services/agency/engine/modules/geccCalculations';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';

const rule: GeccRuleVersion = {
  valid_from: '2026-01-01', valid_to: null, source: 'Norma sintética de GECC', minutesPerHour: 60,
  planningMaxPercent: 30, annualHoursLimit: 120, exceptionalHoursLimit: 120,
  educationLevels: [{ id: 'medio', label: 'Nível médio' }, { id: 'superior', label: 'Nível superior' }],
  activities: [
    { id: 'instrutoria', label: 'Instrutoria', kind: 'course', allowPlanning: true, rates: { medio: 1.6, superior: 1.9 } },
    { id: 'aplicacao', label: 'Aplicação', kind: 'exam', allowPlanning: false, rates: { medio: .45, superior: .45 } },
  ], incidences: { ir: true, pss: false, funpresp: false, ceiling: false },
};
const config: CourtConfig = {
  orgSlug: 'jmu', gecc: { enabled: true, versions: [rule] },
  federalMaxBasicSalaryReference: { versions: [{ valid_from: '2026-04-01', valid_to: null, amount: 32504.91, source: 'Referência sintética' }] },
  bases: { salario: { tecnico: { A1: 6000 } }, funcoes: {} }, values: { food_allowance: 1000 },
  historico_pss: { teste: { teto_rgps: 5000, faixas: [{ min: 0, max: 100000, rate: .1 }] } },
  historico_ir: { teste: 100 }, historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: .2, deduction: 100 }] },
  payrollRules: { gajRate: .5, specificGratificationRate: .1, vrRateOnCj1: .1, monthDayDivisor: 30,
    overtimeMonthHours: 200, overtimeMultipliers: { he50: 1.5, he100: 2 }, transportWorkdays: 22, transportDiscountRate: .06, irrfTopRate: .2 },
  careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
};
const entry = (changes: Partial<GeccEntry> = {}): GeccEntry => ({ id: 'gecc-1', activityId: 'instrutoria', educationLevelId: 'medio',
  competence: '2026-11', hours: 10, planningPercent: 0, ...changes });
const state = (entries: GeccEntry[] = []): CalculatorState => ({ ...INITIAL_STATE, anoRef: 2026, mesRef: 'NOVEMBRO', cargo: 'tecnico',
  padrao: 'A1', funcao: '0', tabelaPSS: 'teste', tabelaIR: 'teste', regimePrev: 'antigo', geccEntries: entries });
const params = (entries = [entry()], court = config) => mapStateToAgencyParams(state(entries), 'jmu', court);
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

test('GECC: percentual, horas fracionadas e planejamento sem arredondamento prévio da hora', () => {
  const result = calculateGecc(params([entry({ hours: 1.5, planningPercent: 30 })]));
  assert.equal(result.status, 'ready');
  assert.equal(result.entries[0].planningHours, .45);
  assert.equal(result.entries[0].payableHours, 1.95);
  assert.equal(result.entries[0].hourValue, 32504.91 * .016);
  assert.equal(result.amount, 1014.15);
  assert.equal(calculateGecc(params([entry({ hours: 0 })])).status, 'pending');
  assert.equal(calculateGecc(params([])).status, 'inactive');
});

test('GECC: múltiplos lançamentos preservam atividade, formação e valor individual', () => {
  const result = calculateGecc(params([entry({ hours: 1 }), entry({ id: 'gecc-2', activityId: 'aplicacao', educationLevelId: 'superior', hours: 2 })]));
  assert.equal(result.status, 'ready');
  assert.deepEqual(result.entries.map(item => item.amount), [520.08, 292.54]);
  assert.equal(result.amount, 812.62);
  assert.equal(result.entries[1].activityLabel, 'Aplicação');
  assert.equal(result.entries[1].educationLevelLabel, 'Nível superior');
});

test('GECC: entradas inválidas impedem resultado definitivo sem perder outros lançamentos', () => {
  for (const change of [{ hours: -1 }, { hours: NaN }, { hours: Infinity }, { planningPercent: -1 }, { planningPercent: 30.1 },
    { activityId: 'ausente' }, { educationLevelId: 'ausente' }, { activityId: 'aplicacao', planningPercent: 1 },
    { simultaneousInstruction: true }]) {
    const result = calculateGecc(params([entry(), entry({ id: 'gecc-2', ...change })]));
    assert.equal(result.status, 'pending', JSON.stringify(change));
    assert.equal(result.amount, 0);
    assert.equal(result.entries.length, 2);
    assert(result.reason);
  }
  assert.equal(calculateGecc(params([entry(), entry()])).status, 'pending');
});

test('GECC: referência e percentuais são históricos, sem presumir cobertura ou resolver sobreposição', () => {
  assert.equal(calculateGecc({ ...params(), competencia: '2026-03' }).status, 'pending');
  const restored = calculateGecc(params([entry({ competence: '2025-11' })]));
  assert.equal(restored.status, 'ready');
  assert.equal(restored.entries[0].competence, '2026-11');
  assert.equal(resolveGeccRule({ enabled: false, versions: [rule] }, '2026-11'), undefined);
  const reference = { versions: [
    { valid_from: '2026-01-01', valid_to: '2026-10-31', amount: 10000, source: 'Antes' },
    { valid_from: '2026-11-01', valid_to: null, amount: 20000, source: 'Depois' },
  ] };
  assert.equal(resolveFederalMaxBasicSalary(reference, '2026-10')?.amount, 10000);
  assert.equal(resolveFederalMaxBasicSalary(reference, '2026-11')?.amount, 20000);
  const transition = structuredClone(reference);
  transition.versions[0].valid_to = '2026-11-14';
  transition.versions[1].valid_from = '2026-11-15';
  assert.equal(resolveFederalMaxBasicSalary(transition, '2026-11'), undefined);
  const overlapping = { versions: [...reference.versions, reference.versions[1]] };
  assert.equal(resolveFederalMaxBasicSalary(overlapping, '2026-11'), undefined);
  assert.equal(calculateGecc(params([entry()], { ...config, gecc: undefined })).status, 'pending');
  assert.equal(calculateGecc(params([entry()], { ...config, gecc: { enabled: true, versions: [{ ...rule, incidences: { ...rule.incidences, pss: true } }] } })).status, 'pending');
});

test('GECC: aviso anual inclui outros órgãos e não presume autorização excepcional', () => {
  const ordinary = calculateGecc(params([entry({ hours: 120 })]));
  assert.equal(ordinary.status, 'ready');
  assert(ordinary.warnings.some(warning => warning.includes('outros órgãos')));
  const exceptional = calculateGecc(params([entry({ hours: 121 })]));
  assert.equal(exceptional.status, 'ready');
  assert(exceptional.warnings.some(warning => warning.includes('autorização excepcional')));
  assert.equal(calculateGecc(params([entry({ hours: 241 })])).status, 'pending');
});

test('GECC: motor inclui IR mensal e crédito, preservando RPPS, férias, 13º e HE', async () => {
  const engine = new AgencyCalculationEngine();
  const before = await engine.calculateTotal(params([]));
  const after = await engine.calculateTotal(params([entry({ hours: 1 })]));
  assert.equal(after.breakdown.geccValor, 520.08);
  assert.equal(after.breakdown.geccMemory.entries[0].referenceSource, 'Referência sintética');
  assert.equal(after.breakdown.pss, before.breakdown.pss);
  assert.equal(after.breakdown.baseRpps, before.breakdown.baseRpps);
  assert.equal(after.breakdown.funpresp, before.breakdown.funpresp);
  assert.equal(round(after.breakdown.irrf - before.breakdown.irrf), 104.02);
  assert.equal(round(after.netSalary - before.netSalary), 416.06);
  for (const key of ['base', 'feriasConstitucional', 'gratificacaoNatalina', 'heTotal']) assert.equal(after.breakdown[key], before.breakdown[key]);
  const pending = await engine.calculateTotal(params([entry({ hours: 0 })]));
  assert.equal(pending.breakdown.geccMemory.status, 'pending');
  assert.equal(pending.netSalary, 0);
});

test('GECC CJF: instrutoria simultânea reduz o valor da hora e conserva as horas remuneráveis', () => {
  const cjfRule: GeccRuleVersion = { ...rule, hoursMode: 'certified', planningMaxPercent: 0,
    activities: [
      { id: 'instrutoria', label: 'Instrutoria', kind: 'course', allowPlanning: false, simultaneousHourPercent: 75, rates: { superior: 1.10 } },
      { id: 'tutoria', label: 'Tutoria', kind: 'course', allowPlanning: false, rates: { superior: 0.64 } },
    ] };
  const court = { ...config, orgSlug: 'cjf', gecc: { enabled: true, versions: [cjfRule] } };
  const calculate = (entries: GeccEntry[]) => calculateGecc(mapStateToAgencyParams(state(entries), 'cjf', court));
  const instructor = entry({ educationLevelId: 'superior', competence: undefined, hours: 2, simultaneousInstruction: true });
  const tutor = entry({ id: 'tutor', activityId: 'tutoria', educationLevelId: 'superior', competence: undefined, hours: 3 });
  const result = calculate([instructor, tutor]);
  assert.equal(result.status, 'ready');
  assert.deepEqual(result.entries.map(item => item.amount), [536.33, 624.09]);
  assert.equal(result.amount, 1160.42);
  assert.equal(result.entries[0].hourValuePercent, 75);
  assert.equal(result.entries[0].payableHours, 2);
  assert.equal(calculate([{ ...tutor, simultaneousInstruction: true }]).status, 'pending');
  assert.equal(calculate([{ ...instructor, planningPercent: 1 }]).status, 'pending');
});

test('GECC: IR mensal e RRA pertencem a bases distintas e meses repetidos com HE contam uma vez', async () => {
  const court: CourtConfig = { ...config, historico_ir_brackets: { teste: [{ min: 0, max: Infinity, rate: .2, deduction: 0 }] },
    historico_ir_metadata: { teste: { validFrom: '2026-01-01', reference: 'Tabela sintética',
      rra: { reductionApplicable: false, deductDependents: false, deductComplementaryPension: false } } } };
  const monthly = entry({ hours: 1 });
  const retro = entry({ id: 'retro', hours: 2, isEA: true, competenciasEA: ['2025-09'] });
  const overtime = [{ id: 'he', qtd50: 0, qtd100: 0, valorBrutoManual: 1000, isEA: true, competenciasEA: ['2025-09'] }];
  const engine = new AgencyCalculationEngine();
  const calculate = (geccEntries: GeccEntry[], overtimeEntries = overtime) =>
    engine.calculateTotal(mapStateToAgencyParams({ ...state(geccEntries), overtimeEntries }, 'jmu', court));
  const baseline = await calculate([monthly], []);
  const result = await calculate([monthly, retro]);
  assert.equal(result.breakdown.irrf, baseline.breakdown.irrf);
  assert.equal(result.breakdown.irEaMemory.baseBruta, 2040.16);
  assert.equal(result.breakdown.irEaMemory.meses, 1);
  assert.deepEqual(result.breakdown.irEaMemory.competencias, ['2025-09']);
  assert.equal(result.breakdown.irEaMemory.imposto, 408.03);
  assert.equal(result.breakdown.irEaEntryTax['gecc:retro'], 208.03);
  assert.equal(result.breakdown.irEaEntryTax['he:he'], 200);
  assert.equal(result.breakdown.geccMemory.mensalAmount, 520.08);
  assert.equal(result.breakdown.geccMemory.eaAmount, 1040.16);
  assert.equal(result.breakdown.geccMemory.entries[1].netAmount, 832.13);
  assert.equal((await calculate([{ ...retro, competenciasEA: ['2025-09', ''] }], [])).breakdown.geccMemory.status, 'pending');
  const currentYear = await calculate([{ ...retro, competenciasEA: ['2026-09'] }], []);
  assert.equal(currentYear.breakdown.geccMemory.mensalAmount, 1040.16);
  assert.equal(currentYear.breakdown.geccMemory.eaAmount, 0);
  assert(currentYear.breakdown.irEaCurrentYearKeys.includes('gecc:retro'));
});

test('GECC: exclusão do teto preserva o abate e as bases antes e depois da redução', async () => {
  const ceilingConfig: CourtConfig = { ...config,
    constitutionalCeilingReference: { versions: [{ valid_from: '2026-01-01', valid_to: null, amount: 8500, source: 'https://example.org/teto-sintetico' }] },
    abateTetoActivation: { versions: [{ valid_from: '2026-01-01', valid_to: null, enabled: true }] },
    abateTetoRules: { versions: [{ valid_from: '2026-01-01', valid_to: null, source: 'Matriz sintética', rubrics: {
      vencimento: { kind: 'monthly', provision: 'Teste vencimento' }, gaj: { kind: 'monthly', provision: 'Teste GAJ' },
      auxAlimentacao: { kind: 'excluded', provision: 'Teste alimentação' }, auxTransporte: { kind: 'excluded', provision: 'Teste transporte' },
      auxPreEscolar: { kind: 'excluded', provision: 'Teste pré-escolar' },
    } }] },
  };
  const engine = new AgencyCalculationEngine();
  const before = await engine.calculateTotal(params([], ceilingConfig));
  const after = await engine.calculateTotal(params([entry({ hours: 1 })], ceilingConfig));
  assert.equal(after.breakdown.abateTeto.status, 'ready', after.breakdown.abateTeto.reason);
  assert.equal(after.breakdown.abateTeto.amount, 500);
  assert.equal(after.breakdown.abateTeto.monthlyGross, before.breakdown.abateTeto.monthlyGross);
  assert.equal(after.breakdown.abateTeto.rppsAfter, before.breakdown.abateTeto.rppsAfter);
  assert.equal(round(after.breakdown.abateTeto.irAfter - before.breakdown.abateTeto.irAfter), 520.08);
  assert.deepEqual(after.breakdown.abateTeto.components.find((item: any) => item.code === 'gecc'), {
    code: 'gecc', label: 'Gratificação por Encargo de Curso ou Concurso', amount: 520.08, kind: 'excluded', provision: rule.source,
  });
});

test('GECC: não aumenta HE, férias, 13º nem contribuição complementar em uso', async () => {
  const pensionConfig: CourtConfig = { ...config, previdenciaComplementar: { enabled: true, scope: 'patrocinado_vinculado',
    baseRule: 'excedente_teto_rgps', includeThirteenth: true,
    sponsoredRate: { min: .065, max: .085, step: .005, defaultRpc: .085 }, facultativeRate: { minIfPositive: .025, default: 0 } } };
  const engine = new AgencyCalculationEngine();
  const calculate = (entries: GeccEntry[]) => engine.calculateTotal(mapStateToAgencyParams({ ...state(entries),
    regimePrev: 'rpc', funprespParticipacao: 'patrocinado', funprespAliq: .085,
    manualFerias: true, ferias1_3: 500, heQtd50: 3, tipoCalculo: 'nov',
  }, 'jmu', pensionConfig));
  const before = await calculate([]);
  const after = await calculate([entry()]);
  assert(before.breakdown.heTotal > 0);
  assert(before.breakdown.feriasConstitucional > 0);
  assert(before.breakdown.gratificacaoNatalina > 0);
  assert(before.breakdown.funpresp > 0);
  for (const key of ['heTotal', 'feriasConstitucional', 'gratificacaoNatalina', 'pss', 'pss13', 'baseRpps', 'baseFunpresp', 'funpresp', 'funpresp13']) {
    assert.equal(after.breakdown[key], before.breakdown[key], key);
  }
});
