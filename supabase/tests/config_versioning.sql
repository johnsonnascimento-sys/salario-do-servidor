BEGIN;

INSERT INTO auth.users (id, email)
VALUES ('09202612-0000-4000-8000-000000000001', 'config-versions-test@example.invalid');
INSERT INTO public.admin_allowlist (user_id, email)
VALUES ('09202612-0000-4000-8000-000000000001', 'config-versions-test@example.invalid');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"09202612-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}', true);

DO $test$
DECLARE
  v_config text;
  v_id constant uuid := '09202612-0000-4000-8000-000000000002';
  v_key constant text := 'config_versions_test';
  v_power constant text := 'CONFIG_VERSIONS_TEST';
  v_rpc text;
  v_key_arg text;
  v_power_arg text;
  v_start date;
  v_end date;
  v_payload jsonb;
  v_state text;
  v_case record;
  v_rows int;
BEGIN
  FOREACH v_config IN ARRAY ARRAY['global_config', 'power_config'] LOOP
    IF has_function_privilege('anon', CASE v_config
      WHEN 'global_config' THEN 'public.admin_version_global_config(uuid,text,jsonb,date,date)'
      ELSE 'public.admin_version_power_config(uuid,text,text,jsonb,date,date)'
    END, 'EXECUTE') THEN
      RAISE EXCEPTION 'anon pode executar a RPC de %', v_config;
    END IF;

    IF v_config = 'global_config' THEN
      INSERT INTO public.global_config (id, config_key, config_value, valid_from)
      VALUES (v_id, v_key, '{"original":true}', '2000-01-01');
      v_rpc := 'SELECT public.admin_version_global_config($1, $2, $3, $4, $5)';
    ELSE
      INSERT INTO public.power_config (id, power_name, config_key, config_value, valid_from)
      VALUES (v_id, v_power, v_key, '{"original":true}', '2000-01-01');
      v_rpc := 'SELECT public.admin_version_power_config($1, $6, $2, $3, $4, $5)';
    END IF;

    BEGIN
      IF v_config = 'global_config' THEN
        INSERT INTO public.global_config (config_key, config_value, valid_from)
        VALUES (v_key, '{}', '2000-01-02');
      ELSE
        INSERT INTO public.power_config (power_name, config_key, config_value, valid_from)
        VALUES (v_power, v_key, '{}', '2000-01-02');
      END IF;
      RAISE EXCEPTION 'Índice de % aceitou duplicidade ativa', v_config;
    EXCEPTION WHEN unique_violation THEN
      GET STACKED DIAGNOSTICS v_state = CONSTRAINT_NAME;
      IF v_state <> format('uq_%s_active_key', v_config) THEN RAISE; END IF;
    END;

    FOR v_case IN SELECT * FROM (VALUES
      ('chave', '22023'), ('poder', '22023'), ('anterior', '22023'),
      ('mesmo dia', '22023'), ('inicio ausente', '22023'), ('fim invertido', '22023'),
      ('insert falha apos update', '23502')
    ) AS cases(name, expected) LOOP
      CONTINUE WHEN v_case.name = 'poder' AND v_config = 'global_config';
      v_key_arg := CASE WHEN v_case.name = 'chave' THEN 'outra_chave' ELSE v_key END;
      v_power_arg := CASE WHEN v_case.name = 'poder' THEN 'OUTRO_PODER' ELSE v_power END;
      v_start := CASE v_case.name WHEN 'anterior' THEN DATE '1999-12-31'
        WHEN 'mesmo dia' THEN DATE '2000-01-01' WHEN 'inicio ausente' THEN NULL ELSE DATE '2000-02-01' END;
      v_end := CASE WHEN v_case.name = 'fim invertido' THEN DATE '2000-01-31' END;
      v_payload := CASE WHEN v_case.name <> 'insert falha apos update' THEN '{}'::jsonb END;

      BEGIN
        EXECUTE v_rpc USING v_id, v_key_arg, v_payload, v_start, v_end, v_power_arg;
        RAISE EXCEPTION 'RPC de % aceitou o caso %', v_config, v_case.name;
      EXCEPTION WHEN OTHERS THEN
        IF SQLSTATE <> v_case.expected THEN RAISE; END IF;
      END;

      EXECUTE format('SELECT count(*) FROM public.%I WHERE id = $1 AND valid_to IS NULL AND config_value = $2', v_config)
      INTO v_rows USING v_id, '{"original":true}'::jsonb;
      IF v_rows <> 1 THEN
        RAISE EXCEPTION 'Versão anterior de % foi modificada no caso %', v_config, v_case.name;
      END IF;
    END LOOP;

    EXECUTE v_rpc USING v_id, v_key, '{"successor":true}'::jsonb, DATE '2000-02-01', NULL::date, v_power;
    EXECUTE format('SELECT count(*) FROM public.%I WHERE config_key = $1 AND
      ((id = $2 AND valid_to = DATE ''2000-01-31'' AND config_value = $3)
       OR (valid_from = DATE ''2000-02-01'' AND valid_to IS NULL AND config_value = $4))', v_config)
    INTO v_rows USING v_key, v_id, '{"original":true}'::jsonb, '{"successor":true}'::jsonb;
    IF v_rows <> 2 THEN RAISE EXCEPTION 'Sucessão inválida em %', v_config; END IF;

    BEGIN
      EXECUTE v_rpc USING v_id, v_key, '{}'::jsonb, DATE '2000-03-01', NULL::date, v_power;
      RAISE EXCEPTION 'RPC de % aceitou uma versão anterior encerrada', v_config;
    EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
    END;
  END LOOP;
END;
$test$;

ROLLBACK;
