-- 20261207235900_p1_enforce_strict_admin_aal2.sql
-- ATIVAR SOMENTE APOS confirmar que todos os administradores cadastraram e validaram MFA (TOTP).
-- Passa public.is_admin_user() a exigir sessao aal2 incondicionalmente, sem excecao para contas sem fator verificado.

BEGIN;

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
      AND COALESCE(auth.jwt() ->> 'aal', '') = 'aal2'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_user() TO authenticated;

COMMIT;
