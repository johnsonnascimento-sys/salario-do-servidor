import assert from 'node:assert/strict';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import type { EffectiveConfig } from '../src/services/config/types';
import { calculateComparison, hasPendingAdjustment, listComparisonVigencias, resolveComparisonSelection } from '../src/services/compare/careerComparison';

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
assert.deepEqual(options.padroes, ['A1', 'C13']);
assert.deepEqual(options.funcoes, ['fc1']);
assert.deepEqual(options.padraoValues, { A1: 10000, C13: 15000 });
assert.equal(options.funcaoValues.fc1, 1000);

const analista = await calculateComparison('exemplo', config, selection, premises, today);
assert.ok(analista);
assert.equal(analista.vencimento, 10000);
assert.equal(analista.gratificacao, 10000);
assert.equal(analista.alimentacao, 1500);
assert.equal(analista.bruto, 21500);
assert.equal(analista.pss, 2800);
assert.equal(Math.round((analista.bruto - analista.descontos) * 100), Math.round(analista.liquido * 100));

const tecnico = await calculateComparison('exemplo', config,
  resolveComparisonSelection(config, { cargo: 'tecnico', funcao: 'fc1' }, today).selection, premises, today);
assert.ok(tecnico);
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

console.log('careerComparison tests passed');
