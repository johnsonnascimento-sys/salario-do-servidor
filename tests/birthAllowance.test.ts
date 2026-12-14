import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { INITIAL_STATE, type CalculatorState, type CourtConfig } from '../src/types';
import type { BirthAllowanceConfig, FederalMinBasicSalaryReference } from '../src/types/birthAllowance';
import {
  calculateBirthAllowance,
  resolveBirthAllowanceRule,
  resolveFederalMinBasicSalary,
} from '../src/services/agency/engine/modules/birthAllowanceCalculations';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import {
  preserveFederalSalaryReferenceHistory,
  validateFederalSalaryReference,
} from '../src/services/admin/federalSalaryReferenceValidation';
import type { AbateTetoMemory } from '../src/types/constitutionalCeiling';

const migration = readFileSync(new URL('../supabase/migrations/20261214174000_birth_allowance_jmu.sql', import.meta.url), 'utf8');
const cjfMigration = readFileSync(new URL('../supabase/migrations/20261214180000_birth_allowance_cjf.sql', import.meta.url), 'utf8');
const migrationReference = JSON.parse(migration.split('$reference$')[1]) as FederalMinBasicSalaryReference;
const migrationRule = JSON.parse(migration.split('$rule$')[1]) as BirthAllowanceConfig;
const cjfMigrationRule = JSON.parse(cjfMigration.split('$rule$')[1]) as BirthAllowanceConfig;

const buildConfig = (overrides: Partial<CourtConfig> = {}): CourtConfig => ({
  orgSlug: 'jmu',
  powerName: 'PJU',
  birthAllowance: migrationRule,
  federalMinBasicSalaryReference: migrationReference,
  bases: { salario: { tecnico: { A1: 6000 } }, funcoes: {} },
  values: { food_allowance: 1000, deducao_dep: 189.59 },
  historico_pss: { teste: { teto_rgps: 8000, faixas: [{ min: 0, max: 100000, rate: 0.1 }] } },
  historico_ir: { teste: 189.59 },
  historico_ir_brackets: {
    teste: [
      { min: 0, max: 2000, rate: 0, deduction: 0 },
      { min: 2000.01, max: null, rate: 0.2, deduction: 400 },
    ],
  },
  payrollRules: {
    gajRate: 1.4,
    specificGratificationRate: 0.35,
    vrRateOnCj1: 0.065,
    monthDayDivisor: 30,
    overtimeMonthHours: 175,
    transportWorkdays: 22,
    transportDiscountRate: 0.06,
    irrfTopRate: 0.275,
  },
  careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
  ...overrides,
});

const buildState = (patch: Partial<CalculatorState> = {}): CalculatorState => ({
  ...INITIAL_STATE,
  anoRef: 2026,
  mesRef: 'NOVEMBRO',
  cargo: 'tecnico',
  padrao: 'A1',
  funcao: '0',
  tabelaPSS: 'teste',
  tabelaIR: 'teste',
  regimePrev: 'antigo',
  auxilioNatalidadeAtivo: true,
  auxilioNatalidadeQtd: 1,
  ...patch,
});

const toParams = (state: CalculatorState, court = buildConfig()) => mapStateToAgencyParams(state, 'jmu', court);

