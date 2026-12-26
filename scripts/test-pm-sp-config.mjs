import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'vite';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const migration = ['20261224140000_register_pm_sp_power_and_org', '20261224150000_pm_sp_military_payroll_rules']
  .map(name => read(`supabase/migrations/${name}.sql`)).join('\n');
const power = Object.fromEntries([...migration.matchAll(/\('(\w+)', \$json\$([\s\S]*?)\$json\$::jsonb\)/g)]
  .map(([, key, json]) => [key, JSON.parse(json)]));
power.military_payroll_rules = JSON.parse(migration.match(/'military_payroll_rules', \$json\$([\s\S]*?)\$json\$::jsonb/)[1]);
Object.assign(power.military_payroll_rules, JSON.parse(read('supabase/migrations/20261224160000_pm_sp_service_time_pro_labore.sql')
  .match(/\$json\$([\s\S]*?)\$json\$::jsonb/)[1]));
Object.assign(power.military_payroll_rules, JSON.parse(read('supabase/migrations/20261224170000_pm_sp_thirteenth_vacation.sql')
  .match(/\$json\$([\s\S]*?)\$json\$::jsonb/)[1]));
Object.assign(power.military_payroll_rules, JSON.parse(read('supabase/migrations/20261224180000_pm_sp_extra_duty.sql')
  .match(/\$json\$([\s\S]*?)\$json\$::jsonb/)[1]));
const entrega1Sql = read('supabase/migrations/20261224210000_pm_sp_entrega1_monthly_rules.sql');
Object.assign(power.military_payroll_rules.hazard_pay.versions[0], JSON.parse(entrega1Sql.match(/\$hazard\$([\s\S]*?)\$hazard\$::jsonb/)[1]));
power.military_payroll_rules.service_time.max_input_periods = null;
power.military_payroll_rules.service_time.versions[0].sixth_includes_hazard_pending = 'P-01';
power.military_payroll_rules.pro_labore.pension_contribution_default = true;
Object.assign(power.career_catalog, JSON.parse(entrega1Sql.match(/\$ranks\$([\s\S]*?)\$ranks\$::jsonb/)[1]));
const entrega2Sql = read('supabase/migrations/20261224220000_pm_sp_entrega2_duty_and_meal_rules.sql');
power.military_payroll_rules.reference_unit = JSON.parse(entrega2Sql.match(/\$ref_unit\$([\s\S]*?)\$ref_unit\$::jsonb/)[1]);
power.military_payroll_rules.ubv_unit = JSON.parse(entrega2Sql.match(/\$ubv_unit\$([\s\S]*?)\$ubv_unit\$::jsonb/)[1]);
Object.assign(power.military_payroll_rules.duty_shift.versions[0], JSON.parse(entrega2Sql.match(/\$duty_patch\$([\s\S]*?)\$duty_patch\$::jsonb/)[1]));
Object.assign(power.military_payroll_rules.delegated_activity, JSON.parse(entrega2Sql.match(/\$delegated_patch\$([\s\S]*?)\$delegated_patch\$::jsonb/)[1]));
power.military_payroll_rules.food_allowance = JSON.parse(entrega2Sql.match(/\$food_allowance\$([\s\S]*?)\$food_allowance\$::jsonb/)[1]);
power.military_payroll_rules.meal_allowance.versions[0].max_monthly_units = 30;
const entrega3Sql = read('supabase/migrations/20261224230000_pm_sp_entrega3_gratifications_and_credits.sql');
power.military_payroll_rules.organic_compensation = JSON.parse(entrega3Sql.match(/\$organic_comp\$([\s\S]*?)\$organic_comp\$::jsonb/)[1]);
power.military_payroll_rules.representation_gratification = JSON.parse(entrega3Sql.match(/\$representation\$([\s\S]*?)\$representation\$::jsonb/)[1]);
power.military_payroll_rules.teaching_and_exams = JSON.parse(entrega3Sql.match(/\$teaching_exams\$([\s\S]*?)\$teaching_exams\$::jsonb/)[1]);
power.military_payroll_rules.results_bonus = JSON.parse(entrega3Sql.match(/\$results_bonus\$([\s\S]*?)\$results_bonus\$::jsonb/)[1]);
power.military_payroll_rules.travel_dailies = JSON.parse(entrega3Sql.match(/\$travel_dailies\$([\s\S]*?)\$travel_dailies\$::jsonb/)[1]);
Object.assign(power.military_payroll_rules.travel_dailies.versions[0],
    JSON.parse(read('supabase/migrations/20261226120000_pmesp_travel_daily_fractions.sql').split('$fractions$')[1]));
