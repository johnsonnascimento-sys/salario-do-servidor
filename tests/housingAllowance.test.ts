import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateHousingAllowance,
  resolveCommissionCargoIntegral,
} from '../src/services/agency/engine/modules/housingAllowanceCalculations';
import { AgencyCalculationEngine } from '../src/services/agency/engine/AgencyCalculationEngine';
import { mapStateToAgencyParams } from '../src/services/agency/adapters/stateToParams';
import { buildCalculatorResultRows } from '../src/utils/calculatorResultRows';
import { housingAllowanceAuditRows } from '../src/utils/healthAndHousingExport';
import { hydrateCalculatorState, stripCalculatedFieldsFromCalculatorState } from '../src/utils/calculatorState';
import { sanitizeStateForOrgSwitch } from '../src/utils/orgSwitchSanitizer';
import { INITIAL_STATE, type CourtConfig } from '../src/types';

const mpuHousingConfig: CourtConfig = {
  orgSlug: 'mpu',
  powerName: 'MPU',
  remunerationModel: {
    type: 'activity_gratification',
    baseLabel: 'Vencimento Básico',
    gratificationLabel: 'GAMPU',
    activityGratificationRate: 1.4,
    roundBaseBeforeGratification: true,
  },
  capabilities: {
    housingAllowance: {
      normativeProfile: 'mpu',
      normBadge: 'Portaria PGR/MPU nº 7/2025 (Anexo I) · Portaria PGR/MPU nº 653/2013 · Lei nº 8.112/1990',
    },
  },
  housingAllowance: {
    enabled: true,
    versions: [
      {
        valid_from: '2025-02-01',
        valid_to: null,
        source: 'Portaria PGR/MPU nº 7/2025 (Anexo I) · Portaria PGR/MPU nº 653/2013 · Lei nº 8.112/1990, arts. 60-A a 60-E',
        rateOnCommissionCargo: 0.25,
        eligibleCargoCodes: ['cc4', 'cc5', 'cc6', 'cc7', 'cne'],
        hybridEnabled: true,
        defaultBusinessDays: 22,
        minimumGuaranteedCap: 1800,
        hybridFormulaLabel: 'Nº de dias presenciais × (25% do valor integral do cargo) ÷ Nº de dias úteis no mês',
        incidences: { ir: false, pss: false, funpresp: false, ceiling: false },
      },
    ],
  },
  commission: {
    enabled: true,
    versions: [
      {
        validFrom: '2025-02-01',
        validTo: '2026-06-30',
        cjIntegral: {
          cc1: 4128.31, cc2: 5917.3, cc3: 6538.32, cc4: 10990.74,
          cc5: 13573.81, cc6: 15430.68, cc7: 17419.38, cne: 18290.37,
        },
        fc: { fc1: 1215.34, fc2: 1413.14, fc3: 2015.66 },
        cjOptionRate: 0.65,
        source: 'Lei nº 14.524/2023',
      },
      {
        validFrom: '2026-07-01',
        validTo: null,
        cjIntegral: {
          cc1: 4458.57, cc2: 6390.68, cc3: 7061.39, cc4: 11870.0,
          cc5: 14659.71, cc6: 16665.13, cc7: 18812.93, cne: 19753.6,
        },
        fc: { fc1: 1312.57, fc2: 1526.19, fc3: 2176.91 },
        cjOptionRate: 0.65,
        source: 'Lei nº 15.373/2026',
      },
    ],
  },
  adjustment_schedule: [
    { period: 0, percentage: 0, date: '2025-02-01' },
    { period: 1, percentage: 0.08, date: '2026-07-01' },
  ],
  bases: {
    salario: { analista: { C13: 9292.14 } },
    funcoes: { cc4: 7143.98, cc5: 8822.98, cne: 11888.74 },
    funcoesByPeriod: { 1: { cc4: 7715.5, cc5: 9528.81, cne: 12839.84 } },
  },
  values: { food_allowance: 1860.51, deducao_dep: 189.59 },
  historico_pss: { '2026': { teto_rgps: 8475.55, faixas: [{ min: 0, max: 100000, rate: 0.14 }] } },
  historico_ir: { '2025_maio': 908.73 },
  historico_ir_brackets: { '2025_maio': [{ min: 0, max: null, rate: 0.275, deduction: 908.73 }] },
  payrollRules: {
    gajRate: 1.4,
    specificGratificationRate: 0.35,
    vrRateOnCj1: 0,
    monthDayDivisor: 30,
    overtimeMonthHours: 200,
    transportWorkdays: 22,
    transportDiscountRate: 0.06,
    irrfTopRate: 0.275,
  },
  careerCatalog: { noFunctionCode: '0', noFunctionLabel: 'Sem função', cargoLabels: {} },
};

