import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { deepMergeMultiple } from '../src/services/config/mergeConfig';
import {
  buildQuickSimulationState,
  isResolvedQuickMonth,
  resolveQuickSimulationMonth,
  resolveQuickSimulationSelection,
} from '../src/services/compare/quickComparison';
import {
  buildAdvancedModeNavigation,
  quickInputsFromAdvanced,
  type AdvancedSimulationVisit,
} from '../src/services/compare/simulationMode';
import { applyCalculatorFormPatch } from '../src/utils/calculatorFormPatch';

const readJson = (path: string) => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
const frozen = readJson('tests/fixtures/pju-config-2026-12-29.json');
const tstSheet = readJson('supabase/catalogs/pju/tst.json');
const mpuSheet = readJson('supabase/catalogs/mpu/mpu.json');
const mpuSeed = readFileSync(
  new URL('../supabase/migrations/20261214200000_register_mpu_beta_power_and_org_config.sql', import.meta.url),
  'utf8',
).split('$mpu_power$')[1];
const mpuPower = Object.fromEntries(
  [...mpuSeed.matchAll(/\('([a-z_]+)', \$json\$([\s\S]*?)\$json\$::jsonb\)/g)].map(([, key, config]) => [
    key,
    JSON.parse(config),
  ]),
);
mpuPower.remuneration_model.round_base_before_gratification = true;

function buildConfig(powerConfig: Record<string, unknown>, sheet: Record<string, any>): CourtConfig {
  return mapEffectiveConfigToCourtConfig({
    ...deepMergeMultiple<any>(frozen.global_config, powerConfig, sheet.configuration),
    org_slug: sheet.org_slug,
    org_name: sheet.org_name,
    power_name: sheet.power_name,
    org_sphere: sheet.sphere,
    org_branch: sheet.branch,
    org_status: sheet.status,
  } as any);
}

const tstConfig = buildConfig(frozen.power_config, tstSheet);
const mpuConfig = buildConfig(mpuPower, mpuSheet);

function quickState(
  config: CourtConfig,
  competence: string,
  wanted: Parameters<typeof resolveQuickSimulationSelection>[1],
  premises: { regimePrev: 'antigo' | 'rpc'; regimePrevConfirmacao?: CalculatorState['regimePrevConfirmacao']; dependentes: number },
) {
  const month = resolveQuickSimulationMonth(config, competence);
  assert.equal(isResolvedQuickMonth(month), true, `competência ${competence} deveria ter tabelas`);
  if (!isResolvedQuickMonth(month)) throw new Error('unreachable');
  const resolved = resolveQuickSimulationSelection(config, wanted, month);
  const selection = wanted.cargo ? resolved.selection : { ...resolved.selection, cargo: '', padrao: '' };
  return buildQuickSimulationState(config, selection, premises, month);
}

function makeVisit(slug: string, config: CourtConfig, state: CalculatorState, step = 1): AdvancedSimulationVisit {
  return {
    key: `visit-${slug}`,
    slug,
    step,
    state,
    quick: quickInputsFromAdvanced(state, config),
  };
}

test('sem visita anterior do avançado, marca chegada pela rápida', () => {
  const input = quickState(
    tstConfig,
    '2026-12',
    { cargo: 'analista', padrao: 'C13', funcao: '0' },
    { regimePrev: 'antigo', dependentes: 0 },
  );
  const nav = buildAdvancedModeNavigation(tstConfig, input, undefined);
  assert.ok(nav);
  assert.equal((nav as { fromQuick?: boolean }).fromQuick, true);
  assert.deepEqual(nav.restoreSnapshot?.calculatorState, input);
});

