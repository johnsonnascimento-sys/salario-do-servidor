-- PM-SP: UFESP de 2025, 2026 e 2027 conferida no Diário Oficial do Estado (encerra a P-07).
-- Comunicados DICAR nº 88/2024 (R$ 37,02), nº 88/2025 (R$ 38,42) e nº 89/2026 (R$ 40,07): RICMS, art. 603 das Disposições Finais.
-- Os valores não mudam: sai o aviso de valor a conferir em 2025 e 2027, e as fontes passam a apontar para o DOE.
-- NÃO altera abate_teto_activation nem o teto de 2027 (P-08). Reaplicar não duplica versões nem vínculos.

BEGIN;

UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{reference_unit,versions}', $ufesp_doe$[
  {
    "valid_from": "2025-07-01",
    "valid_to": "2025-12-31",
    "value": 37.02,
    "source": "https://doe.sp.gov.br/executivo/secretaria-da-fazenda-e-planejamento/comunicado-dicar-n-88-de-17-de-dezembro-de-2024-202412171127533199782566"
  },
  {
    "valid_from": "2026-01-01",
    "valid_to": "2026-12-31",
    "value": 38.42,
    "source": "https://doe.sp.gov.br/executivo/secretaria-da-fazenda-e-planejamento/comunicado-dicar-n-88-de-17-de-dezembro-de-2025-2025121711283431991534291"
  },
  {
    "valid_from": "2027-01-01",
    "valid_to": "2027-12-31",
    "value": 40.07,
    "source": "https://doe.sp.gov.br/executivo/secretaria-da-fazenda-e-planejamento/comunicado-dicar-n-89-de-17-de-dezembro-de-2026-2026121711283431992366645"
  }
]$ufesp_doe$::jsonb)
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  -- Só troca o cadastro conhecido: três anos, com estes valores e ainda a conferir.
  AND jsonb_path_query_array(config_value, '$.reference_unit.versions[*].value') = '[37.02, 38.42, 40.07]'::jsonb
  AND jsonb_path_exists(config_value, '$.reference_unit.versions[*] ? (@.pending_check == true)');

UPDATE public.normative_acts
SET document = document || $json${
      "source": "https://doe.sp.gov.br/executivo/secretaria-da-fazenda-e-planejamento/comunicado-dicar-n-88-de-17-de-dezembro-de-2024-202412171127533199782566",
      "publication": "2024-12-18", "checkedOn": "2026-12-25",
      "notes": "Texto lido no Diário Oficial do Estado. Confere com a diária de alimentação de um demonstrativo real de 01/2026, com serviço em 12/2025."
    }$json$::jsonb || jsonb_build_object('applications', (
      SELECT jsonb_agg(CASE WHEN item->>'id' = '38abd5b2-5dc9-5860-90dc-5c2dc687e449' THEN item || $json${
        "provision": "Texto único", "status": "implemented",
        "impact": "Valor da diária de alimentação, da DEJEM, do auxílio-alimentação e da diária de viagem de 07/2025 a 12/2025.",
        "evidence": "supabase/migrations/20261225030000_pm_sp_ufesp_official_acts.sql; tests/pmSpEntrega2.test.ts; tests/pmSpHolerite.test.ts"
      }$json$::jsonb ELSE item END ORDER BY position)
      FROM jsonb_array_elements(document->'applications') WITH ORDINALITY AS list(item, position))),
    revision = revision + 1, updated_at = now()
WHERE document->'applications' @> '[{"id":"38abd5b2-5dc9-5860-90dc-5c2dc687e449","status":"review"}]'::jsonb;

INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($json$[
  {
    "issuer": "Estado de São Paulo", "kind": "Comunicado DICAR", "number": "88", "year": "2025",
    "summary": "Valor da UFESP para 2026.",
    "source": "https://doe.sp.gov.br/executivo/secretaria-da-fazenda-e-planejamento/comunicado-dicar-n-88-de-17-de-dezembro-de-2025-2025121711283431991534291",
    "publication": "2025-12-18", "validFrom": "2026-01-01", "validTo": "2026-12-31", "checkedOn": "2026-12-25",
    "notes": "Texto lido no Diário Oficial do Estado.", "archived": false, "relations": [],
    "applications": [{
      "id": "780d3795-84c2-4c14-b044-f1c49186c0ee", "org": "pm-sp", "subject": "UFESP",
      "rule": "UFESP de R$ 38,42 em 2026", "provision": "Texto único", "from": "2026-01-01", "to": "2026-12-31",
      "impact": "Valor da diária de alimentação, da DEJEM, do auxílio-alimentação e da diária de viagem de 2026.",
      "status": "implemented", "evidence": "supabase/migrations/20261225030000_pm_sp_ufesp_official_acts.sql; tests/pmSpEntrega2.test.ts"
    }]
  },
  {
    "issuer": "Estado de São Paulo", "kind": "Comunicado DICAR", "number": "89", "year": "2026",
    "summary": "Valor da UFESP para 2027.",
    "source": "https://doe.sp.gov.br/executivo/secretaria-da-fazenda-e-planejamento/comunicado-dicar-n-89-de-17-de-dezembro-de-2026-2026121711283431992366645",
    "publication": "2026-12-18", "validFrom": "2027-01-01", "validTo": "2027-12-31", "checkedOn": "2026-12-25",
    "notes": "Texto lido no Diário Oficial do Estado. Encerra a pendência P-07.", "archived": false, "relations": [],
    "applications": [{
      "id": "557acc6b-fa14-44e5-beab-a902625b8660", "org": "pm-sp", "subject": "UFESP",
      "rule": "UFESP de R$ 40,07 em 2027", "provision": "Texto único", "from": "2027-01-01", "to": "2027-12-31",
      "impact": "Valor da diária de alimentação, da DEJEM, do auxílio-alimentação e da diária de viagem de 2027.",
      "status": "implemented", "evidence": "supabase/migrations/20261225030000_pm_sp_ufesp_official_acts.sql; tests/pmSpEntrega2.test.ts"
    }]
  }
]$json$::jsonb) AS act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts AS existing
  WHERE existing.document->>'kind' = act->>'kind' AND existing.document->>'number' = act->>'number'
    AND existing.document->>'year' = act->>'year'
)
ON CONFLICT DO NOTHING;

COMMIT;
