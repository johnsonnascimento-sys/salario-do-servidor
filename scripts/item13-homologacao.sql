-- Execute somente em salario-homolog-item08. A massa é revertida no fim do lote.
BEGIN;
SET LOCAL statement_timeout = '20s';
SET LOCAL lock_timeout = '3s';

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.user_payslips) THEN
    RAISE EXCEPTION 'Use a homologação sem holerites preexistentes para reproduzir a população do plano';
  END IF;
END $$;

INSERT INTO auth.users (id, instance_id, aud, role, email, email_confirmed_at, created_at, updated_at)
VALUES ('13000000-0000-4000-8000-000000000001', '00000000-0000-0000-0000-000000000000',
  'authenticated', 'authenticated', 'item13@example.invalid', now(), now(), now());
INSERT INTO public.user_profiles (id, full_name, cpf, email, is_beta_enabled)
VALUES ('13000000-0000-4000-8000-000000000001', 'Ensaio sintético', '00000000000', 'item13@example.invalid', true);

INSERT INTO public.org_config (org_slug, org_name, power_name, configuration)
SELECT 'ensaio-item13-' || i, 'Órgão sintético ' || i, 'PJU',
  jsonb_build_object('bench', (
    SELECT jsonb_object_agg('chave_' || j, md5(i || ':' || j) || md5(j || ':' || i))
    FROM generate_series(1, 500) AS j
  ))
FROM generate_series(1, 104) AS i;

INSERT INTO public.user_payslips (id, user_id, title, agency_slug, agency_name, month_ref, year_ref,
  calculator_state, result_rows, liquido, total_bruto, total_descontos, created_at, updated_at)
SELECT md5('item13:' || i)::uuid, '13000000-0000-4000-8000-000000000001',
  'Holerite sintético ' || i, 'ensaio-item13-1', 'Órgão sintético 1', 'NOVEMBRO', 2026,
  jsonb_build_object('nome', 'Ensaio sintético', 'anoRef', 2026, 'mesRef', 'NOVEMBRO',
    'rubricasExtras', (SELECT jsonb_agg(jsonb_build_object('id', 'r' || j, 'descricao', 'Crédito sintético ' || j,
      'tipo', 'C', 'valor', 100 + j, 'incideIR', true, 'incidePSS', false, 'isEA', false,
      'pssCompetenciaSeparada', false)) FROM generate_series(1, 10) AS j)),
  (SELECT jsonb_agg(jsonb_build_object('label', 'Linha sintética ' || j, 'valor', 100 + j))
    FROM generate_series(1, 20) AS j),
  1000, 1200, 200, timestamptz '2026-11-01 00:00:00+00' + i * interval '1 second',
  timestamptz '2026-11-01 00:00:00+00' + i * interval '1 second'
FROM generate_series(1, 100) AS i;

ANALYZE public.user_payslips;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims = '{"sub":"13000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

DO $$
DECLARE plano json;
BEGIN
  IF NOT public.is_active_beta_user() OR (SELECT count(*) FROM public.user_payslips) <> 100 THEN
    RAISE EXCEPTION 'O papel de ensaio deve passar pelo beta e enxergar 100 holerites';
  END IF;
  EXECUTE 'EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) SELECT * FROM public.user_payslips
    ORDER BY updated_at DESC, id ASC LIMIT 10 OFFSET 0' INTO plano;
  PERFORM set_config('item13.resultado', jsonb_build_object(
    'postgres', current_setting('server_version'), 'papel', current_user, 'beta', public.is_active_beta_user(),
    'holerites', (SELECT jsonb_build_array(count(*), min(pg_column_size(calculator_state)),
      round(avg(pg_column_size(calculator_state)), 2), max(pg_column_size(calculator_state)))
      FROM public.user_payslips),
    'plano', plano)::text, true);
END $$;

RESET ROLE;
SELECT current_setting('item13.resultado')::jsonb AS holerites;
SELECT jsonb_build_object('orgaos', jsonb_build_array(count(*), min(pg_column_size(configuration)),
  round(avg(pg_column_size(configuration)), 2), max(pg_column_size(configuration))),
  'texto_min_max_bytes', jsonb_build_array(min(octet_length(configuration::text)), max(octet_length(configuration::text)))) AS resultado
FROM public.org_config WHERE org_slug LIKE 'ensaio-item13-%';
ROLLBACK;
