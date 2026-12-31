import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import type { EffectiveConfig } from '../src/services/config/types';
import {
  buildComparisonState, calculateComparison, hasPendingAdjustment, lacksFutureAdjustment, listComparisonVigencias, resolveComparisonSelection,
  type ComparisonFigures, type ComparisonSelection,
} from '../src/services/compare/careerComparison';
import { buildCompareUrlFromCalculatorState, buildComparisonUrl, parseComparisonUrl } from '../src/services/compare/comparisonUrl';
import { functionLabel, spellOut } from '../src/services/compare/comparisonLabels';
import { listComparableOrgs, resolveComparableSlug } from '../src/services/compare/comparisonOrgs';
import { calculateComparisonReference } from '../src/services/compare/comparisonReference';
import { FALLBACK_PUBLIC_ORG_CATALOG } from '../src/services/config/orgCatalogService';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';
import { stateCivilCourtConfig } from './fixtures/stateCivilConfig';
import type { PublicOrgCatalogItem } from '../src/types';

const cents = (value: number) => Math.round(value * 100);

/** As linhas da tabela precisam somar os totais, sem sobra em “outros”. */
function assertCloses(figures: ComparisonFigures | null, context: string): asserts figures is ComparisonFigures {
  assert.ok(figures, context);
  const { vencimento, gratificacao, gratificacaoAtividade, quinquenios, sextaParte, insalubridade, aqTitulo, aqTreino, funcao, alimentacao, diariaAlimentacao } = figures;
  const { previdencia, funpresp, assistenciaMedica, irrf, abateTeto } = figures;
  assert.equal(figures.outrosCreditos, 0, `${context}: crédito sem linha própria`);
  assert.equal(figures.outrosDescontos, 0, `${context}: desconto sem linha própria`);
  assert.equal(cents(vencimento + gratificacao + (gratificacaoAtividade ?? 0) + quinquenios + sextaParte + insalubridade + aqTitulo + aqTreino + funcao + (alimentacao ?? 0) + diariaAlimentacao), cents(figures.bruto), context);
  assert.equal(cents(previdencia + funpresp + assistenciaMedica + irrf + abateTeto), cents(figures.descontos), context);
  assert.equal(cents(figures.bruto - figures.descontos), cents(figures.liquido), context);
}

const table = { ceiling: 8000, rates: [{ min: 0, max: 100000, rate: 0.14 }] };
const config = mapEffectiveConfigToCourtConfig({
  org_slug: 'exemplo',
  org_name: 'Exemplo',
  power_name: 'PJU',
  dependent_deduction: 100,
  salary_bases: {
    analista: { A1: 10000, C13: 15000 },
    tecnico: { A1: 6000 },
    funcoes: { fc1: 1000 },
  },
  payroll_rules: { gaj_rate: 1, vr_rate_on_cj1: 0 },
  career_catalog: { no_function_code: '0', no_function_label: 'Sem função', cargo_labels: { analista: 'Analista' } },
  pss_tables: { '2026_jan': table },
  ir_deduction: {
    '2026_jan': { deduction: 0, brackets: [{ min: 0, max: null, rate: 0.1, deduction: 0 }] },
  },
  benefits: { auxilio_alimentacao: { '2026_jan': 1500 } },
} as unknown as EffectiveConfig);

const today = '2026-07-01';
const premises = { regimePrev: 'antigo' as const, dependentes: 0 };

// Seleção inexistente no órgão cai na primeira opção válida.
const { options, selection } = resolveComparisonSelection(config, { cargo: 'x', padrao: 'Z9', funcao: 'cj9' }, today);
assert.deepEqual(selection, { cargo: 'analista', padrao: 'A1', funcao: options.noFunctionCode, aqTitle: 0, aqTraining: 0 });
assert.deepEqual(options.padroes, [{ value: 'A1', label: 'Classe A, padrão 1', amount: 10000 }, { value: 'C13', label: 'Classe C, padrão 13', amount: 15000 }]);
assert.deepEqual(options.funcoes, [{ value: 'fc1', label: 'Função comissionada 1 (FC1)', amount: 1000 }]);
assert.equal(options.military, undefined);

const analista = await calculateComparison('exemplo', config, selection, premises, today);
assertCloses(analista, 'analista');
assert.equal(analista.vencimento, 10000);
assert.equal(analista.gratificacao, 10000);
assert.equal(analista.alimentacao, 1500);
assert.equal(analista.bruto, 21500);
assert.equal(analista.previdencia, 2800);

const tecnico = await calculateComparison('exemplo', config,
  resolveComparisonSelection(config, { cargo: 'tecnico', funcao: 'fc1' }, today).selection, premises, today);
