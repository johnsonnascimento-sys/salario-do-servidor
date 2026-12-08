-- supabase/tests/acceptance_matrix_rollback.sql
-- Matriz de aceite de seguranca (6 perfis / 24 verificacoes) executada em transacao unica
-- com rollback obrigatorio ao final (zero dados persistidos em producao).

DO $$
DECLARE
  v_admin_uid UUID;
  v_uid_a UUID := gen_random_uuid();
  v_uid_b UUID := gen_random_uuid();
  v_uid_susp UUID := gen_random_uuid();
  v_payslip_a UUID := gen_random_uuid();
  v_payslip_b UUID := gen_random_uuid();
  v_payslip_a2 UUID := gen_random_uuid();
  v_email_a TEXT := 'matrix-a-' || replace(v_uid_a::text, '-', '') || '@example.invalid';
  v_email_b TEXT := 'matrix-b-' || replace(v_uid_b::text, '-', '') || '@example.invalid';
  v_email_susp TEXT := 'matrix-susp-' || replace(v_uid_susp::text, '-', '') || '@example.invalid';
  v_cpf_a TEXT := '90100000001';
  v_cpf_b TEXT := '90100000002';
  v_cpf_susp TEXT := '90100000003';
  v_pix_before TEXT;
  v_pix_after TEXT;
  v_count INTEGER;
  v_bool BOOLEAN;
  v_json JSONB;
  v_audit_before INTEGER;
  v_audit_after INTEGER;
  v_set_claims TEXT;
  v_passed INTEGER := 0;
