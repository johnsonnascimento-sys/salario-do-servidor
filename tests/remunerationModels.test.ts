import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { resolveEffectiveConstitutionalCeiling } from '../src/services/config/constitutionalCeiling';
import { filterOrgCatalogItems } from '../src/services/config/orgCatalogService';
import type { EffectiveConfig } from '../src/services/config/types';
import type { AbateTetoMemory } from '../src/types/constitutionalCeiling';

const engine = new AgencyCalculationEngine();
const round = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

const FEDERAL_CEILING = 46366.19;
const CEILING_SOURCE = 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14520.htm';
const ABATE_SOURCE = 'https://atos.cnj.jus.br/atos/detalhar/178';
const SUBCAP_SOURCE = 'https://www.al.sp.gov.br/repositorio/legislacao/constituicao/1989/constituicao-0-05.10.1989.html';

export const makeBaseEffective = (overrides: Partial<EffectiveConfig> = {}): EffectiveConfig => ({
  org_slug: 'jmu',
  org_name: 'Justiça Militar da União',
  power_name: 'PJU',
  org_sphere: 'federal',
  org_branch: 'pju',
  org_status: 'active',
  salary_bases: {
    analista: { A1: 10000, C13: 15000 },
    tecnico: { A1: 6000 },
    funcoes: { '0': 0, fc1: 2000 },
  },
  career_catalog: {
    no_function_code: '0',
    no_function_label: 'Sem função',
    cargo_labels: { analista: 'Analista', tecnico: 'Técnico' },
  },
  payroll_rules: {
    gaj_rate: 1.4,
    specific_gratification_rate: 0.35,
    vr_rate_on_cj1: 0.065,
    month_day_divisor: 30,
    overtime_month_hours: 200, overtime_multipliers: { he50: 1.5, he100: 2 },
    transport_workdays: 22,
    transport_discount_rate: 0.06,
    irrf_top_rate: 0.275,
  },
  pss_tables: {
    '2026': {
      ceiling: 8475.55,
      rates: [{ min: 0, max: 100000, rate: 0.14 }],
    },
  },
  ir_deduction: {
    '2026': {
      deduction: 908.73,
      brackets: [{ min: 0, max: null, rate: 0.275, deduction: 908.73 }],
    },
  },
  dependent_deduction: 189.59,
  benefits: {
    auxilio_alimentacao: { '2026': 1400 },
    auxilio_preescolar: { '2026': 1200 },
  },
  cj1_integral_base: 10000,
  constitutional_ceiling_reference: {
    versions: [{ valid_from: '2025-02-01', valid_to: null, amount: FEDERAL_CEILING, source: CEILING_SOURCE }],
  },
  abate_teto_activation: {
    versions: [{ valid_from: '2026-11-01', valid_to: null, enabled: true }],
  },
  abate_teto_rules: {
    versions: [{
      valid_from: '2026-11-01',
      valid_to: null,
      source: ABATE_SOURCE,
      rubrics: {
        vencimento: { kind: 'monthly', provision: 'Art. 2º, I, a' },
        gaj: { kind: 'monthly', provision: 'Art. 2º, I, g' },
        fc: { kind: 'monthly', provision: 'Art. 2º, II, f' },
        aqTitulo: { kind: 'monthly', provision: 'Art. 2º, I, g' },
        aqTreino: { kind: 'monthly', provision: 'Art. 2º, I, g' },
        gratificacao: { kind: 'monthly', provision: 'Art. 2º, I, g' },
        vpni: { kind: 'monthly', provision: 'Art. 2º, I, c' },
        ats: { kind: 'monthly', provision: 'Art. 2º, I, c' },
        substituicao: { kind: 'monthly', provision: 'Art. 2º, II, c' },
        abono: { kind: 'excluded', provision: 'Art. 4º, IV' },
        auxAlimentacao: { kind: 'excluded', provision: 'Art. 4º, I, b' },
      },
    }],
  },
  ...overrides,
});

export const makeState = (patch: Partial<CalculatorState> = {}): CalculatorState => ({
  ...INITIAL_STATE,
  nome: 'SERVIDOR TESTE',
  mesRef: 'NOVEMBRO',
  anoRef: 2026,
  cargo: 'analista',
  padrao: 'A1',
  funcao: '0',
  tabelaPSS: '2026',
  tabelaIR: '2026',
  regimePrev: 'antigo',
  dependentes: 0,
  auxAlimentacao: 0,
  auxTransporteGasto: 0,
  ...patch,
});

