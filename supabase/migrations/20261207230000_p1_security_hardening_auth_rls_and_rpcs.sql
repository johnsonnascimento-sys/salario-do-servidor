-- 20261207230000_p1_security_hardening_auth_rls_and_rpcs.sql
-- Etapa P1 (Itens 03, 04, 05 e 07):
-- 1) Migra admin_allowlist para vinculo unico com auth.users(id), adiciona auditoria e protege o ultimo admin.
-- 2) Atualiza is_admin_user() para exigir conta ativa + aal2 quando o admin ja tiver MFA verificado,
--    e cria is_admin_account_candidate() para fluxo de desafio MFA.
-- 3) Cria hook_before_user_created(jsonb), is_active_beta_user() e ensure_my_profile(),
--    removendo can_signup e upsert_profile_on_signup da exposicao publica.
-- 4) Reconcilia admin_version_global_config e admin_version_power_config e revoga EXECUTE de PUBLIC/anon.
-- 5) Aplica privilegios minimos de tabela/coluna e RLS nas tabelas de public.

BEGIN;

-- ============================================================================
-- ITEM 04: admin_allowlist por user_id (UUID) + auditoria + protecao ultimo admin
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.admin_allowlist_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_user_id UUID,
  target_email TEXT,
  action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  old_enabled BOOLEAN,
  new_enabled BOOLEAN,
  actor_user_id UUID,
  actor_email TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_allowlist_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_allowlist_audit FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.admin_allowlist_audit TO authenticated;

ALTER TABLE public.admin_allowlist
  ADD COLUMN IF NOT EXISTS user_id UUID;

UPDATE public.admin_allowlist a
SET user_id = u.id
FROM auth.users u
WHERE a.user_id IS NULL
  AND lower(u.email) = lower(a.email);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.admin_allowlist WHERE user_id IS NULL) THEN
    RAISE EXCEPTION 'Existem registros em admin_allowlist sem conta correspondente em auth.users';
  END IF;
END;
$$;

ALTER TABLE public.admin_allowlist
  ALTER COLUMN user_id SET NOT NULL;

DO $$
DECLARE
  v_pk_name TEXT;