assertCloses(tecnico, 'tecnico');
assert.equal(tecnico.funcao, 1000);
assert.ok(tecnico.liquido < analista.liquido);

// Vigência futura reajusta vencimento e função; vetadas não são oferecidas.
const future = {
  ...config,
  adjustment_schedule: [
    { period: 1, percentage: 0, date: '2026-01-01' },
    { period: 2, percentage: 0.1, date: '2027-07-01', status: 'projected' as const },
    { period: 3, percentage: 0.1, date: '2028-07-01', status: 'vetoed' as const, vetoed: true },
  ],
};
assert.deepEqual(listComparisonVigencias([future], today), ['2027-07-01']);
assert.equal(hasPendingAdjustment(future, '2027-07-01', today), true);
assert.equal(hasPendingAdjustment(future, undefined, today), false);
const fc = { cargo: 'analista', padrao: 'A1', funcao: 'fc1' };
const atual = await calculateComparison('exemplo', future, fc, premises, today);
const futuro = await calculateComparison('exemplo', future, fc, { ...premises, vigencia: '2027-07-01' }, today);
assert.equal(atual?.vencimento, 10000);
assert.equal(futuro?.vencimento, 11000);
assert.equal(futuro?.funcao, 1100);

assert.equal(lacksFutureAdjustment(future, '2027-07-01', today), false);
assert.equal(lacksFutureAdjustment(config, '2027-07-01', today), true);
assert.equal(lacksFutureAdjustment(config, undefined, today), false);

// Folha militar: postos do simulador, escolhas próprias e tabela que fecha em todos os postos.
const pm = mapEffectiveConfigToCourtConfig(militaryEffectiveConfig((path) => readFileSync(path, 'utf8')) as unknown as EffectiveConfig);
const pmToday = '2026-12-26';
const pmFigures = (selected: ComparisonSelection, extra = {}) => calculateComparison('pmesp', pm, selected, { ...premises, ...extra }, pmToday);
const pmDefault = resolveComparisonSelection(pm, {}, pmToday);
assert.deepEqual(pmDefault.selection, {
  cargo: 'praca', padrao: 'Aluno-Soldado', funcao: pmDefault.options.noFunctionCode, servicePeriods: 0, hazardDegree: 'maximo', foodDays: 0, mealShifts: {},
});
assert.deepEqual(pmDefault.options.cargos.map((item) => item.value), ['oficial', 'praca_especial', 'praca']);
assert.deepEqual(pmDefault.options.padroes.map((item) => item.value),
  ['Subtenente', '1º Sargento', '2º Sargento', '3º Sargento', 'Cabo', 'Soldado', 'Aluno-Soldado']);
assert.deepEqual(pmDefault.options.military?.hazardDegrees.map((item) => item.value), ['none', 'minimo', 'medio', 'maximo']);
assert.deepEqual(pmDefault.options.funcoes, []);
assert.ok(resolveComparisonSelection(pm, { cargo: 'praca_especial' }, pmToday).options.padroes.some((item) => item.label === 'Cadete do 1º ano do Curso de Formação de Oficiais'));

for (const { value: cargo } of pmDefault.options.cargos) {
  const { options: rankOptions } = resolveComparisonSelection(pm, { cargo }, pmToday);
  for (const { value: padrao } of rankOptions.padroes) {
    for (const funcao of [rankOptions.noFunctionCode, ...rankOptions.funcoes.map((item) => item.value)]) {
      for (const servicePeriods of [0, 4]) {
        assertCloses(await pmFigures({ cargo, padrao, funcao, servicePeriods, hazardDegree: 'maximo' }), `${cargo}/${padrao}/${funcao}/${servicePeriods}`);
      }
    }
  }
}

const cabo = { cargo: 'praca', padrao: 'Cabo', funcao: '0', servicePeriods: 0, hazardDegree: 'maximo' as const };
const caboFigures = await pmFigures(cabo);
assertCloses(caboFigures, 'cabo');
assert.equal(caboFigures.insalubridade, 785.67);
assert.equal(caboFigures.assistenciaMedica, 123.16);
assert.equal(caboFigures.alimentacao, null);
assert.equal(caboFigures.diariaAlimentacao, 0);
assert.notEqual(caboFigures.labels.previdencia, 'PSS');
assert.equal((await pmFigures({ ...cabo, hazardDegree: 'none' as never }))?.insalubridade, 0);
assert.deepEqual(await pmFigures(cabo, { regimePrev: 'rpc' }), caboFigures);

