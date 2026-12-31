import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
import path from 'node:path';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import type { EffectiveConfig } from '../src/services/config/types';
import { isVrAqPeriod, resolveOrgCapabilities } from '../src/services/config/orgCapabilities';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';
import { commissionAuditRows } from '../src/utils/commissionPresentation';
import { buildPayslipHeaderFields } from '../src/utils/exportHeader';
import { buildIrrfDetails, buildPssDetails, getBasicPayTaxDetails } from '../src/utils/payslipTaxDetails';
import { hydrateCalculatorState } from '../src/utils/calculatorState';
import { INITIAL_STATE, type CourtConfig } from '../src/types';
import { clearPresetFields } from '../src/components/Calculator/hooks/dynamicPresetHelpers';
import { getGratificationSelectionPatch } from '../src/utils/gratificationSelection';
import { FALLBACK_PUBLIC_ORG_CATALOG, listPublicOrgCatalog } from '../src/services/config/orgCatalogService';
import { pickPeriodFromScheduleByReference } from '../src/components/Calculator/referenceDateUtils';
import { validateCatalogSheet } from '../scripts/catalog/catalogSchema.mjs';

const mpuSheet = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'supabase/catalogs/mpu/mpu.json'), 'utf8')
);
const wave5Migration = fs.readFileSync(
  path.resolve(process.cwd(), 'supabase/migrations/20261216230000_mpu_wave5_gecc_and_dailies.sql'),
  'utf8'
);
const wave5GeccRule = JSON.parse(wave5Migration.split('$gecc$')[1]);
const wave5DailiesRule = JSON.parse(wave5Migration.split('$dailies$')[1]);
for (const version of wave5GeccRule.versions) {
  version.requireExceptionalAuthorization = true;
  for (const activity of version.activities) {
    if (activity.maxUnitsPerEntry !== undefined) {
      activity.maxUnitsPerContest = activity.maxUnitsPerEntry;
      activity.wholeUnits = ['mpu_examinador_objetiva', 'mpu_examinador_discursiva'].includes(activity.id);
      delete activity.maxUnitsPerEntry;
    }
  }
}
wave5DailiesRule.discount_rules.mandatory_benefit_discounts = true;
wave5DailiesRule.own_vehicle.require_air_cost_comparison = true;
wave5DailiesRule.ldo_cap.allocate_embarkation_by_day = true;

const GLOBAL_FIXTURE = {
  dependent_deduction: 189.59,
  rgps_tables: {
    versions: [
      {
        valid_from: '2025-01-01',
        valid_to: '2025-12-31',
        teto: 8157.41,
        faixas: [
          { ate: 1518.0, aliq: 0.075 },
          { ate: 2793.88, aliq: 0.09 },
          { ate: 4190.83, aliq: 0.12 },
          { ate: 8157.41, aliq: 0.14 },
        ],
        source: 'https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal',
      },
      {
        valid_from: '2026-01-01',
        valid_to: '2026-12-31',
        teto: 8475.55,
        faixas: [
          { ate: 1621.0, aliq: 0.075 },
          { ate: 2902.84, aliq: 0.09 },
          { ate: 4354.27, aliq: 0.12 },
          { ate: 8475.55, aliq: 0.14 },
        ],
        source: 'https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal',
      },
    ],
  },
  occupational_pay: {
    versions: [
      {
        valid_from: '2025-02-01',
        valid_to: null,
        rates: {
          minimum: 5,
          medium: 10,
          maximum: 20,
          xray: 10,
          ionizing_min: 5,
          ionizing_med: 10,
          ionizing_max: 20,
        },
        source: 'Lei nº 8.270/1991, art. 12, I e §§ 2º e 3º',
        ionizingSource: 'Lei nº 8.270/1991, art. 12, § 1º; Decreto nº 877/1993',
        pss: false as const,
        pssSource: 'Lei nº 10.887/2004, art. 4º, § 1º, VII e XXII',
        incomeTaxSource: 'Decreto nº 9.580/2018, art. 36; Lei nº 7.713/1988, art. 12-A',
        funprespSource: 'Lei nº 12.618/2012, art. 16, § 1º',
      },
    ],
  },
  periculosidade_pay: {
    versions: [
      {
        valid_from: '2025-02-01',
        valid_to: null,
        rates: { danger: 10 },
        source: 'Lei nº 8.270/1991, art. 12, II e § 3º',
        pss: false as const,
        pssSource: 'Lei nº 10.887/2004, art. 4º, § 1º, VII e § 2º, I',
        incomeTaxSource: 'Decreto nº 9.580/2018, art. 36',
        funprespSource: 'Lei nº 12.618/2012, art. 16, § 1º',
      },
    ],
  },
  constitutional_ceiling_reference: {
    versions: [
      {
        valid_from: '2025-02-01',
        valid_to: null,
        amount: 46366.19,
        source: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14520.htm',
      },
    ],
  },
  federal_max_basic_salary_reference: {
    versions: [
      {
        valid_from: '2026-04-01',
        valid_to: null,
        amount: 32504.91,
        source: 'https://in.gov.br/web/dou/-/portaria-sgp/mgi-n-3.887-de-6-de-maio-de-2026-704094312',
      },
    ],
  },
  pss_tables: {
    '2025': {
      ceiling: 8157.41,
      rates: [
        { min: 0, max: 1518.0, rate: 0.075 },
        { min: 1518.01, max: 2793.88, rate: 0.09 },
        { min: 2793.89, max: 4190.83, rate: 0.12 },
        { min: 4190.84, max: 8157.41, rate: 0.14 },
        { min: 8157.42, max: 13969.49, rate: 0.145 },
        { min: 13969.5, max: 27938.96, rate: 0.165 },
        { min: 27938.97, max: 54480.97, rate: 0.19 },
        { min: 54480.98, max: 999999999, rate: 0.22 },
      ],
    },
    '2026': {
      ceiling: 8475.55,
      rates: [
        { min: 0, max: 1621.0, rate: 0.075 },
        { min: 1621.01, max: 2902.84, rate: 0.09 },
        { min: 2902.85, max: 4354.27, rate: 0.12 },
        { min: 4354.28, max: 8475.55, rate: 0.14 },
        { min: 8475.56, max: 14514.3, rate: 0.145 },
        { min: 14514.31, max: 29028.58, rate: 0.165 },
        { min: 29028.59, max: 56605.73, rate: 0.19 },
        { min: 56605.74, max: 999999999, rate: 0.22 },
      ],
    },
  },
  ir_deduction: {
    '2025_maio': {
      deduction: 908.73,
      valid_from: '2025-05-01',
      valid_to: null,
      reference: 'Tabela IRRF vigente (teste MPU)',
      rra: { reductionApplicable: false, deductDependents: false, deductComplementaryPension: false },
      payroll: { simplifiedDeduction: 0, reductionApplicable: false },
      brackets: [
        { min: 0, max: 2259.2, rate: 0, deduction: 0 },
        { min: 2259.21, max: 2826.65, rate: 0.075, deduction: 169.44 },
        { min: 2826.66, max: 3751.05, rate: 0.15, deduction: 381.44 },
        { min: 3751.06, max: 4664.68, rate: 0.225, deduction: 662.77 },
        { min: 4664.69, max: null, rate: 0.275, deduction: 908.73 },
      ],
    },
  },
};