BEGIN
  SELECT conname
  INTO v_pk_name
  FROM pg_constraint
  WHERE conrelid = 'public.admin_allowlist'::regclass
    AND contype = 'p';

  IF v_pk_name IS NOT NULL AND v_pk_name <> 'admin_allowlist_pkey_user_id' THEN
    EXECUTE format('ALTER TABLE public.admin_allowlist DROP CONSTRAINT %I', v_pk_name);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.admin_allowlist'::regclass
      AND contype = 'p'
  ) THEN
    ALTER TABLE public.admin_allowlist
      ADD CONSTRAINT admin_allowlist_pkey_user_id PRIMARY KEY (user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conrelid = 'public.admin_allowlist'::regclass
      AND conname = 'admin_allowlist_user_id_fkey'
  ) THEN
    ALTER TABLE public.admin_allowlist
      ADD CONSTRAINT admin_allowlist_user_id_fkey
      FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_admin_allowlist_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor_id UUID := auth.uid();
  v_actor_email TEXT := NULLIF(BTRIM(COALESCE(auth.jwt() ->> 'email', '')), '');
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.admin_allowlist_audit (
      target_user_id, target_email, action, old_enabled, new_enabled, actor_user_id, actor_email
    ) VALUES (
      NEW.user_id, NEW.email, 'INSERT', NULL, NEW.enabled, v_actor_id, v_actor_email
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.admin_allowlist_audit (
      target_user_id, target_email, action, old_enabled, new_enabled, actor_user_id, actor_email
    ) VALUES (
      NEW.user_id, NEW.email, 'UPDATE', OLD.enabled, NEW.enabled, v_actor_id, v_actor_email
    );
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.admin_allowlist_audit (
      target_user_id, target_email, action, old_enabled, new_enabled, actor_user_id, actor_email
    ) VALUES (
      OLD.user_id, OLD.email, 'DELETE', OLD.enabled, NULL, v_actor_id, v_actor_email
    );
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.log_admin_allowlist_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_admin_allowlist_audit ON public.admin_allowlist;
CREATE TRIGGER trg_admin_allowlist_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.admin_allowlist
  FOR EACH ROW
  EXECUTE FUNCTION public.log_admin_allowlist_change();

CREATE OR REPLACE FUNCTION public.protect_last_enabled_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_remaining INTEGER;
BEGIN
  IF TG_OP = 'DELETE' AND OLD.enabled = true THEN
    SELECT count(*)
    INTO v_remaining
    FROM public.admin_allowlist a
    JOIN auth.users u ON u.id = a.user_id
    WHERE a.enabled = true
      AND a.user_id <> OLD.user_id
      AND u.deleted_at IS NULL
      AND (u.banned_until IS NULL OR u.banned_until <= NOW());

    IF v_remaining = 0 THEN
      RAISE EXCEPTION 'nao e permitido remover o ultimo administrador habilitado';
    END IF;
  ELSIF TG_OP = 'UPDATE' AND OLD.enabled = true AND (NEW.enabled = false OR NEW.user_id <> OLD.user_id) THEN
    SELECT count(*)
    INTO v_remaining
    FROM public.admin_allowlist a
    JOIN auth.users u ON u.id = a.user_id
    WHERE a.enabled = true
      AND a.user_id <> OLD.user_id
      AND u.deleted_at IS NULL
      AND (u.banned_until IS NULL OR u.banned_until <= NOW());

    IF v_remaining = 0 THEN
      RAISE EXCEPTION 'nao e permitido desabilitar o ultimo administrador habilitado';
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION public.protect_last_enabled_admin() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_protect_last_enabled_admin ON public.admin_allowlist;
CREATE TRIGGER trg_protect_last_enabled_admin
  BEFORE UPDATE OR DELETE ON public.admin_allowlist
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_last_enabled_admin();

-- Candidato a admin (conta ativa vinculada por user_id, independente de aal2, para permitir desafio MFA)
CREATE OR REPLACE FUNCTION public.is_admin_account_candidate()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_allowlist a
    JOIN auth.users u ON u.id = a.user_id
    WHERE a.user_id = auth.uid()
      AND a.enabled = true
      AND u.deleted_at IS NULL
      AND (u.banned_until IS NULL OR u.banned_until <= NOW())
  );
$$;

-- Autorizacao efetiva de admin: exige user_id ativo e aal2 quando o admin ja possui fator MFA verificado
CREATE OR REPLACE FUNCTION public.is_admin_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_allowlist a
    JOIN auth.users u ON u.id = a.user_id
    WHERE a.user_id = auth.uid()
      AND a.enabled = true
      AND u.deleted_at IS NULL
      AND (u.banned_until IS NULL OR u.banned_until <= NOW())
      AND (
        NOT EXISTS (
          SELECT 1
          FROM auth.mfa_factors mf
          WHERE mf.user_id = u.id
            AND mf.status = 'verified'
        )
        OR COALESCE(auth.jwt() ->> 'aal', '') = 'aal2'
      )
  );
$$;

DROP POLICY IF EXISTS admin_allowlist_audit_admin_read ON public.admin_allowlist_audit;
CREATE POLICY admin_allowlist_audit_admin_read ON public.admin_allowlist_audit
  FOR SELECT TO authenticated
  USING (public.is_admin_user());