const major = resolveComparisonSelection(pm, { cargo: 'oficial', padrao: 'Major', servicePeriods: 4 }, pmToday);
const funcaoPm = major.options.funcoes[0];
const chefe = await pmFigures({ ...major.selection, funcao: funcaoPm.value });
assertCloses(chefe, 'major com pro labore');
assert.equal(chefe.funcao, funcaoPm.amount);
assert.ok(chefe.quinquenios > 0 && chefe.sextaParte > 0);
// O simulador abre com as mesmas escolhas.
const pmState = buildComparisonState(pm, { ...major.selection, funcao: funcaoPm.value }, premises, pmToday);
assert.equal(pmState.military?.functionCode, funcaoPm.value);
assert.equal(pmState.military?.servicePeriods, 4);

// Reajuste militar futuro, quando cadastrado, também segue a vigência escolhida.
const pmFuture = { ...pm, adjustment_schedule: [...(pm.adjustment_schedule ?? []), { period: 2, percentage: 0.1, date: '2027-07-01' }] };
const caboFuture = await calculateComparison('pmesp', pmFuture, cabo, { ...premises, vigencia: '2027-07-01' }, pmToday);
assertCloses(caboFuture, 'cabo em vigência futura');
assert.ok(caboFuture.vencimento > caboFigures.vencimento);

// Adicional de qualificação: valor de referência no Judiciário, percentual do vencimento no MPU.
const vrConfig = {
  ...config, adjustment_schedule: [{ period: 1, percentage: 0, date: '2026-01-01' }],
  payrollRules: { ...config.payrollRules!, vrRateOnCj1: 0.065 }, values: { ...config.values, cj1_integral_base: 10000 },
  aqRules: { vrMultiples: {
    titles: [{ value: 0, label: 'Nenhum' }, { value: 1, label: 'Especialização (1,0x VR)' }, { value: 2, label: '2 especializações (2,0x VR)' },
      { value: 3.5, label: 'Mestrado (3,5x VR)' }, { value: 5, label: 'Doutorado (5,0x VR)' }],
    training: [{ value: 0, label: 'Nenhum' }, { value: 0.2, label: '120h (0,2x VR)' }, { value: 0.4, label: '240h (0,4x VR)' }],
  } },
};
const vrOptions = resolveComparisonSelection(vrConfig, { cargo: 'analista', aqTitle: 3.5, aqTraining: 0.2 }, today);
assert.deepEqual(vrOptions.options.qualification?.titles.map((item) => [item.label, item.amount]),
  [['Não recebe', 0], ['Especialização', 650], ['2 especializações', 1300], ['Mestrado', 2275], ['Doutorado', 3250]]);
assert.equal(vrOptions.options.qualification?.training[1].label, '120 horas de cursos');
const mestre = await calculateComparison('exemplo', vrConfig, vrOptions.selection, premises, today);
assertCloses(mestre, 'mestrado em valor de referência');
assert.deepEqual([mestre.aqTitulo, mestre.aqTreino, mestre.bruto], [2275, 130, analista.bruto + 2405]);

const mpuConfig = { ...config, aqRules: { percentOptions: {
    titles: [{ value: 0, label: 'Nenhum' }, { value: 0.05, label: 'Graduação (5%)', careers: ['tecnico'] }, { value: 0.075, label: 'Especialização (7,5%)' },
      { value: 0.1, label: 'Mestrado (10%)' }, { value: 0.125, label: 'Doutorado (12,5%)' }],
    training: [{ value: 0, label: 'Nenhum' }, { value: 0.025, label: '120h (2,5%)' }, { value: 0.05, label: '240h (5%)' }],
  } }, capabilities: { aq: { mode: 'percentage' as const, normativeProfile: 'mpu' as const } } };
const mpuSelection = resolveComparisonSelection(mpuConfig, { cargo: 'analista', aqTitle: 0.1, aqTraining: 0.05 }, today);
const mpuFigures = await calculateComparison('exemplo', mpuConfig, mpuSelection.selection, premises, today);
assertCloses(mpuFigures, 'mestrado em percentual');
assert.deepEqual([mpuFigures.aqTitulo, mpuFigures.aqTreino], [1000, 500]);
// Graduação é privativa do Técnico no MPU; opção de outro órgão volta para “Não recebe”.
assert.equal(resolveComparisonSelection(mpuConfig, { cargo: 'analista', aqTitle: 0.05 }, today).selection.aqTitle, 0);
assert.equal(resolveComparisonSelection(mpuConfig, { cargo: 'tecnico', aqTitle: 0.05 }, today).selection.aqTitle, 0.05);
assert.equal(resolveComparisonSelection(mpuConfig, { cargo: 'analista', aqTitle: 3.5 }, today).selection.aqTitle, 0);

