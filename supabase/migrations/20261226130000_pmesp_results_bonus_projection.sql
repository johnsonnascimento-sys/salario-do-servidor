-- PMESP: a Bonificação por Resultados passa a ser projetada depois do fim do último ato cadastrado.
-- O Decreto nº 70.482/2026 fixa as cotas só do exercício de 2025. Sem ato para o mês, o simulador usa as cotas e a
-- participação mínima do último ato e marca o líquido como não definitivo. `projection_allowed` liga a projeção.
-- Reaplicar não muda nada nem desfaz edição posterior.

BEGIN;

UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{results_bonus}',
  $projection${ "projection_allowed": true }$projection$::jsonb || (config_value->'results_bonus'))
WHERE power_name = 'MILITAR_SP'
  AND config_key = 'military_payroll_rules'
  AND valid_to IS NULL
  AND config_value ? 'results_bonus'
  AND NOT (config_value->'results_bonus') ? 'projection_allowed';

-- Ficha do decreto em Normas e vigências: a vigência formal não muda; muda o efeito no simulador.
-- "was" é o texto conferido: vínculo editado depois no painel não é sobrescrito.
UPDATE public.normative_acts AS act
SET document = act.document || jsonb_build_object('checkedOn', '2026-12-26', 'applications', (
      SELECT jsonb_agg(CASE WHEN app.item->>'id' = patch.item->>'id' AND app.item->>'impact' = patch.item->>'was'
        THEN app.item || (patch.item - 'was') ELSE app.item END ORDER BY app.position)
      FROM jsonb_array_elements(act.document->'applications') WITH ORDINALITY AS app(item, position)
    )),
    revision = act.revision + 1, updated_at = now()
FROM (SELECT $link${
    "id": "5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c2001",
    "was": "Limita cada cota e o total do exercício avaliado de 2025. Cotas padrão e adicionais podem conviver.",
    "impact": "Limita cada cota e o total do exercício avaliado de 2025. Cotas padrão e adicionais podem conviver. Em mês posterior ao último ato cadastrado (desde 01/2027), o simulador projeta a BR com estas cotas e marca o líquido como não definitivo.",
    "evidence": "src/services/agency/engine/modules/militaryResultsBonus.ts; tests/pmSpAuditoria.test.ts; tests/pmSpProjecaoBr.test.ts"
  }$link$::jsonb AS item) AS patch
WHERE EXISTS (
  SELECT 1 FROM jsonb_array_elements(act.document->'applications') AS v(item)
  WHERE v.item->>'id' = patch.item->>'id' AND v.item->>'impact' = patch.item->>'was'
);

COMMIT;