test('Auxílio-Natalidade: migration, mapeamento e preservação de histórico da referência federal', () => {
  validateFederalSalaryReference(migrationReference);
  assert.equal(migrationReference.versions.length, 2);
  assert.equal(migrationReference.versions[0].valid_from, '2023-05-01');
  assert.equal(migrationReference.versions[0].valid_to, '2026-03-31');
  assert.equal(migrationReference.versions[0].amount, 718.58);
  assert.equal(migrationReference.versions[1].valid_from, '2026-04-01');
  assert.equal(migrationReference.versions[1].valid_to, null);
  assert.equal(migrationReference.versions[1].amount, 718.58);

  const next: FederalMinBasicSalaryReference = {
    versions: [
      migrationReference.versions[0],
      { ...migrationReference.versions[1], valid_to: '2026-12-31' },
      {
        valid_from: '2027-01-01',
        valid_to: null,
        amount: 750.0,
        source: 'https://in.gov.br/web/dou/-/portaria-futura',
      },
    ],
  };
  preserveFederalSalaryReferenceHistory(migrationReference, next);
  assert.throws(() =>
    preserveFederalSalaryReferenceHistory(migrationReference, {
      versions: [{ ...migrationReference.versions[0], amount: 100 }, migrationReference.versions[1]],
    })
  );

  const mapped = mapEffectiveConfigToCourtConfig({
    org_slug: 'jmu',
    org_name: 'Justiça Militar da União',
    power_name: 'PJU',
    ir_deduction: {},
    pss_tables: {},
    dependent_deduction: 0,
    federal_min_basic_salary_reference: migrationReference,
    birth_allowance_rules: migrationRule,
  });
  assert.deepEqual(mapped.federalMinBasicSalaryReference, migrationReference);
  assert.deepEqual(mapped.birthAllowance, migrationRule);
});

test('Auxílio-Natalidade: cálculo para 1, 2 e 3 nascituros e vigências 2025 e 2026', () => {
  const one2026 = calculateBirthAllowance(toParams(buildState({ auxilioNatalidadeQtd: 1, anoRef: 2026, mesRef: 'NOVEMBRO' })));
  assert.equal(one2026.status, 'ready');
  assert.equal(one2026.multiplier, 1);
  assert.equal(one2026.amount, 718.58);

  const two2025 = calculateBirthAllowance(toParams(buildState({ auxilioNatalidadeQtd: 2, anoRef: 2025, mesRef: 'OUTUBRO' })));
  assert.equal(two2025.status, 'ready');
  assert.equal(two2025.multiplier, 1.5);
  assert.equal(two2025.amount, 1077.87);

  const three = calculateBirthAllowance(toParams(buildState({ auxilioNatalidadeQtd: 3 })));
  assert.equal(three.status, 'ready');
  assert.equal(three.multiplier, 2);
  assert.equal(three.amount, 1437.16);

  const inactive = calculateBirthAllowance(toParams(buildState({ auxilioNatalidadeAtivo: false })));
  assert.equal(inactive.status, 'inactive');
  assert.equal(inactive.amount, 0);
});

test('Auxílio-Natalidade: competência sem cobertura ou configuração inválida bloqueia com status pending', () => {
  assert.equal(resolveBirthAllowanceRule({ enabled: false, versions: migrationRule.versions }, '2026-11'), undefined);
  assert.equal(resolveFederalMinBasicSalary(migrationReference, '2023-04'), undefined);

  const beforeCoverage = calculateBirthAllowance(toParams(buildState({ anoRef: 2023, mesRef: 'ABRIL' })));
  assert.equal(beforeCoverage.status, 'pending');
  assert.ok(beforeCoverage.reason);

  const missingRef = calculateBirthAllowance(
    toParams(buildState(), buildConfig({ federalMinBasicSalaryReference: undefined }))
  );
  assert.equal(missingRef.status, 'pending');

  const invalidCount = calculateBirthAllowance(toParams(buildState({ auxilioNatalidadeQtd: 0 })));
  assert.equal(invalidCount.status, 'pending');

  const invalidIncidences = calculateBirthAllowance(
    toParams(
      buildState(),
      buildConfig({
        birthAllowance: {
          enabled: true,
          versions: [{ ...migrationRule.versions[0], incidences: { ir: true, pss: false, funpresp: false, ceiling: false } }],
        },
      })
    )
  );
  assert.equal(invalidIncidences.status, 'pending');
});