const buildMpuCourtConfig = (): CourtConfig => {
  const effective: EffectiveConfig = {
    org_slug: 'mpu',
    org_name: mpuSheet.org_name,
    org_short_name: mpuSheet.short_name,
    power_name: 'MPU',
    org_sphere: 'federal',
    org_branch: 'mpu',
    org_status: 'beta',
    org_description: mpuSheet.description,
    ...GLOBAL_FIXTURE,
    remuneration_model: {
      type: 'activity_gratification',
      base_label: 'Vencimento Básico',
      gratification_label: 'GAMPU',
      activity_gratification_rate: 1.4,
      round_base_before_gratification: true,
    },
    salary_bases: {
      analista: {
        C13: 9292.14, C12: 9021.5, C11: 8758.73, C10: 8503.62, C9: 8255.95,
        B8: 7810.73, B7: 7583.23, B6: 7362.37, B5: 7147.92, B4: 6939.75,
        A3: 6565.5, A2: 6374.26, A1: 6188.61,
      },
      tecnico: {
        C13: 5663.47, C12: 5498.51, C11: 5338.36, C10: 5182.88, C9: 5031.9,
        B8: 4760.56, B7: 4621.9, B6: 4487.29, B5: 4356.59, B4: 4229.69,
        A3: 4001.6, A2: 3885.06, A1: 3771.88,
      },
      funcoes: {
        fc1: 1215.34, fc2: 1413.14, fc3: 2015.66,
        cc1: 2683.4, cc2: 3846.25, cc3: 4249.91, cc4: 7143.98, cc5: 8822.98, cc6: 10029.93, cc7: 11322.6,
        cne: 11888.74,
      },
      funcoes_by_period: {
        '1': {
          fc1: 1312.57, fc2: 1526.19, fc3: 2176.91,
          cc1: 2898.07, cc2: 4153.94, cc3: 4589.90, cc4: 7715.50, cc5: 9528.81, cc6: 10832.33, cc7: 12228.40,
          cne: 12839.84,
        },
      },
    },
    adjustment_schedule: {
      '0': { date: '2025-02-01', percentage: 0, status: 'promulgated', vetoed: false },
      '1': { date: '2026-07-01', percentage: 0.08, status: 'promulgated', vetoed: false, status_source: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15373.htm' },
      '2': { date: '2027-07-01', percentage: 0.08, status: 'vetoed', vetoed: true, veto_reference: 'Veto nº 17/2026' },
      '3': { date: '2028-07-01', percentage: 0.08, status: 'vetoed', vetoed: true, veto_reference: 'Veto nº 17/2026' },
    },
    specific_gratification_rates: { gas_pesquisa: 0.25 },
    occupational_ceiling: {
      versions: [
        {
          valid_from: '2025-02-01',
          valid_to: null,
          source: 'Resolução CNMP nº 10/2006, art. 4º',
        },
      ],
    },
    periculosidade_activation: mpuSheet.configuration.periculosidade_activation,
    commission_rules: {
      enabled: mpuSheet.configuration.commission_rules?.enabled === true,
      dailies_fc: {
        valid_from: '2025-04-22',
        amount: 624.76,
        source: 'Portaria PGR/MPU nº 41/2014, Anexo I (redação Portaria PGR/MPU nº 28/2025)',
      },
      versions: [
        {
          valid_from: '2025-02-01',
          valid_to: '2026-06-30',
          cj_integral: {
            cc1: 4128.31, cc2: 5917.3, cc3: 6538.32, cc4: 10990.74,
            cc5: 13573.81, cc6: 15430.68, cc7: 17419.38, cne: 18290.37,
          },
          fc: { fc1: 1215.34, fc2: 1413.14, fc3: 2015.66 },
          cj_option_rate: 0.65,
          source: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14524.htm',
        },
        {
          valid_from: '2026-07-01',
          valid_to: null,
          cj_integral: {
            cc1: 4458.57, cc2: 6390.68, cc3: 7061.39, cc4: 11870.0,
            cc5: 14659.71, cc6: 16665.13, cc7: 18812.93, cne: 19753.6,
          },
          fc: { fc1: 1312.57, fc2: 1526.19, fc3: 2176.91 },
          cj_option_rate: 0.65,
          source: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/L15373.htm',
        },
      ],
    },
    adicional_noturno: mpuSheet.configuration.adicional_noturno,
    gecc_rules: {
      ...wave5GeccRule,
      enabled: mpuSheet.configuration.gecc_rules?.enabled === true,
    },
    dailies_rules: {
      ...wave5DailiesRule,
      enabled: mpuSheet.configuration.dailies_rules?.enabled === true,
    },
    health_plan_rules: {
      enabled: mpuSheet.configuration.health_plan_rules?.enabled === true,
      planName: 'Plan-Assiste (MPU)',
      versions: [
        {
          valid_from: '2026-04-01',
          valid_to: null,
          source: 'Boletim de Serviço do MPU de 08/04/2026 — Normas Complementares nº 47 e nº 49/2026',
          guarantorFundMonthly: 9.0,
          coparticipationBimonthlyLimitGeneral: 6183.0,
          coparticipationBimonthlyLimitSpecial: 30923.0,
          coparticipationLimitsEffectiveFrom: '2026-05-01',
          monthlyPayrollCap: {
            rate: 0.085, basis: 'holder_net_pay', label: '8,5% da remuneração líquida do titular',
          },
          ageBands: [
            { id: '00_18', label: '00–18', holderAndDependent: 222.11, specialBeneficiary: 756.04 },
            { id: '19_23', label: '19–23', holderAndDependent: 345.09, specialBeneficiary: 776.88 },
            { id: '24_28', label: '24–28', holderAndDependent: 477.28, specialBeneficiary: 890.58 },
            { id: '29_33', label: '29–33', holderAndDependent: 480.94, specialBeneficiary: 947.42 },
            { id: '34_38', label: '34–38', holderAndDependent: 504.81, specialBeneficiary: 1155.84 },
            { id: '39_43', label: '39–43', holderAndDependent: 556.21, specialBeneficiary: 1231.64 },
            { id: '44_48', label: '44–48', holderAndDependent: 605.75, specialBeneficiary: 1477.97 },
            { id: '49_53', label: '49–53', holderAndDependent: 776.63, specialBeneficiary: 1838.0 },
            { id: '54_58', label: '54–58', holderAndDependent: 837.06, specialBeneficiary: 2501.18 },
            { id: '59_plus', label: '59 ou +', holderAndDependent: 1070.18, specialBeneficiary: 2662.25 },
          ],
        },
      ],
    },
    housing_allowance_rules: {
      enabled: mpuSheet.configuration.housing_allowance_rules?.enabled === true,
      versions: [
        {
          valid_from: '2025-02-01',
          valid_to: null,
          source: 'Portaria PGR/MPU nº 7/2025 (Anexo I) · Portaria PGR/MPU nº 653/2013 · Lei nº 8.112/1990',
          rateOnCommissionCargo: 0.25,
          eligibleCargoCodes: ['cc4', 'cc5', 'cc6', 'cc7', 'cne'],
          hybridEnabled: true,
          defaultBusinessDays: 22,
          minimumGuaranteedCap: 1800,
          incidences: { ir: false, pss: false, funpresp: false, ceiling: false },
        },
      ],
    },
    payroll_rules: {
      gaj_rate: 1.4,
      specific_gratification_rate: 0.35,
      vr_rate_on_cj1: 0,
      month_day_divisor: 30,
      overtime_month_hours: 200, overtime_multipliers: { he50: 1.5, he100: 2 },
      transport_workdays: 22,
      transport_discount_rate: 0.06,
      irrf_top_rate: 0.275,
      ats_percentage_limit: 35,
      specific_gratification_pss_defaults: { gas: false, pericia: false, projeto: false },
    },
    aq_rules: {
      mode: 'percentage',
      old_system: { nenhum: 0, graduacao: 0.05, especializacao: 0.075, mestrado: 0.1, doutorado: 0.125, treinamento_120h: 0.025, treinamento_240h: 0.05 },
      new_system: {},
    },
    benefits: {
      auxilio_alimentacao: { '2024_fev01': 1393.1, '2025_fev01': 1460.4, '2025_abr01': 1784.42, '2026_fev06': 1860.51 },
      auxilio_preescolar: { '2024_fev01': 1178.82, '2025_fev01': 1235.77, '2026_fev06': 1288.47 },
    },
    career_catalog: {
      no_function_code: '0',
      no_function_label: 'Sem função',
      cargo_labels: { analista: 'Analista do MPU', tecnico: 'Técnico do MPU' },
    },
    org_capabilities: mpuSheet.configuration.org_capabilities,
  };
  return mapEffectiveConfigToCourtConfig(effective);
};

const mpuConfig = buildMpuCourtConfig();
const engine = new AgencyCalculationEngine();

// 1. Catalog schema & public catalog grouping
assert.deepEqual(validateCatalogSheet(mpuSheet, { expectedBranch: 'mpu', expectedSlug: 'mpu' }), []);
assert.match(mpuSheet.configuration.org_capabilities.overtime.normBadgePrefix, /Portaria PGR\/MPU nº 78\/2019/);
assert.match(mpuSheet.configuration.org_capabilities.overtime.helpNormReference, /Portaria PGR\/MPU nº 78\/2019/);
assert.doesNotMatch(mpuSheet.configuration.org_capabilities.overtime.normBadgePrefix, /707\/2006/);
assert.doesNotMatch(mpuSheet.configuration.org_capabilities.overtime.helpNormReference, /707\/2006/);
const fallbackMpu = FALLBACK_PUBLIC_ORG_CATALOG.find(item => item.org_slug === 'mpu');
assert.equal(fallbackMpu?.status, 'beta');
(globalThis as any).__supabaseMock = {
  from: () => ({
    select: async () => ({
      data: FALLBACK_PUBLIC_ORG_CATALOG,
      error: null,
    }),
  }),
};
const groupedCatalog = await listPublicOrgCatalog();
const mpuCard = groupedCatalog.find(item => item.org_slug === 'mpu');
assert.ok(mpuCard, 'MPU card must appear in grouped public catalog');
assert.equal(mpuCard.status, 'beta');
assert.equal(mpuCard.org_name, 'Ministério Público da União (MPM, MPF, MPT, MPDFT e CNMP)');
for (const alias of ['mpf', 'mpt', 'mpm', 'mpdft', 'cnmp']) {
  assert.ok(
    mpuCard.search_aliases?.some(entry => entry.toLowerCase().includes(alias)),
    `MPU card search_aliases must include ${alias}`
  );
}

// 2. Declarative capabilities for MPU
const mpuCaps = resolveOrgCapabilities(mpuConfig);
assert.equal(mpuCaps.aq.mode, 'percentage');
assert.equal(mpuCaps.aq.normativeProfile, 'mpu');
assert.deepEqual(mpuCaps.aq.trainingOptions.map(o => o.value), [0, 0.025, 0.05]);
assert.deepEqual(mpuCaps.specificGratification.options, ['gas', 'gas_pesquisa', 'pericia', 'projeto']);
assert.deepEqual(resolveOrgCapabilities({ ...mpuConfig, specificGratificationRates: undefined }).specificGratification.options, ['gas', 'pericia', 'projeto']);
assert.equal(mpuCaps.career.functionShortLabel, 'FC/CC');
assert.equal(isVrAqPeriod(0, mpuConfig), false);
assert.equal(isVrAqPeriod(1, mpuConfig), false);
assert.equal(isVrAqPeriod(3, mpuConfig), false);

// 3. VB + GAMPU (140%) in 04/2025 (periodo 0) and 07/2026 (periodo 1, +8% Lei 15.373/2026)
const runMpu = async (overrides: Partial<typeof INITIAL_STATE>) => {
  const state = hydrateCalculatorState({
    ...INITIAL_STATE,
    cargo: 'analista',
    padrao: 'C13',
    funcao: '0',
    tabelaPSS: '2026',
    tabelaIR: '2025_maio',
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
    auxAlimentacao: 1860.51,
    cotaPreEscolar: 1288.47,
    ...overrides,
  });
  const params = mapStateToAgencyParams(state, 'mpu', mpuConfig);
  const result = await engine.calculateTotal(params);
  const fullState = hydrateCalculatorState({
    ...state,
    vencimento: result.breakdown.vencimento || 0,
    gaj: result.breakdown.gaj || 0,
    funcaoValor: result.breakdown.funcaoValor || 0,
    aqTituloValor: result.breakdown.aqTitulo || 0,
    aqTreinoValor: result.breakdown.aqTreino || 0,
    gratEspecificaValor: result.breakdown.gratEspecifica || 0,
    pssMensal: result.pss,
    irMensal: result.ir,
    originRemuneration: result.breakdown.originRemuneration || 0,
    commissionMemory: result.breakdown.commissionMemory,
    remunerationModel: result.breakdown.remunerationModel,
    planoSaudeValor: result.breakdown.planoSaudeValor || 0,
    healthPlanMemory: result.breakdown.healthPlanMemory,
    auxilioMoradia: result.breakdown.auxilioMoradia || 0,
    housingAllowanceMemory: result.breakdown.housingAllowanceMemory,
    geccValor: result.breakdown.geccValor || 0,
    geccMemory: result.breakdown.geccMemory,
    diariasValorUnitario: result.breakdown.diariasValorUnitario || 0,
    diariasBruto: result.breakdown.diariasBruto || 0,
    diariasGlosa: result.breakdown.diariasGlosa || 0,
    diariasCorteLdo: result.breakdown.diariasCorteLdo || 0,
    diariasDescAlim: result.breakdown.diariasDescAlim || 0,
    diariasDescTransp: result.breakdown.diariasDescTransp || 0,
    diariasDescTranspRetorno: result.breakdown.diariasDescTranspRetorno || 0,
    diariasValorTotal: result.breakdown.diariasValor || 0,
    diariasVeiculoProprioKmConsiderado: result.breakdown.diariasVeiculoProprioKmConsiderado || 0,
    diariasVeiculoProprioValor: result.breakdown.diariasVeiculoProprioValor || 0,
  });
  return { result, state: fullState };
};

const analista2025 = await runMpu({ cargo: 'analista', padrao: 'C13', mesRef: 'ABRIL', anoRef: 2025, periodo: 0, tabelaPSS: '2025', auxAlimentacao: 1784.42 });
assert.equal(Math.round((analista2025.result.breakdown.vencimento ?? 0) * 100) / 100, 9292.14);
assert.equal(Math.round((analista2025.result.breakdown.gaj ?? 0) * 100) / 100, 13009.0);
assert.equal(analista2025.result.breakdown.remunerationModel?.gratificationLabel, 'GAMPU');

const analista2026 = await runMpu({ cargo: 'analista', padrao: 'C13', mesRef: 'JULHO', anoRef: 2026, periodo: 1 });
assert.equal(analista2026.result.breakdown.vencimento, 10035.51);
assert.equal(analista2026.result.breakdown.gaj, 14049.71);

// 3.1 Exact cent-level table for all 26 patterns (Lei 15.373/2026, Jul/2026)
const expectedJul2026: Record<'analista' | 'tecnico', Record<string, [number, number, number]>> = {
  analista: {
    A1: [6683.70, 9357.18, 16040.88], A2: [6884.20, 9637.88, 16522.08], A3: [7090.74, 9927.04, 17017.78],
    B4: [7494.93, 10492.90, 17987.83], B5: [7719.75, 10807.65, 18527.40], B6: [7951.36, 11131.90, 19083.26],
    B7: [8189.89, 11465.85, 19655.74], B8: [8435.59, 11809.83, 20245.42],
    C9: [8916.43, 12483.00, 21399.43], C10: [9183.91, 12857.47, 22041.38], C11: [9459.43, 13243.20, 22702.63],
    C12: [9743.22, 13640.51, 23383.73], C13: [10035.51, 14049.71, 24085.22],
  },
  tecnico: {
    A1: [4073.63, 5703.08, 9776.71], A2: [4195.86, 5874.20, 10070.06], A3: [4321.73, 6050.42, 10372.15],
    B4: [4568.07, 6395.30, 10963.37], B5: [4705.12, 6587.17, 11292.29], B6: [4846.27, 6784.78, 11631.05],
    B7: [4991.65, 6988.31, 11979.96], B8: [5141.40, 7197.96, 12339.36],
    C9: [5434.45, 7608.23, 13042.68], C10: [5597.51, 7836.51, 13434.02], C11: [5765.43, 8071.60, 13837.03],
    C12: [5938.39, 8313.75, 14252.14], C13: [6116.55, 8563.17, 14679.72],
  },
};
for (const [cargo, patterns] of Object.entries(expectedJul2026)) {
  for (const [padrao, [vb, gampu, base]] of Object.entries(patterns)) {
    const sim = await runMpu({ cargo, padrao, mesRef: 'JULHO', anoRef: 2026, periodo: 1 });
    assert.equal(sim.result.breakdown.vencimento, vb, `${cargo} ${padrao} VB`);
    assert.equal(sim.result.breakdown.gaj, gampu, `${cargo} ${padrao} GAMPU`);
    assert.equal(Math.round(((sim.result.breakdown.vencimento ?? 0) + (sim.result.breakdown.gaj ?? 0)) * 100) / 100, base, `${cargo} ${padrao} Base`);
  }
}

const tecnico2025 = await runMpu({ cargo: 'tecnico', padrao: 'A1', mesRef: 'ABRIL', anoRef: 2025, periodo: 0, tabelaPSS: '2025' });
assert.equal(Math.round((tecnico2025.result.breakdown.vencimento ?? 0) * 100) / 100, 3771.88);
assert.equal(Math.round((tecnico2025.result.breakdown.gaj ?? 0) * 100) / 100, 5280.63);

const tecnico2026 = await runMpu({ cargo: 'tecnico', padrao: 'A1', mesRef: 'JULHO', anoRef: 2026, periodo: 1 });
assert.equal(Math.round((tecnico2026.result.breakdown.vencimento ?? 0) * 100) / 100, 4073.63);
assert.equal(Math.round((tecnico2026.result.breakdown.gaj ?? 0) * 100) / 100, 5703.08);

// 4. AQ stays percentage-based in 2026+ and never prints LEI 15.292
const aqJul2026 = await runMpu({
  cargo: 'analista',
  padrao: 'C13',
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  aqTituloPerc: 0.125,
  aqTreinoPerc: 0.05,
  aqTituloVR: 5,
  aqTreinoVR: 0.6,
});
assert.equal(Math.round((aqJul2026.result.breakdown.aqTitulo ?? 0) * 100) / 100, 1254.44);
assert.equal(Math.round((aqJul2026.result.breakdown.aqTreino ?? 0) * 100) / 100, 501.78);
const aqRows = buildCalculatorResultRows(aqJul2026.state, mpuConfig, 'mpu').resultRows;
assert.ok(aqRows.some(r => r.label === 'ADICIONAL QUALIFICAÇÃO (TÍTULO)' && r.value === 1254.44));
assert.ok(aqRows.some(r => r.label === 'ADICIONAL QUALIFICAÇÃO (TREINAMENTO)' && r.value === 501.78));
assert.equal(aqRows.some(r => r.label.includes('15.292')), false);
const pssDetails = buildPssDetails(aqRows, aqJul2026.state);
const irDetails = buildIrrfDetails(aqRows, aqJul2026.state);
assert.equal([...pssDetails, ...irDetails].some(r => r.label.includes('15.292')), false);

// 5. Veto 17/2026 schedule behavior
const schedule = mpuConfig.adjustment_schedule!;
assert.equal(pickPeriodFromScheduleByReference(schedule, 2027, 7, false), 1);
assert.equal(pickPeriodFromScheduleByReference(schedule, 2027, 7, true), 2);
assert.equal(pickPeriodFromScheduleByReference(schedule, 2028, 7, false), 1);
assert.equal(pickPeriodFromScheduleByReference(schedule, 2028, 7, true), 3);

// 6. FC / CC labels & values
// Art. 6º da Portaria PGR/MPU nº 52/2024: bloquear graduação para Analista,
// inclusive para um valor herdado em uma simulação salva.
for (const aqTituloPerc of [0.05, 5]) {
  const analistaGraduacao = await runMpu({ cargo: 'analista', padrao: 'A1', aqTituloPerc, aqTreinoPerc: 0.025 });
  assert.equal(analistaGraduacao.result.breakdown.aqTitulo, 0);
  assert.equal(Math.round((analistaGraduacao.result.breakdown.aqTreino ?? 0) * 100), 16709);
  const tecnicoGraduacao = await runMpu({ cargo: 'tecnico', padrao: 'A1', aqTituloPerc });
  assert.equal(Math.round((tecnicoGraduacao.result.breakdown.aqTitulo ?? 0) * 100), 20368);
}

const expectedFuncoesJul2026: Record<string, number> = {
  fc1: 1312.57, fc2: 1526.19, fc3: 2176.91,
  cc1: 2898.07, cc2: 4153.94, cc3: 4589.90, cc4: 7715.50, cc5: 9528.81, cc6: 10832.33, cc7: 12228.40,
  cne: 12839.84,
};
for (const [funcao, expected] of Object.entries(expectedFuncoesJul2026)) {
  const sim = await runMpu({ cargo: 'analista', padrao: 'C13', funcao, mesRef: 'JULHO', anoRef: 2026, periodo: 1 });
  assert.equal(sim.result.breakdown.funcaoValor, expected, `${funcao} Jul/2026`);
}
const cneJul2026 = await runMpu({ cargo: 'analista', padrao: 'C13', funcao: 'cne', mesRef: 'JULHO', anoRef: 2026, periodo: 1 });
const cneRows = buildCalculatorResultRows(cneJul2026.state, mpuConfig, 'mpu').resultRows;
assert.ok(cneRows.some(r => r.label === 'CARGO DE NATUREZA ESPECIAL - CNE' && r.value === 12839.84));
const cneJul2027 = await runMpu({ cargo: 'analista', padrao: 'C13', funcao: 'cne', mesRef: 'JULHO', anoRef: 2027, periodo: 2 });
assert.equal(cneJul2027.result.breakdown.funcaoValor, 13867.03);

const cc7Jul2026 = await runMpu({ cargo: 'analista', padrao: 'C13', funcao: 'cc7', mesRef: 'JULHO', anoRef: 2026, periodo: 1 });
assert.equal(cc7Jul2026.result.breakdown.funcaoValor, 12228.40);
const cc7Rows = buildCalculatorResultRows(cc7Jul2026.state, mpuConfig, 'mpu').resultRows;
assert.ok(cc7Rows.some(r => r.label === 'CARGO EM COMISSÃO - CC7'));
const basicTaxDetails = getBasicPayTaxDetails(cc7Rows, cc7Jul2026.state, mpuConfig.remunerationModel, mpuCaps.career.functionShortLabel);
assert.ok(basicTaxDetails.some(item => item.label === 'FC/CC'));

// 7. Specific gratifications: GAS, Pericia, Projeto (35%, PSS false default)
for (const grat of ['gas', 'pericia', 'projeto'] as const) {
  const patch = getGratificationSelectionPatch(grat, mpuConfig);
  assert.equal(patch.gratEspecificaTipo, grat);
  assert.equal(patch.incidirPSSGrat, false);
  const sim = await runMpu({
    cargo: 'analista',
    padrao: 'C13',
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
    gratEspecificaTipo: grat,
    incidirPSSGrat: false,
  });
  assert.equal(Math.round((sim.result.breakdown.gratEspecifica ?? 0) * 100) / 100, 3512.43);
  const rows = buildCalculatorResultRows(sim.state, mpuConfig, 'mpu').resultRows;
  if (grat === 'pericia') assert.ok(rows.some(r => r.label === 'GRATIFICAÇÃO DE PERÍCIA'));
  if (grat === 'projeto') assert.ok(rows.some(r => r.label === 'GRATIFICAÇÃO DE PROJETO'));
  if (grat === 'gas') assert.ok(rows.some(r => r.label === 'GRATIFICAÇÃO DE ATIVIDADE DE SEGURANÇA (GAS)'));
}

const gasPesquisaPatch = getGratificationSelectionPatch('gas_pesquisa', mpuConfig);
assert.deepEqual(gasPesquisaPatch, { gratEspecificaTipo: 'gas_pesquisa', incidirPSSGrat: false });
const gasPesquisa2026 = await runMpu({ ...gasPesquisaPatch, cargo: 'tecnico', padrao: 'A1', mesRef: 'JULHO', anoRef: 2026, periodo: 1 });
assert.equal(gasPesquisa2026.result.breakdown.gratEspecifica, 1018.41);
const gasPesquisaRows = buildCalculatorResultRows(gasPesquisa2026.state, mpuConfig, 'mpu').resultRows;
assert.ok(gasPesquisaRows.some(row => row.label === 'GAS — PESQUISA E ANÁLISE DE INFORMAÇÕES'));
const gasPesquisa2025 = await runMpu({ ...gasPesquisaPatch, cargo: 'tecnico', padrao: 'A1', mesRef: 'ABRIL', anoRef: 2025, periodo: 0, tabelaPSS: '2025' });
assert.equal(gasPesquisa2025.result.breakdown.gratEspecifica, 942.97);

// Portaria PGR/MPU nº 90/2019: Perícia (35%) é exclusiva de Analista (zerada para Técnico).
const periciaTecnico = await runMpu({
  cargo: 'tecnico',
  padrao: 'C13',
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  gratEspecificaTipo: 'pericia',
  incidirPSSGrat: false,
});
assert.equal(periciaTecnico.result.breakdown.gratEspecifica, 0);

// Guarda de AQ de graduação (5%) para Analista na base de Hora Extra (overtimeCalculations).
const heAnalistaGrad = await runMpu({
  cargo: 'analista',
  padrao: 'A1',
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  aqTituloPerc: 0.05,
  overtimeEntries: [{ id: 'he-aq', qtd50: 1, qtd100: 0, divisor: 200, isEA: false, excluirIR: false, usarSubstituicaoFuncao: false }],
});
assert.equal(heAnalistaGrad.result.breakdown.heTotal, 120.31);

// 8. PJU non-regression: VR AQ still applies when periodo >= 1 and default rounding stays off
const pjuConfig: CourtConfig = {
  ...mpuConfig,
  orgSlug: 'pju-geral',
  powerName: 'PJU',
  remunerationModel: { type: 'activity_gratification', baseLabel: 'Vencimento Básico', gratificationLabel: 'GAJ', activityGratificationRate: 1.4, roundBaseBeforeGratification: false },
  aqRules: { mode: 'pju_vr_transition', oldSystem: {}, newSystem: {} },
  values: { ...mpuConfig.values, cj1_integral_base: 10990.74 },
  payrollRules: { ...mpuConfig.payrollRules!, vrRateOnCj1: 0.065 },
  capabilities: {
    ...mpuConfig.capabilities,
    aq: { mode: 'pju_vr_transition', normativeProfile: 'pju' },
    specificGratification: { options: ['gae', 'gas'], normativeProfile: 'pju' },
  },
};
assert.equal(isVrAqPeriod(1, pjuConfig), true);
assert.deepEqual(resolveOrgCapabilities(pjuConfig).specificGratification.options, ['gae', 'gas']);
assert.deepEqual(getGratificationSelectionPatch('gas_pesquisa', pjuConfig), {});
const pjuBase = await engine.calculateTotal(mapStateToAgencyParams(hydrateCalculatorState({
  ...INITIAL_STATE,
  cargo: 'analista',
  padrao: 'C13',
  funcao: '0',
  periodo: 1,
  mesRef: 'JULHO',
  anoRef: 2026,
  tabelaPSS: '2026',
  tabelaIR: '2025_maio',
  aqTituloVR: 5,
  aqTreinoVR: 0.6,
}), 'pju-geral', pjuConfig));
assert.ok((pjuBase.breakdown.aqTitulo ?? 0) > 3000, 'PJU periodo >= 1 must keep VR-based AQ');

// 9. Onda 2 MPU: Insalubridade, Periculosidade, Irradiação Ionizante, Raios X e Inacumulabilidade estrita
assert.equal(mpuCaps.occupationalPay.ionizingRadiationEnabled, true);
assert.equal(mpuCaps.occupationalPay.inaccumulableOccupationalModalities, true);
assert.equal(mpuCaps.occupationalPay.dangerPayNormativeProfile, 'mpu');
assert.equal(mpuCaps.nightShiftHelp.normProfile, 'mpu');
assert.deepEqual(mpuCaps.overtime.weeklyHoursPresets.map(p => [p.hours, p.divisor]), [[40, 200], [30, 150], [20, 100]]);
assert.equal(resolveOrgCapabilities({ ...mpuConfig, capabilities: undefined }).occupationalPay.inaccumulableOccupationalModalities, false);

const mpuBaselineJul2026 = await runMpu({ cargo: 'analista', padrao: 'C13', mesRef: 'JULHO', anoRef: 2026, periodo: 1 });
const occModalities: Array<[string, number, string]> = [
  ['minimum', 501.78, 'ADICIONAL DE INSALUBRIDADE'],
  ['medium', 1003.55, 'ADICIONAL DE INSALUBRIDADE'],
  ['maximum', 2007.10, 'ADICIONAL DE INSALUBRIDADE'],
  ['xray', 1003.55, 'GRATIFICAÇÃO POR TRABALHOS COM RAIOS X OU SUBSTÂNCIAS RADIOATIVAS'],
  ['ionizing_min', 501.78, 'ADICIONAL DE IRRADIAÇÃO IONIZANTE'],
  ['ionizing_med', 1003.55, 'ADICIONAL DE IRRADIAÇÃO IONIZANTE'],
  ['ionizing_max', 2007.10, 'ADICIONAL DE IRRADIAÇÃO IONIZANTE'],
];
for (const [modality, expectedAmount, expectedLabel] of occModalities) {
  const sim = await runMpu({
    cargo: 'analista',
    padrao: 'C13',
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
    occupationalPayEntries: [{ id: `occ-${modality}`, modality: modality as any, basicSalary: 10035.51 }],
  });
  const mem = sim.result.breakdown.occupationalPayMemory;
  assert.equal(mem?.status, 'ready', `${modality} must be ready (${mem?.status === 'pending' ? mem.reason : ''})`);
  assert.equal(mem.amount, expectedAmount, `${modality} amount`);
  assert.equal(sim.result.breakdown.pss, mpuBaselineJul2026.result.breakdown.pss, `${modality} must not change PSS`);
  assert.ok((sim.result.breakdown.irrf ?? 0) > (mpuBaselineJul2026.result.breakdown.irrf ?? 0), `${modality} must increase IR`);
  const rows = buildCalculatorResultRows(
    { ...sim.state, occupationalPayMemories: sim.result.breakdown.occupationalPayMemories },
    mpuConfig,
    'mpu'
  ).resultRows;
  assert.ok(rows.some(r => r.label === expectedLabel && r.value === expectedAmount), `${modality} row missing`);
}

// Periculosidade no MPU (10% sobre VB Analista C13 = 1003.55)
const dangerMpu = await runMpu({
  cargo: 'analista',
  padrao: 'C13',
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  occupationalPayEntries: [{ id: 'occ-danger', modality: 'danger', basicSalary: 10035.51, dangerNoPssOption: true }],
});
assert.equal(dangerMpu.result.breakdown.occupationalPayMemory?.status, 'ready');
assert.equal(dangerMpu.result.breakdown.occupationalPayMemory?.amount, 1003.55);
assert.equal(dangerMpu.result.breakdown.pss, mpuBaselineJul2026.result.breakdown.pss);
const dangerRows = buildCalculatorResultRows(
  { ...dangerMpu.state, occupationalPayMemories: dangerMpu.result.breakdown.occupationalPayMemories },
  mpuConfig,
  'mpu'
).resultRows;
assert.ok(dangerRows.some(r => r.label === 'ADICIONAL DE PERICULOSIDADE' && r.value === 1003.55));

// Inacumulabilidade estrita no MPU (mesma competência bloqueia; competências distintas permitem)
const inaccumPairs: Array<[string, string]> = [
  ['minimum', 'danger'],
  ['minimum', 'xray'],
  ['medium', 'ionizing_med'],
  ['danger', 'xray'],
  ['danger', 'ionizing_max'],
];
for (const [m1, m2] of inaccumPairs) {
  const conflict = await runMpu({
    cargo: 'analista',
    padrao: 'C13',
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
    occupationalPayEntries: [
      { id: 'e1', modality: m1 as any, basicSalary: 10035.51, ...(m1 === 'danger' ? { dangerNoPssOption: true } : {}) },
      { id: 'e2', modality: m2 as any, basicSalary: 10035.51, ...(m2 === 'danger' ? { dangerNoPssOption: true } : {}) },
    ],
  });
  assert.equal(conflict.result.breakdown.occupationalPayMemory?.status, 'pending', `${m1}+${m2} must conflict`);
  assert.match(conflict.result.breakdown.occupationalPayMemory?.reason ?? '', /inacumuláveis|mesma competência/i);
}

// Rubrica manual de irradiação ionizante também bloqueia duplicidade/acúmulo no MPU
const manualIonizingConflict = await runMpu({
  cargo: 'analista',
  padrao: 'C13',
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  occupationalPayEntries: [{ id: 'occ-ion', modality: 'ionizing_med', basicSalary: 10035.51 }],
  rubricasExtras: [{ id: 'm1', descricao: 'Adicional de Irradiação Ionizante', valor: 500, tipo: 'C', incideIR: true, incidePSS: false, isEA: false, pssCompetenciaSeparada: false }],
});
assert.equal(manualIonizingConflict.result.breakdown.occupationalPayMemory?.status, 'pending');

// Competências distintas (RRA 2025-10 + Periculosidade em 2026-07) são permitidas
const distinctCompetences = await runMpu({
  cargo: 'analista',
  padrao: 'C13',
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  occupationalPayEntries: [
    { id: 'e-rra', modality: 'ionizing_med', basicSalary: 10035.51, tax: 'rra', competenciasEA: ['2025-10'] },
    { id: 'e-cur', modality: 'danger', basicSalary: 10035.51, dangerNoPssOption: true },
  ],
});
assert.equal(distinctCompetences.result.breakdown.occupationalPayMemories?.every(m => m.status === 'ready'), true);

// 10. Onda 2 MPU: Adicional Noturno ordinário e Hora Extra Noturna (divisores 200, 150, 100 + alerta FC/CC/CNE + guarda AQ)
for (const divisor of [200, 150, 100]) {
  const ns = await runMpu({
    cargo: 'analista',
    padrao: 'C13',
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
    nightShiftEntries: [{ id: `ns-${divisor}`, horasRelogio: 7, divisor, isEA: false, excluirIR: false }],
  });
  // Base Analista C13 Jul/2026 = 10035.51 + 14049.71 = 24085.22; 7h relógio = 8h computadas
  const expectedNs = Math.round((24085.22 / divisor) * 0.25 * 8 * 100) / 100;
  assert.equal(ns.result.breakdown.adicionalNoturnoTotal, expectedNs, `Adicional Noturno divisor ${divisor}`);
  assert.equal(ns.result.breakdown.pss, mpuBaselineJul2026.result.breakdown.pss, `Adicional Noturno divisor ${divisor} no PSS`);
  assert.equal(ns.result.breakdown.nightShiftCalculatedEntries?.[0].inelegivelPorFuncao, false);

  const heNot = await runMpu({
    cargo: 'analista',
    padrao: 'C13',
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
    overtimeEntries: [{ id: `he-not-${divisor}`, qtd50: 0, qtd100: 0, incluirNoturno: true, qtd50Noturna: 7, qtd100Noturna: 0, divisor, isEA: false, excluirIR: false }],
  });
  const expectedHeNot = Math.round((24085.22 / divisor) * 1.5 * 1.25 * 8 * 100) / 100;
  assert.equal(heNot.result.breakdown.heTotal, expectedHeNot, `HE Noturna divisor ${divisor}`);
}

// Ocupante de FC/CC/CNE recebe aviso informativo sem travar cálculo noturno
for (const funcao of ['fc1', 'cc4', 'cne']) {
  const nsCommission = await runMpu({
    cargo: 'analista',
    padrao: 'C13',
    funcao,
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
    nightShiftEntries: [{ id: `ns-${funcao}`, horasRelogio: 7, divisor: 200, isEA: false, excluirIR: false }],
  });
  assert.equal(nsCommission.result.breakdown.nightShiftCalculatedEntries?.[0].inelegivelPorFuncao, true);
  assert.ok((nsCommission.result.breakdown.adicionalNoturnoTotal ?? 0) > 0);
}

// Guarda de AQ de graduação (5%) para Analista: PSS, IRRF, Adicional Noturno e HE permanecem idênticos ao Analista sem AQ
const analistaNoAq = await runMpu({
  cargo: 'analista',
  padrao: 'A1',
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  aqTituloPerc: 0,
  nightShiftEntries: [{ id: 'ns-aq', horasRelogio: 7, divisor: 200, isEA: false, excluirIR: false }],
  overtimeEntries: [{ id: 'he-aq', qtd50: 1, qtd100: 0, incluirNoturno: true, qtd50Noturna: 3.5, qtd100Noturna: 0, divisor: 200, isEA: false, excluirIR: false }],
});
const analistaGradAq = await runMpu({
  cargo: 'analista',
  padrao: 'A1',
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  aqTituloPerc: 0.05,
  nightShiftEntries: [{ id: 'ns-aq', horasRelogio: 7, divisor: 200, isEA: false, excluirIR: false }],
  overtimeEntries: [{ id: 'he-aq', qtd50: 1, qtd100: 0, incluirNoturno: true, qtd50Noturna: 3.5, qtd100Noturna: 0, divisor: 200, isEA: false, excluirIR: false }],
});
assert.equal(analistaGradAq.result.breakdown.aqTitulo, 0);
assert.equal(analistaGradAq.result.breakdown.pss, analistaNoAq.result.breakdown.pss, 'Analista 5% AQ must not change PSS');
assert.equal(analistaGradAq.result.breakdown.irrf, analistaNoAq.result.breakdown.irrf, 'Analista 5% AQ must not change IRRF');
assert.equal(analistaGradAq.result.breakdown.adicionalNoturnoTotal, analistaNoAq.result.breakdown.adicionalNoturnoTotal);
assert.equal(analistaGradAq.result.breakdown.heTotal, analistaNoAq.result.breakdown.heTotal);

// 11. Onda 3 MPU: Perfis de Comissão (CC-1..CC-7 e CNE sem vínculo efetivo, RGPS, Auxílio-Transporte e opção de 65%)
// 11.1 Exclusive CC/CNE sem vínculo em 07/2025 (Lei 14.524/2023) e 07/2026 (Lei 15.373/2026)
const cc4SemVinculo2025 = await runMpu({
  mesRef: 'JULHO',
  anoRef: 2025,
  periodo: 0,
  funcao: 'cc4',
  cargo: 'analista',
  padrao: 'C13',
  aqTituloPerc: 0.1,
  gratEspecificaTipo: 'gas',
  gratEspecificaValor: 1000,
  commissionProfile: { kind: 'exclusive_cj' },
});
assert.equal(cc4SemVinculo2025.result.breakdown.funcaoValor, 10990.74);
assert.equal(cc4SemVinculo2025.result.breakdown.vencimento, 0);
assert.equal(cc4SemVinculo2025.result.breakdown.gaj, 0);
assert.equal(cc4SemVinculo2025.result.breakdown.aqTitulo, 0);
assert.equal(cc4SemVinculo2025.result.breakdown.gratEspecifica, 0);
assert.equal(cc4SemVinculo2025.result.breakdown.pss, 0);
assert.equal(cc4SemVinculo2025.result.breakdown.funpresp, 0);
assert.equal(cc4SemVinculo2025.result.breakdown.inss, 951.63); // teto 2025 (R$ 8.157,41)
assert.ok((cc4SemVinculo2025.result.breakdown.irrf ?? 0) > 0);

const cneSemVinculo2026 = await runMpu({
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  funcao: 'cne',
  auxTransporteGasto: 1200,
  commissionProfile: { kind: 'exclusive_cj' },
});
assert.equal(cneSemVinculo2026.result.breakdown.funcaoValor, 19753.60);
assert.equal(cneSemVinculo2026.result.breakdown.pss, 0);
assert.equal(cneSemVinculo2026.result.breakdown.funpresp, 0);
assert.equal(cneSemVinculo2026.result.breakdown.inss, 988.09); // teto 2026 (R$ 8.475,55)
// Portaria PGR/MPU 350/2010 + 151/2024: 6% sobre CNE integral proporcional a 22 dias = (19753.60 / 30 * 22) * 0.06
assert.equal(cneSemVinculo2026.result.breakdown.auxTransporteDebito, 869.16);
assert.equal(cneSemVinculo2026.result.breakdown.auxTransporte, 1200);

// CC-1 em jul/2026 com Auxílio-Transporte positivo
const cc1Transporte = await runMpu({
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  funcao: 'cc1',
  auxTransporteGasto: 400,
  commissionProfile: { kind: 'exclusive_cj' },
});
assert.equal(cc1Transporte.result.breakdown.funcaoValor, 4458.57);
// (4458.57 / 30 * 22) * 0.06 = 196.18
assert.equal(cc1Transporte.result.breakdown.auxTransporteDebito, 196.18);
assert.equal(cc1Transporte.result.breakdown.auxTransporte, 400);

// Rejeita FC para quem não possui vínculo efetivo
await assert.rejects(
  () => runMpu({
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
    funcao: 'fc2',
    commissionProfile: { kind: 'exclusive_cj' },
  }),
  /função comissionada exige cargo efetivo/
);

// 11.2 Cedido/Requisitado de fora do MPU (external): opção 65% (sem teto 75%), integral e FC
const cneOpcao65 = await runMpu({
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  funcao: 'cne',
  commissionProfile: {
    kind: 'external',
    originLink: 'statutory',
    pensionRegime: 'rpps',
    cjOption: 'effective_plus_65',
    payment: 'origin',
    withholdingMonthly: 0,
  },
});
assert.equal(cneOpcao65.result.breakdown.funcaoValor, 12839.84); // 65% exato da Lei 15.373/2026 (Anexo IV)
assert.equal(cneOpcao65.result.breakdown.commissionMemory?.rate, 0.65);

const cc7Opcao65 = await runMpu({
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  funcao: 'cc7',
  commissionProfile: {
    kind: 'external',
    originLink: 'statutory',
    pensionRegime: 'rpps',
    cjOption: 'effective_plus_65',
    payment: 'judiciary',
    originRemuneration: 12000,
    withholdingMonthly: 1500,
  },
});
assert.equal(cc7Opcao65.result.breakdown.funcaoValor, 12228.40);
assert.equal(cc7Opcao65.result.breakdown.originRemuneration, 12000);
assert.equal(cc7Opcao65.result.breakdown.pss, 1500);

const fc3Cedido = await runMpu({
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  funcao: 'fc3',
  commissionProfile: {
    kind: 'external',
    originLink: 'public_employee',
    pensionRegime: 'rgps',
    payment: 'origin',
    withholdingMonthly: 180,
  },
});
assert.equal(fc3Cedido.result.breakdown.funcaoValor, 2176.91);
assert.equal(fc3Cedido.result.breakdown.inss, 180);

// Campo opcional cjOptionCapRate quando parametrizado (ausente no MPU -> 65% sem trava)
const cappedConfig: CourtConfig = {
  ...mpuConfig,
  commission: {
    ...mpuConfig.commission!,
    versions: mpuConfig.commission!.versions.map(v => ({ ...v, cjOptionCapRate: 0.60 })),
  },
};
const cappedParams = mapStateToAgencyParams(
  hydrateCalculatorState({
    ...INITIAL_STATE,
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
    tabelaIR: '2025_maio',
    funcao: 'cc4',
    commissionProfile: {
      kind: 'external',
      originLink: 'statutory',
      pensionRegime: 'rpps',
      cjOption: 'effective_plus_65',
      payment: 'origin',
      withholdingMonthly: 0,
    },
  }),
  'mpu',
  cappedConfig
);
const cappedCalc = await engine.calculateTotal(cappedParams);
assert.equal(cappedCalc.breakdown.commissionMemory?.rate, 0.60);
assert.equal(cappedCalc.breakdown.funcaoValor, Math.round(11870.0 * 0.60 * 100) / 100);

// 11.3 Apresentação e cabeçalho de exportação para perfis de comissão do MPU
const cneExclusiveRows = buildCalculatorResultRows(cneSemVinculo2026.state, mpuConfig, 'mpu').resultRows;
assert.ok(cneExclusiveRows.some(r => r.label === 'CARGO DE NATUREZA ESPECIAL INTEGRAL - CNE' && r.value === 19753.60));
const cc7ExternalRows = buildCalculatorResultRows(cc7Opcao65.state, mpuConfig, 'mpu').resultRows;
assert.ok(cc7ExternalRows.some(r => r.label === 'REMUNERAÇÃO DE ORIGEM PAGA PELO MPU' && r.value === 12000));
const commissionAudit = commissionAuditRows(cc7Opcao65.state, mpuConfig);
assert.ok(commissionAudit.some(([k, v]) => k === 'Vínculo funcional' && v === 'Vínculo público fora das carreiras do MPU'));
assert.ok(commissionAudit.some(([k]) => k === 'Retribuição paga na folha do MPU'));
const commissionExportHeader = buildPayslipHeaderFields(cc7Opcao65.state, mpuConfig);
assert.ok(commissionExportHeader.some(([k, v]) => k === 'Vínculo' && v === 'Cargo efetivo ou emprego público fora do MPU'));
assert.ok(commissionExportHeader.some(([k, v]) => k === 'Função / CC' && v === 'CC7'));

// 12. Onda 4 MPU: Plan-Assiste (abril/2026) e Auxílio-Moradia Híbrido
assert.equal(mpuCaps.healthPlan.normativeProfile, 'mpu');
assert.equal(mpuCaps.healthPlan.planName, 'Plan-Assiste (MPU)');
assert.equal(mpuCaps.housingAllowance.normativeProfile, 'mpu');

const wave4Mpu = await runMpu({
  cargo: 'analista',
  padrao: 'C13',
  funcao: 'cc4',
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  planoSaudeAtivo: true,
  planoSaudeInput: {
    incluirTitular: true,
    faixaTitular: '49_53',
    dependentesPorFaixa: { '00_18': 1 },
    especiaisPorFaixa: { '59_plus': 1 },
    coparticipacaoMensal: 0,

  },
  auxilioMoradiaAtivo: true,
  auxilioMoradiaInput: {
    modalidade: 'hibrido',
    cargoReferencia: '',
    despesaComprovada: 2000,
    diasPresenciais: 11,
    diasUteisMes: 22,
    semImovelOuAcumulacao: true,
  },
});
// Plan-Assiste: 776.63 + 222.11 + 2662.25 + 9.00 = 3669.99, sem corte sobre contribuições e fundo
assert.equal(wave4Mpu.result.breakdown.planoSaudeValor, 3669.99);
assert.equal(wave4Mpu.result.breakdown.healthPlanMemory?.capApplied, false);
// Auxílio-Moradia híbrido CC-4 jul/2026: 11/22 * (25% * 11870.00) = 1483.75
assert.equal(wave4Mpu.result.breakdown.auxilioMoradia, 1483.75);
// Não altera PSS nem IRRF do servidor com mesma base
const cc4SemOnda4 = await runMpu({ cargo: 'analista', padrao: 'C13', funcao: 'cc4', mesRef: 'JULHO', anoRef: 2026, periodo: 1 });
assert.equal(wave4Mpu.result.breakdown.pss, cc4SemOnda4.result.breakdown.pss);
assert.equal(wave4Mpu.result.breakdown.irrf, cc4SemOnda4.result.breakdown.irrf);
const wave4Rows = buildCalculatorResultRows(wave4Mpu.state, mpuConfig, 'mpu').resultRows;
assert.ok(wave4Rows.some(r => r.label === 'AUXÍLIO-MORADIA' && r.type === 'C' && r.value === 1483.75));
assert.ok(wave4Rows.some(r => r.label === 'PLAN-ASSISTE (MPU)' && r.type === 'D' && r.value === 3669.99));

// Não regressão no PJU: sem healthPlan/housingAllowance habilitados
const pjuNoWave4Config: CourtConfig = {
  ...pjuConfig,
  healthPlan: undefined,
  housingAllowance: undefined,
  capabilities: {
    ...pjuConfig.capabilities,
    healthPlan: undefined,
    housingAllowance: undefined,
  },
};
assert.equal(resolveOrgCapabilities(pjuNoWave4Config).healthPlan.normativeProfile, 'generic');
assert.equal(resolveOrgCapabilities(pjuNoWave4Config).housingAllowance.normativeProfile, 'generic');

// 13. Onda 5 MPU: GECC (Portaria PGR/MPU nº 652/2012 e nº 170/2024) e Diárias / Veículo Próprio (Portaria PGR/MPU nº 41/2014 e nº 28/2025)
assert.equal(mpuCaps.gecc.normativeProfile, 'mpu');
assert.match(mpuCaps.gecc.normBadge, /Portaria PGR\/MPU nº 652\/2012/);
assert.equal(mpuCaps.dailies.enabled, true);
assert.equal(mpuCaps.dailies.normProfile, 'mpu');
assert.equal(mpuCaps.dailies.defaultAssistedAuthority, 'pgr_subprocurador');

// 13.1 GECC MPU: Anexo III (0,68%..1,54% presencial / 0,34%..0,77% EAD) + Anexo IV (questões e limites)
const geccMpuInstrutor = await runMpu({
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  geccEntries: [
    { id: 'g1', activityId: 'mpu_instrutor_presencial', educationLevelId: 'pos_doutorado', hours: 10, planningPercent: 30 },
    { id: 'g2', activityId: 'mpu_tutor_ead', educationLevelId: 'graduacao', hours: 4, planningPercent: 0 },
  ],
});
// 10h + 30% = 13h * (32504.91 * 1.54% = 500.5756...) = 6507.48
// 4h * (32504.91 * 0.39% = 126.7691...) = 507.08
assert.equal(geccMpuInstrutor.result.breakdown.geccMemory.status, 'ready');
assert.equal(geccMpuInstrutor.result.breakdown.geccMemory.entries[0].amount, 6507.48);
assert.equal(geccMpuInstrutor.result.breakdown.geccMemory.entries[1].amount, 507.08);
assert.equal(geccMpuInstrutor.result.breakdown.geccValor, 7014.56);
// GECC não altera PSS nem previdência complementar
const semGecc = await runMpu({ mesRef: 'JULHO', anoRef: 2026, periodo: 1 });
assert.equal(geccMpuInstrutor.result.breakdown.pss, semGecc.result.breakdown.pss);
assert.ok(geccMpuInstrutor.result.breakdown.irrf > semGecc.result.breakdown.irrf);

// Examinador objetiva: até 40 questões (0,40% por questão, 30 min = 0,5h no limite anual)
const geccQuestoesOk = await runMpu({
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  geccEntries: [
    { id: 'q1', activityId: 'mpu_examinador_objetiva', educationLevelId: 'graduacao', hours: 40, planningPercent: 0, contestReference: 'Edital 1/2026' },
    { id: 'q2', activityId: 'mpu_examinador_discursiva', educationLevelId: 'graduacao', hours: 2, planningPercent: 0, contestReference: 'Edital 1/2026' },
  ],
});
assert.equal(geccQuestoesOk.result.breakdown.geccMemory.status, 'ready');
assert.equal(geccQuestoesOk.result.breakdown.geccMemory.entries[0].amount, 5200.79); // 40 * (32504.91 * 0.40%)
assert.equal(geccQuestoesOk.result.breakdown.geccMemory.entries[0].annualLimitHours, 20);
assert.equal(geccQuestoesOk.result.breakdown.geccMemory.entries[1].amount, 715.11); // 2 * (32504.91 * 1.10%)
assert.equal(geccQuestoesOk.result.breakdown.geccMemory.entries[1].annualLimitHours, 1);

const geccQuestoesExcedidas = await runMpu({
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  geccEntries: [
    { id: 'q-1', activityId: 'mpu_examinador_objetiva', educationLevelId: 'graduacao', hours: 20, planningPercent: 0, contestReference: 'Edital 1/2026' },
    { id: 'q-2', activityId: 'mpu_examinador_objetiva', educationLevelId: 'graduacao', hours: 21, planningPercent: 0, contestReference: '  edital 1/2026  ' },
  ],
});
assert.equal(geccQuestoesExcedidas.result.breakdown.geccMemory.status, 'pending');
assert.match(geccQuestoesExcedidas.result.breakdown.geccMemory.entries[1].reason || '', /limite máximo de 40 questões/i);

const geccDiscursivaExcedida = await runMpu({
  mesRef: 'JULHO',
  anoRef: 2026,
  periodo: 1,
  geccEntries: [
    { id: 'd-err', activityId: 'mpu_examinador_discursiva', educationLevelId: 'graduacao', hours: 3, planningPercent: 0, contestReference: 'Edital 1/2026' },
  ],
});
assert.equal(geccDiscursivaExcedida.result.breakdown.geccMemory.status, 'pending');
assert.match(geccDiscursivaExcedida.result.breakdown.geccMemory.entries[0].reason || '', /limite máximo de 2 questões/i);
const geccCoordenador = await runMpu({
  mesRef: 'JULHO', anoRef: 2026, periodo: 1,
  geccEntries: [10.5, 10].map((hours, index) => ({
    id: `coord-${index}`, activityId: 'mpu_coordenador_selecao', educationLevelId: 'graduacao',
    hours, planningPercent: 0, contestReference: 'Edital 2/2026',
  })),
});
assert.match(geccCoordenador.result.breakdown.geccMemory.reason || '', /limite máximo de 20 horas/i);

const atividadeExcepcional = { id: 'g-extra', activityId: 'mpu_instrutor_presencial', educationLevelId: 'graduacao', hours: 121, planningPercent: 0 };
const calculaExcepcional = (entry: typeof atividadeExcepcional & { exceptionalAuthorizationConfirmed?: boolean }) =>
  runMpu({ mesRef: 'JULHO', anoRef: 2026, periodo: 1, geccEntries: [entry] });
const semAutorizacao = await calculaExcepcional(atividadeExcepcional);
assert.match(semAutorizacao.result.breakdown.geccMemory.reason || '', /autorização excepcional prévia/);
assert.equal(semAutorizacao.result.breakdown.geccValor, 0);
const comAutorizacao = await calculaExcepcional({ ...atividadeExcepcional, exceptionalAuthorizationConfirmed: true });
assert.equal(comAutorizacao.result.breakdown.geccMemory.status, 'ready');
const acimaDoMaximo = await calculaExcepcional({ ...atividadeExcepcional, hours: 241, exceptionalAuthorizationConfirmed: true });
assert.match(acimaDoMaximo.result.breakdown.geccMemory.reason || '', /240 horas/);

// 13.2 Diárias MPU: Analista, Analista com FC, Técnico, CC-1..4, CC-5/CNE (com teto R$ 1.085,00), adicional por trecho, assessoramento 60%/80% e veículo próprio
const diariaAnalista = await runMpu({
  cargo: 'analista',
  padrao: 'C13',
  funcao: '0',
  diariasModoDesconto: 'manual',
  diariasQtd: 2,
  diariasEmbarque: 'completo',
  diariasDescontarAlimentacao: false,
  diariasDiasDescontoAlimentacao: 2,
  diariasDescontarTransporte: false,
  diariasVeiculoProprioKm: 300,
  diariasComparacaoAerea: { vooRegular: true, custoVeiculo: 500, custoAereo: 500 },
});
// 2 * 763.60 + 463.66 = 1990.86; teto LDO = 2 * 1085 + min(463.66, 1085) = 2633.66 -> corte = 0
// descAlim = (1860.51 / 22) * 2 = 169.14; veículo próprio = 300 * 1.53 = 459.00 (sem corte nem desconto)
// bruto total = 1990.86 + 459.00 = 2449.86; liquido = (1990.86 - 169.14) + 459.00 = 2280.72
assert.equal(diariaAnalista.result.breakdown.diariasValorUnitario, 763.60);
assert.equal(diariaAnalista.result.breakdown.diariasCorteLdo, 0);
assert.equal(diariaAnalista.result.breakdown.diariasDescAlim, 169.14);
assert.equal(diariaAnalista.result.breakdown.diariasVeiculoProprioKmConsiderado, 300);
assert.equal(diariaAnalista.result.breakdown.diariasVeiculoProprioValor, 459.0);
assert.equal(diariaAnalista.result.breakdown.diariasBruto, 2449.86);
assert.equal(diariaAnalista.result.breakdown.diariasValor, 2280.72);

// Meia diária CC-5 (0.5 * 1468.25 = 734.125) + adicional por trecho completo (463.66) = 1197.79 -> teto 1085.00 -> corte 112.79
const meiaDiariaCneTrecho = await runMpu({
  cargo: 'analista',
  funcao: 'cc5',
  diariasModoDesconto: 'manual',
  diariasQtd: 0.5,
  diariasEmbarque: 'completo',
  diariasDescontarAlimentacao: false,
  diariasDescontarTransporte: false,
});
assert.equal(meiaDiariaCneTrecho.result.breakdown.diariasBruto, 1197.79);
assert.equal(meiaDiariaCneTrecho.result.breakdown.diariasCorteLdo, 112.79);
assert.equal(meiaDiariaCneTrecho.result.breakdown.diariasValor, 1085.00);

const diariaRows = buildCalculatorResultRows(diariaAnalista.state, mpuConfig, 'mpu').dailiesResultRows;
assert.ok(diariaRows.some(r => r.label === 'INDENIZAÇÃO VEÍCULO PRÓPRIO (DIÁRIAS)' && r.value === 459.0));
assert.ok(diariaRows.some(r => r.label === 'INDENIZAÇÃO ADICIONAL POR TRECHO (DIÁRIAS)' && r.value === 463.66));

// Analista com FC-2 mantém R$ 763,60 (não cai para Técnico); Técnico mantém R$ 624,76; Técnico com CC-2 sobe para R$ 763,60
const diariaAnalistaFc = await runMpu({ cargo: 'analista', funcao: 'fc2', diariasModoDesconto: 'manual', diariasQtd: 1, diariasDescontarAlimentacao: false, diariasDescontarTransporte: false });
assert.equal(diariaAnalistaFc.result.breakdown.diariasValorUnitario, 763.60);

const diariaTecnico = await runMpu({ cargo: 'tecnico', padrao: 'A1', funcao: '0', diariasModoDesconto: 'manual', diariasQtd: 1, diariasDescontarAlimentacao: false, diariasDescontarTransporte: false });
assert.equal(diariaTecnico.result.breakdown.diariasValorUnitario, 624.76);

const diariaTecnicoCc2 = await runMpu({ cargo: 'tecnico', padrao: 'A1', funcao: 'cc2', diariasModoDesconto: 'manual', diariasQtd: 1, diariasDescontarAlimentacao: false, diariasDescontarTransporte: false });
assert.equal(diariaTecnicoCc2.result.breakdown.diariasValorUnitario, 763.60);

// CC-5 / CNE (95% PGR = R$ 1.468,25) sofre corte para o teto nacional de R$ 1.085,00 (art. 6º, § 7º)
const diariaCne = await runMpu({ cargo: 'analista', funcao: 'cne', diariasModoDesconto: 'manual', diariasQtd: 1, diariasDescontarAlimentacao: false, diariasDescontarTransporte: false });
assert.equal(diariaCne.result.breakdown.diariasValorUnitario, 1468.25);
assert.equal(diariaCne.result.breakdown.diariasCorteLdo, 383.25);
assert.equal(diariaCne.result.breakdown.diariasValor, 1085.00);
const cneUmDiaTrecho = await runMpu({ cargo: 'analista', funcao: 'cne', diariasModoDesconto: 'manual',
  diariasQtd: 1, diariasEmbarque: 'metade' });
assert.equal(cneUmDiaTrecho.result.breakdown.diariasValor, 1085.00);
const cneViagemComRetorno = { cargo: 'analista', funcao: 'cne', diariasModoDesconto: 'manual',
  diariasQtd: 1.5, diariasEmbarque: 'metade' } as const;
await assert.rejects(runMpu(cneViagemComRetorno), /indenização por trecho é da ida ou da volta/);
const cneTrechoIda = await runMpu({ ...cneViagemComRetorno, diariasEmbarqueSentido: 'ida' });
const cneTrechoVolta = await runMpu({ ...cneViagemComRetorno, diariasEmbarqueSentido: 'volta' });
assert.equal(cneTrechoIda.result.breakdown.diariasValor, 1819.13);
assert.equal(cneTrechoVolta.result.breakdown.diariasValor, 2050.96);

// Assessoramento direto (60%) e especial (80%) ao PGR (R$ 1.545,53)
const diariaAssistDirect = await runMpu({
  cargo: 'tecnico',
  padrao: 'A1',
  diariasModoDesconto: 'manual',
  diariasQtd: 1,
  diariasDescontarAlimentacao: false,
  diariasDescontarTransporte: false,
  diariasAssessoramentoMagistrado: true,
  diariasAutoridadeAssistida: 'pgr_subprocurador',
  diariasAcompanhamentoIntegral: false,
});
assert.equal(diariaAssistDirect.result.breakdown.diariasValorUnitario, 927.32); // 1545.53 * 0.60

const diariaAssistSpecial = await runMpu({
  cargo: 'tecnico',
  padrao: 'A1',
  diariasModoDesconto: 'manual',
  diariasQtd: 1,
  diariasDescontarAlimentacao: false,
  diariasDescontarTransporte: false,
  diariasAssessoramentoMagistrado: true,
  diariasAutoridadeAssistida: 'pgr_subprocurador',
  diariasAcompanhamentoIntegral: true,
});
assert.equal(diariaAssistSpecial.result.breakdown.diariasValorUnitario, 1236.42); // 1545.53 * 0.80 -> teto 1085
assert.equal(diariaAssistSpecial.result.breakdown.diariasCorteLdo, 151.42);
assert.equal(diariaAssistSpecial.result.breakdown.diariasValor, 1085.00);

// Requisitado em FC-2 recebe R$ 624,76 via commission.dailiesFc
const diariaExternalFc = await runMpu({
  funcao: 'fc2',
  diariasModoDesconto: 'manual',
  diariasQtd: 1,
  diariasDescontarAlimentacao: false,
  diariasDescontarTransporte: false,
  commissionProfile: {
    kind: 'external',
    originLink: 'statutory',
    pensionRegime: 'rpps',
    payment: 'origin',
    withholdingMonthly: 0,
  },
});
assert.equal(diariaExternalFc.result.breakdown.diariasValorUnitario, 624.76);

// Veículo próprio: teto de 1.000 km por viagem (1.500 km -> 1.000 km -> R$ 1.530,00)
const veiculoLimite = await runMpu({
  diariasModoDesconto: 'manual',
  diariasQtd: 0,
  diariasDescontarAlimentacao: false,
  diariasDescontarTransporte: false,
  diariasVeiculoProprioKm: 1500,
  diariasComparacaoAerea: { vooRegular: false },
});
assert.equal(veiculoLimite.result.breakdown.diariasVeiculoProprioKmConsiderado, 1000);
assert.equal(veiculoLimite.result.breakdown.diariasVeiculoProprioValor, 1530.0);
assert.equal(veiculoLimite.result.breakdown.diariasValor, 1530.0);
await assert.rejects(runMpu({ diariasVeiculoProprioKm: 300 }), /informe se há voo regular/);
await assert.rejects(runMpu({ diariasVeiculoProprioKm: 300, diariasComparacaoAerea: { vooRegular: true, custoVeiculo: 500, custoAereo: 499 } }),
  /supera o custo por transporte aéreo/);

const diariaComAuxilios = await runMpu({
  mesRef: 'JULHO', anoRef: 2026, periodo: 1, cargo: 'analista', padrao: 'C13', auxTransporteGasto: 1800,
  diariasModoDesconto: 'periodo', diariasDataInicio: '2026-07-03', diariasDataFim: '2026-07-07',
  diariasFeriados: ['2026-07-06'], diariasDescontarAlimentacao: false, diariasDescontarTransporte: false,
});
assert.equal(diariaComAuxilios.result.breakdown.diariasDiasDescAlim, 2);
assert.equal(diariaComAuxilios.result.breakdown.diariasDiasDescTransp, 2);
assert.ok(diariaComAuxilios.result.breakdown.diariasDescAlim > 0);
assert.ok(diariaComAuxilios.result.breakdown.diariasDescTransp > 0);

// Persistência de snapshot e limpeza ao trocar para órgão sem veículo próprio
const roundTripMpu = hydrateCalculatorState(JSON.parse(JSON.stringify(diariaAnalista.state)));
assert.equal(roundTripMpu.diariasVeiculoProprioKm, 300);
assert.deepEqual(roundTripMpu.diariasComparacaoAerea, { vooRegular: true, custoVeiculo: 500, custoAereo: 500 });
const { sanitizeStateForOrgSwitch } = await import('../src/utils/orgSwitchSanitizer');
const jmuWithoutOwnVehicle: CourtConfig = {
  ...pjuConfig,
  dailies: pjuConfig.dailies ? { ...pjuConfig.dailies, ownVehicle: undefined } : undefined,
};
const switchedToJmu = sanitizeStateForOrgSwitch(roundTripMpu, jmuWithoutOwnVehicle);
assert.equal(switchedToJmu.nextState.diariasVeiculoProprioKm, 0);
assert.equal(switchedToJmu.nextState.diariasVeiculoProprioValor, 0);

// Incidência por verba (migration 20261230200000): o cadastro repete o padrão do motor, menos a previdência da gratificação no 13º.
const incidenceDb = new PGlite();
await incidenceDb.exec('CREATE TABLE public.power_config (power_name text, config_key text, config_value jsonb, valid_from date, valid_to date)');
const incidenceMigration = fs.readFileSync(path.resolve(process.cwd(), 'supabase/migrations/20261230200000_mpu_credit_incidence_rules.sql'), 'utf8');
await incidenceDb.exec(incidenceMigration);
await incidenceDb.exec(incidenceMigration);
const incidenceRows = (await incidenceDb.query<any>('SELECT power_name, config_key, config_value FROM power_config')).rows;
await incidenceDb.close();
assert.equal(incidenceRows.length, 1);
assert.deepEqual([incidenceRows[0].power_name, incidenceRows[0].config_key], ['MPU', 'credit_incidence_rules']);
const mpuIncidence = incidenceRows[0].config_value;
assert.equal(Object.keys(mpuIncidence.thirteenth).length, 11);
assert.deepEqual(mpuIncidence.gratificationsOutsideBases, ['pericia', 'projeto']);
assert.deepEqual(Object.keys(mpuIncidence.vacation), Object.keys(mpuIncidence.thirteenth));
for (const absent of ['gaacta', 'licencaAcervo', 'licencaBage']) assert.equal(absent in mpuIncidence.thirteenth, false);
const registeredMpu: CourtConfig = { ...mpuConfig, creditIncidenceRules: mpuIncidence };
const versionedThirteenth = { version: 1 as const, firstSelected: true, secondSelected: true, firstMode: 'automatico' as const,
  secondMode: 'automatico' as const, advances: [], secondEntries: [] };
for (const regimePrev of ['antigo', 'migrado'] as const) {
  for (const thirteenthPayroll of [undefined, versionedThirteenth]) {
    for (const gratEspecificaTipo of ['0', 'gas', 'pericia'] as const) {
      const state = hydrateCalculatorState({
        ...INITIAL_STATE, cargo: 'analista', padrao: 'C13', funcao: 'fc2', mesRef: 'NOVEMBRO', anoRef: 2026, periodo: 1,
        tabelaPSS: '2026', tabelaIR: '2025_maio', regimePrev, gratEspecificaTipo, incidirPSSGrat: false, recebeAbono: true,
        aqTituloPerc: 0.1, aqTreinoPerc: 0.05, vpni_lei: 500, vpni_decisao: 200, ats: 100, tipoCalculo: 'nov', ferias1_3: 1, thirteenthPayroll,
      } as Partial<typeof INITIAL_STATE>);
      const [plain, registered] = await Promise.all([mpuConfig, registeredMpu]
        .map(config => engine.calculateTotal(mapStateToAgencyParams(state, 'mpu', config))));
      const { gratificacaoNatalina, pss13, imposto13, impostoFerias } = plain.breakdown;
      assert.ok([gratificacaoNatalina, pss13, imposto13, impostoFerias].every(value => (value ?? 0) > 0));
      if (regimePrev === 'migrado' || gratEspecificaTipo === '0') assert.deepEqual(registered, plain, `${regimePrev} ${gratEspecificaTipo}`);
      else {
        // Portaria PGR/MPU nº 61/2016, art. 25: sem a opção, a gratificação fica fora da previdência do 13º, como na folha mensal.
        assert.equal(registered.breakdown.gratificacaoNatalina! < gratificacaoNatalina!, true); // o abono do 13º acompanha a previdência
        const reduction = Math.round((pss13! - registered.breakdown.pss13!) * 100) / 100;
        if (gratEspecificaTipo === 'gas') assert.equal(reduction, 667.36);
        const optedState = { ...state, incidirPSSGrat: true };
        const [optedPlain, optedRegistered] = await Promise.all([mpuConfig, registeredMpu]
          .map(config => engine.calculateTotal(mapStateToAgencyParams(optedState, 'mpu', config))));
        assert.deepEqual(optedRegistered, optedPlain);
        assert.ok(optedRegistered.breakdown.pss13! > registered.breakdown.pss13!);
      }
      if (process.env.MEDIR) console.log(regimePrev, Boolean(thirteenthPayroll), gratEspecificaTipo, JSON.stringify({ g: plain.breakdown.gratEspecifica, pssMes: plain.pss, pssMes2: plain.breakdown.pssMensal, gratificacaoNatalina, pss13, imposto13, impostoFerias }));
    }
  }
}

// Perícia e Projeto não servem de base para outras vantagens (Portarias nº 90/2019, art. 13, e nº 346/2025, art. 17).
for (const tipo of ['pericia', 'projeto']) {
  assert.deepEqual(getGratificationSelectionPatch(tipo, registeredMpu),
    { gratEspecificaTipo: tipo, incidirPSSGrat: false, decimoIncideGrat: false, feriasIncideGrat: false });
}
const gasPatch = { gratEspecificaTipo: 'gas', incidirPSSGrat: false, decimoIncideGrat: true, feriasIncideGrat: true };
assert.deepEqual(getGratificationSelectionPatch('gas', registeredMpu), gasPatch);
const leaveMpu = sanitizeStateForOrgSwitch({ ...INITIAL_STATE, ...getGratificationSelectionPatch('projeto', registeredMpu) }, pjuConfig);
assert.deepEqual([leaveMpu.nextState.gratEspecificaTipo, leaveMpu.nextState.decimoIncideGrat, leaveMpu.nextState.feriasIncideGrat], ['0', true, true]);
assert.ok(leaveMpu.adjustments.some(text => text.includes('Gratificação específica removida')));
assert.equal(sanitizeStateForOrgSwitch({ ...INITIAL_STATE, gratEspecificaTipo: 'projeto' }, registeredMpu).nextState.gratEspecificaTipo, 'projeto');
const vacationReset: Record<string, unknown> = {};
clearPresetFields('ferias', (field, value) => { vacationReset[field] = value; }, true);
assert.equal(vacationReset.feriasIncideGrat, false);
// Comissionado sem vínculo efetivo: não há opção, o INSS continua sobre a GAS.
const { resolveThirteenthIncidence } = await import('../src/services/agency/engine/modules/creditIncidence');
const commissioned = { ...mapStateToAgencyParams({ ...INITIAL_STATE, regimePrev: 'antigo' }, 'mpu', registeredMpu), incidirPSSGrat: false };
assert.equal(resolveThirteenthIncidence(commissioned, 'gratificacao').pss, false);
assert.equal(resolveThirteenthIncidence({ ...commissioned, commissionProfile: { kind: 'exclusive_cj' } as never }, 'gratificacao').pss, true);

console.log('MPU calculator tests passed.');