test('vindo de cargo em comissão sem vínculo no TST, escolher Analista C13 sem função limpa o vínculo e envia todos os campos', () => {
  const advancedState: CalculatorState = {
    ...INITIAL_STATE,
    mesRef: 'DEZEMBRO',
    anoRef: 2026,
    periodo: 5,
    simularDerrubadaVeto: true,
    commissionProfile: { kind: 'exclusive_cj', otherRgpsBase: 100 },
    funcao: 'cj1',
    cargo: '',
    padrao: '',
    dependentes: 1,
    regimePrev: 'rpc',
    regimePrevConfirmacao: 'confirmado',
    rubricasExtras: [
      {
        id: 'vpni-1',
        descricao: 'VPNI',
        valor: 1234,
        tipo: 'C',
        incideIR: true,
        incidePSS: true,
        isEA: false,
        pssCompetenciaSeparada: false,
        vantagemPessoal: 'VPNI',
      },
    ],
  };
  const visit = makeVisit('tst', tstConfig, advancedState, 1);
  const input = quickState(
    tstConfig,
    '2026-12',
    { cargo: 'analista', padrao: 'C13', funcao: '0', aqTitle: 0, aqTraining: 0, gratEspecificaTipo: '0' },
    { regimePrev: 'antigo', regimePrevConfirmacao: undefined, dependentes: 0 },
  );

  const nav = buildAdvancedModeNavigation(tstConfig, input, visit);
  assert.ok(nav?.resumeAdvanced);
  assert.equal((nav as { fromQuick?: boolean }).fromQuick, true);
  const { changes } = nav.resumeAdvanced;

  assert.equal('commissionProfile' in changes, true);
  assert.equal(changes.commissionProfile, undefined);
  assert.equal(changes.mesRef, input.mesRef);
  assert.equal(changes.anoRef, input.anoRef);
  assert.equal(changes.periodo, input.periodo);
  assert.equal(changes.tabelaPSS, input.tabelaPSS);
  assert.equal(changes.tabelaIR, input.tabelaIR);
  assert.equal(changes.simularDerrubadaVeto, false);
  assert.equal(changes.cargo, 'analista');
  assert.equal(changes.padrao, 'C13');
  assert.equal(changes.funcao, '0');
  assert.equal(changes.aqTituloVR, input.aqTituloVR);
  assert.equal(changes.aqTreinoVR, input.aqTreinoVR);
  assert.equal(changes.aqTituloPerc, input.aqTituloPerc);
  assert.equal(changes.aqTreinoPerc, input.aqTreinoPerc);
  assert.equal(changes.gratEspecificaTipo, '0');
  assert.equal(changes.incidirPSSGrat, input.incidirPSSGrat);
  assert.equal(changes.dependentes, 0);
  assert.equal(changes.regimePrev, 'antigo');
  assert.equal('regimePrevConfirmacao' in changes, true);
  assert.equal(changes.regimePrevConfirmacao, undefined);

  const merged = applyCalculatorFormPatch(advancedState, changes);
  assert.equal(merged.commissionProfile, undefined);
  assert.equal(merged.cargo, 'analista');
  assert.equal(merged.padrao, 'C13');
  assert.equal(merged.funcao, '0');
  assert.equal(merged.dependentes, 0);
  assert.equal(merged.regimePrev, 'antigo');
  assert.equal(merged.regimePrevConfirmacao, undefined);
  assert.equal(merged.rubricasExtras.length, 1);
  assert.equal(merged.rubricasExtras[0].valor, 1234);
});

for (const scenario of [
  { name: 'TST fora do PJU', slug: 'tst', config: tstConfig, profile: { kind: 'external' as const, pensionRegime: 'rgps' as const, withholdingMonthly: 0 }, funcao: 'cj1' },
  { name: 'MPU fora do MPU', slug: 'mpu', config: mpuConfig, profile: { kind: 'external' as const, pensionRegime: 'rgps' as const, withholdingMonthly: 0 }, funcao: 'cc1' },
  { name: 'MPU sem vínculo efetivo', slug: 'mpu', config: mpuConfig, profile: { kind: 'exclusive_cj' as const, otherRgpsBase: 0 }, funcao: 'cc1' },
]) {
  test(`${scenario.name}: escolher cargo muda para efetivo e limpa vínculo; sem cargo mantém vínculo`, () => {
    const advancedState: CalculatorState = {
      ...INITIAL_STATE,
      mesRef: 'DEZEMBRO',
      anoRef: 2026,
      commissionProfile: scenario.profile,
      funcao: scenario.funcao,
      dependentes: 2,
      regimePrev: 'rpc',
      regimePrevConfirmacao: 'confirmado',
    };
    const visit = makeVisit(scenario.slug, scenario.config, advancedState, 1);

    // Sem escolher cargo na rápida: mantém tudo intacto.
    const noCareerInput = quickState(
      scenario.config,
      '2026-12',
      { cargo: '', padrao: '', funcao: '0' },
      { regimePrev: 'antigo', regimePrevConfirmacao: undefined, dependentes: 0 },
    );
    const keepNav = buildAdvancedModeNavigation(scenario.config, noCareerInput, visit);
    assert.ok(keepNav?.resumeAdvanced);
    assert.equal((keepNav as { fromQuick?: boolean }).fromQuick, true);
    assert.deepEqual(keepNav.resumeAdvanced.changes, {});
    const kept = applyCalculatorFormPatch(advancedState, keepNav.resumeAdvanced.changes);
    assert.deepEqual(kept.commissionProfile, scenario.profile);
    assert.equal(kept.funcao, scenario.funcao);
    assert.equal(kept.dependentes, 2);

    // Escolhendo cargo na rápida: passa a efetivo com todos os campos representados pela rápida.
    const careerInput = quickState(
      scenario.config,
      '2026-12',
      { cargo: 'analista', padrao: 'C13', funcao: '0' },
      { regimePrev: 'antigo', regimePrevConfirmacao: undefined, dependentes: 0 },
    );
    const switchNav = buildAdvancedModeNavigation(scenario.config, careerInput, visit);
    assert.ok(switchNav?.resumeAdvanced);
    assert.equal((switchNav as { fromQuick?: boolean }).fromQuick, true);
    const switched = applyCalculatorFormPatch(advancedState, switchNav.resumeAdvanced.changes);
    assert.equal(switched.commissionProfile, undefined);
    assert.equal(switched.cargo, 'analista');
    assert.equal(switched.padrao, 'C13');
    assert.equal(switched.funcao, '0');
    assert.equal(switched.dependentes, 0);
    assert.equal(switched.regimePrev, 'antigo');
    assert.equal(switched.regimePrevConfirmacao, undefined);
  });
}

