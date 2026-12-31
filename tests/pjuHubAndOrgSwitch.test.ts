import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { act, create } from 'react-test-renderer';
import { HubOrgSelectorView } from '../src/components/Calculator/HubOrgSelectorView';
import { HubOrgSwitcherModal } from '../src/components/Calculator/HubOrgSwitcherModal';
import { getPowerHubBySlug } from '../src/services/config/catalogCalculatorGroups';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { resolveOrgCapabilities, isDailiesEnabled } from '../src/services/config/orgCapabilities';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { INITIAL_STATE, type CalculatorState, type CourtConfig, type PublicOrgCatalogItem } from '../src/types';
import { sanitizeStateForOrgSwitch } from '../src/utils/orgSwitchSanitizer';

test('HubOrgSelectorView renderiza tribunais validados e em breve sem exibir Regra geral', async () => {
  const hub = getPowerHubBySlug('pju')!;
  const members: PublicOrgCatalogItem[] = [
    {
      org_slug: 'pju-geral',
      org_name: 'Poder Judiciário da União — Regra geral',
      short_name: 'PJU (Regra geral)',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'active',
      display_order: 5,
    },
    {
      org_slug: 'jmu',
      org_name: 'Justiça Militar da União',
      short_name: 'JMU',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'active',
      display_order: 10,
    },
    {
      org_slug: 'cjf',
      org_name: 'Justiça Federal (CJF e TRFs)',
      short_name: 'CJF / TRFs',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'active',
      display_order: 20,
    },
    {
      org_slug: 'stf',
      org_name: 'Supremo Tribunal Federal',
      short_name: 'STF',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'coming_soon',
      display_order: 100,
    },
  ];

  let selectedSlug = '';
  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(HubOrgSelectorView, {
          header: React.createElement('header', null, 'Header'),
          hub,
          members,
          loading: false,
          onSelectOrg: (slug) => {
            selectedSlug = slug;
          },
        })
      )
    );
  });

  const text = JSON.stringify(tree.toJSON());
  assert.match(text, /Tribunais com regras próprias/);
  assert.doesNotMatch(text, /regras próprias validadas/, 'a lista também traz simuladores em beta');
  assert.doesNotMatch(text, /Regra geral/);
  assert.doesNotMatch(text, /Usar Regra geral/);
  assert.match(text, /Tribunais com normas locais em breve/);
  assert.match(text, /Justiça Militar da União/);
  assert.match(text, /Justiça Federal \(CJF e TRFs\)/);
  assert.match(text, /Supremo Tribunal Federal/);

  const textOf = (node: any): string =>
    typeof node === 'string'
      ? node
      : Array.isArray(node?.children)
        ? node.children.map(textOf).join(' ')
        : '';

  const jmuButton = tree.root
    .findAllByType('button')
    .find((btn) => textOf(btn).includes('Justiça Militar da União'));
  assert.ok(jmuButton);
  await act(async () => {
    jmuButton.props.onClick();
  });
  assert.equal(selectedSlug, 'jmu');

  await act(async () => {
    tree.unmount();
  });
});

test('HubOrgSwitcherModal exibe PJU e MPU sem Regra geral e sem botão Ver outros poderes na Home', async () => {
  const members: PublicOrgCatalogItem[] = [
    {
      org_slug: 'pju-geral',
      org_name: 'Poder Judiciário da União — Regra geral',
      short_name: 'PJU (Regra geral)',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'active',
      display_order: 5,
    },
    {
      org_slug: 'jmu',
      org_name: 'Justiça Militar da União',
      short_name: 'JMU',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'active',
      display_order: 10,
    },
    {
      org_slug: 'mpu',
      org_name: 'Ministério Público da União (MPM, MPF, MPT, MPDFT e CNMP)',
      short_name: 'MPU',
      power_name: 'MPU',
      sphere: 'federal',
      branch: 'mpu',
      status: 'beta',
      display_order: 200,
    },
    {
      org_slug: 'cnj',
      org_name: 'Conselho Nacional de Justiça',
      short_name: 'CNJ',
      power_name: 'PJU',
      sphere: 'federal',
      branch: 'pju',
      status: 'coming_soon',
      display_order: 120,
    },
  ];

  let selectedSlug = '';
  let tree!: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(HubOrgSwitcherModal, {
          open: true,
          onClose: () => {},
          members,
          currentOrgSlug: 'jmu',
          onSelectOrg: (slug) => {
            selectedSlug = slug;
          },
        })
      )
    );
  });

  const text = JSON.stringify(tree.toJSON());
  assert.match(text, /Trocar órgão na simulação/);
  assert.match(text, /órgão anterior/);
  assert.match(text, /Poder Judiciário da União/);
  assert.match(text, /Ministério Público da União/);
  assert.match(text, /Justiça Militar da União/);
  assert.doesNotMatch(text, /Regra geral/);
  assert.doesNotMatch(text, /pju-geral/);
  assert.doesNotMatch(text, /Ver outros poderes na Home/);

  const textOf = (node: any): string =>
    typeof node === 'string'
      ? node
      : Array.isArray(node?.children)
        ? node.children.map(textOf).join(' ')
        : '';

  const mpuButton = tree.root
    .findAllByType('button')
    .find((btn) => textOf(btn).includes('MPU'));
  assert.ok(mpuButton);
  await act(async () => {
    mpuButton.props.onClick();
  });
  assert.equal(selectedSlug, 'mpu');

  await act(async () => {
    tree.unmount();
  });
});

