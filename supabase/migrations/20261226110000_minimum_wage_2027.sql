-- Salário mínimo de 2027: R$ 1.743,00. Decreto nº 13.219/2026, art. 1º (DOU de 23/12/2026, edição extra).
-- Usado só nas faixas do redutor de quem acumula pensão (EC nº 103/2019, art. 24, § 2º).
-- NÃO altera 2025 e 2026. Reaplicar não muda nada nem desfaz edição posterior.

BEGIN;

UPDATE public.global_config
SET config_value = jsonb_set(config_value, '{versions}', (config_value->'versions') || $wage_2027$[
  {
    "valid_from": "2027-01-01",
    "valid_to": "2027-12-31",
    "amount": 1743.0,
    "source": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/d13219.htm"
  }
]$wage_2027$::jsonb)
WHERE config_key = 'minimum_wage' AND valid_to IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(config_value->'versions') AS version
    WHERE COALESCE(version->>'valid_to', '9999-12-31') >= '2027-01-01'
  );

INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($acts$[
  {
    "issuer": "União",
    "kind": "Decreto",
    "number": "13.219",
    "year": "2026",
    "summary": "Salário mínimo de 2027: R$ 1.743,00.",
    "source": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/d13219.htm",
    "publication": "2026-12-23",
    "validFrom": "2027-01-01",
    "validTo": "",
    "checkedOn": "2026-12-26",
    "notes": "Texto lido no Planalto. Publicado em edição extra do DOU.",
    "archived": false,
    "relations": [],
    "applications": [
      {
        "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5041",
        "org": "pmesp",
        "subject": "Acumulação de benefícios",
        "rule": "Salário mínimo de 2027 nas faixas do redutor",
        "provision": "Art. 1º",
        "from": "2027-01-01",
        "to": "2027-12-31",
        "impact": "Valor em global_config.minimum_wage.",
        "status": "implemented",
        "evidence": "supabase/migrations/20261226110000_minimum_wage_2027.sql; tests/pmSpFase4Grupo2.test.ts"
      }
    ]
  }
]$acts$::jsonb) AS act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts AS existing
  WHERE existing.document->>'kind' = act->>'kind' AND existing.document->>'number' = act->>'number'
    AND existing.document->>'year' = act->>'year'
)
ON CONFLICT DO NOTHING;

COMMIT;