test('vindo de vínculo efetivo, preserva gratificação exclusiva do MPU e regime migrado quando não alterados', () => {
  const advancedState: CalculatorState = {
    ...INITIAL_STATE,
    mesRef: 'DEZEMBRO',
    anoRef: 2026,
    periodo: 1,
    cargo: 'analista',
    padrao: 'C13',
    funcao: '0',
    gratEspecificaTipo: 'pericia',
    incidirPSSGrat: false,
    regimePrev: 'migrado',
    regimePrevConfirmacao: 'confirmado',
    dependentes: 1,
  };
  const visit = makeVisit('mpu', mpuConfig, advancedState, 5);
  const unchangedInput = quickState(
    mpuConfig,
    '2026-12',
    { cargo: 'analista', padrao: 'C13', funcao: '0', gratEspecificaTipo: '0' },
    { regimePrev: 'rpc', regimePrevConfirmacao: 'confirmado', dependentes: 1 },
  );
  const unchangedNav = buildAdvancedModeNavigation(mpuConfig, unchangedInput, visit);
  assert.ok(unchangedNav?.resumeAdvanced);
  assert.equal((unchangedNav as { fromQuick?: boolean }).fromQuick, true);
  const preserved = applyCalculatorFormPatch(advancedState, unchangedNav.resumeAdvanced.changes);
  assert.equal(preserved.gratEspecificaTipo, 'pericia');
  assert.equal(preserved.regimePrev, 'migrado');

  // Alterar dependentes e regime aplica só o que mudou.
  const changedInput = quickState(
    mpuConfig,
    '2026-12',
    { cargo: 'analista', padrao: 'C13', funcao: '0', gratEspecificaTipo: 'gas', incidirPSSGrat: true },
    { regimePrev: 'antigo', regimePrevConfirmacao: 'confirmado', dependentes: 3 },
  );
  const changedNav = buildAdvancedModeNavigation(mpuConfig, changedInput, visit);
  assert.ok(changedNav?.resumeAdvanced);
  const updated = applyCalculatorFormPatch(advancedState, changedNav.resumeAdvanced.changes);
  assert.equal(updated.gratEspecificaTipo, 'gas');
  assert.equal(updated.incidirPSSGrat, true);
  assert.equal(updated.regimePrev, 'antigo');
  assert.equal(updated.dependentes, 3);
});

test('resolveQuickSimulationMonth aceita competências futuras (2027 e 2028) dentro dos limites da avançada', () => {
  for (const competence of ['2027-12', '2028-07']) {
    const month = resolveQuickSimulationMonth(tstConfig, competence);
    assert.equal(isResolvedQuickMonth(month), true, `competência ${competence} deveria resolver como na avançada`);
    if (isResolvedQuickMonth(month)) {
      assert.ok(month.tabelaPSS, `tabelaPSS esperada em ${competence}`);
      assert.ok(month.tabelaIR, `tabelaIR esperada em ${competence}`);
    }
  }
  const outOfRange = resolveQuickSimulationMonth(tstConfig, '2024-12');
  assert.equal(isResolvedQuickMonth(outOfRange), false);
});