test('sanitizeStateForOrgSwitch preserva dados comuns e limpa apenas campos incompatíveis entre JMU, CJF e pju-geral', () => {
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/november-2026.json', import.meta.url), 'utf8'));
  const jmuSheet = JSON.parse(readFileSync(new URL('../supabase/catalogs/pju/jmu.json', import.meta.url), 'utf8'));
  const cjfSheet = JSON.parse(readFileSync(new URL('../supabase/catalogs/pju/cjf.json', import.meta.url), 'utf8'));
  const geralSheet = JSON.parse(readFileSync(new URL('../supabase/catalogs/pju/pju-geral.json', import.meta.url), 'utf8'));

  const baseDailies = fixture.effectiveConfig.dailies_rules;
  const jmuConfig = mapEffectiveConfigToCourtConfig({
    ...fixture.effectiveConfig,
    org_slug: 'jmu',
    org_capabilities: jmuSheet.configuration.org_capabilities,
  });
  const cjfConfig: CourtConfig = {
    ...mapEffectiveConfigToCourtConfig({
      ...fixture.effectiveConfig,
      org_slug: 'cjf',
      dailies_rules: baseDailies,
      org_capabilities: cjfSheet.configuration.org_capabilities,
    }),
    hardshipPayEnabled: true,
    federalHardshipPay: { versions: [{ valid_from: '2025-01-01', valid_to: null, rate: 0.2, source: 'CJF' }] } as any,
  };
  const geralConfig = mapEffectiveConfigToCourtConfig({
    ...fixture.effectiveConfig,
    org_slug: 'pju-geral',
    org_name: geralSheet.org_name,
    short_name: geralSheet.short_name,
    dailies_rules: geralSheet.configuration.dailies_rules,
    payroll_rules: { ...fixture.effectiveConfig.payroll_rules, ...geralSheet.configuration.payroll_rules },
    birth_allowance_rules: geralSheet.configuration.birth_allowance_rules,
    gecc_rules: undefined,
    adicional_noturno: undefined,
    transport_indemnity: undefined,
    gaacta_rules: undefined,
    compensatory_leave_rules: undefined,
    org_capabilities: geralSheet.configuration.org_capabilities,
  });

  assert.equal(isDailiesEnabled(jmuConfig), true);
  assert.equal(isDailiesEnabled(cjfConfig), true);
  assert.equal(isDailiesEnabled(geralConfig), false);
  assert.equal(resolveOrgCapabilities(geralConfig).specialCompensation.historicalLicenseAvailable, false);

  const filledState: CalculatorState = {
    ...INITIAL_STATE,
    cargo: 'analista',
    padrao: 'A1',
    funcao: 'CJ-03',
    dependentes: 2,
    diariasQtd: 3,
    diariasAssessoramentoMagistrado: true,
    diariasAutoridadeAssistida: 'ministro_stm',
    diariasTrechosTransporte: ['IDA_AVIAO'],
    gaactaAtivo: true,
    licencaDias: 4,
    licencaBage: { dias: 2, incluirAbono: true },
    licencaBageValor: 900,
    nightShiftEntries: [{ id: 'n1', horasRelogio: 10, isEA: false, excluirIR: false }],
    geccEntries: [{ id: 'g1', activityId: 'instrutoria', educationLevelId: 'superior', hours: 5, planningPercent: 0 }],
    transporteIndenizacaoAtivo: true,
    transporteIndenizacaoDias: 10,
    auxilioNatalidadeAtivo: true,
    abateTetoSubstitutionEstimate: true,
    occupationalPayEntries: [
      { id: 'insal', modality: 'insalubrity', degree: 'medio' } as any,
      { id: 'penos', modality: 'hardship', tax: 'mensal' } as any,
    ],
  };

  // JMU -> CJF: mantém diárias, limpa Bagé e estimate de substituição, normaliza autoridade
  const toCjf = sanitizeStateForOrgSwitch(filledState, cjfConfig);
  assert.equal(toCjf.nextState.cargo, 'analista');
  assert.equal(toCjf.nextState.dependentes, 2);
  assert.equal(toCjf.nextState.diariasQtd, 3);
  assert.equal(toCjf.nextState.diariasAutoridadeAssistida, 'ministro_cjf');
  assert.equal(toCjf.nextState.licencaBage, undefined);
  assert.equal(toCjf.nextState.abateTetoSubstitutionEstimate, false);
  assert.equal(toCjf.nextState.occupationalPayEntries?.length, 2);

  // CJF -> JMU: limpa penosidade e trechos, mantém insalubridade e dados comuns
  const toJmu = sanitizeStateForOrgSwitch(toCjf.nextState, jmuConfig);
  assert.equal(toJmu.nextState.diariasQtd, 3);
  assert.deepEqual(toJmu.nextState.diariasTrechosTransporte, []);
  assert.deepEqual(toJmu.nextState.occupationalPayEntries?.map((e) => e.id), ['insal']);

  // Qualquer validado -> pju-geral: mantém dados comuns e auxílio-natalidade, limpa verbas locais
  const toGeral = sanitizeStateForOrgSwitch(filledState, geralConfig);
  assert.equal(toGeral.nextState.cargo, 'analista');
  assert.equal(toGeral.nextState.padrao, 'A1');
  assert.equal(toGeral.nextState.dependentes, 2);
  assert.equal(toGeral.nextState.auxilioNatalidadeAtivo, true);
  assert.equal(toGeral.nextState.diariasQtd, 0);
  assert.equal(toGeral.nextState.gaactaAtivo, false);
  assert.equal(toGeral.nextState.licencaDias, 0);
  assert.equal(toGeral.nextState.licencaBage, undefined);
  assert.deepEqual(toGeral.nextState.nightShiftEntries, []);
  assert.deepEqual(toGeral.nextState.geccEntries, []);
  assert.equal(toGeral.nextState.transporteIndenizacaoAtivo, false);
  assert.deepEqual(toGeral.nextState.occupationalPayEntries?.map((e) => e.id), ['insal']);
  assert.ok(toGeral.adjustments.length >= 5);
});