// Alimentação na PMESP: entra no bruto e no líquido, sem mudar previdência, CBPM nem imposto.
const fed = resolveComparisonSelection(pm, { ...cabo, foodDays: 15, mealShifts: { '8-12': 10, '18-24': 2 } }, pmToday);
assert.deepEqual(fed.options.military?.food.allowance, { label: 'Auxílio-alimentação', dailyValue: 12, incomeLimit: 9220.8 });
assert.equal(fed.options.military?.food.meals?.maxAmount, 1152.6);
const caboFed = await pmFigures(fed.selection);
assertCloses(caboFed, 'cabo com alimentação');
assert.deepEqual([caboFed.alimentacao, caboFed.diariaAlimentacao], [180, 614.72]);
assert.equal(cents(caboFed.liquido), cents(caboFigures.liquido + 180 + 614.72));
assert.equal(caboFed.descontos, caboFigures.descontos);
assert.equal(caboFed.alert, undefined);
// Acima do limite de renda, avisa sem bloquear.
assert.match((await pmFigures({ ...major.selection, foodDays: 15 }))?.alert ?? '', /9\.220,80/);
// O limite mensal soma as faixas; quantidade acima dele é reduzida em vez de derrubar o cálculo.
const capped = resolveComparisonSelection(pm, { ...cabo, foodDays: 99, mealShifts: { '8-12': 25, '12-18': 9, '18-24': 9 } }, pmToday).selection;
assert.deepEqual([capped.foodDays, capped.mealShifts], [31, { '8-12': 25, '12-18': 2 }]);
assertCloses(await pmFigures(capped), 'cabo no limite de alimentação');
// O simulador recebe dias e turnos, mas nunca uma renda anterior que a pessoa não informou.
const fedState = buildComparisonState(pm, fed.selection, premises, pmToday).military;
assert.equal(fedState?.foodAllowanceDays, 15);
assert.equal(fedState?.foodAllowancePriorMonthGross ?? null, null);

// O endereço guarda e devolve a comparação; valor inválido é descartado.
const urlColumns = [
  { orgSlug: 'exemplo', wanted: { cargo: 'analista', padrao: 'C13', funcao: 'fc1', aqTitle: 3.5, aqTraining: 0.025, gratEspecificaTipo: 'gae' as const, incidirPSSGrat: true } },
  { orgSlug: 'pmesp', wanted: { ...cabo, servicePeriods: 3, foodDays: 15, mealShifts: { '8-12': 10, '18-24': 2 } } },
];
const urlPremises = { regimePrev: 'rpc' as const, dependentes: 2, vigencia: '2027-07-01' };
const parsed = parseComparisonUrl(new URLSearchParams(buildComparisonUrl(urlColumns, urlPremises).toString()), (slug) => slug, 3);
assert.deepEqual(parsed.premises, urlPremises);
assert.deepEqual(JSON.parse(JSON.stringify(parsed.columns)), urlColumns);

// Gratificação de atividade (GAE/GAS) entra no Comparar cargos com linha própria e fecha os totais.
const gaeConfig = { ...config, payrollRules: { ...config.payrollRules!, specificGratificationRate: 0.35 } };
const gaeSel = resolveComparisonSelection(gaeConfig, { cargo: 'analista', padrao: 'A1', gratEspecificaTipo: 'gae', incidirPSSGrat: true }, today).selection;
const gaeFigures = await calculateComparison('exemplo', gaeConfig, gaeSel, premises, today);
assertCloses(gaeFigures, 'analista com GAE');
assert.equal(gaeFigures.gratificacaoAtividade, 3500);
assert.ok(gaeFigures.bruto > analista.bruto);
// Atalho das calculadoras rápida/avançada para /comparar.
const simState = buildComparisonState(gaeConfig, gaeSel, premises, today);
const compareLink = buildCompareUrlFromCalculatorState('exemplo', simState, gaeConfig);
assert.ok(compareLink?.startsWith('/comparar?'));
assert.match(compareLink!, /orgao1=exemplo/);
assert.match(compareLink!, /grat1=gae/);
assert.match(compareLink!, /gratPss1=1/);
const invalid = parseComparisonUrl(new URLSearchParams('orgao1=outro&orgao2=pmesp&quinquenios2=-1&insalubridade2=x&dependentes=abc&vigencia=hoje&titulo2=abc&alimentacao2=-3&turnos2=1-2'), (slug) => (slug === 'pmesp' ? slug : undefined), 3);
assert.deepEqual(JSON.parse(JSON.stringify(invalid)), { columns: [{ orgSlug: 'pmesp', wanted: {} }], premises: { regimePrev: 'antigo', dependentes: 0 } });

// Sigla só entre parênteses, depois do nome por extenso.
const assertSpelledOut = (label: string) =>
  assert.doesNotMatch(label.replace(/\([A-Z]+\d*\)$/, ''), /\b[A-Z]{2,}\d*\b/, `sigla sem explicação: ${label}`);