power.military_payroll_rules.results_bonus = {
    ...JSON.parse(read('supabase/migrations/20261226130000_pmesp_results_bonus_projection.sql').split('$projection$')[1]),
    ...power.military_payroll_rules.results_bonus,
};
const entrega4Sql = read('supabase/migrations/20261224235000_pm_sp_entrega4_thirteenth_vacation.sql');
Object.assign(power.military_payroll_rules, JSON.parse(entrega4Sql.match(/\$entrega4\$([\s\S]*?)\$entrega4\$::jsonb/)[1]));
const ceilingSql = read('supabase/migrations/20261224190000_pm_sp_abate_teto.sql');
const ceilingRules = JSON.parse(ceilingSql.match(/\$rules\$([\s\S]*?)\$rules\$/)[1]);
Object.assign(ceilingRules.versions[0].rubrics, JSON.parse(entrega3Sql.match(/\$ceiling_e3\$([\s\S]*?)\$ceiling_e3\$::jsonb/)[1]));
const entrega5Sql = read('supabase/migrations/20261225010000_pm_sp_entrega5_ceiling.sql');
Object.assign(ceilingRules.versions[0].rubrics, JSON.parse(entrega5Sql.split('$ceiling_e5$')[1]));
power.constitutional_ceiling_subcap.versions = JSON.parse(entrega5Sql.split('$subcap_e5$')[1]);
const phase2 = tag => JSON.parse(read('supabase/migrations/20261225040000_pm_sp_fase2_contributions_and_representation.sql').split(`$${tag}$`)[1]);
const military = power.military_payroll_rules;
military.thirteenth.versions = military.thirteenth.versions.map(version => ({
  ...version, ...phase2('medical_13'), advance_medical_withheld: version.advance_pension_withheld,
}));
Object.assign(military.vacation.versions[0], phase2('vacation_medical'));
Object.assign(military.teaching_and_exams.versions[0], phase2('exam_tax'));
Object.assign(military.representation_gratification, phase2('representation_f2'));
const ceilingActivation = JSON.parse(ceilingSql.match(/\$activation\$([\s\S]*?)\$activation\$/)[1]);
const sheet = JSON.parse(read('supabase/catalogs/estadual/pmesp.json'));

// Aluno-Soldado em 12/2026 confere com o simulador de referência; os demais saem de cálculo independente
// (padrão + RETP + insalubridade; previdência 10,5%; CBPM 2%; IRRF com o redutor da Lei nº 15.270/2025).
// [padrão, bruto, previdência, CBPM, IRRF, líquido]
const december2026 = [
  ['Comandante-Geral', 23833.75, 2502.54, 476.68, 4957.35, 15897.18],
  ['Coronel', 19777.51, 2076.64, 395.55, 3959.01, 13346.31],
  ['Tenente-Coronel', 18570.07, 1949.86, 371.40, 3661.83, 12586.98],
  ['Major', 17527.43, 1840.38, 350.55, 3405.21, 11931.29],
  ['Capitão', 16608.77, 1743.92, 332.18, 3179.10, 11353.57],
  ['1º Tenente', 15451.13, 1622.37, 309.02, 2894.18, 10625.56],
  ['2º Tenente', 10737.09, 1127.39, 214.74, 1733.94, 7661.02],
  ['Aspirante a Oficial', 10318.83, 1083.48, 206.38, 1630.99, 7397.98],
  ['Aluno-Oficial 4º ano', 6300.61, 661.56, 126.01, 502.28, 5010.76],
  ['Aluno-Oficial 3º ano', 6110.09, 641.56, 122.20, 430.03, 4916.30],
  ['Aluno-Oficial 2º ano', 5690.35, 597.49, 113.81, 268.16, 4710.89],
  ['Aluno-Oficial 1º ano', 5460.65, 573.37, 109.21, 174.41, 4603.66],
  ['Subtenente', 8885.93, 933.02, 177.72, 1278.32, 6496.87],
  ['1º Sargento', 7800.65, 819.07, 156.01, 1011.20, 5814.37],
  ['2º Sargento', 7103.23, 745.84, 142.06, 806.69, 5408.64],
  ['3º Sargento', 6330.05, 664.66, 126.60, 513.44, 5025.35],
  ['Cabo', 6158.27, 646.62, 123.17, 448.29, 4940.19],
  ['Soldado', 5757.89, 604.58, 115.16, 295.72, 4742.43],
  ['Aluno-Soldado', 5482.51, 575.66, 109.65, 183.33, 4613.87],
];
// Tabela mensal de 2026 (Lei nº 15.270/2025), na forma de global_config.ir_deduction.
const ir = {
  deduction: 908.73, reference: 'Lei nº 15.270/2025', valid_from: '2026-01-01', rra: { status: 'pending' },
  brackets: [
    { min: 0, max: 2428.80, rate: 0, deduction: 0 },
    { min: 2428.81, max: 2826.65, rate: 0.075, deduction: 182.16 },
    { min: 2826.66, max: 3751.05, rate: 0.15, deduction: 394.16 },
    { min: 3751.06, max: 4664.68, rate: 0.225, deduction: 675.49 },
    { min: 4664.69, max: null, rate: 0.275, deduction: 908.73 },
  ],
  payroll: { simplifiedDeduction: 607.20, reductionApplicable: true, reduction: {
    status: 'verified', exemptIncome: 5000, partialIncome: 7350, maxReduction: 312.89, intercept: 978.62, slope: 0.133145,
  } },
};

