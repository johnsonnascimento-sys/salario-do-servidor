import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import type { EffectiveConfig } from '../src/services/config/types';
import {
  buildComparisonState, calculateComparison, hasPendingAdjustment, lacksFutureAdjustment, listComparisonVigencias, resolveComparisonSelection,
  type ComparisonFigures, type ComparisonSelection,
} from '../src/services/compare/careerComparison';
import { buildComparisonUrl, parseComparisonUrl } from '../src/services/compare/comparisonUrl';
import { militaryEffectiveConfig } from './fixtures/militaryConfig';

const cents = (value: number) => Math.round(value * 100);

/** As linhas da tabela precisam somar os totais, sem sobra em “outros”. */
function assertCloses(figures: ComparisonFigures | null, context: string): asserts figures is ComparisonFigures {
  assert.ok(figures, context);
  const { vencimento, gratificacao, quinquenios, sextaParte, insalubridade, funcao, alimentacao } = figures;
  const { previdencia, funpresp, assistenciaMedica, irrf, abateTeto } = figures;
  assert.equal(figures.outrosCreditos, 0, `${context}: crédito sem linha própria`);
  assert.equal(figures.outrosDescontos, 0, `${context}: desconto sem linha própria`);
  assert.equal(cents(vencimento + gratificacao + quinquenios + sextaParte + insalubridade + funcao + (alimentacao ?? 0)), cents(figures.bruto), context);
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
assert.deepEqual(selection, { cargo: 'analista', padrao: 'A1', funcao: options.noFunctionCode });
assert.deepEqual(options.padroes, [{ value: 'A1', label: 'A1', amount: 10000 }, { value: 'C13', label: 'C13', amount: 15000 }]);
assert.deepEqual(options.funcoes, [{ value: 'fc1', label: 'FC1', amount: 1000 }]);
assert.equal(options.military, undefined);

const analista = await calculateComparison('exemplo', config, selection, premises, today);
assertCloses(analista, 'analista');
assert.equal(analista.vencimento, 10000);
assert.equal(analista.gratificacao, 10000);
assert.equal(analista.alimentacao, 1500);
assert.equal(analista.bruto, 21500);
assert.equal(analista.previdencia, 2800);
assert.equal(cents(analista.liquidoSemAlimentacao), cents(analista.liquido - 1500));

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
  cargo: 'praca', padrao: 'Aluno-Soldado', funcao: pmDefault.options.noFunctionCode, servicePeriods: 0, hazardDegree: 'maximo',
});
assert.deepEqual(pmDefault.options.cargos.map((item) => item.value), ['oficial', 'praca_especial', 'praca']);
assert.deepEqual(pmDefault.options.padroes.map((item) => item.value),
  ['Subtenente', '1º Sargento', '2º Sargento', '3º Sargento', 'Cabo', 'Soldado', 'Aluno-Soldado']);
assert.deepEqual(pmDefault.options.military?.hazardDegrees.map((item) => item.value), ['none', 'minimo', 'medio', 'maximo']);
assert.deepEqual(pmDefault.options.funcoes, []);
assert.ok(resolveComparisonSelection(pm, { cargo: 'praca_especial' }, pmToday).options.padroes.some((item) => item.label === 'Cadete 1º CFO'));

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
assert.equal(caboFigures.liquidoSemAlimentacao, caboFigures.liquido);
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

// O endereço guarda e devolve a comparação; valor inválido é descartado.
const urlColumns = [
  { orgSlug: 'exemplo', wanted: { cargo: 'analista', padrao: 'C13', funcao: 'fc1' } },
  { orgSlug: 'pmesp', wanted: { ...cabo, servicePeriods: 3 } },
];
const urlPremises = { regimePrev: 'rpc' as const, dependentes: 2, vigencia: '2027-07-01' };
const parsed = parseComparisonUrl(new URLSearchParams(buildComparisonUrl(urlColumns, urlPremises).toString()), ['exemplo', 'pmesp'], 3);
assert.deepEqual(parsed.premises, urlPremises);
assert.deepEqual(JSON.parse(JSON.stringify(parsed.columns)), urlColumns);
const invalid = parseComparisonUrl(new URLSearchParams('orgao1=outro&orgao2=pmesp&quinquenios2=-1&insalubridade2=x&dependentes=abc&vigencia=hoje'), ['pmesp'], 3);
assert.deepEqual(JSON.parse(JSON.stringify(invalid)), { columns: [{ orgSlug: 'pmesp', wanted: {} }], premises: { regimePrev: 'antigo', dependentes: 0 } });

console.log('careerComparison tests passed');