const runTotal = (config: CourtConfig, state: CalculatorState, extraParams: Record<string, any> = {}) =>
  engine.calculateTotal({
    ...mapStateToAgencyParams(state, config.orgSlug || 'test', config),
    ...extraParams,
  });

test('activity_gratification: paridade estrita entre modelo omitido e explícito em JMU/CJF', async () => {
  for (const slug of ['jmu', 'cjf']) {
    const omittedConfig = mapEffectiveConfigToCourtConfig(makeBaseEffective({ org_slug: slug }));
    const explicitConfig = mapEffectiveConfigToCourtConfig(
      makeBaseEffective({
        org_slug: slug,
        remuneration_model: {
          type: 'activity_gratification',
          base_label: 'Vencimento Básico',
          gratification_label: 'GAJ',
        },
      }),
    );

    const state = makeState({
      tipoCalculo: 'jan',
      overtimeEntries: [{ id: 'he-1', qtd50: 4, qtd100: 2, isEA: false, excluirIR: false, usarSubstituicaoFuncao: false }],
    });

    const resOmitted = await runTotal(omittedConfig, state);
    const resExplicit = await runTotal(explicitConfig, state);

    assert.equal(resExplicit.breakdown.vencimento, 10000);
    assert.equal(resExplicit.breakdown.gaj, 14000);
    assert.equal(resExplicit.netSalary, resOmitted.netSalary);
    assert.equal(resExplicit.totalDeductions, resOmitted.totalDeductions);
    assert.equal(resExplicit.breakdown.pss, resOmitted.breakdown.pss);
    assert.equal(resExplicit.breakdown.irrf, resOmitted.breakdown.irrf);
    assert.equal(resExplicit.breakdown.feriasConstitucional, resOmitted.breakdown.feriasConstitucional);
    assert.equal(resExplicit.breakdown.gratificacaoNatalina, resOmitted.breakdown.gratificacaoNatalina);
    assert.equal(resExplicit.breakdown.heTotal, resOmitted.breakdown.heTotal);
    assert.equal(resExplicit.breakdown.remunerationModel.type, 'activity_gratification');
  }
});

test('subsidy: parcela única sem GAJ em base, 13º, férias, hora extra e abate-teto', async () => {
  const subsidyEffective = makeBaseEffective({
    org_slug: 'auditor-receita-exemplo',
    org_name: 'Carreira em Subsídio',
    power_name: 'EXECUTIVO',
    org_branch: 'executivo',
    salary_bases: {
      analista: { A1: 30000, C13: 50000 },
      tecnico: { A1: 15000 },
      funcoes: { '0': 0 },
    },
    remuneration_model: {
      type: 'subsidy',
      base_label: 'Subsídio',
    },
  });
  const config = mapEffectiveConfigToCourtConfig(subsidyEffective);

  const state = makeState({
    tipoCalculo: 'jan',
    overtimeEntries: [{ id: 'he-sub', qtd50: 2, qtd100: 0, isEA: false, excluirIR: false, usarSubstituicaoFuncao: false }],
  });
  const res = await runTotal(config, state);

  assert.equal(res.breakdown.vencimento, 30000);
  assert.equal(res.breakdown.gaj, 0);
  assert.equal(res.breakdown.base, 30000);
  assert.equal(res.breakdown.remunerationModel.type, 'subsidy');
  assert.equal(res.breakdown.remunerationModel.baseLabel, 'Subsídio');
  // Férias 1/3 sobre 30.000 = 10.000
  assert.equal(res.breakdown.feriasConstitucional, 10000);
  // 13º adiantamento (jan) = 15.000
  assert.equal(res.breakdown.gratificacaoNatalina, 15000);
  // Hora extra 50% (2h sobre 30.000 / 200 = 150/h * 1.5 * 2 = 450)
  assert.equal(res.breakdown.heTotal, 450);
  const heItems = res.breakdown.overtimeCalculatedEntries[0].composicaoBase;
  assert.equal(heItems.some((item: { key: string }) => item.key === 'gaj'), false);
  assert.equal(heItems.find((item: { key: string }) => item.key === 'vencimento')?.label, 'Subsídio');

  // Abate-teto com subsídio acima do teto STF (50.000 > 46.366,19)
  const overCapState = makeState({ padrao: 'C13' });
  const overCapRes = await runTotal(config, overCapState);
  const abate = overCapRes.breakdown.abateTeto as AbateTetoMemory;
  assert.equal(abate.status, 'ready');
  assert.equal(abate.amount, round(50000 - FEDERAL_CEILING));
  assert.equal(abate.components?.some((c) => c.code === 'gaj'), false);
  assert.equal(abate.components?.find((c) => c.code === 'vencimento')?.label, 'Subsídio');
  assert.equal(round(overCapRes.breakdown.pss), round(FEDERAL_CEILING * 0.14));
});