for (const { value: cargo, label } of pmDefault.options.cargos) {
  const { options: labels } = resolveComparisonSelection(pm, { cargo }, pmToday);
  [label, ...labels.padroes.map((item) => item.label), ...labels.funcoes.map((item) => item.label)].forEach(assertSpelledOut);
}
[...Object.values(caboFigures.labels), ...Object.values(analista.labels), spellOut('GAJ'), spellOut('GAMPU'), spellOut('Técnico do MPU'),
  ...['fc1', 'cj4', 'cc7', 'cne'].map(functionLabel)].forEach((label) => assertSpelledOut(label ?? ''));

// Todos os tribunais ativos/beta aparecem individualmente antes da regra geral; com collapseGeneralRule só ela aparece.
const comparable = listComparableOrgs(FALLBACK_PUBLIC_ORG_CATALOG);
comparable.forEach((org) => assertSpelledOut(org.name));
assert.ok(comparable.some((org) => org.slug === 'pju-geral' && org.generalRule));
assert.ok(comparable.some((org) => org.name === 'Ministério Público da União' && !org.generalRule));
assert.ok(comparable.some((org) => org.slug === 'jmu' && !org.generalRule));
assert.ok(comparable.some((org) => org.slug === 'cjf' && !org.generalRule));
const jmuIdx = comparable.findIndex((org) => org.slug === 'jmu');
const cjfIdx = comparable.findIndex((org) => org.slug === 'cjf');
const generalIdx = comparable.findIndex((org) => org.slug === 'pju-geral');
assert.ok(jmuIdx >= 0 && cjfIdx >= 0 && generalIdx > jmuIdx && generalIdx > cjfIdx, 'órgãos concretos devem vir antes de pju-geral');
assert.equal(resolveComparableSlug('jmu', FALLBACK_PUBLIC_ORG_CATALOG), 'jmu');
assert.equal(resolveComparableSlug('mpu', FALLBACK_PUBLIC_ORG_CATALOG), 'mpu');
assert.equal(resolveComparableSlug('stf', FALLBACK_PUBLIC_ORG_CATALOG), 'stf');
assert.equal(resolveComparableSlug('cnj', FALLBACK_PUBLIC_ORG_CATALOG), undefined);
assert.equal(resolveComparableSlug('', FALLBACK_PUBLIC_ORG_CATALOG), undefined);
// Modo collapseGeneralRule continua agrupando na regra geral (usado em ?modo=carreira).
const collapsed = listComparableOrgs(FALLBACK_PUBLIC_ORG_CATALOG, { collapseGeneralRule: true });
assert.ok(collapsed.some((org) => org.slug === 'pju-geral' && org.generalRule));
assert.ok(!collapsed.some((org) => ['jmu', 'cjf'].includes(org.slug)));
// Sem a regra geral disponível, os órgãos do grupo continuam na lista.
assert.ok(listComparableOrgs(FALLBACK_PUBLIC_ORG_CATALOG.filter((item) => item.org_slug !== 'pju-geral'), { collapseGeneralRule: true }).some((org) => org.slug === 'jmu'));