// Lei nº 18.441/2026, Anexo III (vigência 01/04/2026).
const april2026 = {
  oficial: {
    'Comandante-Geral': 11524.04, Coronel: 9495.92, 'Tenente-Coronel': 8892.20, Major: 8370.88,
    'Capitão': 7911.55, '1º Tenente': 7332.73, '2º Tenente': 4975.71,
  },
  praca_especial: {
    'Aspirante a Oficial': 4766.58, 'Aluno-Oficial 4º ano': 2757.47, 'Aluno-Oficial 3º ano': 2662.21,
    'Aluno-Oficial 2º ano': 2452.34, 'Aluno-Oficial 1º ano': 2337.49,
  },
  praca: {
    Subtenente: 4050.13, '1º Sargento': 3507.49, '2º Sargento': 3158.78, '3º Sargento': 2772.19,
    Cabo: 2686.30, Soldado: 2486.11, 'Aluno-Soldado': 2348.42,
  },
};

const server = await createServer({
  configFile: false,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
});

try {
  const { mapEffectiveConfigToCourtConfig } = await server.ssrLoadModule('/src/services/config/mapEffectiveConfig.ts');
  const { getPeriodData, resolveSecondaryGratificationForParams } =
    await server.ssrLoadModule('/src/services/agency/engine/modules/baseCalculations.ts');
  const { resolveEffectiveConstitutionalCeiling } =
    await server.ssrLoadModule('/src/services/config/constitutionalCeiling.ts');
  const { validateDeclarativePayrollConfig } =
    await server.ssrLoadModule('/src/services/admin/remunerationConfigValidation.ts');

  for (const key of ['remuneration_model', 'constitutional_ceiling_subcap']) {
    validateDeclarativePayrollConfig(key, power[key]);
  }
  const config = mapEffectiveConfigToCourtConfig({
    ...power, org_slug: sheet.org_slug, org_name: sheet.org_name, power_name: sheet.power_name,
  });

  assert.deepEqual(getPeriodData(1, config).salario, april2026);
  assert.equal(getPeriodData(0, config).salario.praca.Soldado, 2260.10);
  assert.equal(getPeriodData(0, config).salario.oficial.Coronel, 8632.65);
  assert.equal(resolveSecondaryGratificationForParams({ periodo: 1 }, 2348.42, config).amount, 2348.42);

  const federal = { versions: [{ valid_from: '2025-01-01', valid_to: null, amount: 46366.19, source: 'https://example.org' }] };
  for (const [year, month] of [[2025, 7], [2026, 12], [2027, 1]]) {
    const ceiling = resolveEffectiveConstitutionalCeiling(federal, power.constitutional_ceiling_subcap, year, month);
    assert.equal(ceiling.amount, 36301.53, `${month}/${year}`);
    assert.equal(ceiling.isSubcap, true);
  }
  const { AgencyCalculationEngine } =
    await server.ssrLoadModule('/src/services/agency/engine/AgencyCalculationEngine.ts');
  const engine = new AgencyCalculationEngine();
  const agencyConfig = mapEffectiveConfigToCourtConfig({
    ...power, org_slug: sheet.org_slug, org_name: sheet.org_name, power_name: sheet.power_name,
    ir_deduction: { '2026': ir }, dependent_deduction: 189.59,
  });
  const cargoOf = padrao => Object.keys(april2026).find(cargo => padrao in april2026[cargo]);
  const calculate = (padrao, extra = {}) => engine.calculateTotal({
    agencyConfig, orgSlug: sheet.org_slug, competencia: '2026-12', periodo: 1, tabelaIR: '2026',
    cargo: cargoOf(padrao), padrao, dependents: 0, discounts: 0, rubricasExtras: [], tipoCalculo: 'comum',
    manualFerias: false, ferias1_3: 0, ...extra,
  });

  for (const [padrao, gross, pension, medical, tax, net] of december2026) {
    const result = await calculate(padrao);
    assert.deepEqual(
      [result.totalGross, result.breakdown.pss, result.breakdown.cbpm, result.breakdown.irrf, result.netSalary],
      [gross, pension, medical, tax, net], padrao);
  }
  const without = await calculate('Aluno-Soldado', { militaryHazardPay: false, militaryMedicalAssistance: false });
  assert.deepEqual([without.totalGross, without.breakdown.pss, without.breakdown.cbpm], [4696.84, 493.17, 0]);
  const dependent = await calculate('Coronel', { dependents: 1 });
  assert.equal(dependent.breakdown.irrf, 3906.87);
  await assert.rejects(calculate('Cabo', { competencia: '2025-06' }), /não há regra cadastrada/);
  await assert.rejects(calculate('Cabo', { tipoCalculo: 'nov' }), /campos federais de 13º/);
  await assert.rejects(calculate('Cabo', { rubricasExtras: [{ tipo: 'C', valor: 1 }] }), /rubricas manuais/);
  // Tempo de serviço: os valores de praças conferem com o simulador de referência.
  const parts = result => [result.breakdown.quinquenios, result.breakdown.sextaParte, result.totalGross];
  assert.deepEqual(parts(await calculate('Soldado', { militaryServicePeriods: 1 })), [248.61, 0, 6006.50]);
  assert.deepEqual(parts(await calculate('Soldado', { militaryServicePeriods: 1, militaryServiceOnHazard: true })), [287.89, 0, 6045.78]);
  // 15 anos ainda não dá sexta-parte; 20 anos dá, com a insalubridade na base.
  const fifteen = await calculate('Cabo', { militaryServicePeriods: 3 });
  assert.equal(fifteen.breakdown.sextaParte, 0);
  const twenty = await calculate('Cabo', { militaryServicePeriods: 4 });
  assert.deepEqual(parts(twenty), [1074.52, 1205.47, 8438.26]);
  assert.equal(twenty.breakdown.militaryPayrollMemory.serviceTime.hazardInSixth, true);
  // Oficial com pro labore e 25 anos: o pro labore entra nas duas bases.
  const commander = await calculate('Coronel', { militaryFunction: 'batalhao_centro', militaryServicePeriods: 5 });
  assert.deepEqual([commander.breakdown.proLabore, ...parts(commander), commander.breakdown.pss, commander.breakdown.irrf, commander.netSalary],
    [788.16, 4945.00, 4251.78, 29762.45, 3125.06, 6416.55, 19625.59]);
  await assert.rejects(calculate('Cabo', { militaryFunction: 'batalhao_centro' }), /não se aplica/);
  const tenPeriods = await calculate('Cabo', { militaryServicePeriods: 10 });
  assert.equal(tenPeriods.breakdown.militaryPayrollMemory.serviceTime.periods, 10);
  await assert.rejects(calculate('Cabo', { militaryServicePeriods: -1 }), /inválida/);
  // 13º e férias somados ao mês; Entrega 1 aplica desconto simplificado (R$ 607,20) na folha mensal (+R$ 0,72 no Soldado 0a).
  const extra = async (militaryPayMode, more = {}) => {
    const result = await calculate('Soldado', { militaryPayMode, ...more });
    return [result.totalGross, result.netSalary];
  };
  // Entrega 4: em 2026 a previdência do 13º sai só no acerto (Decreto nº 70.310/2025), então R$ 261,04 passam da 1ª parte para o acerto.
  assert.deepEqual(await extra('natalina_1'), [8244, 7228.54]);
  // Fase 2: CBPM de 2% sobre o 13º inteiro (5.757,89 → 115,16) e sobre o terço (1.919,30 → 38,39).
  assert.deepEqual(await extra('natalina_2'), [11515.78, 6998.75]);
  assert.deepEqual(await extra('ferias'), [7677.19, 6623.34]);
  // Terço abaixo do limite de isenção: sem imposto, mesmo sem dependentes.
  const holiday = await calculate('Subtenente', { militaryServicePeriods: 7, militaryPayMode: 'ferias' });
  assert.deepEqual([holiday.totalGross, holiday.netSalary], [18232.69, 13975.31]); // Terço de 4.558,17: CBPM de 91,16.
  // Meio centavo no adiantamento sobe.
  const half = await calculate('1º Sargento', { competencia: '2026-03', periodo: 0, militaryServicePeriods: 7, militaryPayMode: 'natalina_1' });
  assert.equal(half.totalGross, 16048.37);
  // Oficial: o adiantamento deixa de fora insalubridade e pro labore.
  const officer = await calculate('Coronel', { militaryFunction: 'batalhao_centro', militaryPayMode: 'natalina_1' });
  const officerLines = officer.breakdown.militaryPayrollMemory.thirteenth.lines;
  assert.equal(officerLines[0].credit, 9495.92);
  console.log('PMESP: 13º e 1/3 de férias conferidos.');
  // Extras do mês (Entrega 2): Atividade Delegada e diária sem descontos; DEJEM com IRRF ordinário (PUIL 022).
  const plain = await calculate('Soldado');
  const extrasResult = await calculate('Soldado', { militaryDutyShifts: 10, militaryDelegatedActivity: 737.6, militaryMealShift: '12-18', militaryMealShifts: 12 });
  assert.deepEqual(extrasResult.breakdown.militaryPayrollMemory.duty.lines.map(line => line.credit), [3073.60, 737.60, 922.08]);
  assert.equal(extrasResult.breakdown.pss, plain.breakdown.pss);
  assert.equal(extrasResult.breakdown.cbpm, plain.breakdown.cbpm);
  assert.ok(extrasResult.breakdown.irrf > plain.breakdown.irrf);
  assert.equal(extrasResult.totalBenefits, 922.08);
  const extrasExempt = await calculate('Soldado', { militaryDutyShifts: 10, militaryDutyTaxExemptJudicial: true, militaryDelegatedActivity: 737.6, militaryMealShift: '12-18', militaryMealShifts: 12 });
  assert.equal(extrasExempt.totalDeductions, plain.totalDeductions);
  assert.equal(Math.round((extrasExempt.netSalary - plain.netSalary) * 100), 473328);
  const officerShift = await calculate('Coronel', { militaryDutyShifts: 1 });
  assert.equal(officerShift.breakdown.militaryPayrollMemory.duty.lines[0].credit, 368.83);
  await assert.rejects(calculate('Aluno-Soldado', { militaryDutyShifts: 1 }), /não se aplica/);
  await assert.rejects(calculate('Cabo', { militaryDutyShifts: 11 }), /até 10/);
  await assert.rejects(calculate('Cabo', { militaryMealShift: '18-24', militaryMealShifts: 11 }), /limite mensal/);
  console.log('PMESP: DEJEM, Atividade Delegada e diária conferidas.');
  // Abate-teto: desligado na migration; o ensaio liga a ativação só para conferir a conta.
  const withCeiling = enabled => {
    const config = mapEffectiveConfigToCourtConfig({
      ...power, org_slug: sheet.org_slug, org_name: sheet.org_name, power_name: sheet.power_name,
      ir_deduction: { '2026': ir }, dependent_deduction: 189.59, constitutional_ceiling_reference: federal,
      abate_teto_rules: ceilingRules,
      abate_teto_activation: { versions: ceilingActivation.versions.map(version => ({ ...version, enabled })) },
    });
    return (padrao, extra = {}) => calculate(padrao, { agencyConfig: config, ...extra });
  };
  assert.deepEqual(ceilingActivation.versions.map(version => version.enabled), [false]);
  const top = { militaryFunction: 'casa_militar', militaryServicePeriods: 9 };
  const off = await withCeiling(false)('Comandante-Geral', top);
  assert.equal(off.breakdown.abateTeto, 0);
  assert.equal(off.breakdown.militaryPayrollMemory.ceiling, undefined);
  const on = await withCeiling(true)('Comandante-Geral', top);
  const excess = Math.round((on.totalGross - 36301.53) * 100) / 100;
  assert.ok(excess > 0);
  assert.equal(on.breakdown.abateTeto, excess);
  assert.equal(on.totalGross, off.totalGross);
  assert.equal(on.breakdown.pss, 3811.66);
  assert.equal(on.breakdown.cbpm, 726.03);
  assert.ok(on.netSalary < off.netSalary);
  // Extras indenizatórios não entram na soma; 13º é apurado à parte, também limitado ao teto.
  const extras = await withCeiling(true)('Comandante-Geral', { ...top, militaryDutyShifts: 10, militaryPayMode: 'natalina_2' });
  assert.equal(extras.breakdown.abateTeto, excess);
  assert.equal(extras.breakdown.militaryPayrollMemory.thirteenth.lines[0].credit, 36301.53);
  assert.equal((await withCeiling(true)('Cabo')).breakdown.abateTeto, 0);
  console.log('PMESP: abate-teto conferido com a ativação ligada só no ensaio.');
  // Memória estruturada de IRRF para 13º (2ª parte) e 1/3 de férias (incluindo isenção).
  const thirteenth2 = await calculate('Soldado', { militaryPayMode: 'natalina_2' });
  assert.ok(thirteenth2.incomeTaxMemory?.thirteenth);
  assert.equal(thirteenth2.incomeTaxMemory.thirteenth.tipo, '13');
  assert.ok(thirteenth2.breakdown.militaryPayrollMemory.thirteenth.pension?.totalAmount > 0);
  const vacationSoldado = await calculate('Soldado', { militaryPayMode: 'ferias' });
  assert.ok(vacationSoldado.incomeTaxMemory?.vacation);
  assert.equal(vacationSoldado.incomeTaxMemory.vacation.tipo, 'ferias');
  assert.equal(vacationSoldado.incomeTaxMemory.vacation.impostoRetido, 0);
  assert.equal(vacationSoldado.incomeTaxMemory.vacation.redutorAplicavel, true);
  // Rubricas avulsas militares: créditos com e sem incidências e múltiplos descontos sem dedução tributária.
  const baseSoldado = await calculate('Soldado');
  const creditNoTax = await calculate('Soldado', {
    militaryManualRubrics: [{ id: 'm1', tipo: 'C', descricao: 'Ressarcimento', valor: 200, incideIR: false, incidePrevidencia: false, incideAssistenciaMedica: false }],
  });
  assert.equal(creditNoTax.totalGross, Math.round((baseSoldado.totalGross + 200) * 100) / 100);
  assert.equal(creditNoTax.totalDeductions, baseSoldado.totalDeductions);
  assert.equal(creditNoTax.netSalary, Math.round((baseSoldado.netSalary + 200) * 100) / 100);
  const creditWithAllTax = await calculate('Soldado', {
    militaryManualRubrics: [{ id: 'm2', tipo: 'C', descricao: 'Diferença Salarial', valor: 1000, incideIR: true, incidePrevidencia: true, incideAssistenciaMedica: true }],
  });
  assert.equal(creditWithAllTax.breakdown.pss, Math.round((baseSoldado.totalGross + 1000) * 0.105 * 100) / 100);
  assert.equal(creditWithAllTax.breakdown.cbpm, Math.round((baseSoldado.totalGross + 1000) * 0.02 * 100) / 100);
  assert.ok(creditWithAllTax.breakdown.irrf > baseSoldado.breakdown.irrf);
  const multiDiscounts = await calculate('Soldado', {
    militaryManualRubrics: [
      { id: 'd1', tipo: 'D', descricao: 'Consignado A', valor: 150, incideIR: false, incidePrevidencia: false, incideAssistenciaMedica: false },
      { id: 'd2', tipo: 'D', descricao: 'Associação', valor: 50.25, incideIR: false, incidePrevidencia: false, incideAssistenciaMedica: false },
    ],
  });
  assert.equal(multiDiscounts.breakdown.pss, baseSoldado.breakdown.pss);
  assert.equal(multiDiscounts.breakdown.cbpm, baseSoldado.breakdown.cbpm);
  assert.equal(multiDiscounts.breakdown.irrf, baseSoldado.breakdown.irrf);
  assert.equal(Math.round((baseSoldado.netSalary - multiDiscounts.netSalary) * 100), 20025);
  console.log('PMESP: memória de IR (13º/férias) e rubricas avulsas militares conferidas.');
  console.log('PMESP: padrões, subteto, folha dos 19 postos, tempo de serviço e pro labore conferidos.');
} finally {
  await server.close();
}
