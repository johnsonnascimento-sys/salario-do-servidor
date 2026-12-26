/** Configuração efetiva da PMESP montada a partir das migrações, sem banco. */
export function militaryEffectiveConfig(read: (path: string) => string) {
    const sql = (name: string) => read(`supabase/migrations/${name}.sql`);
    const migration = ['20261224140000_register_pm_sp_power_and_org', '20261224150000_pm_sp_military_payroll_rules'].map(sql).join('\n');
    const power: Record<string, any> = Object.fromEntries([...migration.matchAll(/\('(\w+)', \$json\$([\s\S]*?)\$json\$::jsonb\)/g)]
        .map(([, key, json]) => [key, JSON.parse(json)]));
    power.military_payroll_rules = JSON.parse(migration.match(/'military_payroll_rules', \$json\$([\s\S]*?)\$json\$::jsonb/)![1]);
    for (const name of ['20261224160000_pm_sp_service_time_pro_labore', '20261224170000_pm_sp_thirteenth_vacation', '20261224180000_pm_sp_extra_duty']) {
        Object.assign(power.military_payroll_rules, JSON.parse(sql(name).match(/\$json\$([\s\S]*?)\$json\$::jsonb/)![1]));
    }
    // Entrega 1: graus de insalubridade, remoção do limite artificial de quinquênios,
    // premissa contributiva condicional do pro labore e denominações por competência.
    const entrega1Sql = sql('20261224210000_pm_sp_entrega1_monthly_rules');
    const hazardPatch = JSON.parse(entrega1Sql.match(/\$hazard\$([\s\S]*?)\$hazard\$::jsonb/)![1]);
    const ranksPatch = JSON.parse(entrega1Sql.match(/\$ranks\$([\s\S]*?)\$ranks\$::jsonb/)![1]);
    Object.assign(power.military_payroll_rules.hazard_pay.versions[0], hazardPatch);
    power.military_payroll_rules.service_time.max_input_periods = null;
    power.military_payroll_rules.service_time.versions[0].sixth_includes_hazard_pending = 'P-01';
    power.military_payroll_rules.pro_labore.pension_contribution_default = true;
    Object.assign(power.career_catalog, ranksPatch);

    // Entrega 2: UFESP/UBV separadas (P-07 pending_check em 2027), DEJEM com IRRF ordinário (PUIL 022),
    // Atividade Delegada (limites 8h/80h e Capital SP), auxílio-alimentação e teto combinado 30 UFESPs.
    const entrega2Sql = sql('20261224220000_pm_sp_entrega2_duty_and_meal_rules');
    power.military_payroll_rules.reference_unit = JSON.parse(entrega2Sql.match(/\$ref_unit\$([\s\S]*?)\$ref_unit\$::jsonb/)![1]);
    power.military_payroll_rules.ubv_unit = JSON.parse(entrega2Sql.match(/\$ubv_unit\$([\s\S]*?)\$ubv_unit\$::jsonb/)![1]);
    Object.assign(power.military_payroll_rules.duty_shift.versions[0], JSON.parse(entrega2Sql.match(/\$duty_patch\$([\s\S]*?)\$duty_patch\$::jsonb/)![1]));
    Object.assign(power.military_payroll_rules.delegated_activity, JSON.parse(entrega2Sql.match(/\$delegated_patch\$([\s\S]*?)\$delegated_patch\$::jsonb/)![1]));
    power.military_payroll_rules.food_allowance = JSON.parse(entrega2Sql.match(/\$food_allowance\$([\s\S]*?)\$food_allowance\$::jsonb/)![1]);
    power.military_payroll_rules.meal_allowance.versions[0].max_monthly_units = 30;

    // Entrega 3: Compensação Orgânica (3A), Representações (3B), Aulas/Bancas/Comissões (3C),
    // Bonificação por Resultados (3D) e Diárias de Viagem Nacional (3E).
    const entrega3Sql = sql('20261224230000_pm_sp_entrega3_gratifications_and_credits');
    power.military_payroll_rules.organic_compensation = JSON.parse(entrega3Sql.match(/\$organic_comp\$([\s\S]*?)\$organic_comp\$::jsonb/)![1]);
    power.military_payroll_rules.representation_gratification = JSON.parse(entrega3Sql.match(/\$representation\$([\s\S]*?)\$representation\$::jsonb/)![1]);
    power.military_payroll_rules.teaching_and_exams = JSON.parse(entrega3Sql.match(/\$teaching_exams\$([\s\S]*?)\$teaching_exams\$::jsonb/)![1]);
    power.military_payroll_rules.results_bonus = JSON.parse(entrega3Sql.match(/\$results_bonus\$([\s\S]*?)\$results_bonus\$::jsonb/)![1]);
    power.military_payroll_rules.travel_dailies = JSON.parse(entrega3Sql.match(/\$travel_dailies\$([\s\S]*?)\$travel_dailies\$::jsonb/)![1]);

    power.military_payroll_rules.results_bonus = {
        ...JSON.parse(sql('20261226130000_pmesp_results_bonus_projection').split('$projection$')[1]),
        ...power.military_payroll_rules.results_bonus,
    };

    // Entrega 4: 13º por vigência e férias proporcionais.
    Object.assign(power.military_payroll_rules, JSON.parse(sql('20261224235000_pm_sp_entrega4_thirteenth_vacation')
        .match(/\$entrega4\$([\s\S]*?)\$entrega4\$::jsonb/)![1]));

    // Entrega 5: enquadramento de todos os créditos no teto e teto de 2027 a conferir. O abate continua desligado.
    const entrega5Sql = sql('20261225010000_pm_sp_entrega5_ceiling');
    const ceilingSql = sql('20261224190000_pm_sp_abate_teto');
    const block = (text: string, tag: string) => JSON.parse(text.split(`$${tag}$`)[1]);
    power.abate_teto_rules = block(ceilingSql, 'rules');
    Object.assign(power.abate_teto_rules.versions[0].rubrics, block(entrega3Sql, 'ceiling_e3'), block(entrega5Sql, 'ceiling_e5'));
    power.abate_teto_activation = block(ceilingSql, 'activation');
    power.constitutional_ceiling_subcap.versions = block(entrega5Sql, 'subcap_e5');

    // Pensão alimentícia no IRRF e UFESP de 07 a 12/2025, a conferir.
    const alimonySql = sql('20261225020000_pm_sp_alimony_meal_service_month');
    power.military_payroll_rules.reference_unit.versions.unshift(...block(alimonySql, 'ufesp_2025'));
    Object.assign(power.military_payroll_rules, block(alimonySql, 'alimony'));

    // UFESP de 2025, 2026 e 2027 conferida no Diário Oficial (encerra a P-07).
    power.military_payroll_rules.reference_unit.versions = block(sql('20261225030000_pm_sp_ufesp_official_acts'), 'ufesp_doe');

    // Fase 2: CBPM no 13º e no terço, IRRF de bancas e comissões, tabela do MPSP e outros órgãos do Estado.
    const phase2Sql = sql('20261225040000_pm_sp_fase2_contributions_and_representation');
    const military = power.military_payroll_rules;
    military.thirteenth.versions = military.thirteenth.versions.map((version: any) => ({
        ...version, ...block(phase2Sql, 'medical_13'), advance_medical_withheld: version.advance_pension_withheld,
    }));
    Object.assign(military.vacation.versions[0], block(phase2Sql, 'vacation_medical'));
    Object.assign(military.teaching_and_exams.versions[0], block(phase2Sql, 'exam_tax'));
    Object.assign(military.representation_gratification, block(phase2Sql, 'representation_f2'));

    // Fase 3, grupo 1: substituição, ajuda de custo e licença-prêmio em dinheiro.
    const phase3Sql = sql('20261225050000_pm_sp_fase3_active_credits');
    Object.assign(military, block(phase3Sql, 'fase3'));
    Object.assign(power.abate_teto_rules.versions[0].rubrics, block(phase3Sql, 'ceiling_f3'));

    // Demonstrativo de 10/2026: encerra a P-01, terço sem CBPM por padrão, base da pensão e truncamento.
    const payslipSql = sql('20261225070000_pmesp_payslip_2026_10_adjustments');
    delete military.service_time.versions[0].sixth_includes_hazard_pending;
    military.cents_truncation = block(payslipSql, 'truncation');
    Object.assign(military.vacation.versions[0], block(payslipSql, 'vacation_payslip'));
    Object.assign(military.alimony.versions[0], block(payslipSql, 'alimony_payslip'));

    // Fase 3, grupo 2: jeton, abono de permanência, viagem internacional, margem consignável e aviso de promoção.
    const group2Sql = sql('20261225080000_pmesp_fase3_group2');
    Object.assign(military, block(group2Sql, 'group2'));
    Object.assign(power.abate_teto_rules.versions[0].rubrics, block(group2Sql, 'ceiling_g2'));

    // Fase 4, grupo 1: reserva, reforma e pensão.
    const phase4Sql = sql('20261225090000_pmesp_fase4_inactive_and_pension');
    Object.assign(military, block(phase4Sql, 'inactive'));

    // Fase 4, grupo 2: reserva designada, acumulação de benefícios e benefícios à parte.
    const phase4Group2Sql = sql('20261225100000_pmesp_fase4_group2');
    Object.assign(military, block(phase4Group2Sql, 'group2'));
    Object.assign(power.abate_teto_rules.versions[0].rubrics, block(phase4Group2Sql, 'ceiling_f4'));

    // Fase 5: códigos de padrão publicados nos anexos das leis.
    const rankCodes: Record<string, [string, string]> = block(sql('20261226100000_pmesp_fase5_links_and_rank_codes'), 'codes');
    for (const version of power.career_catalog.rank_versions) {
        for (const [rank, [wrong, right]] of Object.entries(rankCodes)) {
            const entry = version.padrao_labels[rank];
            if (entry.standardCode === wrong) entry.standardCode = right;
        }
    }

    // Frações da diária parcial: a migração acrescenta as chaves sem sobrescrever o que já existe.
    const fractions = block(sql('20261226120000_pmesp_travel_daily_fractions'), 'fractions');
    military.travel_dailies.versions = military.travel_dailies.versions.map((version: any) => ({ ...fractions, ...version }));

    const sheet = JSON.parse(read('supabase/catalogs/estadual/pmesp.json'));
    return {
        ...power, org_slug: sheet.org_slug, org_name: sheet.org_name, power_name: sheet.power_name,
        dependent_deduction: 189.59,
        retirement_tax_exemption: block(phase4Sql, 'exemption'),
        minimum_wage: { versions: [...block(phase4Group2Sql, 'wage').versions, ...block(sql('20261226110000_minimum_wage_2027'), 'wage_2027')] },
        rgps_tables: { versions: [
            { valid_from: '2025-01-01', valid_to: '2025-12-31', teto: 8157.41, faixas: [], source: 'https://example.org' },
            { valid_from: '2026-01-01', valid_to: '2026-12-31', teto: 8475.55, faixas: [], source: 'https://example.org' },
        ] },
        constitutional_ceiling_reference: {
            versions: [{ valid_from: '2025-01-01', valid_to: null, amount: 46366.19, source: 'https://example.org' }],
        },
        // Tabela mensal de 2026 (Lei nº 15.270/2025), na forma de global_config.ir_deduction.
        ir_deduction: { '2026': {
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
        } },
    };
}
