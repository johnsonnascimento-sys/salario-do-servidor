import assert from 'node:assert/strict';
import { CALCULATOR_HASH_STEP_MAP, CALCULATOR_SHORTCUT_HASHES, CALCULATOR_STEP } from '../src/components/Calculator/calculatorSections';
import {
  CALCULATOR_SHORTCUTS,
  isCalculatorShortcutHash,
  resolveCalculatorHashTarget,
} from '../src/components/Calculator/calculatorSearchIndex';
import type { CourtConfig } from '../src/types';

function makeConfig(overrides: Partial<CourtConfig> = {}): CourtConfig {
  return {
    bases: {
      salario: { analista: { A1: 14000 } },
      funcoes: { fc1: 1000 },
    },
    historico_pss: {},
    historico_ir: {},
    historico_ir_brackets: {},
    values: {},
    dailies: { enabled: true },
    previdenciaComplementar: { enabled: true },
    ...overrides,
  } as CourtConfig;
}

// 1. Todos os 8 atalhos estão em CALCULATOR_HASH_STEP_MAP e levam só o assunto no hash.
assert.equal(CALCULATOR_SHORTCUTS.length, 8);
const expectedHashes = Object.values(CALCULATOR_SHORTCUT_HASHES);
for (const hash of expectedHashes) {
  assert.ok(Object.hasOwn(CALCULATOR_HASH_STEP_MAP, hash), `Hash ausente em CALCULATOR_HASH_STEP_MAP: ${hash}`);
  assert.equal(isCalculatorShortcutHash(hash), true, `Deveria reconhecer ${hash} como atalho`);
  assert.match(hash, /^#[a-z-]+$/, `Hash deve conter apenas o assunto: ${hash}`);
}

// 2. Hashes legados continuam preservados em CALCULATOR_HASH_STEP_MAP.
const legacyHashes: Array<[string, number]> = [
  ['#resultado', CALCULATOR_STEP.result],
  ['#detalhamento', CALCULATOR_STEP.result],
  ['#apuracao-ir-ea', CALCULATOR_STEP.result],
  ['#memoria-ir-ea', CALCULATOR_STEP.result],
  ['#funpresp-settings', CALCULATOR_STEP.pension],
  ['#pension-retro-form', CALCULATOR_STEP.pension],
  ['#dependentes-ir', CALCULATOR_STEP.incomeTax],
  ['#verbas', CALCULATOR_STEP.credits],
  ['#manual-rubricas-section', CALCULATOR_STEP.credits],
  ['#descontos', CALCULATOR_STEP.discounts],
  ['#observacoes', CALCULATOR_STEP.notes],
  ['#remuneracao', CALCULATOR_STEP.basic],
  ['#competencia', CALCULATOR_STEP.competence],
];
for (const [hash, step] of legacyHashes) {
  assert.equal(CALCULATOR_HASH_STEP_MAP[hash], step, `Hash legado alterado: ${hash}`);
  assert.equal(isCalculatorShortcutHash(hash), false, `Hash legado não deve virar atalho novo: ${hash}`);
}

// 3. Resolução dos 8 atalhos no PJU (ex.: TST) e no MPU.
const tstConfig = makeConfig({
  orgSlug: 'tst',
  powerName: 'PJU',
  capabilities: {
    aq: { titleOptions: [{ value: 10, label: 'Especialização' }], vrTitleOptions: [{ value: 1, label: '1 VR' }] },
  } as CourtConfig['capabilities'],
});
const mpuConfig = makeConfig({
  orgSlug: 'mpu',
  powerName: 'MPU',
  capabilities: {
    career: { normativeProfile: 'mpu', functionShortLabel: 'FC/CC', functionFieldLabel: 'Função / Cargo em Comissão' },
    aq: { titleOptions: [{ value: 7.5, label: 'Especialização' }], vrTitleOptions: [] },
  } as CourtConfig['capabilities'],
});

for (const config of [tstConfig, mpuConfig]) {
  for (const shortcut of CALCULATOR_SHORTCUTS) {
    const resolved = resolveCalculatorHashTarget(shortcut.hash, config);
    assert.ok(resolved, `Esperava resolução para ${shortcut.hash} em ${config.orgSlug}`);
    assert.equal(resolved.kind, 'destination', `Atalho ${shortcut.hash} deveria estar disponível em ${config.orgSlug}`);
    assert.equal(resolved.destination.step, CALCULATOR_HASH_STEP_MAP[shortcut.hash]);
  }
}

// 4. Item indisponível no órgão: pju-geral sem diárias, órgão sem Funpresp e folha estadual.
const noDailiesConfig = makeConfig({ orgSlug: 'pju-geral', dailies: { enabled: false } });
const dailiesRes = resolveCalculatorHashTarget('#diarias', noDailiesConfig);
assert.equal(dailiesRes?.kind, 'unavailable');
assert.equal(dailiesRes?.message, 'Diárias não está disponível para este órgão.');

const noFunprespConfig = makeConfig({ previdenciaComplementar: { enabled: false } });
const funprespRes = resolveCalculatorHashTarget('#funpresp', noFunprespConfig);
assert.equal(funprespRes?.kind, 'unavailable');
assert.equal(funprespRes?.message, 'Funpresp não está disponível para este órgão.');

const stateCivilConfig = makeConfig({ stateCivilPayroll: {} as CourtConfig['stateCivilPayroll'] });
const stateRes = resolveCalculatorHashTarget('#horas-extras', stateCivilConfig);
assert.equal(stateRes?.kind, 'unavailable');

// 5. Hash legado retorna null em resolveCalculatorHashTarget (cai no fluxo antigo).
assert.equal(resolveCalculatorHashTarget('#resultado', tstConfig), null);

// 6. Case-insensitive para o hash.
assert.equal(isCalculatorShortcutHash('#HORAS-EXTRAS'), true);
assert.equal(resolveCalculatorHashTarget('#HORAS-EXTRAS', tstConfig)?.kind, 'destination');

console.log('calculatorShortcuts.test.ts passed');