test('Auxílio-Moradia: usa valor INTEGRAL (100%) do CC/CNE em 06/2026 e 07/2026+, inclusive no regime híbrido', () => {
  // Competência 2026-06 (validTo = 2026-06-30) deve resolver versão 2025–2026
  assert.equal(resolveCommissionCargoIntegral(mpuHousingConfig, '2026-06', 'cc4'), 10990.74);
  assert.equal(resolveCommissionCargoIntegral(mpuHousingConfig, '2026-07', 'cc4'), 11870.0);

  // Integral CC-4 em 07/2026: 25% de R$ 11.870,00 = R$ 2.967,50 (não 25% da opção 65%)
  const integralCc4 = calculateHousingAllowance({
    ...mapStateToAgencyParams(INITIAL_STATE, 'mpu', mpuHousingConfig),
    competencia: '2026-07',
    funcao: 'cc4',
    auxilioMoradiaAtivo: true,
    auxilioMoradiaInput: {
      modalidade: 'integral',
      cargoReferencia: '',
      despesaComprovada: 3500,
      diasPresenciais: 0,
      diasUteisMes: 22,
      semImovelOuAcumulacao: true,
    },
  });
  assert.equal(integralCc4.status, 'ready');
  assert.equal(integralCc4.cargoIntegralAmount, 11870.0);
  assert.equal(integralCc4.effectiveMonthlyCap, 2967.5);
  assert.equal(integralCc4.amount, 2967.5);
  assert.equal(integralCc4.excessExpenseOverCap, 532.5);

  // Híbrido Anexo I (Portaria 7/2025): 11 dias presenciais / 22 dias úteis em CNE jul/2026 (25% de 19753.60 = 4938.40 -> metade = 2469.20)
  const hybridCne = calculateHousingAllowance({
    ...mapStateToAgencyParams(INITIAL_STATE, 'mpu', mpuHousingConfig),
    competencia: '2026-07',
    funcao: 'cne',
    auxilioMoradiaAtivo: true,
    auxilioMoradiaInput: {
      modalidade: 'hibrido',
      cargoReferencia: 'cne',
      despesaComprovada: 3000,
      diasPresenciais: 11,
      diasUteisMes: 22,
      semImovelOuAcumulacao: true,
    },
  });
  assert.equal(hybridCne.effectiveMonthlyCap, 2469.2);
  assert.equal(hybridCne.amount, 2469.2);

  // Nota fiscal inferior ao teto proporcional limita ao valor da NF
  const limitedByNf = calculateHousingAllowance({
    ...mapStateToAgencyParams(INITIAL_STATE, 'mpu', mpuHousingConfig),
    competencia: '2026-07',
    funcao: 'cne',
    auxilioMoradiaAtivo: true,
    auxilioMoradiaInput: {
      modalidade: 'hibrido',
      cargoReferencia: 'cne',
      despesaComprovada: 1850,
      diasPresenciais: 11,
      diasUteisMes: 22,
      semImovelOuAcumulacao: true,
    },
  });
  assert.equal(limitedByNf.amount, 1850);
  assert.equal(limitedByNf.limitedByExpense, true);
});

