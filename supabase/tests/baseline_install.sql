BEGIN;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_tables WHERE schemaname = 'public' AND NOT rowsecurity)
    OR has_table_privilege('anon', 'public.global_config', 'INSERT,UPDATE,DELETE,TRUNCATE')
    OR has_function_privilege('anon', 'public.admin_list_users()', 'EXECUTE')
    OR NOT has_function_privilege('supabase_auth_admin', 'public.hook_before_user_created(jsonb)', 'EXECUTE')
    OR (SELECT count(*) FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects'
        AND policyname IN ('assets_qrcodes_admin_select', 'assets_qrcodes_admin_insert',
                           'assets_qrcodes_admin_update', 'assets_qrcodes_admin_delete')) <> 4
    OR NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'assets' AND public AND file_size_limit = 2097152)
  THEN
    RAISE EXCEPTION 'Falha nas verificações do baseline';
  END IF;
END;
$$;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.org_config
      WHERE org_slug IN ('jmu', 'cjf')
        AND configuration #> '{birth_allowance_rules,enabled}' = 'true'::jsonb
        AND jsonb_typeof(configuration #> '{org_capabilities,birthAllowance}') = 'object') <> 2
  THEN
    RAISE EXCEPTION 'Auxílio-natalidade deve estar configurado para JMU e CJF após a instalação';
  END IF;
END;
$$;

DO $gas_pesquisa_assert$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name = 'MPU' AND config_key = 'specific_gratification_rates' AND valid_to IS NULL
      AND config_value->'gas_pesquisa' = '0.25'::jsonb
  ) OR EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name <> 'MPU' AND config_key = 'specific_gratification_rates' AND valid_to IS NULL
      AND config_value ? 'gas_pesquisa'
  ) THEN
    RAISE EXCEPTION 'GAS de pesquisa deve estar configurada exclusivamente para o MPU/CNMP';
  END IF;
END;
$gas_pesquisa_assert$;

