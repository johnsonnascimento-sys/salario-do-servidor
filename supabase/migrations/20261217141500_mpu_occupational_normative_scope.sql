-- Distingue o art. 68, § 1º, da Lei nº 8.112/1990 do recorte do simulador.
BEGIN;

WITH acts AS (
  SELECT id, document, document->>'kind' = 'Decreto' AS radiation_decree
  FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'união'
    AND (lower(btrim(document->>'kind')), replace(btrim(document->>'number'), '.', ''), document->>'year') IN (
      ('decreto', '877', '1993'), ('lei', '8112', '1990')
    )
), revised AS (
  SELECT id, document || jsonb_build_object(
    'checkedOn', '2026-12-17',
    'applications', (
      SELECT coalesce(jsonb_agg(
        CASE
          WHEN radiation_decree AND app->>'id' = 'a0087793-0001-4000-8000-000000000001'
            THEN app || jsonb_build_object(
              'rule', 'Percentuais de 5%, 10% e 20% sobre o vencimento básico do cargo efetivo, conforme laudo técnico.',
              'impact', 'Habilita a irradiação ionizante conforme a configuração por competência. O simulador encaminha combinações de modalidades ocupacionais à conferência.'
            )
          WHEN NOT radiation_decree AND app->>'org' = 'mpu' AND app->>'subject' = 'Adicionais ocupacionais (MPU)'
            THEN app || jsonb_build_object(
              'rule', 'Opção entre insalubridade e periculosidade e caráter transitório dos adicionais.',
              'impact', 'Valida a opção entre insalubridade e periculosidade. Outras combinações de modalidades ficam pendentes no recorte atual do simulador.'
            )
          ELSE app
        END ORDER BY ord
      ), '[]'::jsonb)
      FROM jsonb_array_elements(coalesce(document->'applications', '[]'::jsonb)) WITH ORDINALITY AS a(app, ord)
    )
  ) || CASE WHEN radiation_decree THEN jsonb_build_object(
    'source', 'https://www.planalto.gov.br/ccivil_03/decreto/antigos/d877.htm'
  ) ELSE '{}'::jsonb END AS document
  FROM acts
)
UPDATE public.normative_acts a
SET document = revised.document, revision = a.revision + 1, updated_at = now()
FROM revised
WHERE a.id = revised.id AND a.document IS DISTINCT FROM revised.document;

COMMIT;
