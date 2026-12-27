-- TJSP, fase 7, entrega 7a: 13º salário como evento separado da folha do mês, no poder 'JUDICIARIO_SP'.
-- LC nº 644/1989, arts. 1º a 3º; Decreto nº 70.310/2025; LC nº 1.012/2007, art. 10; Decreto-Lei nº 257/1970, art. 20.
-- SP-PREVCOM sobre o 13º (T-21): a Lei nº 14.653/2011, art. 29, não responde. O padrão é incidir, com aviso.
-- Só acrescenta o que falta: valor já cadastrado ou editado prevalece. O órgão continua coming_soon. Reaplicar não muda nada.

BEGIN;

UPDATE public.power_config AS cfg
SET config_value = cfg.config_value || jsonb_build_object(
  'rubrics', (cfg.config_value->'rubrics') || COALESCE((
    SELECT jsonb_agg(item) FROM jsonb_array_elements(patch.value->'rubrics') AS item
    WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(cfg.config_value->'rubrics') AS current WHERE current->>'id' = item->>'id')), '[]'::jsonb),
  'pendencies', (cfg.config_value->'pendencies') || COALESCE((
    SELECT jsonb_agg(item) FROM jsonb_array_elements(patch.value->'pendencies') AS item
    WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(cfg.config_value->'pendencies') AS current WHERE current->>'id' = item->>'id')), '[]'::jsonb),
  'thirteenth', (patch.value->'thirteenth') || (cfg.config_value->'thirteenth'))
FROM (SELECT $tjsp_patch${
  "rubrics": [
    {
      "id": "decimo_terceiro",
      "label": "13º salário",
      "code": [],
      "nature": "nao_incorporada",
      "bases": {
        "qualification": "no",
        "service_time": "no",
        "sixth_part": "no",
        "spprev": "yes",
        "iamspe": "yes",
        "irrf": "yes",
        "thirteenth": "no",
        "vacation": "no",
        "ceiling": "pending"
      },
      "pending": {"ceiling": "T-07"}
    }
  ],
  "pendencies": [
    {"id": "T-21", "message": "A lei não diz se a SP-PREVCOM incide sobre o 13º. Confira o demonstrativo."}
  ],
  "thirteenth": {"complementary_pension": {"default": true, "pending_id": "T-21"}}
}$tjsp_patch$::jsonb AS value) AS patch
WHERE cfg.power_name = 'JUDICIARIO_SP' AND cfg.config_key = 'state_civil_payroll_rules' AND cfg.valid_to IS NULL;

COMMIT;