test('performance_points: pontos configuráveis, valor por cargo/padrão, reajuste e incidência PSS', async () => {
  const buildPointsConfig = (incidesOnPss: boolean) =>
    mapEffectiveConfigToCourtConfig(
      makeBaseEffective({
        org_slug: 'autarquia-federal-exemplo',
        org_name: 'Autarquia Federal Exemplo',
        power_name: 'EXECUTIVO',
        org_branch: 'executivo',
        adjustment_schedule: {
          '1': { date: '2026-01-01', percentage: 10, label: 'Reajuste 10%' },
        },
        remuneration_model: {
          type: 'performance_points',
          base_label: 'Vencimento Básico',
          gratification_label: 'GDPGPE',
          performance_points: {
            default_points: 80,
            min_points: 20,
            max_points: 100,
            point_value: 50,
            point_values_by_cargo: {
              analista: { A1: 100, C13: 150 },
              tecnico: 40,
            },
            apply_adjustment_schedule: true,
            incides_on_pss: incidesOnPss,
          },
        },
      }),
    );

  // Período 1 aplica 10% sobre Vencimento (10.000 -> 11.000) e sobre ponto (100 -> 110)
  const configPssTrue = buildPointsConfig(true);
  const resDefault = await runTotal(configPssTrue, makeState({ periodo: 1, tipoCalculo: 'jan' }));
  assert.equal(round(resDefault.breakdown.vencimento), 11000);
  // 80 pontos * 110 = 8.800
  assert.equal(resDefault.breakdown.gaj, 8800);
  assert.equal(resDefault.breakdown.remunerationModel.type, 'performance_points');
  assert.equal(resDefault.breakdown.remunerationModel.gratificationLabel, 'GDPGPE');
  assert.equal(resDefault.breakdown.remunerationModel.pointsApplied, 80);
  assert.equal(round(resDefault.breakdown.remunerationModel.pointValue), 110);
  // Base PSS = 11.000 + 8.800 = 19.800 (incidesOnPss = true)
  assert.equal(round(resDefault.breakdown.baseRpps), 19800);
  assert.equal(round(resDefault.breakdown.pss), round(19800 * 0.14));
  // Férias 1/3 sobre 19.800 = 6.600
  assert.equal(resDefault.breakdown.feriasConstitucional, 6600);
  // 13º (jan) = 9.900
  assert.equal(resDefault.breakdown.gratificacaoNatalina, 9900);

  // Override de pontos acima do máximo (150 -> clamp para 100 pontos * 110 = 11.000)
  const resClampedMax = await runTotal(configPssTrue, makeState({ periodo: 1 }), { performancePoints: 150 });
  assert.equal(resClampedMax.breakdown.remunerationModel.pointsApplied, 100);
  assert.equal(resClampedMax.breakdown.gaj, 11000);

  // Override abaixo do mínimo (5 -> clamp para 20 pontos * 44 = 880 para tecnico com ponto 40 * 1.10)
  const resTecnicoMin = await runTotal(
    configPssTrue,
    makeState({ periodo: 1, cargo: 'tecnico', padrao: 'A1' }),
    { performancePoints: 5 },
  );
  assert.equal(resTecnicoMin.breakdown.remunerationModel.pointsApplied, 20);
  assert.equal(resTecnicoMin.breakdown.gaj, 880);

  // Quando incidesOnPss = false, gratificação por pontos entra no IR/teto, mas não na base do RPPS
  const configPssFalse = buildPointsConfig(false);
  const resPssFalse = await runTotal(configPssFalse, makeState({ periodo: 1 }));
  assert.equal(resPssFalse.breakdown.gaj, 8800);
  assert.equal(round(resPssFalse.breakdown.baseRpps), 11000);
  assert.equal(round(resPssFalse.breakdown.pss), round(11000 * 0.14));

  // Abate-teto com performance_points respeita rótulo GDPGPE e incidência mista quando incidesOnPss = false
  const resOverCapPssTrue = await runTotal(configPssTrue, makeState({ periodo: 1, padrao: 'C13' }), {
    performancePoints: 100,
  });
  // Vencimento = 15000 * 1.1 = 16500; pontos = 100 * (150 * 1.1) = 16500 -> total 33000 (abaixo do teto)
  assert.equal((resOverCapPssTrue.breakdown.abateTeto as AbateTetoMemory).amount, 0);
});

