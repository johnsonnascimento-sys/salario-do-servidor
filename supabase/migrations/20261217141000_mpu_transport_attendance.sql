-- Portaria PGR/MPU nº 350/2010, arts. 2º e 4º-A, com a redação da nº 151/2024.
BEGIN;

UPDATE public.org_config
SET configuration = jsonb_set(
  configuration,
  '{org_capabilities,benefits,transportByAttendanceFrom}',
  '"2024-10-28"'::jsonb
)
WHERE org_slug = 'mpu'
  AND configuration #>> '{org_capabilities,benefits,transportByAttendanceFrom}' IS DISTINCT FROM '2024-10-28';

WITH transport_ordinances AS (
  SELECT id, document, document->>'number' = '151' AS is_amendment
  FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
    AND lower(btrim(document->>'kind')) = 'portaria'
    AND (document->>'number', document->>'year') IN (('350', '2010'), ('151', '2024'))
), revised AS (
  SELECT id, document || jsonb_build_object(
    'applications', (
      SELECT coalesce(jsonb_agg(
        CASE WHEN app->>'id' IN (
          'a0350100-0001-4000-8000-000000000001', 'a0151240-0001-4000-8000-000000000001'
        ) THEN app || jsonb_build_object(
          'rule', 'Cota-parte de 6% sobre a base proporcional a 22 dias e apuração do auxílio pelos dias de deslocamento presencial no híbrido ou plantão.',
          'provision', CASE WHEN is_amendment THEN 'Arts. 1º (inclusão do art. 4º-A) e 2º' ELSE 'Arts. 2º e 4º-A' END,
          'impact', 'O simulador pode calcular o gasto e a cota-parte proporcionalmente aos dias presenciais.',
          'status', 'implemented',
          'evidence', 'org_capabilities.benefits.transportByAttendanceFrom; src/services/agency/engine/modules/benefitsCalculations.ts; tests/benefitsCalculations.test.ts'
        ) ELSE app END ORDER BY ord
      ), '[]'::jsonb)
      FROM jsonb_array_elements(coalesce(document->'applications', '[]'::jsonb)) WITH ORDINALITY AS a(app, ord)
    ),
    'checkedOn', '2026-12-17'
  ) || CASE WHEN is_amendment THEN jsonb_build_object(
    'source', 'https://biblioteca.mpf.mp.br/server/api/core/bitstreams/a178cffc-6996-4fe1-90be-8cea801fab26/content',
    'publication', '2024-09-13',
    'validFrom', '2024-10-28',
    'relations', (
      SELECT coalesce(jsonb_agg(
        CASE WHEN rel->>'kind' = 'amends' AND rel->>'applicationId' = 'a0350100-0001-4000-8000-000000000001'
          THEN rel || jsonb_build_object('from', '2024-10-28')
          ELSE rel END ORDER BY ord
      ), '[]'::jsonb)
      FROM jsonb_array_elements(coalesce(document->'relations', '[]'::jsonb)) WITH ORDINALITY AS r(rel, ord)
    )
  ) ELSE '{}'::jsonb END AS document
  FROM transport_ordinances
)
UPDATE public.normative_acts a
SET document = revised.document, revision = a.revision + 1, updated_at = now()
FROM revised
WHERE a.id = revised.id AND a.document IS DISTINCT FROM revised.document;

COMMIT;
