-- Baseline DDL for clean installs (Item 08 of the technical evolution plan).
-- IMPACT: no-op on databases that already have these tables (IF NOT EXISTS only).
-- No data, no policies and no grants are created here: RLS and permissions are defined
-- by the later hardening migrations. Never reopens anon/authenticated write access.

CREATE TABLE IF NOT EXISTS public.global_config (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    config_key text NOT NULL,
    config_value jsonb NOT NULL,
    valid_from date NOT NULL,
    valid_to date,
    created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT global_config_key_valid_from_key UNIQUE (config_key, valid_from)
);

CREATE TABLE IF NOT EXISTS public.power_config (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    power_name text NOT NULL,
    config_key text NOT NULL,
    config_value jsonb NOT NULL,
    valid_from date NOT NULL,
    valid_to date,
    created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
    CONSTRAINT power_config_power_key_valid_from_key UNIQUE (power_name, config_key, valid_from)
);

CREATE TABLE IF NOT EXISTS public.org_config (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    org_slug text NOT NULL UNIQUE,
    org_name text NOT NULL,
    power_name text NOT NULL,
    configuration jsonb DEFAULT '{}'::jsonb,
    created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Legacy table that predates the migrations; later migrations only harden and clean it.
CREATE TABLE IF NOT EXISTS public.courts (
    id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
    slug text NOT NULL UNIQUE,
    name text,
    created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);