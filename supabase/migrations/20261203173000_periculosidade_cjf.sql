-- Habilita o card de periculosidade no recorte mensal da CJF.
DO $migration$
BEGIN
  LOCK TABLE public.org_config IN SHARE ROW EXCLUSIVE MODE;

  IF NOT EXISTS (SELECT 1 FROM public.org_config WHERE org_slug = 'cjf' AND power_name = 'PJU') THEN
    RAISE EXCEPTION 'Órgão CJF não encontrado no PJU.';
  END IF;

  UPDATE public.org_config
  SET configuration = jsonb_set(
    coalesce(configuration, '{}'::jsonb),
    '{periculosidade_activation}',
    '{"enabled":true}'::jsonb
  )
  WHERE org_slug = 'cjf'
    AND power_name = 'PJU'
    AND NOT (coalesce(configuration, '{}'::jsonb) ? 'periculosidade_activation');
END $migration$;