// Valores e regras de referência: não alteram bruto, descontos nem líquido.
const baseRefConfig = {
  ...config,
  payrollRules: { ...config.payrollRules!, overtimeMonthHours: 175, overtimeMultipliers: { he50: 1.5, he100: 2 } },
  dailies: {
    enabled: true,
    rates: { analista: 927.32, tecnico: 927.32 },
    embarkationAdditional: { completo: 102, metade: 0 },
    embarkationLabel: 'Adicional de deslocamento',
    externalGloss: { hospedagem: 0.5, alimentacao: 0, transporte: 0 },
    ldoCap: { enabled: true, perDiemLimit: 1153.37 },
    abroad: {
      source: 'Teste',
      rates: { analista: 575.64, tecnico: 431.73 },
      externalGloss: { hospedagem: 0.5, alimentacao: 0, transporte: 0 },
      reductionIds: [],
      notices: [],
    },
    ownVehicle: { enabled: true, ratePerKm: 1.53, maxKmPerTrip: 1000 },
  },
  transportIndemnity: {
    enabled: true,
    competenceMode: 'current_month' as const,
    divisor: 30,
    incidences: { ir: false, pss: false, funpresp: false },
    normativeLabel: 'Teste',
    info: '',
    notes: [],
    versions: [{
      validFrom: '2026-01-01',
      validTo: null,
      fullAmount: 2391.3,
      divisor: 30,
      incidences: { ir: false, pss: false, funpresp: false },
      normativeLabel: 'Teste',
      reference: 'Teste',
    }],
  },
  gecc: {
    enabled: true,
    versions: [{
      valid_from: '2026-01-01',
      valid_to: null,
      source: 'Teste',
      hoursMode: 'certified' as const,
      minutesPerHour: 60,
      planningMaxPercent: 0,
      annualHoursLimit: 120,
      exceptionalHoursLimit: 120,
      incidences: { ir: true, pss: false, ceiling: false, funpresp: false },
      educationLevels: [{ id: 'graduacao', label: 'Graduação' }],
      activities: [{
        id: 'instrutor',
        kind: 'course' as const,
        label: 'Instrutoria presencial',
        hourValues: { graduacao: 326.45 },
        allowPlanning: false,
      }],
    }],
  },
  gaactaRules: {
    enabled: true,
    versions: [{
      validFrom: '2026-01',
      validTo: null,
      percentage: 0.15,
      percentages: { cj1: 0.15, cj2: 0.17, cj3: 0.2, cj4: 0.225 },
      reference: 'Ato de teste',
    }],
  },
  capabilities: {
    ...config.capabilities,
    overtime: { defaultDivisor: 175, defaultWeeklyHours: 35, monthlyHourCap: 30, recessMonthlyHourCap: 50 },
    specialCompensation: { gaactaAvailable: true },
    healthAssistance: { hasSelfManagement: true, selfManagementName: 'Pró-Ser', hasHealthAllowance: true },
  },
};
const config200 = {
  ...baseRefConfig,
  payrollRules: { ...baseRefConfig.payrollRules, overtimeMonthHours: 200 },
  gecc: {
    enabled: true,
    versions: [{
      ...baseRefConfig.gecc.versions[0],
      activities: [{
        id: 'instrutor_pct',
        kind: 'course' as const,
        label: 'Instrutoria percentual',
        rates: { graduacao: 1.5 },
        allowPlanning: false,
      }],
    }],
  },
  federalMaxBasicSalaryReference: {
    versions: [{ valid_from: '2026-01-01', valid_to: null, amount: 10000, source: 'Teste' }],
  },
  capabilities: {
    ...baseRefConfig.capabilities,
    overtime: { defaultDivisor: 200, defaultWeeklyHours: 40 },
    specialCompensation: { gaactaAvailable: false },
    healthAssistance: { hasSelfManagement: true, selfManagementName: 'PLAS/JMU', hasHealthAllowance: false },
  },
};
const fig175 = await calculateComparison('exemplo', baseRefConfig, selection, premises, today);
const fig200 = await calculateComparison('exemplo', config200, selection, premises, today);
assert.equal(fig175?.bruto, fig200?.bruto);
assert.equal(fig175?.descontos, fig200?.descontos);
assert.equal(fig175?.liquido, fig200?.liquido);

const ref175 = await calculateComparisonReference('exemplo', baseRefConfig, { ...selection, funcao: 'cj3' }, premises, { today, monthlyNet: fig175?.liquido });
const ref200 = await calculateComparisonReference('exemplo', config200, { ...selection, funcao: 'cj3' }, premises, { today });
assert.ok(ref175 && ref200);
assert.ok((ref175.overtime50.amount ?? 0) > (ref200.overtime50.amount ?? 0), 'divisor 175 deve gerar HE 50% maior que 200');
assert.ok((ref175.overtime100.amount ?? 0) > (ref200.overtime100.amount ?? 0), 'divisor 175 deve gerar HE 100% maior que 200');
assert.equal(ref175.overtime50.note, 'Divisor 175 (35h/sem)');
assert.equal(ref200.overtime50.note, 'Divisor 200 (40h/sem)');
assert.equal(ref175.overtimeMonthlyCap.label, '30h/mês');
assert.equal(ref175.overtimeMonthlyCap.note, '50h/mês no recesso');
assert.equal(ref200.overtimeMonthlyCap.label, 'Sem limite mensal fixo');
assert.equal(ref175.dailyRate.amount, 927.32);
assert.match(ref175.dailyRate.note ?? '', /1\.153,37/);
assert.equal(ref175.abroadDailyRate.amount, 575.64);
assert.equal(ref175.abroadDailyRate.currency, 'USD');
assert.equal(ref175.embarkationAdditional.amount, 102);
assert.equal(ref175.embarkationAdditional.note, 'Adicional de deslocamento');
assert.equal(ref175.ownVehiclePerKm.amount, 1.53);
assert.equal(ref175.ownVehiclePerKm.note, 'Até 1.000 km por viagem');
assert.equal(ref175.transportIndemnity.amount, 2391.3);
assert.equal(ref175.transportIndemnity.note, 'Integral (divisor 30)');
assert.equal(ref175.geccHourRate.amount, 326.45);
assert.equal(ref200.geccHourRate.amount, 150);
assert.ok((ref175.annualNetEstimate.amount ?? 0) > (fig175?.liquido ?? 0) * 12, 'estimativa anual deve incluir 13º e férias');
assert.match(ref175.annualNetEstimate.note ?? '', /12 meses \+ 13º/);
assert.equal(ref200.annualNetEstimate.amount, null);
assert.equal(ref175.healthAssistance.label, 'Autogestão (Pró-Ser) e auxílio-saúde');
assert.equal(ref200.healthAssistance.label, 'Autogestão (PLAS/JMU)');
assert.equal(ref175.gaacta.label, 'Prevista para CJ (15% a 22,5%)');
assert.equal(ref175.gaacta.note, 'Para CJ-3: 20%');
assert.equal(ref200.gaacta.label, 'Não prevista');