DROP FUNCTION IF EXISTS public.admin_list_admin_allowlist();
CREATE FUNCTION public.admin_list_admin_allowlist()
RETURNS TABLE (
  user_id UUID,
  email TEXT,
  enabled BOOLEAN,
  notes TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'acesso negado';
  END IF;

  RETURN QUERY
  SELECT
    a.user_id,
    lower(coalesce(u.email, a.email)) AS email,
    a.enabled,
    a.notes,
    a.created_at,
    a.updated_at
  FROM public.admin_allowlist a
  LEFT JOIN auth.users u ON u.id = a.user_id
  ORDER BY a.created_at DESC;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_upsert_admin_allowlist(
  p_email TEXT,
  p_enabled BOOLEAN DEFAULT true,
  p_notes TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_email TEXT := lower(trim(coalesce(p_email, '')));
  v_target_user_id UUID;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'acesso negado';
  END IF;

  IF v_email = '' THEN
    RAISE EXCEPTION 'email obrigatorio';
  END IF;

  SELECT u.id
  INTO v_target_user_id
  FROM auth.users u
  WHERE lower(u.email) = v_email
    AND u.deleted_at IS NULL
  LIMIT 1;

  IF v_target_user_id IS NULL THEN
    RAISE EXCEPTION 'conta auth nao encontrada para vincular administrador por UUID';
  END IF;

  INSERT INTO public.admin_allowlist (user_id, email, enabled, notes)
  VALUES (v_target_user_id, v_email, coalesce(p_enabled, true), p_notes)
  ON CONFLICT (user_id)
  DO UPDATE SET
    email = EXCLUDED.email,
    enabled = EXCLUDED.enabled,
    notes = EXCLUDED.notes,
    updated_at = NOW();
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_admin_allowlist(
  p_email TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_email TEXT := lower(trim(coalesce(p_email, '')));
  v_target_user_id UUID;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'acesso negado';
  END IF;

  IF v_email = '' THEN
    RAISE EXCEPTION 'email obrigatorio';
  END IF;

  SELECT a.user_id
  INTO v_target_user_id
  FROM public.admin_allowlist a
  LEFT JOIN auth.users u ON u.id = a.user_id
  WHERE lower(coalesce(u.email, a.email)) = v_email
  LIMIT 1;

  IF v_target_user_id IS NOT NULL THEN
    DELETE FROM public.admin_allowlist WHERE user_id = v_target_user_id;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_delete_user(
  p_user_id UUID,
  p_email TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_email TEXT := lower(trim(coalesce(p_email, '')));
  v_is_enabled_admin BOOLEAN := false;
  v_remaining_admins INTEGER := 0;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'acesso negado';
  END IF;

  IF p_user_id IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.admin_allowlist a
      WHERE a.user_id = p_user_id AND a.enabled = true
    ) INTO v_is_enabled_admin;

    IF v_is_enabled_admin THEN
      SELECT count(*)
      INTO v_remaining_admins
      FROM public.admin_allowlist a
      JOIN auth.users u ON u.id = a.user_id
      WHERE a.enabled = true
        AND a.user_id <> p_user_id
        AND u.deleted_at IS NULL
        AND (u.banned_until IS NULL OR u.banned_until <= NOW());

      IF v_remaining_admins = 0 THEN
        RAISE EXCEPTION 'nao e permitido excluir a conta do ultimo administrador habilitado';
      END IF;
    END IF;

    DELETE FROM auth.users WHERE id = p_user_id;
  END IF;

  IF v_email <> '' THEN
    DELETE FROM public.signup_allowlist WHERE lower(email) = v_email;
  END IF;
END;
$$;

-- ============================================================================
-- ITEM 03 + ITEM 07: Hook de cadastro no servidor, beta ativo, perfil e RPCs
-- ============================================================================

CREATE OR REPLACE FUNCTION public.hook_before_user_created(event JSONB)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := lower(trim(coalesce(event -> 'user' ->> 'email', '')));
  v_cpf TEXT := public.normalize_cpf(event -> 'user' -> 'user_metadata' ->> 'cpf');
  v_allowed BOOLEAN := false;
BEGIN
  IF v_email = '' OR length(v_cpf) <> 11 THEN
    RETURN jsonb_build_object(
      'error',
      jsonb_build_object(
        'http_code', 403,
        'message', 'Cadastro restrito ao beta fechado. Informe e-mail e CPF autorizados.'
      )
    );
  END IF;

  SELECT EXISTS (
    SELECT 1
    FROM public.signup_allowlist sa
    WHERE sa.enabled = true
      AND lower(sa.email) = v_email
      AND sa.cpf = v_cpf
  ) INTO v_allowed;

  IF NOT v_allowed THEN
    RETURN jsonb_build_object(
      'error',
      jsonb_build_object(
        'http_code', 403,
        'message', 'Cadastro restrito ao beta fechado. E-mail e CPF nao autorizados.'
      )
    );
  END IF;

  RETURN '{}'::jsonb;
END;
$$;

REVOKE ALL ON FUNCTION public.hook_before_user_created(JSONB) FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO supabase_auth_admin;
GRANT EXECUTE ON FUNCTION public.hook_before_user_created(JSONB) TO supabase_auth_admin;

CREATE OR REPLACE FUNCTION public.is_active_beta_user()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT
    public.is_admin_user()
    OR EXISTS (
      SELECT 1
      FROM auth.users u
      JOIN public.user_profiles p ON p.id = u.id
      LEFT JOIN public.signup_allowlist sa ON lower(sa.email) = lower(u.email)
      WHERE u.id = auth.uid()
        AND u.deleted_at IS NULL
        AND (u.banned_until IS NULL OR u.banned_until <= NOW())
        AND p.is_beta_enabled = true
        AND (sa.id IS NULL OR sa.enabled = true)
    );
$$;

REVOKE ALL ON FUNCTION public.can_signup(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
DROP FUNCTION IF EXISTS public.can_signup(TEXT, TEXT);

REVOKE ALL ON FUNCTION public.upsert_profile_on_signup(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
DROP FUNCTION IF EXISTS public.upsert_profile_on_signup(UUID, TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.ensure_my_profile(p_full_name TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_email TEXT;
  v_meta_name TEXT;
  v_meta_cpf TEXT;
  v_sa RECORD;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'autenticacao obrigatoria';
  END IF;

  IF EXISTS (SELECT 1 FROM public.user_profiles WHERE id = v_uid) THEN
    RETURN;
  END IF;

  SELECT
    lower(trim(coalesce(u.email, ''))),
    trim(coalesce(u.raw_user_meta_data ->> 'full_name', '')),
    public.normalize_cpf(u.raw_user_meta_data ->> 'cpf')
  INTO v_email, v_meta_name, v_meta_cpf
  FROM auth.users u
  WHERE u.id = v_uid
    AND u.deleted_at IS NULL
    AND (u.banned_until IS NULL OR u.banned_until <= NOW());

  IF v_email IS NULL OR v_email = '' THEN
    RAISE EXCEPTION 'usuario auth invalido';
  END IF;

  SELECT sa.full_name, sa.cpf, sa.enabled
  INTO v_sa
  FROM public.signup_allowlist sa
  WHERE sa.enabled = true
    AND lower(sa.email) = v_email
    AND (v_meta_cpf = '' OR sa.cpf = v_meta_cpf)
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'cadastro nao autorizado para criar perfil';
  END IF;

  IF v_meta_cpf <> '' AND v_sa.cpf <> v_meta_cpf THEN
    RAISE EXCEPTION 'cpf divergente da allowlist';
  END IF;

  INSERT INTO public.user_profiles (id, full_name, cpf, email, is_beta_enabled)
  VALUES (
    v_uid,
    coalesce(nullif(trim(coalesce(p_full_name, '')), ''), nullif(v_meta_name, ''), nullif(trim(coalesce(v_sa.full_name, '')), ''), v_email),
    v_sa.cpf,
    v_email,
    true
  )
  ON CONFLICT (id) DO NOTHING;
END;
$$;

-- Reconcilia RPCs de versionamento de configuracoes administrativas (ausentes em producao)
CREATE OR REPLACE FUNCTION public.admin_version_global_config(
  p_previous_id UUID,
  p_config_key TEXT,
  p_config_value JSONB,
  p_valid_from DATE,
  p_valid_to DATE DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_previous public.global_config%ROWTYPE;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'acesso negado';
  END IF;

  SELECT *
    INTO v_previous
  FROM public.global_config
  WHERE id = p_previous_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'registro global anterior nao encontrado';
  END IF;

  IF trim(coalesce(p_config_key, '')) = '' THEN
    RAISE EXCEPTION 'config_key obrigatorio';
  END IF;

  IF p_valid_from IS NULL THEN
    RAISE EXCEPTION 'valid_from obrigatorio';
  END IF;

  UPDATE public.global_config
     SET valid_to = (p_valid_from - interval '1 day')::date
   WHERE id = p_previous_id;

  INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
  VALUES (trim(p_config_key), p_config_value, p_valid_from, p_valid_to);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_version_power_config(
  p_previous_id UUID,
  p_power_name TEXT,
  p_config_key TEXT,
  p_config_value JSONB,
  p_valid_from DATE,
  p_valid_to DATE DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_previous public.power_config%ROWTYPE;
BEGIN
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'acesso negado';
  END IF;

  SELECT *
    INTO v_previous
  FROM public.power_config
  WHERE id = p_previous_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'registro power anterior nao encontrado';
  END IF;

  IF trim(coalesce(p_power_name, '')) = '' THEN
    RAISE EXCEPTION 'power_name obrigatorio';
  END IF;

  IF trim(coalesce(p_config_key, '')) = '' THEN
    RAISE EXCEPTION 'config_key obrigatorio';
  END IF;

  IF p_valid_from IS NULL THEN
    RAISE EXCEPTION 'valid_from obrigatorio';
  END IF;

  UPDATE public.power_config
     SET valid_to = (p_valid_from - interval '1 day')::date
   WHERE id = p_previous_id;

  INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
  VALUES (trim(p_power_name), trim(p_config_key), p_config_value, p_valid_from, p_valid_to);
END;
$$;

-- Revoga EXECUTE de PUBLIC e anon em todas as funcoes privilegiadas
REVOKE ALL ON FUNCTION public.is_admin_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_admin_account_candidate() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.is_active_beta_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.ensure_my_profile(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_list_users() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_upsert_allowlist_user(TEXT, TEXT, TEXT, BOOLEAN, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_update_user_profile(UUID, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_delete_user(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_list_signup_allowlist() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_list_admin_allowlist() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_upsert_admin_allowlist(TEXT, BOOLEAN, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_delete_admin_allowlist(TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_version_global_config(UUID, TEXT, JSONB, DATE, DATE) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.admin_version_power_config(UUID, TEXT, TEXT, JSONB, DATE, DATE) FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.is_admin_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_account_candidate() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_beta_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_my_profile(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_allowlist_user(TEXT, TEXT, TEXT, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_user_profile(UUID, TEXT, TEXT, TEXT, BOOLEAN, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_signup_allowlist() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_admin_allowlist() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_admin_allowlist(TEXT, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_admin_allowlist(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_version_global_config(UUID, TEXT, JSONB, DATE, DATE) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_version_power_config(UUID, TEXT, TEXT, JSONB, DATE, DATE) TO authenticated;

-- ============================================================================
-- ITEM 05: Privilegios minimos em tabelas, colunas e RLS
-- ============================================================================

REVOKE ALL ON TABLE public.site_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.site_settings TO authenticated;

REVOKE ALL ON TABLE public.global_config FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.global_config TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.global_config TO authenticated;

REVOKE ALL ON TABLE public.power_config FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.power_config TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.power_config TO authenticated;

REVOKE ALL ON TABLE public.org_config FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.org_config TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.org_config TO authenticated;

REVOKE ALL ON TABLE public.courts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.courts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.courts TO authenticated;

REVOKE ALL ON TABLE public.admin_allowlist FROM PUBLIC, anon, authenticated;
REVOKE ALL ON TABLE public.signup_allowlist FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  IF to_regclass('public.public_org_catalog') IS NOT NULL THEN
    REVOKE ALL ON TABLE public.public_org_catalog FROM PUBLIC, anon, authenticated;
    GRANT SELECT ON TABLE public.public_org_catalog TO anon, authenticated;
  END IF;

  IF to_regclass('public.agencies') IS NOT NULL THEN
    REVOKE ALL ON TABLE public.agencies FROM PUBLIC, anon, authenticated;
    GRANT SELECT ON TABLE public.agencies TO anon, authenticated;
  END IF;

  IF to_regclass('public.salary_tables') IS NOT NULL THEN
    REVOKE ALL ON TABLE public.salary_tables FROM PUBLIC, anon, authenticated;
    GRANT SELECT ON TABLE public.salary_tables TO anon, authenticated;
  END IF;

  IF to_regclass('public.tax_rules') IS NOT NULL THEN
    REVOKE ALL ON TABLE public.tax_rules FROM PUBLIC, anon, authenticated;
    GRANT SELECT ON TABLE public.tax_rules TO anon, authenticated;
  END IF;

  IF to_regclass('public.normative_acts') IS NOT NULL THEN
    REVOKE ALL ON TABLE public.normative_acts FROM PUBLIC, anon, authenticated;
    GRANT SELECT ON TABLE public.normative_acts TO authenticated;
  END IF;

  IF to_regclass('public.normative_act_revisions') IS NOT NULL THEN
    REVOKE ALL ON TABLE public.normative_act_revisions FROM PUBLIC, anon, authenticated;
    GRANT SELECT ON TABLE public.normative_act_revisions TO authenticated;
  END IF;
END;
$$;

-- shared_tables e regime_tables: leitura publica para simulacao, escrita apenas admin
DO $$
DECLARE
  v_policy RECORD;
BEGIN
  IF to_regclass('public.shared_tables') IS NOT NULL THEN
    ALTER TABLE public.shared_tables ENABLE ROW LEVEL SECURITY;
    FOR v_policy IN
      SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'shared_tables'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.shared_tables', v_policy.policyname);
    END LOOP;
    REVOKE ALL ON TABLE public.shared_tables FROM PUBLIC, anon, authenticated;
    GRANT SELECT ON TABLE public.shared_tables TO anon, authenticated;
    GRANT INSERT, UPDATE, DELETE ON TABLE public.shared_tables TO authenticated;
    CREATE POLICY shared_tables_read_all ON public.shared_tables
      FOR SELECT TO anon, authenticated USING (true);
    CREATE POLICY shared_tables_write_admin ON public.shared_tables
      FOR ALL TO authenticated USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());
  END IF;

  IF to_regclass('public.regime_tables') IS NOT NULL THEN
    ALTER TABLE public.regime_tables ENABLE ROW LEVEL SECURITY;
    FOR v_policy IN
      SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = 'regime_tables'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.regime_tables', v_policy.policyname);
    END LOOP;
    REVOKE ALL ON TABLE public.regime_tables FROM PUBLIC, anon, authenticated;
    GRANT SELECT ON TABLE public.regime_tables TO anon, authenticated;
    GRANT INSERT, UPDATE, DELETE ON TABLE public.regime_tables TO authenticated;
    CREATE POLICY regime_tables_read_all ON public.regime_tables
      FOR SELECT TO anon, authenticated USING (true);
    CREATE POLICY regime_tables_write_admin ON public.regime_tables
      FOR ALL TO authenticated USING (public.is_admin_user()) WITH CHECK (public.is_admin_user());
  END IF;
END;
$$;

-- user_profiles: apenas SELECT do proprio perfil e UPDATE somente da coluna full_name (para beta ativo)
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.user_profiles TO authenticated;
GRANT UPDATE (full_name) ON TABLE public.user_profiles TO authenticated;

DROP POLICY IF EXISTS "profiles_select_own" ON public.user_profiles;
CREATE POLICY "profiles_select_own" ON public.user_profiles
  FOR SELECT TO authenticated
  USING (id = auth.uid());

DROP POLICY IF EXISTS "profiles_update_own" ON public.user_profiles;
CREATE POLICY "profiles_update_own" ON public.user_profiles
  FOR UPDATE TO authenticated
  USING (id = auth.uid() AND public.is_active_beta_user())
  WITH CHECK (id = auth.uid());

-- user_payslips: apenas authenticated + proprio user_id + conta beta ativa nas 4 operacoes
ALTER TABLE public.user_payslips ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.user_payslips FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.user_payslips TO authenticated;

DROP POLICY IF EXISTS "payslips_select_own" ON public.user_payslips;
CREATE POLICY "payslips_select_own" ON public.user_payslips
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() AND public.is_active_beta_user());

DROP POLICY IF EXISTS "payslips_insert_own" ON public.user_payslips;
CREATE POLICY "payslips_insert_own" ON public.user_payslips
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.is_active_beta_user());

DROP POLICY IF EXISTS "payslips_update_own" ON public.user_payslips;
CREATE POLICY "payslips_update_own" ON public.user_payslips
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() AND public.is_active_beta_user())
  WITH CHECK (user_id = auth.uid() AND public.is_active_beta_user());

DROP POLICY IF EXISTS "payslips_delete_own" ON public.user_payslips;
CREATE POLICY "payslips_delete_own" ON public.user_payslips
  FOR DELETE TO authenticated
  USING (user_id = auth.uid() AND public.is_active_beta_user());

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;

COMMIT;
