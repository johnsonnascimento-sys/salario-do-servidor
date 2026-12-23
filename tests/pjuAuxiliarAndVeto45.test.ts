import assert from 'node:assert/strict';
import test from 'node:test';
import { getEffectiveBasicSalary } from '../src/services/agency/engine/modules/baseCalculations';
import { mapEffectiveConfigToCourtConfig } from '../src/services/config/mapEffectiveConfig';
import { pickPeriodFromScheduleByReference } from '../src/utils/referenceDateUtils';
import { resolveDailiesDailyRate } from '../src/utils/dailiesRules';
import type { EffectiveConfig } from '../src/services/config/types';

const VETO_45_URL =
  'https://legis.senado.gov.br/sdleg-getter/documento/download/8bc0d0f5-133c-4ac3-9a20-e7674db741ef?ts=1797968044108&rendition_principal=S&disposition=inline';

const AUXILIAR_BASE_2025: Record<string, number> = {
  A1: 1933.15,
  A2: 2020.14,
  A3: 2111.05,
  A4: 2231.38,
  A5: 2331.80,
  B6: 2436.73,
  B7: 2546.38,
  B8: 2660.96,
  B9: 2812.64,
  B10: 2939.22,
  C11: 3071.48,
  C12: 3209.70,
  C13: 3354.11,
};

const makePjuEffective = (): EffectiveConfig => ({
  org_slug: 'jmu',
  org_name: 'Justiça Militar da União',
  power_name: 'PJU',
  org_sphere: 'federal',
  org_branch: 'pju',
  org_status: 'active',
  salary_bases: {
    auxiliar: AUXILIAR_BASE_2025,
    tecnico: { A1: 3771.88, C13: 5663.47 },
    analista: { A1: 6188.61, C13: 9292.14 },
    funcoes: { fc1: 1215.34, cj1: 7143.98 },
  },
  payroll_rules: {
    gaj_rate: 1.4,
    vr_rate_on_cj1: 0.065,
    specific_gratification_rate: 0.35,
    transport_workdays: 22,
    transport_discount_rate: 0.06,
    overtime_month_hours: 175,
    month_day_divisor: 30,
    irrf_top_rate: 0.275,
  },
  career_catalog: {
    no_function_code: '0',
    no_function_label: 'Sem função',
    cargo_labels: {
      analista: 'Analista',
      tecnico: 'Técnico',
      auxiliar: 'Auxiliar',
    },
  },
  adjustment_schedule: {
    '0': { date: '2025-02-01', label: 'Fev/2025 a Dez/2025', percentage: 0, status: 'promulgated', vetoed: false },
    '1': { date: '2026-01-01', label: 'Jan/2026 a Jun/2026 (Novo AQ)', percentage: 0, status: 'promulgated', vetoed: false },
    '2': { date: '2026-07-01', label: 'Jul/2026 a Jun/2027 (+8%)', percentage: 0.08, status: 'promulgated', vetoed: false },
    '3': {
      date: '2027-07-01',
      label: 'Jul/2027 a Jun/2028 (+8% Acum.)',
      percentage: 0.08,
      status: 'promulgated',
      vetoed: false,
      status_source: VETO_45_URL,
    },
    '4': {
      date: '2028-07-01',
      label: 'Jul/2028 em diante (+8% Acum.)',
      percentage: 0.08,
      status: 'promulgated',
      vetoed: false,
      status_source: VETO_45_URL,
    },
  },
  dailies_rules: {
    rates: { cj: 880.17, analista: 806.82, tecnico: 660.13, auxiliar: 660.13 },
    embarkation_additional: { completo: 586.78, metade: 293.39 },
    external_gloss: { hospedagem: 0.55, alimentacao: 0.25, transporte: 0.2 },
    derived_from_minister: {
      enabled: true,
      minister_per_diem: 1466.95,
      rates_percentages: { cj: 0.6, juiz: 0.95, analista: 0.55, tecnico: 0.45, auxiliar: 0.45 },
      embarkation_percentage_full: 0.4,
      embarkation_percentage_half: 0.2,
    },
  },
});

