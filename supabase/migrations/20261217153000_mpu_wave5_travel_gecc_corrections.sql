-- Portaria PGR/MPU 41/2014, art. 6º, § 2º, e art. 15, § 2º.
UPDATE public.power_config
SET config_value = jsonb_set(
  jsonb_set(
    jsonb_set(config_value, '{discount_rules,mandatory_benefit_discounts}', 'true'),
    '{own_vehicle,require_air_cost_comparison}', 'true'
  ), '{ldo_cap,allocate_embarkation_by_day}', 'true'
)
WHERE power_name = 'MPU' AND config_key = 'dailies_rules' AND valid_to IS NULL;

-- Portaria PGR/MPU 652/2012, art. 20, § 2º, e Anexo IV (Portaria 170/2024).
UPDATE public.power_config p
SET config_value = jsonb_set(p.config_value, '{versions}', (
  SELECT jsonb_agg(
    CASE WHEN v.version->>'valid_from' = '2026-04-01' THEN
      jsonb_set(v.version || '{"requireExceptionalAuthorization":true}', '{activities}', (
        SELECT jsonb_agg(
          CASE WHEN a.activity->>'id' IN (
            'mpu_examinador_objetiva', 'mpu_examinador_discursiva',
            'mpu_coordenador_selecao', 'mpu_assistente_selecao', 'mpu_fiscal_prova', 'mpu_plantonista_saude'
          ) THEN (a.activity - 'maxUnitsPerEntry') || jsonb_build_object(
            'maxUnitsPerContest', a.activity->'maxUnitsPerEntry',
            'wholeUnits', a.activity->>'id' IN ('mpu_examinador_objetiva', 'mpu_examinador_discursiva')
          )
            ELSE a.activity END
          ORDER BY a.position
        )
        FROM jsonb_array_elements(v.version->'activities') WITH ORDINALITY AS a(activity, position)
      ))
    ELSE v.version END ORDER BY v.position
  )
  FROM jsonb_array_elements(p.config_value->'versions') WITH ORDINALITY AS v(version, position)
))
WHERE p.power_name = 'MPU' AND p.config_key = 'gecc_rules' AND p.valid_to IS NULL
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(p.config_value->'versions') AS version
    WHERE version->>'valid_from' = '2026-04-01'
      AND version->'requireExceptionalAuthorization' IS DISTINCT FROM 'true'::jsonb
  );

UPDATE public.normative_acts n
SET document = jsonb_set(n.document, '{applications}', (
  SELECT jsonb_agg(
    CASE WHEN a.application->>'org' = 'mpu' AND a.application->>'id' = corrections.application_id
      THEN a.application || jsonb_build_object('impact', corrections.impact, 'evidence', corrections.evidence)
      ELSE a.application END ORDER BY a.position
  )
  FROM jsonb_array_elements(n.document->'applications') WITH ORDINALITY AS a(application, position)
)), revision = n.revision + 1, updated_at = now()
FROM (VALUES
  ('652', '2012', 'a0652120-5001-4000-8000-000000000001',
    'A simulação acima de 120 horas no exercício depende de confirmação da autorização excepcional prévia e justificada.',
    'Portaria PGR/MPU 652/2012, art. 20, § 2º; geccCalculations.ts; GeccCard.tsx; tests/mpuCalculator.test.ts'),
  ('170', '2024', 'a0170240-5001-4000-8000-000000000001',
    'Os limites de questões e horas por atividade consideram a soma dos lançamentos do mesmo concurso ou seleção.',
    'Anexo IV da Portaria PGR/MPU 652/2012, com redação da Portaria 170/2024; geccCalculations.ts; tests/mpuCalculator.test.ts'),
  ('41', '2014', 'a0041140-5001-4000-8000-000000000001',
    'Aplica o teto por dia incluindo a indenização do trecho, desconta os auxílios devidos e compara custos de veículo próprio quando houver voo regular.',
    'Portaria PGR/MPU 41/2014, art. 6º, §§ 2º e 7º, e art. 15, § 2º; dailiesCalculations.ts; DailiesCard.tsx; tests/mpuCalculator.test.ts')
) AS corrections(number, year, application_id, impact, evidence)
WHERE lower(btrim(n.document->>'issuer')) = 'pgr/mpu'
  AND n.document->>'number' = corrections.number AND n.document->>'year' = corrections.year
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(n.document->'applications') AS application
    WHERE application->>'id' = corrections.application_id
      AND application->>'org' = 'mpu'
      AND application->>'impact' IS DISTINCT FROM corrections.impact
  );