const allowanceOnly = {
  ...config200,
  dailies: undefined,
  capabilities: {
    ...config200.capabilities,
    healthAssistance: { hasSelfManagement: false, hasHealthAllowance: true, note: 'Alguns TRFs também oferecem autogestão local' },
  },
};
const refAllowance = await calculateComparisonReference('exemplo', allowanceOnly, selection, premises, { generalRule: false, today });
assert.equal(refAllowance?.healthAssistance.label, 'Auxílio-saúde');
assert.equal(refAllowance?.healthAssistance.note, 'Alguns TRFs também oferecem autogestão local');
assert.equal(refAllowance?.dailyRate.amount, null);
assert.equal(refAllowance?.embarkationAdditional.amount, null);

const generalConfig = { ...config200, dailies: undefined, capabilities: {} };
const refGeneral = await calculateComparisonReference('pju-geral', generalConfig, selection, premises, { generalRule: true, today });
assert.equal(refGeneral?.dailyRate.note, 'Varia por tribunal');
assert.equal(refGeneral?.healthAssistance.label, null);
assert.equal(refGeneral?.healthAssistance.note, 'Varia por tribunal');
assert.equal(refGeneral?.gaacta.label, null);
assert.equal(refGeneral?.gaacta.note, 'Varia por tribunal');

// Folhas estaduais retornam null no bloco de referência.
assert.equal(await calculateComparisonReference('pmesp', pm, cabo, premises, { today: pmToday }), null);

// Folha civil estadual: o TJSP aparece se estiver em beta; em preparação ou arquivado, não.
const archivedCard = JSON.parse(readFileSync('supabase/catalogs/estadual/tjsp.json', 'utf8')) as PublicOrgCatalogItem;
assert.equal(archivedCard.status, 'archived');
assert.equal(resolveComparableSlug('tjsp', [...FALLBACK_PUBLIC_ORG_CATALOG, archivedCard]), undefined);
const tjspCard = { ...archivedCard, status: 'beta' as const };
const upcoming_catalog = [...FALLBACK_PUBLIC_ORG_CATALOG, { ...tjspCard, status: 'coming_soon' as const }];
assert.ok(!listComparableOrgs(upcoming_catalog).some((org) => org.slug === 'tjsp'));
assert.equal(resolveComparableSlug('tjsp', upcoming_catalog), undefined);
assert.deepEqual(parseComparisonUrl(new URLSearchParams('orgao1=tjsp'), (slug) => resolveComparableSlug(slug, upcoming_catalog), 3).columns, []);
const beta = [...FALLBACK_PUBLIC_ORG_CATALOG, tjspCard];
assert.ok(listComparableOrgs(beta).some((org) => org.slug === 'tjsp' && org.beta && org.name === 'Tribunal de Justiça do Estado de São Paulo'));
assert.equal(resolveComparableSlug('tjsp', beta), 'tjsp');

const sp = stateCivilCourtConfig((path) => readFileSync(path, 'utf8'));
const spToday = '2026-12-27';
const spSelect = (wanted: Partial<ComparisonSelection>) => resolveComparisonSelection(sp, wanted, spToday);
const spFigures = (wanted: Partial<ComparisonSelection>, extra = {}) =>
  calculateComparison('tjsp', sp, spSelect(wanted).selection, { ...premises, regimePrev: 'rpc', ...extra }, spToday);

/** Como `assertCloses`, com as linhas da folha civil estadual. */
function assertStateCivilCloses(figures: ComparisonFigures | null, context: string): asserts figures is ComparisonFigures {
  assertCloses(figures && {
    ...figures,
    vencimento: figures.vencimento + (figures.parcelaFixa ?? 0) + (figures.diferencaGabinete ?? 0) + (figures.retej ?? 0)
      + (figures.auxilioTransporte ?? 0) + (figures.auxilioSaude ?? 0),
  }, context);
}

