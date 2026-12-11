-- Rollback manual de 20261211160000. Restaura as RPCs da migration P1.
BEGIN;

DROP INDEX public.uq_global_config_active_key;
DROP INDEX public.uq_power_config_active_key;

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

COMMIT;
