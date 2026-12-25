-- PM-SP: pensão alimentícia no IRRF mensal e UFESP do mês do serviço na diária de alimentação.
-- Pensão: Lei nº 9.250/1995, art. 4º, II (deduz só com decisão judicial, acordo homologado ou escritura pública).
-- UFESP de 07/2025 a 12/2025: R$ 37,02, a conferir. O texto do Comunicado DICAR nº 88/2024 não foi lido;
-- o valor concilia a diária de alimentação de um demonstrativo de 01/2026, com serviço em 12/2025.
-- NÃO altera abate_teto_activation. Reaplicar não duplica versões nem vínculos. Aplicar antes de publicar o código.

BEGIN;

UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{reference_unit,versions}', $ufesp_2025$[
  {
    "valid_from": "2025-07-01",
    "valid_to": "2025-12-31",
    "value": 37.02,
    "pending_check": true,
    "source": "https://legislacao.fazenda.sp.gov.br/Paginas/Comunicado-DICAR-88-de-2024.aspx"
  }
]$ufesp_2025$::jsonb || (config_value->'reference_unit'->'versions'))
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND jsonb_typeof(config_value->'reference_unit'->'versions') = 'array'
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(config_value->'reference_unit'->'versions') AS version
    WHERE version->>'valid_from' <= '2025-12-31'
  );

UPDATE public.power_config
SET config_value = config_value || $alimony${
  "alimony": {
    "label": "Pensão alimentícia",
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "source": "https://www2.camara.leg.br/legin/fed/lei/1995/lei-9250-26-dezembro-1995-362566-normaatualizada-pl.pdf"
      }
    ]
  }
}$alimony$::jsonb
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND NOT (config_value ? 'alimony');

UPDATE public.normative_acts
SET document = jsonb_set(document, '{applications}', document->'applications' || $json$[
      {"id":"8ffdd3ba-152e-5ae5-9a17-dbe758a0c8bd","org":"pm-sp","subject":"Pensão alimentícia","rule":"Deduz da base mensal do IRRF a pensão paga por decisão judicial, acordo homologado ou escritura pública","provision":"Art. 4º, II, e § 2º","from":"2025-07-01","to":"","impact":"O valor informado entra nas deduções legais do IRRF mensal só quando há título. Sem resposta, não deduz e o líquido fica não definitivo. O desconto simplificado continua aplicado quando é maior. A pensão sobre 13º e férias não é calculada.","status":"implemented","evidence":"src/services/agency/engine/modules/militaryAlimony.ts; tests/pmSpHolerite.test.ts"}
    ]$json$::jsonb),
    revision = revision + 1, updated_at = now()
WHERE lower(btrim(document->>'issuer')) = 'união' AND lower(btrim(document->>'kind')) = 'lei'
  AND btrim(document->>'number') = '9.250' AND document->>'year' = '1995'
  AND NOT document->'applications' @> '[{"id":"8ffdd3ba-152e-5ae5-9a17-dbe758a0c8bd"}]'::jsonb;

UPDATE public.normative_acts
SET document = jsonb_set(document, '{applications}', (
        SELECT jsonb_agg(CASE WHEN item->>'id' = '6527071d-2a3c-56d7-a8ec-4a0f1c8adca8' THEN item || $json${
          "impact": "Verba não incorporável, calculada pela UFESP do mês do serviço. O art. 2º usa a UFESP sem dizer de qual mês; o critério vem de um demonstrativo real de 01/2026 e segue em conferência.",
          "evidence": "src/services/agency/engine/modules/militaryExtraDuty.ts; tests/pmSpHolerite.test.ts"
        }$json$::jsonb ELSE item END ORDER BY position)
        FROM jsonb_array_elements(document->'applications') WITH ORDINALITY AS list(item, position))),
    revision = revision + 1, updated_at = now()
WHERE EXISTS (
  SELECT 1 FROM jsonb_array_elements(document->'applications') AS item
  WHERE item->>'id' = '6527071d-2a3c-56d7-a8ec-4a0f1c8adca8' AND coalesce(item->>'evidence', '') = ''
    AND item->>'impact' = 'Verba não incorporável.'
);

INSERT INTO public.normative_acts (document)
SELECT $json${
  "issuer": "Estado de São Paulo", "kind": "Comunicado DICAR", "number": "88", "year": "2024",
  "summary": "Valor da UFESP para 2025.",
  "source": "https://legislacao.fazenda.sp.gov.br/Paginas/Comunicado-DICAR-88-de-2024.aspx",
  "publication": "", "validFrom": "2025-01-01", "validTo": "2025-12-31", "checkedOn": "",
  "notes": "Texto oficial ainda não lido. O valor de R$ 37,02 concilia a diária de alimentação de um demonstrativo real de 01/2026, com serviço em 12/2025.",
  "archived": false, "relations": [],
  "applications": [{
    "id": "38abd5b2-5dc9-5860-90dc-5c2dc687e449", "org": "pm-sp", "subject": "UFESP",
    "rule": "UFESP de R$ 37,02 em 2025", "provision": "Texto a conferir", "from": "2025-07-01", "to": "2025-12-31",
    "impact": "Valor da diária de alimentação e da DEJEM de serviço feito de 07/2025 a 12/2025. O líquido fica não definitivo até a conferência.",
    "status": "review", "evidence": ""
  }]
}$json$::jsonb
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts
  WHERE document->'applications' @> '[{"id":"38abd5b2-5dc9-5860-90dc-5c2dc687e449"}]'::jsonb
)
ON CONFLICT DO NOTHING;

COMMIT;