BEGIN
  SELECT a.user_id
  INTO v_admin_uid
  FROM public.admin_allowlist a
  JOIN auth.users u ON u.id = a.user_id
  WHERE a.enabled = true
    AND u.deleted_at IS NULL
    AND (u.banned_until IS NULL OR u.banned_until <= NOW())
  LIMIT 1;

  IF v_admin_uid IS NULL THEN
    RAISE EXCEPTION 'FAIL: nenhum administrador habilitado encontrado em admin_allowlist';
  END IF;

  INSERT INTO auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  ) VALUES
    ('00000000-0000-0000-0000-000000000000', v_uid_a, 'authenticated', 'authenticated', v_email_a, '$2a$10$matrixtestplaceholderhash000000000000000000000000000000', NOW(), '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('full_name', 'Matrix User A', 'cpf', v_cpf_a), NOW(), NOW()),
    ('00000000-0000-0000-0000-000000000000', v_uid_b, 'authenticated', 'authenticated', v_email_b, '$2a$10$matrixtestplaceholderhash000000000000000000000000000000', NOW(), '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('full_name', 'Matrix User B', 'cpf', v_cpf_b), NOW(), NOW()),
    ('00000000-0000-0000-0000-000000000000', v_uid_susp, 'authenticated', 'authenticated', v_email_susp, '$2a$10$matrixtestplaceholderhash000000000000000000000000000000', NOW(), '{"provider":"email","providers":["email"]}'::jsonb, jsonb_build_object('full_name', 'Matrix User Susp', 'cpf', v_cpf_susp), NOW(), NOW());

  INSERT INTO public.signup_allowlist (full_name, cpf, email, enabled, notes) VALUES
    ('Matrix User A', v_cpf_a, v_email_a, true, 'matrix rollback test'),
    ('Matrix User B', v_cpf_b, v_email_b, true, 'matrix rollback test'),
    ('Matrix User Susp', v_cpf_susp, v_email_susp, false, 'matrix rollback test');

  INSERT INTO public.user_profiles (id, full_name, cpf, email, is_beta_enabled) VALUES
    (v_uid_a, 'Matrix User A', v_cpf_a, v_email_a, true),
    (v_uid_b, 'Matrix User B', v_cpf_b, v_email_b, true),
    (v_uid_susp, 'Matrix User Susp', v_cpf_susp, v_email_susp, false);

  INSERT INTO public.user_payslips (
    id, user_id, title, agency_slug, agency_name, month_ref, year_ref,
    calculator_state, result_rows, liquido, total_bruto, total_descontos
  ) VALUES
    (v_payslip_a, v_uid_a, 'Holerite A', 'jmu', 'JMU', 'DEZEMBRO', 2026, '{}'::jsonb, '[]'::jsonb, 1000, 1200, 200),
    (v_payslip_b, v_uid_b, 'Holerite B', 'jmu', 'JMU', 'DEZEMBRO', 2026, '{}'::jsonb, '[]'::jsonb, 2000, 2400, 400);

  SELECT value INTO v_pix_before FROM public.site_settings WHERE key = 'pix_key';
  INSERT INTO public.site_settings (key, value)
  VALUES ('__matrix_internal_only__', 'secret-setting')
  ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value;

  -- ==========================================================================
  -- PERFIL 1: VISITANTE (anon)
  -- ==========================================================================

  -- M01: Leitura publica de configuracoes e catalogo
  SET LOCAL ROLE anon;
  SELECT count(*) INTO v_count FROM public.global_config;
  IF v_count < 1 THEN RAISE EXCEPTION 'FAIL M01: global_config vazia para anon'; END IF;
  SELECT count(*) INTO v_count FROM public.power_config;
  IF v_count < 1 THEN RAISE EXCEPTION 'FAIL M01: power_config vazia para anon'; END IF;
  SELECT count(*) INTO v_count FROM public.org_config;
  IF v_count < 1 THEN RAISE EXCEPTION 'FAIL M01: org_config vazia para anon'; END IF;
  IF to_regclass('public.public_org_catalog') IS NOT NULL THEN
    SELECT count(*) INTO v_count FROM public.public_org_catalog;
    IF v_count < 1 THEN RAISE EXCEPTION 'FAIL M01: public_org_catalog vazio para anon'; END IF;
  END IF;
  RESET ROLE;
  v_passed := v_passed + 1;

  -- M02: site_settings publico restrito as chaves de doacao
  SET LOCAL ROLE anon;
  SELECT count(*) INTO v_count FROM public.site_settings WHERE key NOT IN ('pix_key', 'pix_qrcode_url');
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M02: anon leu chave nao publica de site_settings'; END IF;
  SELECT count(*) INTO v_count FROM public.site_settings WHERE key IN ('pix_key', 'pix_qrcode_url');
  IF v_count < 1 THEN RAISE EXCEPTION 'FAIL M02: anon nao leu chaves publicas de doacao'; END IF;
  RESET ROLE;
  v_passed := v_passed + 1;

  -- M03: anon bloqueado de escrever em site_settings, configs, tabelas e allowlists
  SET LOCAL ROLE anon;
  BEGIN
    UPDATE public.site_settings SET value = 'hack' WHERE key = 'pix_key';
    RAISE EXCEPTION 'FAIL M03: anon conseguiu UPDATE em site_settings';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    DELETE FROM public.global_config WHERE id = gen_random_uuid();
    RAISE EXCEPTION 'FAIL M03: anon conseguiu DELETE em global_config';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    DELETE FROM public.signup_allowlist WHERE id = gen_random_uuid();
    RAISE EXCEPTION 'FAIL M03: anon conseguiu DELETE em signup_allowlist';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    DELETE FROM public.admin_allowlist WHERE user_id = v_admin_uid;
    RAISE EXCEPTION 'FAIL M03: anon conseguiu DELETE em admin_allowlist';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;
  v_passed := v_passed + 1;

  -- M04: anon bloqueado de acessar user_profiles e user_payslips
  SET LOCAL ROLE anon;
  BEGIN
    PERFORM count(*) FROM public.user_profiles;
    RAISE EXCEPTION 'FAIL M04: anon conseguiu SELECT em user_profiles';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM count(*) FROM public.user_payslips;
    RAISE EXCEPTION 'FAIL M04: anon conseguiu SELECT em user_payslips';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;
  v_passed := v_passed + 1;

  -- M05: anon bloqueado de listar e gravar storage.objects no bucket assets
  SET LOCAL ROLE anon;
  SELECT count(*) INTO v_count FROM storage.objects WHERE bucket_id = 'assets';
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M05: anon conseguiu listar storage.objects (assets)'; END IF;
  BEGIN
    INSERT INTO storage.objects (bucket_id, name, owner, owner_id)
    VALUES ('assets', 'qrcodes/matrix-anon.png', NULL, NULL);
    RAISE EXCEPTION 'FAIL M05: anon conseguiu INSERT em storage.objects';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;
  v_passed := v_passed + 1;

  -- M06: anon bloqueado em RPCs privilegiadas e funcoes antigas ausentes
  IF to_regprocedure('public.can_signup(text,text)') IS NOT NULL
     OR to_regprocedure('public.upsert_profile_on_signup(uuid,text,text,text)') IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL M06: can_signup ou upsert_profile_on_signup ainda existem';
  END IF;
  SET LOCAL ROLE anon;
  BEGIN
    PERFORM public.admin_list_users();
    RAISE EXCEPTION 'FAIL M06: anon executou admin_list_users';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.ensure_my_profile('Anon');
    RAISE EXCEPTION 'FAIL M06: anon executou ensure_my_profile';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;
  v_passed := v_passed + 1;

  -- ==========================================================================
  -- PERFIL 2: USUARIO A ATIVO (authenticated, aal1)
  -- ==========================================================================
  v_set_claims := jsonb_build_object('sub', v_uid_a::text, 'email', v_email_a, 'role', 'authenticated', 'aal', 'aal1')::text;
  PERFORM set_config('request.jwt.claims', v_set_claims, true);
  SET LOCAL ROLE authenticated;

  -- M07: Leitura publica disponivel para usuario autenticado
  SELECT count(*) INTO v_count FROM public.global_config;
  IF v_count < 1 THEN RAISE EXCEPTION 'FAIL M07: usuario A nao leu global_config'; END IF;
  SELECT count(*) INTO v_count FROM public.site_settings WHERE key IN ('pix_key', 'pix_qrcode_url');
  IF v_count < 1 THEN RAISE EXCEPTION 'FAIL M07: usuario A nao leu doacao em site_settings'; END IF;
  v_passed := v_passed + 1;

  -- M08: Usuario A nao altera site_settings
  UPDATE public.site_settings SET value = 'tampered-by-a' WHERE key = 'pix_key';
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M08: usuario A atualizou site_settings'; END IF;
  BEGIN
    INSERT INTO public.site_settings (key, value) VALUES ('__matrix_hack__', 'x');
    RAISE EXCEPTION 'FAIL M08: usuario A inseriu em site_settings';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  v_passed := v_passed + 1;

  -- M09: Usuario A nao escreve em configuracoes, tabelas, normas e allowlists
  UPDATE public.global_config SET valid_to = CURRENT_DATE WHERE config_key = 'ir_deduction' AND valid_to IS NULL;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M09: usuario A atualizou global_config'; END IF;
  IF to_regclass('public.shared_tables') IS NOT NULL THEN
    DELETE FROM public.shared_tables;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M09: usuario A excluiu shared_tables'; END IF;
  END IF;
  IF to_regclass('public.regime_tables') IS NOT NULL THEN
    DELETE FROM public.regime_tables;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M09: usuario A excluiu regime_tables'; END IF;
  END IF;
  IF to_regclass('public.normative_acts') IS NOT NULL THEN
    BEGIN
      DELETE FROM public.normative_acts WHERE id = gen_random_uuid();
      RAISE EXCEPTION 'FAIL M09: usuario A conseguiu DELETE em normative_acts';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END IF;
  BEGIN
    DELETE FROM public.admin_allowlist WHERE user_id = v_admin_uid;
    RAISE EXCEPTION 'FAIL M09: usuario A conseguiu DELETE em admin_allowlist';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  v_passed := v_passed + 1;

  -- M10: Usuario A bloqueado de gravar em storage.objects (bucket assets)
  BEGIN
    INSERT INTO storage.objects (bucket_id, name, owner, owner_id)
    VALUES ('assets', 'qrcodes/matrix-a.png', v_uid_a, v_uid_a::text);
    RAISE EXCEPTION 'FAIL M10: usuario A inseriu em storage.objects';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  v_passed := v_passed + 1;

  -- M11: Usuario A cria, le, atualiza e exclui proprio holerite
  INSERT INTO public.user_payslips (
    id, user_id, title, agency_slug, agency_name, month_ref, year_ref,
    calculator_state, result_rows, liquido, total_bruto, total_descontos
  ) VALUES (
    v_payslip_a2, v_uid_a, 'Holerite A2', 'jmu', 'JMU', 'NOVEMBRO', 2026,
    '{}'::jsonb, '[]'::jsonb, 1500, 1800, 300
  );
  SELECT count(*) INTO v_count FROM public.user_payslips WHERE id = v_payslip_a2;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL M11: usuario A nao leu proprio holerite criado'; END IF;
  UPDATE public.user_payslips SET title = 'Holerite A2 Editado' WHERE id = v_payslip_a2;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL M11: usuario A nao atualizou proprio holerite'; END IF;
  DELETE FROM public.user_payslips WHERE id = v_payslip_a2;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL M11: usuario A nao excluiu proprio holerite'; END IF;
  v_passed := v_passed + 1;

  -- M12: Usuario A nao le, cria com user_id de B, atualiza nem exclui holerite de B
  SELECT count(*) INTO v_count FROM public.user_payslips WHERE id = v_payslip_b;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M12: usuario A leu holerite de B'; END IF;
  UPDATE public.user_payslips SET title = 'Hack B' WHERE id = v_payslip_b;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M12: usuario A atualizou holerite de B'; END IF;
  DELETE FROM public.user_payslips WHERE id = v_payslip_b;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M12: usuario A excluiu holerite de B'; END IF;
  BEGIN
    INSERT INTO public.user_payslips (
      id, user_id, title, agency_slug, agency_name, month_ref, year_ref,
      calculator_state, result_rows, liquido, total_bruto, total_descontos
    ) VALUES (
      gen_random_uuid(), v_uid_b, 'Forjado', 'jmu', 'JMU', 'DEZEMBRO', 2026,
      '{}'::jsonb, '[]'::jsonb, 100, 100, 0
    );
    RAISE EXCEPTION 'FAIL M12: usuario A inseriu holerite em nome de B';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  v_passed := v_passed + 1;

  -- M13: Usuario A edita full_name, mas e barrado em cpf, email e is_beta_enabled
  UPDATE public.user_profiles SET full_name = 'Matrix User A Atualizado' WHERE id = v_uid_a;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL M13: usuario A nao conseguiu atualizar proprio full_name'; END IF;
  BEGIN
    UPDATE public.user_profiles SET is_beta_enabled = false WHERE id = v_uid_a;
    RAISE EXCEPTION 'FAIL M13: usuario A atualizou is_beta_enabled diretamente';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.user_profiles SET cpf = '99999999999' WHERE id = v_uid_a;
    RAISE EXCEPTION 'FAIL M13: usuario A atualizou cpf diretamente';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.user_profiles SET email = 'hack@example.invalid' WHERE id = v_uid_a;
    RAISE EXCEPTION 'FAIL M13: usuario A atualizou email diretamente';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  v_passed := v_passed + 1;

  -- M14: Usuario A barrado nas RPCs administrativas
  BEGIN
    PERFORM public.admin_list_users();
    RAISE EXCEPTION 'FAIL M14: usuario A executou admin_list_users';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT ILIKE '%acesso negado%' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.admin_list_admin_allowlist();
    RAISE EXCEPTION 'FAIL M14: usuario A executou admin_list_admin_allowlist';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT ILIKE '%acesso negado%' THEN RAISE; END IF;
  END;
  v_passed := v_passed + 1;

  RESET ROLE;

  -- ==========================================================================
  -- PERFIL 3: USUARIO B ATIVO (simetria B -> A)
  -- ==========================================================================
  v_set_claims := jsonb_build_object('sub', v_uid_b::text, 'email', v_email_b, 'role', 'authenticated', 'aal', 'aal1')::text;
  PERFORM set_config('request.jwt.claims', v_set_claims, true);
  SET LOCAL ROLE authenticated;

  -- M15: Usuario B nao ve nem altera holerite de A, apenas o proprio
  SELECT count(*) INTO v_count FROM public.user_payslips WHERE id = v_payslip_a;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M15: usuario B leu holerite de A'; END IF;
  SELECT count(*) INTO v_count FROM public.user_payslips WHERE id = v_payslip_b;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL M15: usuario B nao leu proprio holerite'; END IF;
  UPDATE public.user_payslips SET title = 'Hack A' WHERE id = v_payslip_a;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M15: usuario B atualizou holerite de A'; END IF;
  v_passed := v_passed + 1;

  RESET ROLE;

  -- ==========================================================================
  -- PERFIL 4: CONTA SUSPENSA (sessao autenticada preexistente)
  -- ==========================================================================
  v_set_claims := jsonb_build_object('sub', v_uid_susp::text, 'email', v_email_susp, 'role', 'authenticated', 'aal', 'aal1')::text;
  PERFORM set_config('request.jwt.claims', v_set_claims, true);
  SET LOCAL ROLE authenticated;

  -- M16: Conta suspensa perde is_active_beta_user() e acesso protegido mesmo com sessao aberta
  SELECT public.is_active_beta_user() INTO v_bool;
  IF v_bool IS DISTINCT FROM false THEN RAISE EXCEPTION 'FAIL M16: conta suspensa manteve is_active_beta_user = true'; END IF;
  UPDATE public.user_profiles SET full_name = 'Susp Edit' WHERE id = v_uid_susp;
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M16: conta suspensa atualizou proprio perfil'; END IF;
  BEGIN
    INSERT INTO public.user_payslips (
      id, user_id, title, agency_slug, agency_name, month_ref, year_ref,
      calculator_state, result_rows, liquido, total_bruto, total_descontos
    ) VALUES (
      gen_random_uuid(), v_uid_susp, 'Bloqueado', 'jmu', 'JMU', 'DEZEMBRO', 2026,
      '{}'::jsonb, '[]'::jsonb, 100, 100, 0
    );
    RAISE EXCEPTION 'FAIL M16: conta suspensa inseriu em user_payslips';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  v_passed := v_passed + 1;

  RESET ROLE;

  -- ==========================================================================
  -- PERFIL 5: ADMINISTRADOR SEM MFA VALIDADO (aal1)
  -- ==========================================================================
  v_set_claims := jsonb_build_object('sub', v_admin_uid::text, 'role', 'authenticated', 'aal', 'aal1')::text;
  PERFORM set_config('request.jwt.claims', v_set_claims, true);
  SET LOCAL ROLE authenticated;

  -- M17: Admin em aal1 e candidato a MFA, mas NAO e is_admin_user()
  IF public.is_admin_account_candidate() IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'FAIL M17: is_admin_account_candidate() falso para admin em aal1';
  END IF;
  IF public.is_admin_user() IS DISTINCT FROM false THEN
    RAISE EXCEPTION 'FAIL M17: is_admin_user() liberado sem aal2!';
  END IF;
  v_passed := v_passed + 1;

  -- M18: Admin em aal1 bloqueado de escrever em site_settings, configs e storage
  UPDATE public.site_settings SET value = 'tampered-aal1' WHERE key = 'pix_key';
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M18: admin sem MFA atualizou site_settings'; END IF;
  IF to_regclass('public.shared_tables') IS NOT NULL THEN
    DELETE FROM public.shared_tables;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M18: admin sem MFA alterou shared_tables'; END IF;
  END IF;
  BEGIN
    INSERT INTO storage.objects (bucket_id, name, owner, owner_id)
    VALUES ('assets', 'qrcodes/matrix-aal1.png', v_admin_uid, v_admin_uid::text);
    RAISE EXCEPTION 'FAIL M18: admin sem MFA inseriu em storage.objects';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  v_passed := v_passed + 1;

  -- M19: Admin em aal1 bloqueado em RPCs administrativas
  BEGIN
    PERFORM public.admin_list_users();
    RAISE EXCEPTION 'FAIL M19: admin sem MFA executou admin_list_users';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT ILIKE '%acesso negado%' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.admin_list_admin_allowlist();
    RAISE EXCEPTION 'FAIL M19: admin sem MFA executou admin_list_admin_allowlist';
  EXCEPTION WHEN OTHERS THEN
    IF SQLERRM NOT ILIKE '%acesso negado%' THEN RAISE; END IF;
  END;
  v_passed := v_passed + 1;

  RESET ROLE;

  -- ==========================================================================
  -- PERFIL 6: ADMINISTRADOR COM MFA VALIDADO (aal2)
  -- ==========================================================================
  SELECT count(*) INTO v_audit_before FROM public.site_settings_audit;

  v_set_claims := jsonb_build_object('sub', v_admin_uid::text, 'email', 'admin-matrix@example.invalid', 'role', 'authenticated', 'aal', 'aal2')::text;
  PERFORM set_config('request.jwt.claims', v_set_claims, true);
  SET LOCAL ROLE authenticated;

  -- M20: Admin com aal2 possui is_admin_user() = true
  IF public.is_admin_user() IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'FAIL M20: is_admin_user() falso mesmo em aal2';
  END IF;
  v_passed := v_passed + 1;

  -- M21: Admin com aal2 consegue atualizar site_settings com registro na auditoria
  UPDATE public.site_settings SET value = COALESCE(v_pix_before, 'ok') || '-matrix' WHERE key = 'pix_key';
  GET DIAGNOSTICS v_count = ROW_COUNT;
  IF v_count <> 1 THEN RAISE EXCEPTION 'FAIL M21: admin com aal2 nao atualizou site_settings'; END IF;
  RESET ROLE;
  SELECT count(*) INTO v_audit_after FROM public.site_settings_audit;
  IF v_audit_after <= v_audit_before THEN RAISE EXCEPTION 'FAIL M21: auditoria de site_settings nao registrou alteracao'; END IF;
  PERFORM set_config('request.jwt.claims', v_set_claims, true);
  SET LOCAL ROLE authenticated;
  v_passed := v_passed + 1;

  -- M22: Admin com aal2 consegue listar usuarios e admin_allowlist
  SELECT count(*) INTO v_count FROM public.admin_list_users();
  IF v_count < 1 THEN RAISE EXCEPTION 'FAIL M22: admin com aal2 nao obteve usuarios em admin_list_users'; END IF;
  SELECT count(*) INTO v_count FROM public.admin_list_admin_allowlist();
  IF v_count < 2 THEN RAISE EXCEPTION 'FAIL M22: admin com aal2 nao listou os 2 admins em admin_allowlist'; END IF;
  v_passed := v_passed + 1;

  -- M23: Admin nao acessa holerite de usuario B diretamente via user_payslips
  SELECT count(*) INTO v_count FROM public.user_payslips WHERE id = v_payslip_b;
  IF v_count <> 0 THEN RAISE EXCEPTION 'FAIL M23: admin leu holerite privado de B'; END IF;
  v_passed := v_passed + 1;

  RESET ROLE;

  -- ==========================================================================
  -- HOOK DE CADASTRO (Item 03 - hook_before_user_created)
  -- ==========================================================================

  -- M24: Hook aceita par beta ativo, recusa ausente e recusa conta suspensa
  SELECT public.hook_before_user_created(
    jsonb_build_object('user', jsonb_build_object('email', v_email_a, 'user_metadata', jsonb_build_object('cpf', v_cpf_a)))
  ) INTO v_json;
  IF v_json <> '{}'::jsonb THEN RAISE EXCEPTION 'FAIL M24: hook recusou par beta valido: %', v_json; END IF;

  SELECT public.hook_before_user_created(
    jsonb_build_object('user', jsonb_build_object('email', v_email_susp, 'user_metadata', jsonb_build_object('cpf', v_cpf_susp)))
  ) INTO v_json;
  IF (v_json -> 'error' ->> 'http_code')::int <> 403 THEN
    RAISE EXCEPTION 'FAIL M24: hook nao recusou conta suspensa: %', v_json;
  END IF;

  SELECT public.hook_before_user_created(
    jsonb_build_object('user', jsonb_build_object('email', 'intruso@example.invalid', 'user_metadata', jsonb_build_object('cpf', '90100000099')))
  ) INTO v_json;
  IF (v_json -> 'error' ->> 'http_code')::int <> 403 THEN
    RAISE EXCEPTION 'FAIL M24: hook nao recusou par nao autorizado: %', v_json;
  END IF;
  v_passed := v_passed + 1;

  -- Confirma que site_settings.pix_key ainda nao sofreu alteracao persistida antes do rollback
  SELECT value INTO v_pix_after FROM public.site_settings WHERE key = 'pix_key';
  IF v_pix_after = 'tampered-by-a' OR v_pix_after = 'tampered-aal1' THEN
    RAISE EXCEPTION 'FAIL: valor adulterado detectado em site_settings';
  END IF;

  RAISE EXCEPTION 'MATRIX_ALL_PASSED: %/24 checks verified (transaction rolled back cleanly)', v_passed;
END;
$$;
