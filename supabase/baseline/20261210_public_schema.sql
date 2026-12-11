-- Clean-install baseline of the `public` schema (schema only, no data).
-- Generated read-only from the production catalog on 2026-12-10 (migrations up to 20261210004500).
-- Used by scripts/test-clean-migrations.mjs. Not a migration: never apply it to an existing database.
SET check_function_bodies = off;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Tables
CREATE TABLE IF NOT EXISTS public.admin_allowlist (email text NOT NULL, enabled boolean NOT NULL DEFAULT true, notes text, created_at timestamp with time zone NOT NULL DEFAULT now(), updated_at timestamp with time zone NOT NULL DEFAULT now(), user_id uuid NOT NULL);
CREATE TABLE IF NOT EXISTS public.admin_allowlist_audit (id uuid NOT NULL DEFAULT gen_random_uuid(), target_user_id uuid, target_email text, action text NOT NULL, old_enabled boolean, new_enabled boolean, actor_user_id uuid, actor_email text, changed_at timestamp with time zone NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.agencies (id uuid NOT NULL DEFAULT uuid_generate_v4(), name text NOT NULL, slug text NOT NULL, type text NOT NULL, is_active boolean DEFAULT true, created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()));
CREATE TABLE IF NOT EXISTS public.courts (id uuid NOT NULL DEFAULT gen_random_uuid(), slug text NOT NULL, name text NOT NULL, config jsonb NOT NULL, created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()), power text, sphere text, parent_id uuid, visible boolean DEFAULT true);
CREATE TABLE IF NOT EXISTS public.global_config (id uuid NOT NULL DEFAULT gen_random_uuid(), config_key text NOT NULL, config_value jsonb NOT NULL, valid_from date NOT NULL, valid_to date, created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()), updated_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()));
CREATE TABLE IF NOT EXISTS public.normative_act_revisions (act_id uuid NOT NULL, revision integer NOT NULL, previous_document jsonb NOT NULL, changed_by uuid NOT NULL, changed_at timestamp with time zone NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.normative_acts (id uuid NOT NULL DEFAULT gen_random_uuid(), revision integer NOT NULL DEFAULT 1, document jsonb NOT NULL, updated_at timestamp with time zone NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.org_config (id uuid NOT NULL DEFAULT gen_random_uuid(), org_slug text NOT NULL, org_name text NOT NULL, power_name text NOT NULL, configuration jsonb DEFAULT '{}'::jsonb, created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()), updated_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()), sphere text NOT NULL DEFAULT 'federal'::text, branch text NOT NULL DEFAULT 'pju'::text, status text NOT NULL DEFAULT 'active'::text, short_name text, description text, display_order integer NOT NULL DEFAULT 1000);
CREATE TABLE IF NOT EXISTS public.power_config (id uuid NOT NULL DEFAULT gen_random_uuid(), power_name text NOT NULL, config_key text NOT NULL, config_value jsonb NOT NULL, valid_from date NOT NULL, valid_to date, created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()), updated_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()));
CREATE TABLE IF NOT EXISTS public.regime_tables (id uuid NOT NULL DEFAULT gen_random_uuid(), regime text NOT NULL, type text NOT NULL, version text NOT NULL, data jsonb NOT NULL, description text, is_active boolean DEFAULT true, created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()), updated_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()));
CREATE TABLE IF NOT EXISTS public.salary_tables (id uuid NOT NULL DEFAULT uuid_generate_v4(), agency_id uuid, role text NOT NULL, level text NOT NULL, amount numeric(10,2) NOT NULL, valid_from date NOT NULL, created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()));
CREATE TABLE IF NOT EXISTS public.shared_tables (id uuid NOT NULL DEFAULT gen_random_uuid(), type text NOT NULL, version text NOT NULL, data jsonb NOT NULL, description text, is_active boolean DEFAULT true, created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()), updated_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()));
CREATE TABLE IF NOT EXISTS public.signup_allowlist (id uuid NOT NULL DEFAULT gen_random_uuid(), full_name text, cpf text NOT NULL, email text NOT NULL, enabled boolean NOT NULL DEFAULT true, notes text, created_at timestamp with time zone NOT NULL DEFAULT now(), updated_at timestamp with time zone NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.site_settings (id uuid NOT NULL DEFAULT gen_random_uuid(), key text NOT NULL, value text, updated_at timestamp with time zone DEFAULT now());
CREATE TABLE IF NOT EXISTS public.site_settings_audit (id uuid NOT NULL DEFAULT gen_random_uuid(), setting_key text NOT NULL, old_value text, new_value text, action text NOT NULL, changed_by uuid, changed_by_email text, changed_at timestamp with time zone NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.tax_rules (id uuid NOT NULL DEFAULT uuid_generate_v4(), agency_id uuid, name text NOT NULL, config jsonb NOT NULL, valid_from date NOT NULL, created_at timestamp with time zone NOT NULL DEFAULT timezone('utc'::text, now()));
CREATE TABLE IF NOT EXISTS public.user_payslips (id uuid NOT NULL DEFAULT gen_random_uuid(), user_id uuid NOT NULL, title text NOT NULL, agency_slug text NOT NULL, agency_name text NOT NULL, month_ref text NOT NULL, year_ref integer NOT NULL, tags text[] NOT NULL DEFAULT '{}'::text[], notes text NOT NULL DEFAULT ''::text, calculator_state jsonb NOT NULL, result_rows jsonb NOT NULL, liquido numeric(14,2) NOT NULL DEFAULT 0, total_bruto numeric(14,2) NOT NULL DEFAULT 0, total_descontos numeric(14,2) NOT NULL DEFAULT 0, created_at timestamp with time zone NOT NULL DEFAULT now(), updated_at timestamp with time zone NOT NULL DEFAULT now(), month_ref_order smallint GENERATED ALWAYS AS (CASE upper(TRIM(BOTH FROM month_ref)) WHEN 'JANEIRO'::text THEN 1 WHEN 'FEVEREIRO'::text THEN 2 WHEN 'MARÇO'::text THEN 3 WHEN 'MARCO'::text THEN 3 WHEN 'ABRIL'::text THEN 4 WHEN 'MAIO'::text THEN 5 WHEN 'JUNHO'::text THEN 6 WHEN 'JULHO'::text THEN 7 WHEN 'AGOSTO'::text THEN 8 WHEN 'SETEMBRO'::text THEN 9 WHEN 'OUTUBRO'::text THEN 10 WHEN 'NOVEMBRO'::text THEN 11 WHEN 'DEZEMBRO'::text THEN 12 ELSE NULL::integer END) STORED);
CREATE TABLE IF NOT EXISTS public.user_profiles (id uuid NOT NULL, full_name text NOT NULL, cpf text NOT NULL, email text NOT NULL, is_beta_enabled boolean NOT NULL DEFAULT false, created_at timestamp with time zone NOT NULL DEFAULT now(), updated_at timestamp with time zone NOT NULL DEFAULT now());

-- Constraints
ALTER TABLE public.admin_allowlist ADD CONSTRAINT admin_allowlist_pkey_user_id PRIMARY KEY (user_id);
ALTER TABLE public.admin_allowlist_audit ADD CONSTRAINT admin_allowlist_audit_pkey PRIMARY KEY (id);
ALTER TABLE public.agencies ADD CONSTRAINT agencies_pkey PRIMARY KEY (id);
ALTER TABLE public.courts ADD CONSTRAINT courts_pkey PRIMARY KEY (id);
ALTER TABLE public.global_config ADD CONSTRAINT global_config_pkey PRIMARY KEY (id);
ALTER TABLE public.normative_act_revisions ADD CONSTRAINT normative_act_revisions_pkey PRIMARY KEY (act_id, revision);
ALTER TABLE public.normative_acts ADD CONSTRAINT normative_acts_pkey PRIMARY KEY (id);
ALTER TABLE public.org_config ADD CONSTRAINT org_config_pkey PRIMARY KEY (id);
ALTER TABLE public.power_config ADD CONSTRAINT power_config_pkey PRIMARY KEY (id);
ALTER TABLE public.regime_tables ADD CONSTRAINT regime_tables_pkey PRIMARY KEY (id);
ALTER TABLE public.salary_tables ADD CONSTRAINT salary_tables_pkey PRIMARY KEY (id);
ALTER TABLE public.shared_tables ADD CONSTRAINT shared_tables_pkey PRIMARY KEY (id);
ALTER TABLE public.signup_allowlist ADD CONSTRAINT signup_allowlist_pkey PRIMARY KEY (id);
ALTER TABLE public.site_settings ADD CONSTRAINT site_settings_pkey PRIMARY KEY (id);
ALTER TABLE public.site_settings_audit ADD CONSTRAINT site_settings_audit_pkey PRIMARY KEY (id);
ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_pkey PRIMARY KEY (id);
ALTER TABLE public.user_payslips ADD CONSTRAINT user_payslips_pkey PRIMARY KEY (id);
ALTER TABLE public.user_profiles ADD CONSTRAINT user_profiles_pkey PRIMARY KEY (id);
ALTER TABLE public.agencies ADD CONSTRAINT agencies_slug_key UNIQUE (slug);
ALTER TABLE public.courts ADD CONSTRAINT courts_slug_key UNIQUE (slug);
ALTER TABLE public.global_config ADD CONSTRAINT global_config_key_valid_from_key UNIQUE (config_key, valid_from);
ALTER TABLE public.org_config ADD CONSTRAINT org_config_org_slug_key UNIQUE (org_slug);
ALTER TABLE public.power_config ADD CONSTRAINT power_config_power_key_valid_from_key UNIQUE (power_name, config_key, valid_from);
ALTER TABLE public.regime_tables ADD CONSTRAINT regime_tables_regime_type_version_key UNIQUE (regime, type, version);
ALTER TABLE public.shared_tables ADD CONSTRAINT shared_tables_type_version_key UNIQUE (type, version);
ALTER TABLE public.signup_allowlist ADD CONSTRAINT signup_allowlist_cpf_key UNIQUE (cpf);
ALTER TABLE public.signup_allowlist ADD CONSTRAINT signup_allowlist_email_key UNIQUE (email);
ALTER TABLE public.site_settings ADD CONSTRAINT site_settings_key_key UNIQUE (key);
ALTER TABLE public.user_profiles ADD CONSTRAINT user_profiles_cpf_key UNIQUE (cpf);
ALTER TABLE public.user_profiles ADD CONSTRAINT user_profiles_email_key UNIQUE (email);
ALTER TABLE public.admin_allowlist_audit ADD CONSTRAINT admin_allowlist_audit_action_check CHECK ((action = ANY (ARRAY['INSERT'::text, 'UPDATE'::text, 'DELETE'::text])));
ALTER TABLE public.agencies ADD CONSTRAINT agencies_type_check CHECK ((type = ANY (ARRAY['JUDICIARY'::text, 'EXECUTIVE'::text, 'LEGISLATIVE'::text])));
ALTER TABLE public.normative_acts ADD CONSTRAINT normative_acts_revision_check CHECK ((revision > 0));
ALTER TABLE public.org_config ADD CONSTRAINT org_config_branch_check CHECK ((length(TRIM(BOTH FROM branch)) > 0));
ALTER TABLE public.org_config ADD CONSTRAINT org_config_sphere_check CHECK ((sphere = ANY (ARRAY['federal'::text, 'estadual'::text, 'distrital'::text, 'municipal'::text])));
ALTER TABLE public.org_config ADD CONSTRAINT org_config_status_check CHECK ((status = ANY (ARRAY['active'::text, 'beta'::text, 'coming_soon'::text])));
ALTER TABLE public.site_settings_audit ADD CONSTRAINT site_settings_audit_action_check CHECK ((action = ANY (ARRAY['INSERT'::text, 'UPDATE'::text, 'DELETE'::text])));
ALTER TABLE public.admin_allowlist ADD CONSTRAINT admin_allowlist_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.courts ADD CONSTRAINT courts_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES courts(id);
ALTER TABLE public.normative_act_revisions ADD CONSTRAINT normative_act_revisions_act_id_fkey FOREIGN KEY (act_id) REFERENCES normative_acts(id);
ALTER TABLE public.salary_tables ADD CONSTRAINT salary_tables_agency_id_fkey FOREIGN KEY (agency_id) REFERENCES agencies(id) ON DELETE CASCADE;
ALTER TABLE public.tax_rules ADD CONSTRAINT tax_rules_agency_id_fkey FOREIGN KEY (agency_id) REFERENCES agencies(id);
ALTER TABLE public.user_payslips ADD CONSTRAINT user_payslips_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.user_profiles ADD CONSTRAINT user_profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- Indexes
CREATE INDEX idx_org_config_catalog_order ON public.org_config USING btree (sphere, branch, status, display_order, org_name);
CREATE INDEX idx_regime_tables_active ON public.regime_tables USING btree (is_active);
CREATE INDEX idx_regime_tables_lookup ON public.regime_tables USING btree (regime, type, is_active);
CREATE INDEX idx_regime_tables_regime ON public.regime_tables USING btree (regime);
CREATE INDEX idx_regime_tables_type ON public.regime_tables USING btree (type);
CREATE INDEX idx_regime_tables_version ON public.regime_tables USING btree (version);
CREATE INDEX idx_shared_tables_active ON public.shared_tables USING btree (is_active);
CREATE INDEX idx_shared_tables_type ON public.shared_tables USING btree (type);
CREATE INDEX idx_shared_tables_type_active ON public.shared_tables USING btree (type, is_active);
CREATE INDEX idx_shared_tables_version ON public.shared_tables USING btree (version);
CREATE INDEX idx_user_payslips_user_period ON public.user_payslips USING btree (user_id, year_ref DESC, month_ref);
CREATE INDEX idx_user_payslips_user_updated ON public.user_payslips USING btree (user_id, updated_at DESC);
CREATE UNIQUE INDEX normative_acts_identity ON public.normative_acts USING btree (lower(btrim((document ->> 'issuer'::text))), lower(btrim((document ->> 'kind'::text))), lower(btrim((document ->> 'number'::text))), ((document ->> 'year'::text)));

-- Views
CREATE OR REPLACE VIEW public.public_org_catalog WITH (security_invoker=true) AS
 SELECT org_slug,
    org_name,
    COALESCE(NULLIF(TRIM(BOTH FROM short_name), ''::text), upper(org_slug)) AS short_name,
    power_name,
    sphere,
    branch,
    status,
    description,
    display_order
   FROM org_config
  ORDER BY
        CASE status
            WHEN 'active'::text THEN 0
            WHEN 'beta'::text THEN 1
            ELSE 2
        END, display_order, org_name;
-- Functions
CREATE OR REPLACE FUNCTION public.admin_delete_admin_allowlist(p_email text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$ DECLARE v_email TEXT := lower(trim(coalesce(p_email, ''))); v_target_user_id UUID; BEGIN IF NOT public.is_admin_user() THEN RAISE EXCEPTION 'acesso negado'; END IF; IF v_email = '' THEN RAISE EXCEPTION 'email obrigatorio'; END IF; SELECT a.user_id INTO v_target_user_id FROM public.admin_allowlist a LEFT JOIN auth.users u ON u.id = a.user_id WHERE lower(coalesce(u.email, a.email)) = v_email LIMIT 1; IF v_target_user_id IS NOT NULL THEN DELETE FROM public.admin_allowlist WHERE user_id = v_target_user_id; END IF; END; $function$
;

CREATE OR REPLACE FUNCTION public.admin_delete_user(p_user_id uuid, p_email text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$ DECLARE v_email TEXT := lower(trim(coalesce(p_email, ''))); v_is_enabled_admin BOOLEAN := false; v_remaining_admins INTEGER := 0; BEGIN IF NOT public.is_admin_user() THEN RAISE EXCEPTION 'acesso negado'; END IF; IF p_user_id IS NOT NULL THEN SELECT EXISTS ( SELECT 1 FROM public.admin_allowlist a WHERE a.user_id = p_user_id AND a.enabled = true ) INTO v_is_enabled_admin; IF v_is_enabled_admin THEN SELECT count(*) INTO v_remaining_admins FROM public.admin_allowlist a JOIN auth.users u ON u.id = a.user_id WHERE a.enabled = true AND a.user_id <> p_user_id AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until <= NOW()); IF v_remaining_admins = 0 THEN RAISE EXCEPTION 'nao e permitido excluir a conta do ultimo administrador habilitado'; END IF; END IF; DELETE FROM auth.users WHERE id = p_user_id; END IF; IF v_email <> '' THEN DELETE FROM public.signup_allowlist WHERE lower(email) = v_email; END IF; END; $function$
;

CREATE OR REPLACE FUNCTION public.admin_list_admin_allowlist()
 RETURNS TABLE(user_id uuid, email text, enabled boolean, notes text, created_at timestamp with time zone, updated_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$ BEGIN IF NOT public.is_admin_user() THEN RAISE EXCEPTION 'acesso negado'; END IF; RETURN QUERY SELECT a.user_id, lower(coalesce(u.email, a.email)) AS email, a.enabled, a.notes, a.created_at, a.updated_at FROM public.admin_allowlist a LEFT JOIN auth.users u ON u.id = a.user_id ORDER BY a.created_at DESC; END; $function$
;

CREATE OR REPLACE FUNCTION public.admin_list_signup_allowlist()
 RETURNS TABLE(full_name text, cpf text, email text, enabled boolean, notes text, created_at timestamp with time zone, updated_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if not public.is_admin_user() then
    raise exception 'acesso negado';
  end if;

  return query
  select
    s.full_name,
    s.cpf,
    lower(s.email) as email,
    s.enabled,
    s.notes,
    s.created_at,
    s.updated_at
  from public.signup_allowlist s
  order by s.created_at desc;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.admin_list_users()
 RETURNS TABLE(user_id uuid, email text, full_name text, cpf text, is_beta_enabled boolean, allowlist_enabled boolean, created_at timestamp with time zone, last_sign_in_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
begin
  if not public.is_admin_user() then
    raise exception 'acesso negado';
  end if;

  return query
  select
    u.id as user_id,
    lower(coalesce(u.email, '')) as email,
    p.full_name,
    p.cpf,
    coalesce(p.is_beta_enabled, false) as is_beta_enabled,
    coalesce(sa.enabled, false) as allowlist_enabled,
    u.created_at,
    u.last_sign_in_at
  from auth.users u
  left join public.user_profiles p on p.id = u.id
  left join public.signup_allowlist sa on lower(sa.email) = lower(u.email)
  order by u.created_at desc;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.admin_save_normative_act(p_id uuid, p_revision integer, p_document jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  previous public.normative_acts%rowtype;
  application jsonb;
  relation jsonb;
  field text;
  date_value text;
  target_id uuid;
  saved_id uuid;
begin
  if auth.uid() is null or not public.is_admin_user() then
    raise exception 'Acesso negado' using errcode = '42501';
  end if;

  if jsonb_typeof(p_document) is distinct from 'object'
     or jsonb_typeof(p_document->'applications') is distinct from 'array'
     or jsonb_typeof(p_document->'relations') is distinct from 'array'
     or jsonb_typeof(p_document->'archived') is distinct from 'boolean'
     or coalesce(p_document->>'year', '') !~ '^[0-9]{4}$' then
    raise exception 'Cadastro inválido.' using errcode = '22023';
  end if;
  foreach field in array array['issuer', 'kind', 'number', 'summary'] loop
    if coalesce(btrim(p_document->>field), '') = '' then
      raise exception 'Preencha emissor, tipo, número e ementa.' using errcode = '22023';
    end if;
  end loop;
  if coalesce(p_document->>'source', '') <> '' and p_document->>'source' !~* '^https://[^[:space:]]+$' then
    raise exception 'Informe um endereço HTTPS para a fonte.' using errcode = '22023';
  end if;
  foreach field in array array['publication', 'checkedOn', 'validFrom', 'validTo'] loop
    date_value := nullif(p_document->>field, '');
    if date_value is not null and date_value !~ '^\d{4}-\d{2}-\d{2}$' then
      raise exception 'Use datas no formato AAAA-MM-DD.' using errcode = '22023';
    end if;
    perform date_value::date;
  end loop;
  if nullif(p_document->>'validFrom', '')::date > nullif(p_document->>'validTo', '')::date then
    raise exception 'O fim da vigência antecede o início.' using errcode = '22023';
  end if;

  for application in select value from jsonb_array_elements(p_document->'applications') loop
    foreach field in array array['id', 'org', 'subject', 'rule', 'provision', 'impact'] loop
      if coalesce(btrim(application->>field), '') = '' then
        raise exception 'Preencha órgão, assunto, regra, dispositivo e impacto de cada vínculo.' using errcode = '22023';
      end if;
    end loop;
    perform (application->>'id')::uuid;
    foreach field in array array['from', 'to'] loop
      date_value := nullif(application->>field, '');
      if date_value is not null and date_value !~ '^\d{4}-\d{2}-\d{2}$' then
        raise exception 'Use datas no formato AAAA-MM-DD.' using errcode = '22023';
      end if;
      perform date_value::date;
    end loop;
    if application->>'org' not in ('global', 'federal', 'jmu', 'pju', 'cjf')
       or coalesce(application->>'status', '') not in ('review', 'implemented', 'update')
       or (application->>'status' = 'implemented' and coalesce(btrim(application->>'evidence'), '') = '')
       or nullif(application->>'from', '')::date > nullif(application->>'to', '')::date then
      raise exception 'Confira a situação, evidência e datas de efeito do vínculo.' using errcode = '22023';
    end if;
  end loop;
  if (select count(*) <> count(distinct (value->>'id')::uuid) from jsonb_array_elements(p_document->'applications')) then
    raise exception 'Há vínculos de aplicação duplicados.' using errcode = '22023';
  end if;

  for relation in select value from jsonb_array_elements(p_document->'relations') loop
    target_id := nullif(relation->>'targetId', '')::uuid;
    date_value := nullif(relation->>'from', '');
    if date_value is not null and date_value !~ '^\d{4}-\d{2}-\d{2}$' then
      raise exception 'Use datas no formato AAAA-MM-DD.' using errcode = '22023';
    end if;
    perform date_value::date;
    if target_id is null or target_id = p_id
       or coalesce(relation->>'kind', '') not in ('amends', 'repeals')
       or coalesce(btrim(relation->>'provision'), '') = ''
       or (coalesce(relation->>'from', '') <> '' and coalesce(btrim(p_document->>'source'), '') = '')
       or not exists (
         select 1 from public.normative_acts a where a.id = target_id
           and (coalesce(relation->>'applicationId', '') = ''
             or (relation->>'applicationId' = '*' and relation->>'kind' = 'repeals')
             or exists (
             select 1 from jsonb_array_elements(a.document->'applications') item
             where item->>'id' = relation->>'applicationId'
           ))
       ) then
      raise exception 'Confira o ato anterior, o dispositivo e a fonte da data de efeito.' using errcode = '22023';
    end if;
  end loop;

  if p_id is null then
    insert into public.normative_acts(document) values (p_document) returning id into saved_id;
    return saved_id;
  end if;

  select * into previous from public.normative_acts where id = p_id for update;
  if not found or previous.revision is distinct from p_revision then
    raise exception 'Este cadastro mudou. Recarregue antes de salvar.' using errcode = '40001';
  end if;
  if exists (
    select 1 from jsonb_array_elements(previous.document->'applications') old_item
    where not exists (
      select 1 from jsonb_array_elements(p_document->'applications') new_item
      where new_item->>'id' = old_item->>'id'
    )
  ) then
    raise exception 'Preserve os vínculos salvos e registre o fim dos efeitos quando comprovado.' using errcode = '22023';
  end if;

  insert into public.normative_act_revisions(act_id, revision, previous_document, changed_by)
    values (p_id, previous.revision, previous.document, auth.uid());
  update public.normative_acts set document = p_document, revision = revision + 1, updated_at = now()
    where id = p_id;
  return p_id;
end;
$function$
;

CREATE OR REPLACE FUNCTION public.admin_update_user_profile(p_user_id uuid, p_full_name text, p_cpf text, p_email text, p_is_beta_enabled boolean, p_allowlist_enabled boolean DEFAULT true)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_cpf text := public.normalize_cpf(p_cpf);
  v_name text := trim(coalesce(p_full_name, ''));
begin
  if not public.is_admin_user() then
    raise exception 'acesso negado';
  end if;

  if p_user_id is null then
    raise exception 'user_id obrigatorio';
  end if;

  if v_email = '' or v_cpf = '' or v_name = '' then
    raise exception 'nome/email/cpf obrigatorios';
  end if;

  update auth.users
  set email = v_email,
      raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object('full_name', v_name)
  where id = p_user_id;

  insert into public.user_profiles (id, full_name, cpf, email, is_beta_enabled)
  values (p_user_id, v_name, v_cpf, v_email, coalesce(p_is_beta_enabled, true))
  on conflict (id)
  do update set
    full_name = excluded.full_name,
    cpf = excluded.cpf,
    email = excluded.email,
    is_beta_enabled = excluded.is_beta_enabled,
    updated_at = now();

  insert into public.signup_allowlist (full_name, cpf, email, enabled, notes)
  values (v_name, v_cpf, v_email, coalesce(p_allowlist_enabled, true), 'Gerenciado pelo painel admin')
  on conflict (cpf)
  do update set
    full_name = excluded.full_name,
    email = excluded.email,
    enabled = excluded.enabled,
    updated_at = now();
end;
$function$
;

CREATE OR REPLACE FUNCTION public.admin_upsert_admin_allowlist(p_email text, p_enabled boolean DEFAULT true, p_notes text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$ DECLARE v_email TEXT := lower(trim(coalesce(p_email, ''))); v_target_user_id UUID; BEGIN IF NOT public.is_admin_user() THEN RAISE EXCEPTION 'acesso negado'; END IF; IF v_email = '' THEN RAISE EXCEPTION 'email obrigatorio'; END IF; SELECT u.id INTO v_target_user_id FROM auth.users u WHERE lower(u.email) = v_email AND u.deleted_at IS NULL LIMIT 1; IF v_target_user_id IS NULL THEN RAISE EXCEPTION 'conta auth nao encontrada para vincular administrador por UUID'; END IF; INSERT INTO public.admin_allowlist (user_id, email, enabled, notes) VALUES (v_target_user_id, v_email, coalesce(p_enabled, true), p_notes) ON CONFLICT (user_id) DO UPDATE SET email = EXCLUDED.email, enabled = EXCLUDED.enabled, notes = EXCLUDED.notes, updated_at = NOW(); END; $function$
;

CREATE OR REPLACE FUNCTION public.admin_upsert_allowlist_user(p_full_name text, p_cpf text, p_email text, p_enabled boolean DEFAULT true, p_notes text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
  v_email text := lower(trim(coalesce(p_email, '')));
  v_cpf text := public.normalize_cpf(p_cpf);
  v_name text := trim(coalesce(p_full_name, ''));
begin
  if not public.is_admin_user() then
    raise exception 'acesso negado';
  end if;

  if v_email = '' then
    raise exception 'email obrigatorio';
  end if;

  if v_cpf = '' then
    raise exception 'cpf obrigatorio';
  end if;

  if v_name = '' then
    raise exception 'nome obrigatorio';
  end if;

  insert into public.signup_allowlist (full_name, cpf, email, enabled, notes)
  values (v_name, v_cpf, v_email, coalesce(p_enabled, true), p_notes)
  on conflict (cpf)
  do update set
    full_name = excluded.full_name,
    email = excluded.email,
    enabled = excluded.enabled,
    notes = excluded.notes,
    updated_at = now();
end;
$function$
;

CREATE OR REPLACE FUNCTION public.admin_version_global_config(p_previous_id uuid, p_config_key text, p_config_value jsonb, p_valid_from date, p_valid_to date DEFAULT NULL::date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE v_previous public.global_config%ROWTYPE; BEGIN IF NOT public.is_admin_user() THEN RAISE EXCEPTION 'acesso negado'; END IF; SELECT * INTO v_previous FROM public.global_config WHERE id = p_previous_id; IF NOT FOUND THEN RAISE EXCEPTION 'registro global anterior nao encontrado'; END IF; IF trim(coalesce(p_config_key, '')) = '' THEN RAISE EXCEPTION 'config_key obrigatorio'; END IF; IF p_valid_from IS NULL THEN RAISE EXCEPTION 'valid_from obrigatorio'; END IF; UPDATE public.global_config SET valid_to = (p_valid_from - interval '1 day')::date WHERE id = p_previous_id; INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to) VALUES (trim(p_config_key), p_config_value, p_valid_from, p_valid_to); END; $function$
;

CREATE OR REPLACE FUNCTION public.admin_version_power_config(p_previous_id uuid, p_power_name text, p_config_key text, p_config_value jsonb, p_valid_from date, p_valid_to date DEFAULT NULL::date)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE v_previous public.power_config%ROWTYPE; BEGIN IF NOT public.is_admin_user() THEN RAISE EXCEPTION 'acesso negado'; END IF; SELECT * INTO v_previous FROM public.power_config WHERE id = p_previous_id; IF NOT FOUND THEN RAISE EXCEPTION 'registro power anterior nao encontrado'; END IF; IF trim(coalesce(p_power_name, '')) = '' THEN RAISE EXCEPTION 'power_name obrigatorio'; END IF; IF trim(coalesce(p_config_key, '')) = '' THEN RAISE EXCEPTION 'config_key obrigatorio'; END IF; IF p_valid_from IS NULL THEN RAISE EXCEPTION 'valid_from obrigatorio'; END IF; UPDATE public.power_config SET valid_to = (p_valid_from - interval '1 day')::date WHERE id = p_previous_id; INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to) VALUES (trim(p_power_name), trim(p_config_key), p_config_value, p_valid_from, p_valid_to); END; $function$
;

CREATE OR REPLACE FUNCTION public.ensure_my_profile(p_full_name text DEFAULT NULL::text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$ DECLARE v_uid UUID := auth.uid(); v_email TEXT; v_meta_name TEXT; v_meta_cpf TEXT; v_sa RECORD; BEGIN IF v_uid IS NULL THEN RAISE EXCEPTION 'autenticacao obrigatoria'; END IF; IF EXISTS (SELECT 1 FROM public.user_profiles WHERE id = v_uid) THEN RETURN; END IF; SELECT lower(trim(coalesce(u.email, ''))), trim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), public.normalize_cpf(u.raw_user_meta_data ->> 'cpf') INTO v_email, v_meta_name, v_meta_cpf FROM auth.users u WHERE u.id = v_uid AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until <= NOW()); IF v_email IS NULL OR v_email = '' THEN RAISE EXCEPTION 'usuario auth invalido'; END IF; SELECT sa.full_name, sa.cpf, sa.enabled INTO v_sa FROM public.signup_allowlist sa WHERE sa.enabled = true AND lower(sa.email) = v_email AND (v_meta_cpf = '' OR sa.cpf = v_meta_cpf) LIMIT 1; IF NOT FOUND THEN RAISE EXCEPTION 'cadastro nao autorizado para criar perfil'; END IF; IF v_meta_cpf <> '' AND v_sa.cpf <> v_meta_cpf THEN RAISE EXCEPTION 'cpf divergente da allowlist'; END IF; INSERT INTO public.user_profiles (id, full_name, cpf, email, is_beta_enabled) VALUES ( v_uid, coalesce(nullif(trim(coalesce(p_full_name, '')), ''), nullif(v_meta_name, ''), nullif(trim(coalesce(v_sa.full_name, '')), ''), v_email), v_sa.cpf, v_email, true ) ON CONFLICT (id) DO NOTHING; END; $function$
;

CREATE OR REPLACE FUNCTION public.hook_before_user_created(event jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE v_email TEXT := lower(trim(coalesce(event -> 'user' ->> 'email', ''))); v_cpf TEXT := public.normalize_cpf(event -> 'user' -> 'user_metadata' ->> 'cpf'); v_allowed BOOLEAN := false; BEGIN IF v_email = '' OR length(v_cpf) <> 11 THEN RETURN jsonb_build_object( 'error', jsonb_build_object( 'http_code', 403, 'message', 'Cadastro restrito ao beta fechado. Informe e-mail e CPF autorizados.' ) ); END IF; SELECT EXISTS ( SELECT 1 FROM public.signup_allowlist sa WHERE sa.enabled = true AND lower(sa.email) = v_email AND sa.cpf = v_cpf ) INTO v_allowed; IF NOT v_allowed THEN RETURN jsonb_build_object( 'error', jsonb_build_object( 'http_code', 403, 'message', 'Cadastro restrito ao beta fechado. E-mail e CPF nao autorizados.' ) ); END IF; RETURN '{}'::jsonb; END; $function$
;

CREATE OR REPLACE FUNCTION public.is_active_beta_user()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$ SELECT public.is_admin_user() OR EXISTS ( SELECT 1 FROM auth.users u JOIN public.user_profiles p ON p.id = u.id LEFT JOIN public.signup_allowlist sa ON lower(sa.email) = lower(u.email) WHERE u.id = auth.uid() AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until <= NOW()) AND p.is_beta_enabled = true AND (sa.id IS NULL OR sa.enabled = true) ); $function$
;

CREATE OR REPLACE FUNCTION public.is_admin_account_candidate()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$ SELECT EXISTS ( SELECT 1 FROM public.admin_allowlist a JOIN auth.users u ON u.id = a.user_id WHERE a.user_id = auth.uid() AND a.enabled = true AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until <= NOW()) ); $function$
;

CREATE OR REPLACE FUNCTION public.is_admin_user()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$ SELECT EXISTS ( SELECT 1 FROM public.admin_allowlist a JOIN auth.users u ON u.id = a.user_id WHERE a.user_id = auth.uid() AND a.enabled = true AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until <= NOW()) AND COALESCE(auth.jwt() ->> 'aal', '') = 'aal2' ); $function$
;

CREATE OR REPLACE FUNCTION public.log_admin_allowlist_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE v_actor_id UUID := auth.uid(); v_actor_email TEXT := NULLIF(BTRIM(COALESCE(auth.jwt() ->> 'email', '')), ''); BEGIN IF TG_OP = 'INSERT' THEN INSERT INTO public.admin_allowlist_audit ( target_user_id, target_email, action, old_enabled, new_enabled, actor_user_id, actor_email ) VALUES ( NEW.user_id, NEW.email, 'INSERT', NULL, NEW.enabled, v_actor_id, v_actor_email ); RETURN NEW; ELSIF TG_OP = 'UPDATE' THEN INSERT INTO public.admin_allowlist_audit ( target_user_id, target_email, action, old_enabled, new_enabled, actor_user_id, actor_email ) VALUES ( NEW.user_id, NEW.email, 'UPDATE', OLD.enabled, NEW.enabled, v_actor_id, v_actor_email ); RETURN NEW; ELSIF TG_OP = 'DELETE' THEN INSERT INTO public.admin_allowlist_audit ( target_user_id, target_email, action, old_enabled, new_enabled, actor_user_id, actor_email ) VALUES ( OLD.user_id, OLD.email, 'DELETE', OLD.enabled, NULL, v_actor_id, v_actor_email ); RETURN OLD; END IF; RETURN NULL; END; $function$
;

CREATE OR REPLACE FUNCTION public.log_site_settings_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ DECLARE v_actor_id UUID := auth.uid(); v_actor_email TEXT := NULLIF(BTRIM(COALESCE(auth.jwt() ->> 'email', '')), ''); BEGIN IF TG_OP = 'INSERT' THEN INSERT INTO public.site_settings_audit ( setting_key, old_value, new_value, action, changed_by, changed_by_email ) VALUES ( NEW.key, NULL, NEW.value, 'INSERT', v_actor_id, v_actor_email ); RETURN NEW; ELSIF TG_OP = 'UPDATE' THEN INSERT INTO public.site_settings_audit ( setting_key, old_value, new_value, action, changed_by, changed_by_email ) VALUES ( NEW.key, OLD.value, NEW.value, 'UPDATE', v_actor_id, v_actor_email ); RETURN NEW; ELSIF TG_OP = 'DELETE' THEN INSERT INTO public.site_settings_audit ( setting_key, old_value, new_value, action, changed_by, changed_by_email ) VALUES ( OLD.key, OLD.value, NULL, 'DELETE', v_actor_id, v_actor_email ); RETURN OLD; END IF; RETURN NULL; END; $function$
;

CREATE OR REPLACE FUNCTION public.normalize_cpf(input text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select regexp_replace(coalesce(input, ''), '[^0-9]', '', 'g');
$function$
;

CREATE OR REPLACE FUNCTION public.protect_last_enabled_admin()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'auth'
AS $function$ DECLARE v_remaining INTEGER; BEGIN IF TG_OP = 'DELETE' AND OLD.enabled = true THEN SELECT count(*) INTO v_remaining FROM public.admin_allowlist a JOIN auth.users u ON u.id = a.user_id WHERE a.enabled = true AND a.user_id <> OLD.user_id AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until <= NOW()); IF v_remaining = 0 THEN RAISE EXCEPTION 'nao e permitido remover o ultimo administrador habilitado'; END IF; ELSIF TG_OP = 'UPDATE' AND OLD.enabled = true AND (NEW.enabled = false OR NEW.user_id <> OLD.user_id) THEN SELECT count(*) INTO v_remaining FROM public.admin_allowlist a JOIN auth.users u ON u.id = a.user_id WHERE a.enabled = true AND a.user_id <> OLD.user_id AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until <= NOW()); IF v_remaining = 0 THEN RAISE EXCEPTION 'nao e permitido desabilitar o ultimo administrador habilitado'; END IF; END IF; RETURN COALESCE(NEW, OLD); END; $function$
;

CREATE OR REPLACE FUNCTION public.set_updated_at()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
begin
  new.updated_at = now();
  return new;
end;
$function$
;

-- Row level security
ALTER TABLE public.admin_allowlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_allowlist_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.global_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.normative_act_revisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.normative_acts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.org_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.power_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regime_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.salary_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shared_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.signup_allowlist ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_payslips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY admin_allowlist_deny_all ON public.admin_allowlist AS PERMISSIVE FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY admin_allowlist_audit_admin_read ON public.admin_allowlist_audit AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin_user());
CREATE POLICY agencies_select_all ON public.agencies AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY courts_read_all ON public.courts AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY courts_write_admin ON public.courts AS PERMISSIVE FOR ALL TO authenticated USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY global_config_read_all ON public.global_config AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY global_config_write_admin ON public.global_config AS PERMISSIVE FOR ALL TO authenticated USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY normative_act_revisions_admin_read ON public.normative_act_revisions AS PERMISSIVE FOR SELECT TO authenticated USING (((( SELECT auth.uid() AS uid) IS NOT NULL) AND ( SELECT is_admin_user() AS is_admin_user)));
CREATE POLICY normative_acts_admin_read ON public.normative_acts AS PERMISSIVE FOR SELECT TO authenticated USING (((( SELECT auth.uid() AS uid) IS NOT NULL) AND ( SELECT is_admin_user() AS is_admin_user)));
CREATE POLICY org_config_read_all ON public.org_config AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY org_config_write_admin ON public.org_config AS PERMISSIVE FOR ALL TO authenticated USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY power_config_read_all ON public.power_config AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY power_config_write_admin ON public.power_config AS PERMISSIVE FOR ALL TO authenticated USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY regime_tables_read_all ON public.regime_tables AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY regime_tables_write_admin ON public.regime_tables AS PERMISSIVE FOR ALL TO authenticated USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY salary_tables_select_all ON public.salary_tables AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY shared_tables_read_all ON public.shared_tables AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY shared_tables_write_admin ON public.shared_tables AS PERMISSIVE FOR ALL TO authenticated USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY signup_allowlist_deny_all ON public.signup_allowlist AS PERMISSIVE FOR ALL TO anon, authenticated USING (false) WITH CHECK (false);
CREATE POLICY site_settings_admin_all ON public.site_settings AS PERMISSIVE FOR ALL TO authenticated USING (is_admin_user()) WITH CHECK (is_admin_user());
CREATE POLICY site_settings_public_read_donation ON public.site_settings AS PERMISSIVE FOR SELECT TO anon, authenticated USING ((key = ANY (ARRAY['pix_key'::text, 'pix_qrcode_url'::text])));
CREATE POLICY site_settings_audit_admin_read ON public.site_settings_audit AS PERMISSIVE FOR SELECT TO authenticated USING (is_admin_user());
CREATE POLICY tax_rules_select_all ON public.tax_rules AS PERMISSIVE FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY payslips_delete_own ON public.user_payslips AS PERMISSIVE FOR DELETE TO authenticated USING (((user_id = auth.uid()) AND is_active_beta_user()));
CREATE POLICY payslips_insert_own ON public.user_payslips AS PERMISSIVE FOR INSERT TO authenticated WITH CHECK (((user_id = auth.uid()) AND is_active_beta_user()));
CREATE POLICY payslips_select_own ON public.user_payslips AS PERMISSIVE FOR SELECT TO authenticated USING (((user_id = auth.uid()) AND is_active_beta_user()));
CREATE POLICY payslips_update_own ON public.user_payslips AS PERMISSIVE FOR UPDATE TO authenticated USING (((user_id = auth.uid()) AND is_active_beta_user())) WITH CHECK (((user_id = auth.uid()) AND is_active_beta_user()));
CREATE POLICY profiles_select_own ON public.user_profiles AS PERMISSIVE FOR SELECT TO authenticated USING ((id = auth.uid()));
CREATE POLICY profiles_update_own ON public.user_profiles AS PERMISSIVE FOR UPDATE TO authenticated USING (((id = auth.uid()) AND is_active_beta_user())) WITH CHECK ((id = auth.uid()));

-- Triggers
CREATE TRIGGER trg_admin_allowlist_audit AFTER INSERT OR DELETE OR UPDATE ON public.admin_allowlist FOR EACH ROW EXECUTE FUNCTION log_admin_allowlist_change();
CREATE TRIGGER trg_admin_allowlist_updated_at BEFORE UPDATE ON public.admin_allowlist FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_protect_last_enabled_admin BEFORE DELETE OR UPDATE ON public.admin_allowlist FOR EACH ROW EXECUTE FUNCTION protect_last_enabled_admin();
CREATE TRIGGER trg_signup_allowlist_updated_at BEFORE UPDATE ON public.signup_allowlist FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_site_settings_audit AFTER INSERT OR DELETE OR UPDATE ON public.site_settings FOR EACH ROW EXECUTE FUNCTION log_site_settings_change();
CREATE TRIGGER trg_user_payslips_updated_at BEFORE UPDATE ON public.user_payslips FOR EACH ROW EXECUTE FUNCTION set_updated_at();
CREATE TRIGGER trg_user_profiles_updated_at BEFORE UPDATE ON public.user_profiles FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- Table grants
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.admin_allowlist TO service_role;
GRANT SELECT ON TABLE public.admin_allowlist_audit TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.admin_allowlist_audit TO service_role;
GRANT SELECT ON TABLE public.agencies TO anon;
GRANT SELECT ON TABLE public.agencies TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.agencies TO service_role;
GRANT SELECT ON TABLE public.courts TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public.courts TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.courts TO service_role;
GRANT SELECT ON TABLE public.global_config TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public.global_config TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.global_config TO service_role;
GRANT SELECT ON TABLE public.normative_act_revisions TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.normative_act_revisions TO service_role;
GRANT SELECT ON TABLE public.normative_acts TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.normative_acts TO service_role;
GRANT SELECT ON TABLE public.org_config TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public.org_config TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.org_config TO service_role;
GRANT SELECT ON TABLE public.power_config TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public.power_config TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.power_config TO service_role;
GRANT SELECT ON TABLE public.public_org_catalog TO anon;
GRANT SELECT ON TABLE public.public_org_catalog TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.public_org_catalog TO service_role;
GRANT SELECT ON TABLE public.regime_tables TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public.regime_tables TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.regime_tables TO service_role;
GRANT SELECT ON TABLE public.salary_tables TO anon;
GRANT SELECT ON TABLE public.salary_tables TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.salary_tables TO service_role;
GRANT SELECT ON TABLE public.shared_tables TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public.shared_tables TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.shared_tables TO service_role;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.signup_allowlist TO service_role;
GRANT SELECT ON TABLE public.site_settings TO anon;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public.site_settings TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.site_settings TO service_role;
GRANT SELECT ON TABLE public.site_settings_audit TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.site_settings_audit TO service_role;
GRANT SELECT ON TABLE public.tax_rules TO anon;
GRANT SELECT ON TABLE public.tax_rules TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.tax_rules TO service_role;
GRANT DELETE, INSERT, SELECT, UPDATE ON TABLE public.user_payslips TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.user_payslips TO service_role;
GRANT SELECT ON TABLE public.user_profiles TO authenticated;
GRANT DELETE, INSERT, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public.user_profiles TO service_role;

-- Function grants
GRANT EXECUTE ON FUNCTION public.normalize_cpf(input text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.normalize_cpf(input text) TO anon;
GRANT EXECUTE ON FUNCTION public.admin_save_normative_act(p_id uuid, p_revision integer, p_document jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_updated_at() TO authenticated;
GRANT EXECUTE ON FUNCTION public.set_updated_at() TO anon;
GRANT EXECUTE ON FUNCTION public.is_admin_account_candidate() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_beta_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_my_profile(p_full_name text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_user() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_allowlist_user(p_full_name text, p_cpf text, p_email text, p_enabled boolean, p_notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_user_profile(p_user_id uuid, p_full_name text, p_cpf text, p_email text, p_is_beta_enabled boolean, p_allowlist_enabled boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_user(p_user_id uuid, p_email text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_signup_allowlist() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_admin_allowlist() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_upsert_admin_allowlist(p_email text, p_enabled boolean, p_notes text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_delete_admin_allowlist(p_email text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_version_global_config(p_previous_id uuid, p_config_key text, p_config_value jsonb, p_valid_from date, p_valid_to date) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_version_power_config(p_previous_id uuid, p_power_name text, p_config_key text, p_config_value jsonb, p_valid_from date, p_valid_to date) TO authenticated;
