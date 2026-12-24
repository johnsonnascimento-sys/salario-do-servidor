-- PM-SP, Entrega 5: fichas do teto (Constituição do Estado, art. 115, XII; Leis nº 18.152/2025 e nº 18.385/2025).
-- Os vínculos seguem "Em revisão": o abate não está ativado (P-08 e P-09). Não altera cálculo. Reaplicar não desfaz edição posterior.

BEGIN;

UPDATE public.normative_acts AS act
SET document = jsonb_set(act.document, '{applications}', (
        SELECT jsonb_agg(CASE WHEN item->>'id' = change.id THEN item || change.patch ELSE item END ORDER BY position)
        FROM jsonb_array_elements(act.document->'applications') WITH ORDINALITY AS list(item, position))),
    revision = act.revision + 1, updated_at = now()
FROM (VALUES
  ('c33e055c-29b0-557b-85ff-10dc185f3505', $json${
    "from": "2025-07-01",
    "impact": "Subteto da PM-SP. A folha mostra a composição e o excesso, sem descontar: o abate está desligado. Falta o critério do pagador quando as parcelas têm incidências diferentes (P-09).",
    "evidence": "src/services/agency/engine/modules/militaryCeiling.ts; tests/pmSpEntrega5.test.ts"
  }$json$::jsonb),
  ('db282f2d-3c72-5f38-9a46-0319661c2892', $json${
    "impact": "Valor do subteto de 07/2025 a 12/2025, conferido no texto oficial. Usado no ensaio do abate-teto.",
    "evidence": "supabase/migrations/20261225010000_pm_sp_entrega5_ceiling.sql; tests/pmSpEntrega5.test.ts"
  }$json$::jsonb),
  ('dcdac665-6c3e-5f34-9693-1f34c949e8b9', $json${
    "impact": "Valor do subteto de 01/2026 a 12/2026, conferido no texto oficial. A lei não alcança 2027, que está a conferir até a publicação da lei nova (P-08).",
    "evidence": "supabase/migrations/20261225010000_pm_sp_entrega5_ceiling.sql; tests/pmSpEntrega5.test.ts"
  }$json$::jsonb)
) AS change(id, patch)
WHERE EXISTS (
  SELECT 1 FROM jsonb_array_elements(act.document->'applications') AS item
  WHERE item->>'id' = change.id AND coalesce(item->>'evidence', '') = ''
);

COMMIT;
