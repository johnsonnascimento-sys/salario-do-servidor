-- PM-SP: fichas das travas de BR (LC nº 1.245/2014, art. 10, I) e de décimos incorporados (Constituição do Estado, art. 133).
-- Não altera valores, fórmulas nem configuração de cálculo. Pode ser reaplicada sem duplicar vínculos.

BEGIN;

UPDATE public.normative_acts
SET document = jsonb_set(document, '{applications}', (
        SELECT jsonb_agg(CASE WHEN item->>'id' = '5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c1003' THEN item || $json${
          "impact": "Bloqueia a BR de quem está em formação inicial, em assessoria com gratificação ou recebe vantagem de mesma natureza. Sem resposta sobre o inciso I, o líquido fica não definitivo. O simulador atende só militares da ativa (inciso II).",
          "status": "implemented",
          "evidence": "src/services/agency/engine/modules/militaryResultsBonus.ts; tests/pmSpAuditoria.test.ts"
        }$json$::jsonb ELSE item END ORDER BY position)
        FROM jsonb_array_elements(document->'applications') WITH ORDINALITY AS list(item, position))),
    revision = revision + 1, updated_at = now()
WHERE document->'applications' @> '[{"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c1003","status":"update"}]'::jsonb;

UPDATE public.normative_acts
SET document = jsonb_set(document, '{applications}', document->'applications' || $json$[
      {"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c8001","org":"pm-sp","subject":"Representação incorporada (GRI)","rule":"Um décimo por ano, até dez décimos","provision":"Art. 133","from":"2025-07-01","to":"","impact":"A soma dos décimos de todos os lançamentos não passa de dez. Artigo revogado pela EC nº 49/2020, com preservação de quem já tinha completado os requisitos.","status":"implemented","evidence":"src/services/agency/engine/modules/militaryRepresentation.ts; tests/pmSpAuditoria.test.ts"}
    ]$json$::jsonb),
    revision = revision + 1, updated_at = now()
WHERE document->>'issuer' = 'Estado de São Paulo' AND document->>'kind' = 'Constituição Estadual' AND document->>'number' = '1989'
  AND NOT document->'applications' @> '[{"id":"5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c8001"}]'::jsonb;

COMMIT;