test('Auxílio-Natalidade: isenção total de IR, PSS e Funpresp e exclusão explícita do abate-teto', async () => {
  const engine = new AgencyCalculationEngine();
  const courtWithCeiling = buildConfig({
    constitutionalCeilingReference: {
      versions: [{ valid_from: '2025-02-01', valid_to: null, amount: 46366.19, source: 'https://www.planalto.gov.br/' }],
    },
    abateTetoActivation: { versions: [{ enabled: true, valid_from: '2026-11-01', valid_to: null }] },
    abateTetoRules: {
      versions: [
        {
          valid_from: '2026-11-01',
          valid_to: null,
          source: 'https://atos.cnj.jus.br/atos/detalhar/178',
          rubrics: {
            vencimento: { kind: 'monthly', provision: 'Art. 2º, I, a' },
            gaj: { kind: 'monthly', provision: 'Art. 2º, I, g' },
            auxAlimentacao: { kind: 'excluded', provision: 'Art. 4º, I, b' },
          },
        },
      ],
    },
  });

  const baseResult = await engine.calculateTotal(
    toParams(buildState({ auxilioNatalidadeAtivo: false }), courtWithCeiling)
  );
  const withBirthAllowance = await engine.calculateTotal(
    toParams(buildState({ auxilioNatalidadeAtivo: true, auxilioNatalidadeQtd: 2 }), courtWithCeiling)
  );

  assert.equal(withBirthAllowance.breakdown.auxilioNatalidade, 1077.87);
  assert.equal(withBirthAllowance.breakdown.pss, baseResult.breakdown.pss);
  assert.equal(withBirthAllowance.breakdown.irrf, baseResult.breakdown.irrf);
  assert.equal(withBirthAllowance.breakdown.funpresp, baseResult.breakdown.funpresp);
  assert.equal(withBirthAllowance.totalDeductions, baseResult.totalDeductions);
  assert.equal(
    Math.round((withBirthAllowance.netSalary - baseResult.netSalary) * 100) / 100,
    1077.87
  );
  assert.equal(
    Math.round(((withBirthAllowance.totalBenefits ?? 0) - (baseResult.totalBenefits ?? 0)) * 100) / 100,
    1077.87
  );

  const ceilingMemory = withBirthAllowance.breakdown.abateTeto as AbateTetoMemory;
  assert.equal(ceilingMemory.status, 'ready');
  const excludedItem = ceilingMemory.components?.find((item) => item.code === 'auxilio_natalidade');
  assert.ok(excludedItem);
  assert.equal(excludedItem.kind, 'excluded');
  assert.equal(excludedItem.amount, 1077.87);
});

test('Auxílio-Natalidade: cargo em comissão sem vínculo efetivo permite simular com aviso normativo', () => {
  const result = calculateBirthAllowance(
    toParams(
      buildState({
        commissionProfile: {
          kind: 'exclusive_cj',
        },
        funcao: 'cj2',
        auxilioNatalidadeQtd: 1,
      })
    )
  );
  assert.equal(result.status, 'ready');
  assert.equal(result.amount, 718.58);
  assert.ok(result.warnings.some((warning) => /cargo efetivo/i.test(warning)));
  assert.ok(result.warnings.some((warning) => /data de nascimento ou adoção/i.test(warning)));
});

test('Auxílio-Natalidade CJF: regra da Resolução CJF nº 2/2008 (Res. 542/2019) calcula 1, 2 e 3 filhos', () => {
  const cjfConfig = buildConfig({
    orgSlug: 'cjf',
    birthAllowance: cjfMigrationRule,
    capabilities: { birthAllowance: { normativeProfile: 'cjf' } },
  });
  const cjfParams = (patch: Partial<CalculatorState> = {}) =>
    mapStateToAgencyParams(buildState(patch), 'cjf', cjfConfig);

  assert.equal(calculateBirthAllowance(cjfParams({ auxilioNatalidadeQtd: 1 })).amount, 718.58);
  assert.equal(calculateBirthAllowance(cjfParams({ auxilioNatalidadeQtd: 2 })).amount, 1077.87);
  assert.equal(calculateBirthAllowance(cjfParams({ auxilioNatalidadeQtd: 3 })).amount, 1437.16);

  const commissioned = calculateBirthAllowance(
    cjfParams({ commissionProfile: { kind: 'exclusive_cj' }, funcao: 'cj2', auxilioNatalidadeQtd: 1 })
  );
  assert.equal(commissioned.status, 'ready');
  assert.ok(commissioned.warnings.some((w) => /Resolução CJF nº 2/i.test(w) && !/STM/i.test(w)));
});