const escrevente = { cargo: 'escrevente_tecnico_judiciario', padrao: 'A' };
const oficial = { cargo: 'oficial_de_justica', padrao: 'A' };
const spOptions = spSelect(escrevente).options;
assert.equal(spOptions.cargos.length, 44);
assert.equal(spOptions.military, undefined);
assert.equal(spOptions.qualification, undefined);
assert.deepEqual(spOptions.stateCivil?.titles.map((item) => item.value), ['graduacao', 'especializacao', 'mestrado', 'doutorado']);
// Graduação não supera a escolaridade de cargo superior.
assert.ok(!spSelect(oficial).options.stateCivil?.titles.some((item) => item.value === 'graduacao'));
assert.equal(spSelect({ ...oficial, title: 'graduacao' }).selection.title, undefined);
assert.equal(spSelect({ ...oficial, lotacao: 'gabinete' }).selection.lotacao, 'geral');

// Sem idade e sem dias, os auxílios ficam como "Não informado", nunca zero.
const semDados = await spFigures(escrevente);
assertStateCivilCloses(semDados, 'escrevente sem dados');
assert.equal(semDados.bruto, 6782.54);
assert.deepEqual([semDados.alimentacao, semDados.auxilioTransporte, semDados.auxilioSaude], [null, null, null]);
assert.ok(semDados.previdencia > 0 && semDados.assistenciaMedica > 0 && semDados.irrf > 0);
assert.match(semDados.alert ?? '', /^Versão beta\. Ainda não conferida com holerite real.*estimativa/);

// Caso do plano (seção 10.1): Escrevente 5A, 22 dias presenciais, saúde de 29 a 33 anos.
const completo = await spFigures({ ...escrevente, age: 30, workedDays: 22, presentialDays: 22 });
assertStateCivilCloses(completo, 'escrevente completo');
assert.equal(completo.liquido, 8499.44);
const oficialCompleto = await spFigures({ ...oficial, age: 30, workedDays: 22, presentialDays: 22 });
assertStateCivilCloses(oficialCompleto, 'oficial completo');
assert.equal(oficialCompleto.liquido, 10714.95);
assert.ok((oficialCompleto.retej ?? 0) > 0);
assert.ok((await spFigures({ ...escrevente, age: 59 }))!.assistenciaMedica > semDados.assistenciaMedica);
assert.ok((await spFigures(escrevente, { regimePrev: 'antigo' }))!.previdencia >= semDados.previdencia);

// Todos os cargos, sem e com comissão, título, tempo de serviço e gabinete: nada sobra em "outros".
for (const { value: cargo } of spOptions.cargos) {
  const options = spSelect({ cargo }).options;
  const commission = options.funcoes[options.funcoes.length - 1]?.value;
  for (const wanted of [
    { cargo },
    { cargo, title: 'doutorado' as const, servicePeriods: 4, workedDays: 20, presentialDays: 10, age: 40 },
    ...(commission ? [{ cargo, funcao: commission }, { cargo, funcao: 'diretor:2', lotacao: 'gabinete' as const, title: 'mestrado' as const, servicePeriods: 4 }] : []),
  ]) assertStateCivilCloses(await spFigures(wanted), JSON.stringify(wanted));
}
const gabinete = await spFigures({ ...escrevente, lotacao: 'gabinete' });
assert.ok((gabinete?.diferencaGabinete ?? 0) > 0);
const diretor = await spFigures({ ...escrevente, funcao: 'diretor:1' });
assert.ok((diretor?.funcao ?? 0) > 0);

// O simulador abre com as mesmas escolhas e sem idade presumida.
const spState = buildComparisonState(sp, spSelect({ ...escrevente, workedDays: 22 }).selection, premises, spToday);
assert.equal(spState.stateCivil?.age, null);
assert.deepEqual(spState.stateCivil?.benefits, { workedDays: 22 });
assert.equal(spState.mesRef, 'DEZEMBRO');

// A idade fica fora do endereço; o resto volta igual.
const spWanted = { ...spSelect({ ...escrevente, lotacao: 'gabinete', title: 'mestrado', age: 44, workedDays: 22, presentialDays: 0 }).selection };
const spUrl = buildComparisonUrl([{ orgSlug: 'tjsp', wanted: spWanted }], premises);
assert.ok(!spUrl.toString().includes('44'));
const spBack = parseComparisonUrl(spUrl, (slug) => resolveComparableSlug(slug, beta), 3).columns[0].wanted;
assert.deepEqual([spBack.lotacao, spBack.title, spBack.workedDays, spBack.presentialDays, spBack.age], ['gabinete', 'mestrado', 22, 0, undefined]);
assert.deepEqual(listComparisonVigencias([sp], spToday), []);
[spellOut('SPPREV'), spellOut('INSS'), spellOut('IAMSPE')].forEach((label) => assert.match(label, /\(\w+\)$/));

console.log('careerComparison tests passed');