test('AgencyCalculationEngine calcula pju-geral com carreira comum, HE 40h/200, auxílio-natalidade art. 196 e diárias zeradas', async () => {
  const fixture = JSON.parse(readFileSync(new URL('./fixtures/november-2026.json', import.meta.url), 'utf8'));
  const geralSheet = JSON.parse(readFileSync(new URL('../supabase/catalogs/pju/pju-geral.json', import.meta.url), 'utf8'));

  const geralConfig = mapEffectiveConfigToCourtConfig({
    ...fixture.effectiveConfig,
    org_slug: 'pju-geral',
    org_name: geralSheet.org_name,
    short_name: geralSheet.short_name,
    dailies_rules: geralSheet.configuration.dailies_rules,
    payroll_rules: { ...fixture.effectiveConfig.payroll_rules, ...geralSheet.configuration.payroll_rules },
    birth_allowance_rules: geralSheet.configuration.birth_allowance_rules,
    federal_min_basic_salary_reference: {
      versions: [{ valid_from: '2023-05-01', valid_to: null, amount: 718.58, source: 'Portaria 2100/2023' }],
    },
    org_capabilities: geralSheet.configuration.org_capabilities,
  });

  const engine = new AgencyCalculationEngine();
  const state: CalculatorState = {
    ...INITIAL_STATE,
    cargo: 'tecnico',
    padrao: 'A2',
    funcao: '0',
    mesRef: 'DEZEMBRO',
    anoRef: 2026,
    periodo: 2,
    tabelaPSS: '2026',
    tabelaIR: '2025_maio',
    auxAlimentacao: 1860.51,
    diariasQtd: 5,
    auxilioNatalidadeAtivo: true,
    auxilioNatalidadeQtd: 1,
    overtimeEntries: [{ id: 'he1', qtd50: 2, qtd100: 0, isEA: false, excluirIR: false, divisorMensal: 200 }],
  };

  const result = await engine.calculateTotal(mapStateToAgencyParams(state, 'pju-geral', geralConfig));
  assert.equal(result.breakdown.diariasBruto ?? 0, 0);
  assert.equal(result.breakdown.diariasValor ?? 0, 0);
  assert.equal(result.breakdown.auxilioNatalidade, 718.58);
  assert.ok((result.breakdown.heTotal ?? 0) > 0);
});

test('troca de órgão mantém IR e previdência por verba onde há cadastro e remove onde não há', () => {
  const state = { ...INITIAL_STATE, decimoIncidencias: { gaj: { ir: false } }, feriasIncidencias: { gaj: { ir: false } } };
  const rule = [{ ir: true, pss: true, reference: 'Synthetic fixture' }];
  const base = { bases: { salario: {}, funcoes: {} } } as unknown as CourtConfig;
  const kept = sanitizeStateForOrgSwitch(state, { ...base, creditIncidenceRules: { thirteenth: { gaj: rule }, vacation: { gaj: rule } } });
  assert.deepEqual([kept.nextState.decimoIncidencias, kept.nextState.feriasIncidencias], [state.decimoIncidencias, state.feriasIncidencias]);
  const removed = sanitizeStateForOrgSwitch(state, base);
  assert.deepEqual([removed.nextState.decimoIncidencias, removed.nextState.feriasIncidencias], [{}, {}]);
  assert.equal(removed.adjustments.filter(text => /^Alterações de IR/.test(text)).length, 2);
});
