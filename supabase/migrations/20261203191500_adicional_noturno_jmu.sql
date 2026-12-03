-- Habilita Adicional Noturno (card proprio e hora extra noturna) na JMU.
-- Base legal: Ato Normativo STM n. 683, de 11 de dezembro de 2023, art. 10 (redacao dada pelo Ato Normativo n. 737, de 21 de marco de 2024), c/c art. 75 da Lei n. 8.112/1990.
-- Na JMU nao ha vedacao expressa para ocupantes de FC ou CJ.
DO $migration$
BEGIN
  LOCK TABLE public.org_config IN SHARE ROW EXCLUSIVE MODE;

  IF NOT EXISTS (SELECT 1 FROM public.org_config WHERE org_slug = 'jmu' AND power_name = 'PJU') THEN
    RAISE EXCEPTION 'Orgao JMU nao encontrado no PJU.';
  END IF;

  UPDATE public.org_config
  SET configuration = jsonb_set(
    coalesce(configuration, '{}'::jsonb),
    '{adicional_noturno}',
    jsonb_build_object(
      'enabled', true,
      'rate', 0.25,
      'reduced_hour_minutes', 52.5,
      'block_for_commissioned', false,
      'apply_to_overtime', true,
      'norm_reference', 'Ato Normativo STM nº 683/2023, art. 10 (red. Ato nº 737/2024)'
    )
  )
  WHERE org_slug = 'jmu'
    AND power_name = 'PJU'
    AND NOT (coalesce(configuration, '{}'::jsonb) ? 'adicional_noturno');
END $migration$;