const round2 = (value: number) => Math.round((value + Number.EPSILON) * 100) / 100;

test('Auxiliar Judiciário: vencimento básico nos 4 marcos normativos (Lei 14.523/2023, Lei 15.293/2025 e Veto 45/2025 promulgado)', () => {
  const courtConfig = mapEffectiveConfigToCourtConfig(makePjuEffective());

  assert.equal(courtConfig.careerCatalog?.cargoLabels?.auxiliar, 'Auxiliar');
  assert.ok(courtConfig.bases?.salario?.auxiliar);

  // Período 0: Fev/2025 (Lei 14.523/2023)
  assert.equal(round2(getEffectiveBasicSalary(0, courtConfig, 'auxiliar', 'A1')), 1933.15);
  assert.equal(round2(getEffectiveBasicSalary(0, courtConfig, 'auxiliar', 'C13')), 3354.11);

  // Período 2: Jul/2026 (+8% - Lei 15.293/2025)
  assert.equal(round2(getEffectiveBasicSalary(2, courtConfig, 'auxiliar', 'A1')), 2087.80);
  assert.equal(round2(getEffectiveBasicSalary(2, courtConfig, 'auxiliar', 'C13')), 3622.44);

  // Período 3: Jul/2027 (+8% acum. - Veto 45/2025 promulgado em 21/12/2026)
  assert.equal(round2(getEffectiveBasicSalary(3, courtConfig, 'auxiliar', 'A1')), 2254.83);
  assert.equal(round2(getEffectiveBasicSalary(3, courtConfig, 'auxiliar', 'C13')), 3912.23);

  // Período 4: Jul/2028 (+8% acum. - Veto 45/2025 promulgado em 21/12/2026)
  assert.equal(round2(getEffectiveBasicSalary(4, courtConfig, 'auxiliar', 'A1')), 2435.21);
  assert.equal(round2(getEffectiveBasicSalary(4, courtConfig, 'auxiliar', 'C13')), 4225.21);
});

test('Cronograma PJU promulgado seleciona parcelas de 2027 e 2028 sem flag de derrubada de veto', () => {
  const courtConfig = mapEffectiveConfigToCourtConfig(makePjuEffective());
  const schedule = courtConfig.adjustment_schedule ?? [];

  assert.equal(schedule.find((entry) => entry.period === 3)?.vetoed, false);
  assert.equal(schedule.find((entry) => entry.period === 4)?.vetoed, false);
  assert.equal(pickPeriodFromScheduleByReference(schedule, 2027, 7), 3);
  assert.equal(pickPeriodFromScheduleByReference(schedule, 2028, 7), 4);
});

test('Diárias de Auxiliar Judiciário aplicam 45% (R$ 660,13 na base PJU/STM e R$ 695,49 no CJF)', () => {
  const pjuConfig = mapEffectiveConfigToCourtConfig(makePjuEffective());
  assert.equal(resolveDailiesDailyRate({ dailiesConfig: pjuConfig.dailies, cargo: 'auxiliar', funcao: '0' }), 660.13);

  const cjfConfig = mapEffectiveConfigToCourtConfig({
    ...makePjuEffective(),
    org_slug: 'cjf',
    dailies_rules: {
      rates: { cj: 850.04, analista: 850.04, tecnico: 695.49, auxiliar: 695.49 },
      embarkation_additional: { completo: 680, metade: 340 },
      external_gloss: { hospedagem: 0.5, transporte: 0.25 },
      derived_from_minister: {
        enabled: true,
        minister_per_diem: 1545.53,
        rates_percentages: { cj: 0.55, analista: 0.55, tecnico: 0.45, auxiliar: 0.45 },
      },
    },
  });
  assert.equal(resolveDailiesDailyRate({ dailiesConfig: cjfConfig.dailies, cargo: 'auxiliar', funcao: '0' }), 695.49);
});
