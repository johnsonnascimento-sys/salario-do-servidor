-- Atualiza a evidência da aplicação cadastrada pela migration da periculosidade.
UPDATE public.normative_acts AS act
SET document = jsonb_set(act.document, '{applications}', updated.applications),
    revision = act.revision + 1,
    updated_at = now()
FROM (
    SELECT source.id, jsonb_agg(
        CASE WHEN application->>'org' = 'jmu'
              AND application->>'subject' = 'Periculosidade'
              AND application->>'rule' = 'Opção de inclusão na Funpresp'
             THEN application || jsonb_build_object(
                'impact', 'Inclusão facultativa na base mensal mediante protocolo e referência. No mês de opção após o dia primeiro, exige valor elegível documentado. Cobertura do simulador a partir de 02/2025.',
                'evidence', 'occupationalPayCalculations.ts; pensionContext.ts; test:danger-pay. Validar no ambiente publicado antes de marcar Implementado.',
                'status', 'update'
             )
             ELSE application
        END ORDER BY position
    ) AS applications
    FROM public.normative_acts AS source
    CROSS JOIN LATERAL jsonb_array_elements(coalesce(source.document->'applications', '[]'::jsonb))
        WITH ORDINALITY AS items(application, position)
    WHERE source.document->>'issuer' = 'União'
      AND source.document->>'kind' = 'Lei'
      AND source.document->>'number' = '12.618'
      AND source.document->>'year' = '2012'
    GROUP BY source.id
) AS updated
WHERE act.id = updated.id
  AND act.document->'applications' IS DISTINCT FROM updated.applications;
