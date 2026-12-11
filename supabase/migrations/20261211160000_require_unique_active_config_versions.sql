CREATE UNIQUE INDEX uq_global_config_active_key
  ON public.global_config (config_key) WHERE valid_to IS NULL;

CREATE UNIQUE INDEX uq_power_config_active_key
  ON public.power_config (power_name, config_key) WHERE valid_to IS NULL;

CREATE OR REPLACE FUNCTION public.admin_version_global_config(
  p_previous_id uuid,
  p_config_key text,
  p_config_value jsonb,
  p_valid_from date,
  p_valid_to date DEFAULT NULL
)
RETURNS void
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

  SELECT * INTO v_previous
  FROM public.global_config
  WHERE id = p_previous_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'registro global anterior nao encontrado';
  END IF;
  IF v_previous.valid_to IS NOT NULL THEN
    RAISE EXCEPTION 'somente a versao ativa pode ser sucedida' USING ERRCODE = '55000';
  END IF;
  IF trim(p_config_key) IS DISTINCT FROM v_previous.config_key THEN
    RAISE EXCEPTION 'preserve a chave da versao anterior' USING ERRCODE = '22023';
  END IF;
  IF p_valid_from IS NULL OR NOT isfinite(p_valid_from) OR p_valid_from <= v_previous.valid_from
     OR (p_valid_to IS NOT NULL AND (NOT isfinite(p_valid_to) OR p_valid_to < p_valid_from)) THEN
    RAISE EXCEPTION 'intervalo de vigencia invalido' USING ERRCODE = '22023';
  END IF;

  UPDATE public.global_config
  SET valid_to = p_valid_from - 1
  WHERE id = v_previous.id;

  INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
  VALUES (v_previous.config_key, p_config_value, p_valid_from, p_valid_to);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_version_power_config(
  p_previous_id uuid,
  p_power_name text,
  p_config_key text,
  p_config_value jsonb,
  p_valid_from date,
  p_valid_to date DEFAULT NULL
)
RETURNS void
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

  SELECT * INTO v_previous
  FROM public.power_config
  WHERE id = p_previous_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'registro power anterior nao encontrado';
  END IF;
  IF v_previous.valid_to IS NOT NULL THEN
    RAISE EXCEPTION 'somente a versao ativa pode ser sucedida' USING ERRCODE = '55000';
  END IF;
  IF trim(p_power_name) IS DISTINCT FROM v_previous.power_name
     OR trim(p_config_key) IS DISTINCT FROM v_previous.config_key THEN
    RAISE EXCEPTION 'preserve o poder e a chave da versao anterior' USING ERRCODE = '22023';
  END IF;
  IF p_valid_from IS NULL OR NOT isfinite(p_valid_from) OR p_valid_from <= v_previous.valid_from
     OR (p_valid_to IS NOT NULL AND (NOT isfinite(p_valid_to) OR p_valid_to < p_valid_from)) THEN
    RAISE EXCEPTION 'intervalo de vigencia invalido' USING ERRCODE = '22023';
  END IF;

  UPDATE public.power_config
  SET valid_to = p_valid_from - 1
  WHERE id = v_previous.id;

  INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
  VALUES (v_previous.power_name, v_previous.config_key, p_config_value, p_valid_from, p_valid_to);
END;
$$;
