-- JMU: a base de horas extras do servidor cedido inclui a remuneração do órgão de origem (Resolução STM nº 374/2025, art. 7º, § 5º).
-- Vale desde 09/2026, mês da publicação da Resolução STM nº 399/2026. Só grava se a chave não existir; reaplicar não muda nada.
-- Para voltar atrás: remover org_capabilities.overtime.cededOriginBase da JMU e devolver o vínculo da ficha a "Requer atualização".

BEGIN;

UPDATE public.org_config
SET configuration = jsonb_set(configuration, '{org_capabilities,overtime,cededOriginBase}',
  '{"validFrom": "2026-09", "reference": "art. 7º, § 5º, da Resolução STM nº 374/2025"}'::jsonb)
WHERE org_slug = 'jmu'
  AND configuration #> '{org_capabilities,overtime}' IS NOT NULL
  AND configuration #> '{org_capabilities,overtime,cededOriginBase}' IS NULL;

UPDATE public.normative_acts
SET document = jsonb_set(document, '{applications}', (
    SELECT jsonb_agg(CASE WHEN item->>'id' = 'e02fe342-c1d2-5d43-ad8e-1a2fc938a7ea' THEN item || $app${
      "status": "implemented",
      "impact": "Soma a remuneração do órgão de origem à FC ou aos 65% do CJ. A pessoa informa o valor no card quando a origem paga. Vale desde a competência 09/2026.",
      "evidence": "org_config(jmu).org_capabilities.overtime.cededOriginBase; overtimeCalculations.ts; OvertimeCard.tsx; tests/overtimeFederal.test.ts"
    }$app$::jsonb ELSE item END ORDER BY position)
    FROM jsonb_array_elements(document->'applications') WITH ORDINALITY a(item, position)
  ) || $app$[{
    "id": "5b0d3d0e-6a55-5c0f-9d0c-3f1b7f3f7a61",
    "org": "jmu",
    "subject": "Serviço extraordinário",
    "rule": "Base da hora extra de cedido que recebe o CJ integral",
    "provision": "Art. 7º, § 5º, da Resolução STM nº 374/2025",
    "from": "2026-09-04",
    "to": "",
    "impact": "O texto não esclarece se a remuneração de origem entra quando a pessoa recebe o CJ integral. O simulador usa só o CJ.",
    "status": "review",
    "evidence": ""
  }]$app$::jsonb),
  revision = revision + 1, updated_at = now()
WHERE document @> '{"issuer": "STM", "kind": "Resolução", "number": "399", "year": "2026"}'
  AND document->'applications' @> '[{"id": "e02fe342-c1d2-5d43-ad8e-1a2fc938a7ea", "status": "update"}]'
  AND NOT document->'applications' @> '[{"id": "5b0d3d0e-6a55-5c0f-9d0c-3f1b7f3f7a61"}]';

COMMIT;
