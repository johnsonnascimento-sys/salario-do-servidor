-- Lei nº 13.316/2016, art. 17, § 2º. A GAS de segurança (§ 1º) não é alterada.
-- Registro independente para preservar as versões de payroll_rules e o único catálogo MPU/CNMP.
INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
SELECT 'MPU', 'specific_gratification_rates', '{"gas_pesquisa": 0.25}'::jsonb, DATE '2016-07-21', NULL
WHERE NOT EXISTS (
  SELECT 1 FROM public.power_config
  WHERE power_name = 'MPU' AND config_key = 'specific_gratification_rates' AND valid_to IS NULL
)
ON CONFLICT DO NOTHING;

DO $gas_pesquisa_norm$
DECLARE
  current_act public.normative_acts%ROWTYPE;
  applications jsonb;
  application jsonb := '{
    "id": "a1331600-0001-4000-8000-000000000025",
    "org": "mpu",
    "subject": "GAS — Pesquisa e análise",
    "rule": "25% do vencimento básico para atuação formalmente designada em unidade de pesquisa e análise de informação",
    "provision": "Art. 17, § 2º",
    "from": "2025-02-01",
    "to": "",
    "impact": "Opção no simulador unificado MPU/CNMP, sem alterar a GAS de segurança institucional do § 1º.",
    "status": "implemented",
    "evidence": "power_config(MPU).specific_gratification_rates.gas_pesquisa; Portaria PGR/MPU nº 61/2016, art. 11"
  }'::jsonb;
BEGIN
  SELECT * INTO current_act FROM public.normative_acts
  WHERE document->>'issuer' = 'União' AND document->>'kind' = 'Lei'
    AND document->>'number' = '13.316' AND document->>'year' = '2016'
  FOR UPDATE;

  IF NOT FOUND OR EXISTS (
    SELECT 1 FROM jsonb_array_elements(current_act.document->'applications') item
    WHERE item->>'id' = application->>'id'
  ) THEN RETURN; END IF;

  SELECT jsonb_agg(
    CASE WHEN item->>'id' = 'a1331600-0001-4000-8000-000000000001'
      AND item->>'rule' LIKE '%GAS, Perícia e Projeto a 35%'
      THEN jsonb_set(item, '{rule}', to_jsonb(replace(item->>'rule',
        'GAS, Perícia e Projeto a 35%', 'GAS de segurança, Perícia e Projeto a 35%')))
      ELSE item END ORDER BY ordinal
  ) INTO applications
  FROM jsonb_array_elements(current_act.document->'applications') WITH ORDINALITY AS app(item, ordinal);

  INSERT INTO public.normative_act_revisions (act_id, revision, previous_document)
  VALUES (current_act.id, current_act.revision, current_act.document);
  UPDATE public.normative_acts
  SET document = jsonb_set(jsonb_set(current_act.document, '{notes}',
        to_jsonb(replace(coalesce(current_act.document->>'notes', ''),
          'Perícia/Projeto/GAS (35%)', 'Perícia/Projeto/GAS de segurança (35%)'))),
        '{applications}', coalesce(applications, '[]'::jsonb) || jsonb_build_array(application)),
      revision = revision + 1, updated_at = now()
  WHERE id = current_act.id;
END
$gas_pesquisa_norm$;
