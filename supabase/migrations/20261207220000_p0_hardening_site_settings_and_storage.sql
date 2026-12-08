-- 20261207220000_p0_hardening_site_settings_and_storage.sql
-- Contencao P0 (Item 02): restringir escrita em site_settings e storage.objects (bucket assets)
-- apenas a administradores (public.is_admin_user()), limitar leitura publica as chaves de doacao
-- e registrar trilha de auditoria para alteracoes em site_settings.

BEGIN;

CREATE TABLE IF NOT EXISTS public.site_settings_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL,
  old_value TEXT,
  new_value TEXT,
  action TEXT NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  changed_by UUID,
  changed_by_email TEXT,
  changed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.site_settings_audit ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.site_settings_audit FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.site_settings_audit TO authenticated;

DROP POLICY IF EXISTS site_settings_audit_admin_read ON public.site_settings_audit;
CREATE POLICY site_settings_audit_admin_read ON public.site_settings_audit
  FOR SELECT TO authenticated
  USING (public.is_admin_user());

CREATE OR REPLACE FUNCTION public.log_site_settings_change()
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
    INSERT INTO public.site_settings_audit (
      setting_key, old_value, new_value, action, changed_by, changed_by_email
    ) VALUES (
      NEW.key, NULL, NEW.value, 'INSERT', v_actor_id, v_actor_email
    );
    RETURN NEW;
  ELSIF TG_OP = 'UPDATE' THEN
    INSERT INTO public.site_settings_audit (
      setting_key, old_value, new_value, action, changed_by, changed_by_email
    ) VALUES (
      NEW.key, OLD.value, NEW.value, 'UPDATE', v_actor_id, v_actor_email
    );
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    INSERT INTO public.site_settings_audit (
      setting_key, old_value, new_value, action, changed_by, changed_by_email
    ) VALUES (
      OLD.key, OLD.value, NULL, 'DELETE', v_actor_id, v_actor_email
    );
    RETURN OLD;
  END IF;

  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.log_site_settings_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_site_settings_audit ON public.site_settings;
CREATE TRIGGER trg_site_settings_audit
  AFTER INSERT OR UPDATE OR DELETE ON public.site_settings
  FOR EACH ROW
  EXECUTE FUNCTION public.log_site_settings_change();

-- Endurecimento de public.site_settings
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  v_policy RECORD;
BEGIN
  FOR v_policy IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'site_settings'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.site_settings', v_policy.policyname);
  END LOOP;
END;
$$;

REVOKE ALL ON TABLE public.site_settings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.site_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.site_settings TO authenticated;

CREATE POLICY site_settings_public_read_donation ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (key IN ('pix_key', 'pix_qrcode_url'));

CREATE POLICY site_settings_admin_all ON public.site_settings
  FOR ALL TO authenticated
  USING (public.is_admin_user())
  WITH CHECK (public.is_admin_user());

-- Endurecimento do bucket assets e storage.objects
UPDATE storage.buckets
SET
  public = true,
  file_size_limit = 2097152,
  allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp']
WHERE id = 'assets';

DO $$
DECLARE
  v_policy RECORD;
BEGIN
  FOR v_policy IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'storage'
      AND tablename = 'objects'
      AND (
        COALESCE(qual, '') ILIKE '%assets%'
        OR COALESCE(with_check, '') ILIKE '%assets%'
        OR policyname IN (
          'Public read access',
          'Authenticated upload',
          'Authenticated update',
          'assets_qrcodes_admin_select',
          'assets_qrcodes_admin_insert',
          'assets_qrcodes_admin_update',
          'assets_qrcodes_admin_delete'
        )
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', v_policy.policyname);
  END LOOP;
END;
$$;

-- Sem SELECT publico em storage.objects para bucket assets (evita listagem geral via API;
-- o bucket publico continua servindo arquivos por URL direta).
CREATE POLICY assets_qrcodes_admin_select ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'assets'
    AND public.is_admin_user()
    AND name ~* '^qrcodes/[a-z0-9][a-z0-9._-]*\.(png|jpe?g|webp)$'
    AND name NOT LIKE '%..%'
  );

CREATE POLICY assets_qrcodes_admin_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'assets'
    AND public.is_admin_user()
    AND name ~* '^qrcodes/[a-z0-9][a-z0-9._-]*\.(png|jpe?g|webp)$'
    AND name NOT LIKE '%..%'
  );

CREATE POLICY assets_qrcodes_admin_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'assets'
    AND public.is_admin_user()
    AND name ~* '^qrcodes/[a-z0-9][a-z0-9._-]*\.(png|jpe?g|webp)$'
    AND name NOT LIKE '%..%'
  )
  WITH CHECK (
    bucket_id = 'assets'
    AND public.is_admin_user()
    AND name ~* '^qrcodes/[a-z0-9][a-z0-9._-]*\.(png|jpe?g|webp)$'
    AND name NOT LIKE '%..%'
  );

CREATE POLICY assets_qrcodes_admin_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'assets'
    AND public.is_admin_user()
    AND name ~* '^qrcodes/[a-z0-9][a-z0-9._-]*\.(png|jpe?g|webp)$'
    AND name NOT LIKE '%..%'
  );

COMMIT;