test('Auxílio-Moradia: valida elegibilidade, impedimento, dias inválidos, isenções e hidratação', async () => {
  const engine = new AgencyCalculationEngine();
  const baseState = hydrateCalculatorState({
    ...INITIAL_STATE,
    cargo: 'analista',
    padrao: 'C13',
    funcao: 'cc5',
    tabelaPSS: '2026',
    tabelaIR: '2025_maio',
    mesRef: 'JULHO',
    anoRef: 2026,
    periodo: 1,
  });
  const baseline = await engine.calculateTotal(mapStateToAgencyParams(baseState, 'mpu', mpuHousingConfig));

  const housingState = hydrateCalculatorState({
    ...baseState,
    auxilioMoradiaAtivo: true,
    auxilioMoradiaInput: {
      modalidade: 'hibrido',
      cargoReferencia: '',
      despesaComprovada: 2500,
      diasPresenciais: 10,
      diasUteisMes: 20,
      semImovelOuAcumulacao: true,
    },
  });
  const result = await engine.calculateTotal(mapStateToAgencyParams(housingState, 'mpu', mpuHousingConfig));
  // CC-5 jul/2026 integral = 14659.71; 25% = 3664.9275; 10/20 = 1832.46
  assert.equal(result.breakdown.auxilioMoradia, 1832.46);
  assert.equal(result.breakdown.pss, baseline.breakdown.pss);
  assert.equal(result.breakdown.irrf, baseline.breakdown.irrf);
  assert.equal(Math.round((result.netSalary - baseline.netSalary) * 100) / 100, 1832.46);

  // Impedimento (semImovelOuAcumulacao = false) -> R$ 0,00
  const blocked = calculateHousingAllowance({
    ...mapStateToAgencyParams(housingState, 'mpu', mpuHousingConfig),
    auxilioMoradiaInput: { ...housingState.auxilioMoradiaInput!, semImovelOuAcumulacao: false },
  });
  assert.equal(blocked.status, 'ready');
  assert.equal(blocked.amount, 0);

  // Cargo inelegível (CC-3 / FC-2) -> R$ 0,00 com aviso
  const ineligible = calculateHousingAllowance({
    ...mapStateToAgencyParams(housingState, 'mpu', mpuHousingConfig),
    funcao: 'cc3',
  });
  assert.equal(ineligible.status, 'ready');
  assert.equal(ineligible.cargoEligible, false);
  assert.equal(ineligible.amount, 0);

  // Dias presenciais > dias úteis -> pending
  const invalidDays = await engine.calculateTotal({
    ...mapStateToAgencyParams(housingState, 'mpu', mpuHousingConfig),
    auxilioMoradiaInput: { ...housingState.auxilioMoradiaInput!, diasPresenciais: 23, diasUteisMes: 22 },
  });
  assert.equal(invalidDays.breakdown.housingAllowanceMemory?.status, 'pending');

  const hydrated = hydrateCalculatorState({
    ...stripCalculatedFieldsFromCalculatorState(housingState),
    auxilioMoradia: result.breakdown.auxilioMoradia,
    housingAllowanceMemory: result.breakdown.housingAllowanceMemory,
  });
  const rows = buildCalculatorResultRows(hydrated, mpuHousingConfig, 'mpu').resultRows;
  assert.ok(rows.some((row) => row.label === 'AUXÍLIO-MORADIA' && row.type === 'C' && row.value === 1832.46));
  const auditRows = housingAllowanceAuditRows(hydrated);
  assert.ok(auditRows.some(([k, v]) => k === 'Valor apurado a receber' && v.includes('1.832,46')));

  const sanitized = sanitizeStateForOrgSwitch(hydrated, { ...mpuHousingConfig, housingAllowance: undefined });
  assert.equal(sanitized.nextState.auxilioMoradiaAtivo, false);
  assert.ok(sanitized.adjustments.some((msg) => msg.includes('Auxílio-moradia')));
});