DO $mpu_wave1_assert$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name = 'MPU' AND config_key = 'remuneration_model' AND valid_to IS NULL
      AND config_value->'round_base_before_gratification' = 'true'::jsonb
  ) OR NOT EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name = 'MPU' AND config_key = 'salary_bases' AND valid_to IS NULL
      AND (config_value #>> '{funcoes,cne}')::numeric = 11888.74
      AND (config_value #>> '{funcoes_by_period,1,cne}')::numeric = 12839.84
      AND (config_value #>> '{funcoes_by_period,1,cc7}')::numeric = 12228.40
  ) THEN
    RAISE EXCEPTION 'Precisão de centavos e CNE da Onda 1 devem estar configurados para o MPU';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.org_config
    WHERE org_slug = 'mpu' AND power_name = 'MPU'
      AND configuration #>> '{org_capabilities,overtime,normBadgePrefix}' LIKE '%78/2019%'
      AND coalesce(configuration #>> '{org_capabilities,overtime,normBadgePrefix}', '') NOT LIKE '%707/2006%'
  ) OR (
    SELECT count(*) FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
      AND lower(btrim(document->>'kind')) = 'portaria'
      AND (
        (document->>'number' = '78' AND document->>'year' = '2019')
        OR (document->>'number' = '350' AND document->>'year' = '2010')
        OR (document->>'number' = '629' AND document->>'year' = '2011')
      )
  ) <> 3 OR NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
      AND lower(btrim(document->>'kind')) = 'portaria'
      AND document->>'number' = '707'
      AND document->>'year' = '2006'
      AND coalesce(document->>'validTo', '') <> ''
  ) THEN
    RAISE EXCEPTION 'Revisões normativas da Onda 1 do MPU (78/2019, 350/2010, 629/2011 e revogação da 707/2006) devem estar refletidas no banco';
  END IF;
END;
$mpu_wave1_assert$;

DO $mpu_wave2_assert$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.global_config
    WHERE config_key = 'occupational_pay' AND valid_to IS NULL
      AND (config_value #>> '{versions,0,rates,ionizing_min}')::numeric = 5
      AND (config_value #>> '{versions,0,rates,ionizing_med}')::numeric = 10
      AND (config_value #>> '{versions,0,rates,ionizing_max}')::numeric = 20
  ) OR NOT EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name = 'MPU' AND config_key = 'occupational_ceiling' AND valid_to IS NULL
      AND config_value #>> '{versions,0,source}' LIKE '%CNMP nº 10/2006%'
  ) THEN
    RAISE EXCEPTION 'Configurações de irradiação ionizante e teto ocupacional do MPU (Onda 2) devem estar ativas';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.org_config
    WHERE org_slug = 'mpu' AND power_name = 'MPU'
      AND configuration #> '{periculosidade_activation,enabled}' = 'true'::jsonb
      AND configuration #> '{adicional_noturno,enabled}' = 'true'::jsonb
      AND (configuration #>> '{adicional_noturno,rate}')::numeric = 0.25
      AND (configuration #>> '{adicional_noturno,reduced_hour_minutes}')::numeric = 52.5
      AND configuration #> '{adicional_noturno,apply_to_overtime}' = 'true'::jsonb
      AND configuration #> '{org_capabilities,occupationalPay,ionizingRadiationEnabled}' = 'true'::jsonb
      AND configuration #> '{org_capabilities,occupationalPay,inaccumulableOccupationalModalities}' = 'true'::jsonb
      AND jsonb_array_length(configuration #> '{org_capabilities,overtime,weeklyHoursPresets}') = 3
  ) OR (
    SELECT count(*) FROM public.normative_acts
    WHERE (
      (lower(btrim(document->>'kind')) = 'decreto' AND document->>'number' = '877' AND document->>'year' = '1993')
      OR (lower(btrim(document->>'issuer')) = 'cnmp' AND lower(btrim(document->>'kind')) = 'resolução' AND document->>'number' = '10' AND document->>'year' = '2006')
    )
    AND EXISTS (
      SELECT 1 FROM jsonb_array_elements(document->'applications') app
      WHERE app->>'org' = 'mpu' AND app->>'status' = 'implemented'
    )
  ) <> 2 THEN
    RAISE EXCEPTION 'Habilitação de Onda 2 do MPU (periculosidade, adicional noturno, presets 78/2019 e normas 877/1993 e CNMP 10/2006) deve estar refletida no banco';
  END IF;
END;
$mpu_wave2_assert$;

DO $mpu_wave3_assert$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name = 'MPU' AND config_key = 'commission_rules' AND valid_to IS NULL
      AND jsonb_array_length(config_value->'versions') = 4
      AND (config_value #>> '{versions,2,cj_integral,cc7}')::numeric = 20317.96
      AND (config_value #>> '{versions,3,cj_integral,cc7}')::numeric = 21943.40
      AND (config_value #>> '{versions,3,fc,fc3}')::numeric = 2539.15
      AND (config_value #>> '{versions,0,cj_integral,cne}')::numeric = 18290.37
      AND (config_value #>> '{versions,1,cj_integral,cc7}')::numeric = 18812.93
      AND (config_value #>> '{versions,1,cj_integral,cne}')::numeric = 19753.60
      AND (config_value #>> '{versions,1,fc,fc3}')::numeric = 2176.91
      AND (config_value #>> '{versions,1,cj_option_rate}')::numeric = 0.65
  ) THEN
    RAISE EXCEPTION 'Tabelas de CC/CNE/FC e taxa de opção 65%% da Onda 3 devem estar ativas para o MPU';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.org_config
    WHERE org_slug = 'mpu' AND power_name = 'MPU'
      AND configuration #> '{commission_rules,enabled}' = 'true'::jsonb
  ) OR NOT EXISTS (
    SELECT 1 FROM public.global_config
    WHERE config_key = 'rgps_tables' AND valid_to IS NULL
  ) OR (
    SELECT count(*) FROM public.normative_acts
    WHERE (
      (replace(btrim(document->>'number'), '.', '') = '13316' AND document->>'year' = '2016')
      OR (replace(btrim(document->>'number'), '.', '') = '8212' AND document->>'year' = '1991')
    )
    AND EXISTS (
      SELECT 1 FROM jsonb_array_elements(document->'applications') app
      WHERE app->>'org' = 'mpu'
        AND app->>'status' = 'implemented'
        AND app->>'subject' IN (
          'Perfis de comissão e opção de 65% (MPU)',
          'RGPS para CC/CNE sem vínculo efetivo (MPU)'
        )
    )
  ) <> 2 THEN
    RAISE EXCEPTION 'Habilitação de Onda 3 do MPU (commission_rules, rgps_tables e normas 13.316/2016 e 8.212/1991) deve estar refletida no banco';
  END IF;
END;
$mpu_wave3_assert$;

DO $mpu_wave4_assert$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name = 'MPU' AND config_key = 'health_plan_rules' AND valid_to IS NULL
      AND jsonb_array_length(config_value #> '{versions,0,ageBands}') = 10
      AND (config_value #>> '{versions,0,guarantorFundMonthly}')::numeric = 9
      AND (config_value #>> '{versions,0,coparticipationBimonthlyLimitGeneral}')::numeric = 6183
      AND (config_value #>> '{versions,0,coparticipationBimonthlyLimitSpecial}')::numeric = 30923
      AND (config_value #>> '{versions,0,monthlyPayrollCap,rate}')::numeric = 0.085
      AND config_value #>> '{versions,0,monthlyPayrollCap,basis}' = 'holder_net_pay'
      AND (config_value #>> '{versions,0,coparticipationBimonthlyLimits,0,general}')::numeric = 5930.23
      AND (config_value #>> '{versions,0,coparticipationBimonthlyLimits,1,general}')::numeric = 6183
  ) OR NOT EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name = 'MPU' AND config_key = 'housing_allowance_rules' AND valid_to IS NULL
      AND (config_value #>> '{versions,0,rateOnCommissionCargo}')::numeric = 0.25
      AND config_value #> '{versions,0,hybridEnabled}' = 'true'::jsonb
  ) THEN
    RAISE EXCEPTION 'Regras do Plan-Assiste (abril/2026) e Auxílio-Moradia Híbrido da Onda 4 devem estar ativas para o MPU';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.org_config
    WHERE org_slug = 'mpu' AND power_name = 'MPU'
      AND configuration #> '{health_plan_rules,enabled}' = 'true'::jsonb
      AND configuration #> '{housing_allowance_rules,enabled}' = 'true'::jsonb
      AND configuration #>> '{org_capabilities,healthPlan,normativeProfile}' = 'mpu'
      AND configuration #>> '{org_capabilities,housingAllowance,normativeProfile}' = 'mpu'
  ) OR (
    SELECT count(*) FROM public.normative_acts
    WHERE (
      (lower(btrim(document->>'issuer')) = 'plan-assiste / mpu' AND (
        (document->>'number' IN ('47', '49') AND document->>'year' = '2026')
        OR (document->>'number' = '42' AND document->>'year' = '2025')
      ))
      OR (lower(btrim(document->>'issuer')) = 'pgr/mpu' AND document->>'number' = '7' AND document->>'year' = '2025')
      OR (lower(btrim(document->>'issuer')) = 'pgr/mpu' AND document->>'number' = '653' AND document->>'year' = '2013')
    )
    AND EXISTS (
      SELECT 1 FROM jsonb_array_elements(document->'applications') app
      WHERE app->>'org' = 'mpu' AND app->>'status' = 'implemented'
    )
  ) <> 5 THEN
    RAISE EXCEPTION 'Habilitação de Onda 4 do MPU (org_config, capabilities e normas NCs 42/47/49 e Portarias 653/2013 e 7/2025) deve estar refletida no banco';
  END IF;
END;
$mpu_wave4_assert$;

DO $mpu_wave5_assert$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name = 'MPU' AND config_key = 'gecc_rules' AND valid_to IS NULL
      AND jsonb_array_length(config_value #> '{versions,0,educationLevels}') = 6
      AND jsonb_array_length(config_value #> '{versions,0,activities}') = 17
      AND (config_value #>> '{versions,0,annualHoursLimit}')::numeric = 120
      AND (config_value #>> '{versions,0,exceptionalHoursLimit}')::numeric = 120
      AND config_value #> '{versions,0,requireExceptionalAuthorization}' = 'true'::jsonb
      AND EXISTS (
        SELECT 1 FROM jsonb_array_elements(config_value #> '{versions,0,activities}') activity
        WHERE activity->>'id' = 'mpu_examinador_objetiva'
          AND activity->'maxUnitsPerContest' = '40'::jsonb
      )
  ) OR NOT EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name = 'MPU' AND config_key = 'dailies_rules' AND valid_to IS NULL
      AND (config_value #>> '{tariff_versions,0,rates,analista}')::numeric = 763.60
      AND (config_value #>> '{tariff_versions,0,rates,tecnico}')::numeric = 624.76
      AND (config_value #>> '{tariff_versions,0,per_diem_limit}')::numeric = 1085
      AND config_value #> '{own_vehicle,enabled}' = 'true'::jsonb
      AND (config_value #>> '{own_vehicle,rate_per_km}')::numeric = 1.53
      AND (config_value #>> '{own_vehicle,max_km_per_trip}')::numeric = 1000
      AND config_value #> '{discount_rules,mandatory_benefit_discounts}' = 'true'::jsonb
      AND config_value #> '{own_vehicle,require_air_cost_comparison}' = 'true'::jsonb
      AND config_value #> '{ldo_cap,allocate_embarkation_by_day}' = 'true'::jsonb
  ) THEN
    RAISE EXCEPTION 'Regras de GECC e Diárias / Veículo Próprio da Onda 5 devem estar ativas para o MPU';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.org_config
    WHERE org_slug = 'mpu' AND power_name = 'MPU'
      AND configuration #> '{gecc_rules,enabled}' = 'true'::jsonb
      AND configuration #> '{dailies_rules,enabled}' = 'true'::jsonb
      AND configuration #>> '{org_capabilities,gecc,normativeProfile}' = 'mpu'
      AND configuration #>> '{org_capabilities,dailies,normProfile}' = 'mpu'
  ) OR (
    SELECT count(*) FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
      AND (
        (document->>'number' = '652' AND document->>'year' = '2012')
        OR (document->>'number' = '170' AND document->>'year' = '2024')
        OR (document->>'number' = '41' AND document->>'year' = '2014')
        OR (document->>'number' = '28' AND document->>'year' = '2025')
      )
      AND EXISTS (
        SELECT 1 FROM jsonb_array_elements(document->'applications') app
        WHERE app->>'org' = 'mpu' AND app->>'status' = 'implemented'
      )
  ) <> 4 THEN
    RAISE EXCEPTION 'Habilitação de Onda 5 do MPU (org_config, capabilities e Portarias 652/2012, 170/2024, 41/2014 e 28/2025) deve estar refletida no banco';
  END IF;
END;
$mpu_wave5_assert$;

DO $jmu_transport_atn_1026_assert$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.org_config
    WHERE org_slug = 'jmu'
      AND jsonb_array_length(configuration #> '{transport_indemnity,versions}') = 3
      AND configuration #>> '{transport_indemnity,versions,0,validFrom}' = '2022-10-21'
      AND configuration #>> '{transport_indemnity,versions,0,validTo}' = '2026-02-12'
      AND (configuration #>> '{transport_indemnity,versions,0,fullAmount}')::numeric = 2075.88
      AND configuration #>> '{transport_indemnity,versions,1,validFrom}' = '2026-02-13'
      AND configuration #>> '{transport_indemnity,versions,1,validTo}' = '2026-12-17'
      AND (configuration #>> '{transport_indemnity,versions,1,fullAmount}')::numeric = 2168.46
      AND configuration #>> '{transport_indemnity,versions,2,validFrom}' = '2026-12-18'
      AND (configuration #> '{transport_indemnity,versions,2,validTo}') = 'null'::jsonb
      AND (configuration #>> '{transport_indemnity,versions,2,fullAmount}')::numeric = 2281
  ) OR NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'stm'
      AND lower(btrim(document->>'kind')) = 'ato normativo'
      AND document->>'number' = '1026'
      AND document->>'year' = '2026'
      AND document->>'validFrom' = '2026-12-18'
      AND EXISTS (
        SELECT 1 FROM jsonb_array_elements(document->'applications') app
        WHERE app->>'org' = 'jmu' AND app->>'status' = 'implemented'
      )
  ) THEN
    RAISE EXCEPTION 'Indenização de transporte da JMU (ATN STM nº 1026/2026) e histórico devem estar refletidos no banco';
  END IF;
END;
$jmu_transport_atn_1026_assert$;

INSERT INTO public.global_config (config_key, config_value, valid_from)
VALUES ('baseline_install_test', '{}', '2000-01-01');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"role":"authenticated","aal":"aal1"}', true);
DO $$
BEGIN
  IF public.is_admin_user() OR NOT EXISTS (SELECT 1 FROM public.global_config WHERE config_key = 'baseline_install_test') THEN
    RAISE EXCEPTION 'A leitura pública ou a guarda administrativa falhou';
  END IF;
  UPDATE public.global_config SET config_value = '{"changed":true}' WHERE config_key = 'baseline_install_test';
  IF FOUND THEN
    RAISE EXCEPTION 'Escrita indevida em global_config';
  END IF;
END;
$$;
ROLLBACK;

DO $fixed_rules_assert$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name = 'MPU' AND config_key = 'payroll_rules' AND valid_to IS NULL
      AND config_value->'overtime_multipliers' = '{"he50": 1.5, "he100": 2}'::jsonb
  ) THEN
    RAISE EXCEPTION 'Os fatores da hora extra devem estar cadastrados para o MPU';
  END IF;
END;
$fixed_rules_assert$;

DO $archived_orgs_assert$
BEGIN
  IF (SELECT count(*) FROM public.org_config WHERE org_slug IN ('pmesp', 'tjsp') AND status = 'archived') <> 2
    OR EXISTS (SELECT 1 FROM public.public_org_catalog WHERE branch NOT IN ('pju', 'mpu'))
    OR (SELECT count(*) FROM public.public_org_catalog)
       <> (SELECT count(*) FROM public.org_config WHERE branch IN ('pju', 'mpu'))
    OR NOT has_table_privilege('anon', 'public.public_org_catalog', 'SELECT')
    OR has_table_privilege('anon', 'public.public_org_catalog', 'INSERT,UPDATE,DELETE')
  THEN
    RAISE EXCEPTION 'O catálogo público deve listar só o PJU e o MPU, com os demais órgãos arquivados';
  END IF;
END;
$archived_orgs_assert$;

DO $mpu_incidence_assert$
BEGIN
  IF (SELECT count(*) FROM public.power_config, jsonb_object_keys(config_value->'thirteenth')
      WHERE power_name = 'MPU' AND config_key = 'credit_incidence_rules' AND valid_to IS NULL) <> 11
    OR NOT EXISTS (SELECT 1 FROM public.power_config WHERE power_name = 'MPU' AND config_key = 'credit_incidence_rules'
      AND config_value #> '{thirteenth,gratificacao,0,pssByOption}' = 'true' AND config_value->'gratificationsOutsideBases' = '["pericia", "projeto"]')
  THEN
    RAISE EXCEPTION 'O MPU deve ter a incidência das 11 verbas do 13º cadastrada';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.power_config WHERE power_name = 'PJU' AND config_key = 'credit_incidence_rules' AND valid_to IS NULL
      AND config_value #> '{thirteenth,gratificacao,0,pssByOption}' = 'true') THEN
    RAISE EXCEPTION 'No PJU, a previdência da GAE/GAS no 13º deve seguir a opção da folha mensal';
  END IF;
END;
$mpu_incidence_assert$;
