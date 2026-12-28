-- Limita ao Técnico a opção de graduação (5%) do adicional de qualificação.
-- PJU: Lei nº 11.416/2006, art. 15, VI, incluído pela Lei nº 13.317/2016 (até 12/2025).
-- MPU: art. 6º da Portaria PGR/MPU nº 52/2024. O limite já valia, mas estava no código.
DO $migration$
DECLARE
  registration_date constant date := DATE '2026-12-30';
  new_source constant text := 'Lei nº 11.416/2006, art. 15, na redação vigente até 12/2025 (inciso VI incluído pela Lei nº 13.317/2016; pago ao Técnico como VPNI desde a Lei nº 14.687/2023)';
  previous public.power_config%rowtype;
  candidate jsonb;
  org record;
BEGIN
  LOCK TABLE public.power_config IN SHARE ROW EXCLUSIVE MODE;

  SELECT * INTO previous FROM public.power_config
    WHERE power_name = 'PJU' AND config_key = 'aq_rules' AND valid_to IS NULL FOR UPDATE;
  -- Instalação nova: a configuração do poder entra depois, pela semente.
  IF FOUND AND previous.config_value #> '{percent_options,titles}' IS NOT NULL THEN
    candidate := jsonb_set(previous.config_value, '{percent_options,titles}', (
      SELECT jsonb_agg(CASE WHEN (item->>'value')::numeric = 0.05 AND NOT item ? 'careers'
          THEN item || '{"careers": ["tecnico"]}'::jsonb ELSE item END ORDER BY position)
        FROM jsonb_array_elements(previous.config_value #> '{percent_options,titles}') WITH ORDINALITY AS t(item, position)));
    IF candidate IS DISTINCT FROM previous.config_value THEN
      candidate := jsonb_set(candidate, '{percent_options,source}', to_jsonb(new_source));
      IF previous.valid_from >= registration_date THEN
        RAISE EXCEPTION 'A versão ativa de PJU.aq_rules exige revisão da data de sucessão';
      END IF;
      UPDATE public.power_config SET valid_to = registration_date - 1 WHERE id = previous.id;
      INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
        VALUES ('PJU', 'aq_rules', candidate, registration_date, NULL);
    END IF;
  END IF;

  FOR org IN SELECT org_slug, configuration #> '{org_capabilities,aq,titleOptions}' AS titles FROM public.org_config
    WHERE org_slug = 'mpu' AND configuration #> '{org_capabilities,aq,titleOptions}' IS NOT NULL
  LOOP
    UPDATE public.org_config SET configuration = jsonb_set(configuration, '{org_capabilities,aq,titleOptions}', (
      SELECT jsonb_agg(CASE WHEN (item->>'value')::numeric = 0.05 AND NOT item ? 'careers'
          THEN item || '{"careers": ["tecnico"]}'::jsonb ELSE item END ORDER BY position)
        FROM jsonb_array_elements(org.titles) WITH ORDINALITY AS t(item, position)))
      WHERE org_slug = org.org_slug;
  END LOOP;
END
$migration$;
