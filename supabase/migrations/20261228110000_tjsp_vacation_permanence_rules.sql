-- TJSP, fase 7, entrega 7b: terço de férias e abono de permanência, no poder 'JUDICIARIO_SP'.
-- Terço: Lei nº 10.261/1968, arts. 177 e 177-A (LC nº 1.437/2025); Portaria TJSP nº 10.809/2026, arts. 4º, 5º e 9º.
-- Abono: LC nº 1.354/2020, art. 28; Portaria TJSP nº 10.703/2025, art. 1º (100% da contribuição em 2026).
-- Só acrescenta o que falta: valor já cadastrado ou editado prevalece. O órgão continua coming_soon. Reaplicar não muda nada.

BEGIN;

UPDATE public.power_config AS cfg
SET config_value = cfg.config_value || jsonb_build_object(
  'rubrics', (cfg.config_value->'rubrics') || COALESCE((
    SELECT jsonb_agg(item) FROM jsonb_array_elements(patch.value->'rubrics') AS item
    WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(cfg.config_value->'rubrics') AS current WHERE current->>'id' = item->>'id')), '[]'::jsonb))
  || (
    -- Campos novos em cada versão da regra; o que a versão já traz prevalece.
    SELECT jsonb_object_agg(field.key, (cfg.config_value->field.key) || jsonb_build_object('versions', (
      SELECT jsonb_agg(field.value || version.value ORDER BY version.position)
      FROM jsonb_array_elements(cfg.config_value->field.key->'versions') WITH ORDINALITY AS version(value, position))))
    FROM jsonb_each(patch.value->'version_fields') AS field)
FROM (SELECT $tjsp_patch${
  "rubrics": [
    {
      "id": "terco_ferias",
      "label": "Terço de férias",
      "code": [],
      "nature": "nao_incorporada",
      "bases": {
        "qualification": "no",
        "service_time": "no",
        "sixth_part": "no",
        "spprev": "option_off",
        "iamspe": "yes",
        "irrf": "yes",
        "thirteenth": "no",
        "vacation": "no",
        "ceiling": "pending"
      },
      "pending": {"spprev": "T-13", "ceiling": "T-07"}
    }
  ],
  "version_fields": {
    "vacation": {"month_day_divisor": 30, "entitlement_days": 30, "reduced_entitlement_days": 20},
    "permanence_allowance": {"contribution_percent": 100}
  }
}$tjsp_patch$::jsonb AS value) AS patch
WHERE cfg.power_name = 'JUDICIARIO_SP' AND cfg.config_key = 'state_civil_payroll_rules' AND cfg.valid_to IS NULL;

COMMIT;
