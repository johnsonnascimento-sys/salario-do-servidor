import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import guide from '../src/content/arquivo/guias/remuneracao-servidor-tjsp.json';
import table from '../src/content/arquivo/tabelas/tjsp.json';
import { getGuideBySlug, getTableBySlug } from '../src/content/registry';
import { stateCivilPositionRows } from '../src/services/content/stateCivilPositionRows';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapStateCivilStateToParams } from '../src/services/agency/adapters/stateCivilStateToParams';
import { stateCivilBaseState } from '../src/services/compare/stateCivilComparison';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { stateCivilCourtConfig, stateCivilEffectiveConfig } from './fixtures/stateCivilConfig';

const read = (path: string) => readFileSync(path, 'utf8');
const TODAY = '2026-12-27';

test('guia e tabela do TJSP ficam arquivados, sem valores fora dos blocos vivos', () => {
  assert.equal(getGuideBySlug('remuneracao-servidor-tjsp'), undefined);
  assert.equal(getTableBySlug('tjsp'), undefined);
  for (const entry of [guide, table]) {
    assert.doesNotMatch(JSON.stringify(entry), /R\$|\d+(,\d+)?%/);
    assert.match(JSON.stringify(entry), /abate-teto é só uma estimativa e não reduz o líquido/);
  }
});

test('tabela por cargo sai do motor, também só com a configuração do poder', () => {
  const config = stateCivilCourtConfig(read);
  const rows = stateCivilPositionRows(config, TODAY.slice(0, 7), 'efetivo', 'geral');
  const fromPower = stateCivilPositionRows(
    mapEffectiveConfigToCourtConfig(stateCivilEffectiveConfig(read) as never), TODAY.slice(0, 7), 'efetivo', 'geral',
  );
  assert.deepEqual(fromPower, rows);
  assert.equal(rows.length, 26);
  assert.equal(stateCivilPositionRows(config, TODAY.slice(0, 7), 'comissao', 'geral').length, 18);

  // Total igual ao oficial cadastrado para o grau inicial.
  const official = (stateCivilEffectiveConfig(read) as any).state_civil_positions.versions[0].positions;
  for (const row of rows) {
    const place = official.find((item: { id: string }) => item.id === row.id).workplaces.geral;
    assert.ok(Math.abs(row.total - place.official_total_a) <= 0.02, `${row.id}: ${row.total} x ${place.official_total_a}`);
    assert.equal(Math.round((row.salary + row.judicial + row.others) * 100), Math.round(row.total * 100));
  }
});

test('os exemplos do guia do TJSP calculam pelo motor', async () => {
  const config = stateCivilCourtConfig(read);
  const examples = guide.blocks.filter((block) => block.type === 'live_calculated_example');
  assert.equal(examples.length, 2);
  for (const block of examples) {
    const scenario = (block as any).scenario;
    const state = { ...stateCivilBaseState(config, TODAY), ...scenario.stateOverrides };
    const result = await new AgencyCalculationEngine().calculateTotal(mapStateCivilStateToParams(state, 'tjsp', config));
    assert.ok(result.netSalary > 0 && result.netSalary < result.totalGross!, scenario.title);
  }
});
