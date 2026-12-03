-- Habilita Adicional Noturno (card proprio e hora extra noturna) na CJF.
-- Base legal: Resolucao CJF n. 4, de 14 de marco de 2008, arts. 51 e 52.
DO $migration$
BEGIN
  LOCK TABLE public.org_config IN SHARE ROW EXCLUSIVE MODE;

  IF NOT EXISTS (SELECT 1 FROM public.org_config WHERE org_slug = 'cjf' AND power_name = 'PJU') THEN
    RAISE EXCEPTION 'Orgao CJF nao encontrado no PJU.';
  END IF;

  UPDATE public.org_config
  SET configuration = jsonb_set(
    coalesce(configuration, '{}'::jsonb),
    '{adicional_noturno}',
    jsonb_build_object(
      'enabled', true,
      'rate', 0.25,
      'reduced_hour_minutes', 52.5,
      'block_for_commissioned', true,
      'apply_to_overtime', true,
      'norm_reference', 'Resolução CJF nº 4/2008, arts. 51 e 52'
    )
  )
  WHERE org_slug = 'cjf'
    AND power_name = 'PJU'
    AND NOT (coalesce(configuration, '{}'::jsonb) ? 'adicional_noturno');
END $migration$;