test('ganchos estaduais: subteto remuneratório estadual e filtro da aba Estadual sem afetar PJU/JMU/CJF', async () => {
  const federalCeiling = resolveEffectiveConstitutionalCeiling(
    { versions: [{ valid_from: '2025-02-01', valid_to: null, amount: FEDERAL_CEILING, source: CEILING_SOURCE }] },
    undefined,
    2026,
    11,
  );
  assert.equal(federalCeiling?.amount, FEDERAL_CEILING);
  assert.equal(federalCeiling?.isSubcap, undefined);

  // Subteto de 90,25% do STF (ex.: Judiciário Estadual / MP Estadual)
  const pctSubcap = resolveEffectiveConstitutionalCeiling(
    { versions: [{ valid_from: '2025-02-01', valid_to: null, amount: FEDERAL_CEILING, source: CEILING_SOURCE }] },
    {
      sphere: 'estadual',
      power_scope: 'judiciario',
      versions: [
        {
          valid_from: '2025-02-01',
          valid_to: null,
          percentage_of_federal: 0.9025,
          label: 'Subteto Estadual (90,25% do STF)',
          source: SUBCAP_SOURCE,
        },
      ],
    },
    2026,
    11,
  );
  const expected9025 = Math.round(FEDERAL_CEILING * 0.9025 * 100) / 100;
  assert.equal(pctSubcap?.amount, expected9025);
  assert.equal(pctSubcap?.isSubcap, true);
  assert.equal(pctSubcap?.federalCeilingAmount, FEDERAL_CEILING);

  // Subteto por valor fixo (ex.: subsídio do Governador) nunca excede o teto federal
  const stateConfig = mapEffectiveConfigToCourtConfig(
    makeBaseEffective({
      org_slug: 'sefaz-sp',
      org_name: 'Secretaria da Fazenda do Estado de São Paulo',
      power_name: 'EXECUTIVO_SP',
      org_sphere: 'estadual',
      org_branch: 'estadual',
      salary_bases: {
        analista: { A1: 38000 },
        tecnico: { A1: 12000 },
        funcoes: { '0': 0 },
      },
      remuneration_model: { type: 'subsidy', base_label: 'Subsídio' },
      constitutional_ceiling_subcap: {
        sphere: 'estadual',
        power_scope: 'executivo',
        versions: [
          {
            valid_from: '2026-01-01',
            valid_to: null,
            amount: 34572.89,
            label: 'Subteto do Executivo Estadual (Subsídio do Governador)',
            source: SUBCAP_SOURCE,
          },
        ],
      },
    }),
  );

  const stateRes = await runTotal(stateConfig, makeState());
  const abate = stateRes.breakdown.abateTeto as AbateTetoMemory;
  assert.equal(abate.status, 'ready');
  assert.equal(abate.limit, 34572.89);
  assert.equal(abate.amount, round(38000 - 34572.89));

  // Aba Estadual filtra apenas sphere/branch estadual
  const items = [
    { org_slug: 'jmu', org_name: 'JMU', short_name: 'JMU', power_name: 'PJU', sphere: 'federal' as const, branch: 'pju', status: 'active' as const, display_order: 10 },
    { org_slug: 'sefaz-sp', org_name: 'SEFAZ-SP', short_name: 'SEFAZ-SP', power_name: 'EXECUTIVO_SP', sphere: 'estadual' as const, branch: 'estadual', status: 'coming_soon' as const, display_order: 901 },
  ];
  const stateFiltered = filterOrgCatalogItems(items, { branch: 'estadual' });
  assert.equal(stateFiltered.length, 1);
  assert.equal(stateFiltered[0].org_slug, 'sefaz-sp');
});
