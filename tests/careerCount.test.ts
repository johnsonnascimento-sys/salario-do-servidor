import assert from 'node:assert/strict';
import { countCareers, type CareerConfigRow } from '../src/services/config/careerCountService';

const row = (power_name: string, config_key: string, config_value: unknown): CareerConfigRow =>
  ({ power_name, config_key, config_value });

const rows: CareerConfigRow[] = [
  // Federal: um cargo por tabela; as tabelas de função não contam.
  row('FEDERAL', 'salary_bases', {
    analista: { A1: 1 }, tecnico: { A1: 1 }, funcoes: { fc1: 1 }, funcoes_by_period: {},
  }),
  row('FEDERAL', 'career_catalog', { cargo_labels: {} }),
  // Militar: cada posto ou graduação é um cargo.
  row('MILITAR', 'salary_bases', { praca: { Soldado: 1, Cabo: 1 }, oficial: { Major: 1 } }),
  row('MILITAR', 'career_catalog', { rank_versions: [] }),
  // Civil estadual: vale a versão da data; cargos em comissão e referências salariais não contam.
  row('ESTADUAL', 'salary_bases', { '1-CE': { A: 1 }, '2-CE': { A: 1 } }),
  row('ESTADUAL', 'state_civil_positions', {
    versions: [
      { valid_from: '2025-01-01', valid_to: '2025-12-31', positions: [{}] },
      { valid_from: '2026-01-01', valid_to: null, positions: [{}, {}, {}, {}, { kind: 'comissao' }] },
    ],
  }),
];

assert.equal(countCareers(rows, '2026-12-28'), 2 + 3 + 4);
assert.equal(countCareers(rows, '2025-06-01'), 2 + 3 + 1);
assert.equal(countCareers([], '2026-12-28'), 0);

console.log('careerCount: ok');
