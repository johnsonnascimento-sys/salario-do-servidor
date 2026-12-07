-- ANTES. Executar e guardar a saída antes da aplicação aprovada.
SELECT org_slug, power_name,
       configuration ? 'transport_indemnity' AS has_transport_indemnity,
       md5(configuration::text) AS captured_configuration_md5,
       configuration -> 'org_capabilities' AS org_capabilities,
       configuration AS configuration_before
FROM public.org_config
WHERE org_slug = 'cjf';

-- DEPOIS. Executar após a aplicação aprovada e comparar com a captura anterior.
-- Esperado: true, 10 chaves, zero remoções, zero alterações das outras 9 chaves.
SELECT org_slug, power_name,
       configuration ? 'transport_indemnity' AS has_transport_indemnity,
       (SELECT count(*) FROM jsonb_object_keys(configuration)) AS configuration_key_count,
       md5((configuration - 'transport_indemnity')::text) =
           'b6cb103de39c1a74ac9d3df22cd9c4ab' AS original_serialized_configuration_preserved,
       configuration -> 'org_capabilities' AS org_capabilities,
       configuration -> 'transport_indemnity' AS transport_indemnity,
       configuration - 'transport_indemnity' AS configuration_without_added_key
FROM public.org_config
WHERE org_slug = 'cjf';

-- Diff JSONB esperado. O objeto deve ser igual a added em expected-configuration-diff.json.
SELECT jsonb_build_object(
    'added', jsonb_build_object('transport_indemnity', configuration -> 'transport_indemnity'),
    'removed', '{}'::jsonb,
    'changed', '{}'::jsonb
) AS expected_diff_shape
FROM public.org_config
WHERE org_slug = 'cjf' AND configuration ? 'transport_indemnity';

-- Catálogo usado por /admin/normas. Consulta somente leitura para conferência.
SELECT id, revision, document
FROM public.normative_acts
WHERE document ->> 'issuer' ILIKE '%CJF%'
  AND document ->> 'number' IN ('4', '43', '182')
ORDER BY document ->> 'year', document ->> 'number';
