-- TJSP, fase 7, entrega 7c: licença-prêmio e férias em dinheiro e pensão alimentícia, no poder 'JUDICIARIO_SP'.
-- Férias em dinheiro: Portaria TJSP nº 10.809/2026, art. 8º. Base e limites seguem pendentes (T-18).
-- Pensão: Lei nº 9.250/1995, art. 4º, II. A base do percentual depende da decisão ou do acordo (T-22).
-- Só acrescenta o que falta: valor já cadastrado ou editado prevalece. O órgão continua coming_soon. Reaplicar não muda nada.

BEGIN;

UPDATE public.power_config AS cfg
SET config_value = cfg.config_value || jsonb_build_object(
  'pendencies', (cfg.config_value->'pendencies') || COALESCE((
    SELECT jsonb_agg(item) FROM jsonb_array_elements(patch.value->'pendencies') AS item
    WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(cfg.config_value->'pendencies') AS current WHERE current->>'id' = item->>'id')), '[]'::jsonb),
  'leave_cash', (patch.value->'leave_cash') || (cfg.config_value->'leave_cash'),
  'alimony', (patch.value->'alimony') || COALESCE(cfg.config_value->'alimony', '{}'::jsonb))
FROM (SELECT $tjsp_patch${
  "pendencies": [
    {"id": "T-22", "message": "Confira na decisão ou no acordo o que entra na base da pensão."}
  ],
  "leave_cash": {"optional_rubrics": ["substituicao", "abono_permanencia"]},
  "alimony": {
    "label": "Pensão alimentícia",
    "pending_id": "T-22",
    "versions": [
      {
        "valid_from": "2026-03-01",
        "valid_to": null,
        "source": "https://www2.camara.leg.br/legin/fed/lei/1995/lei-9250-26-dezembro-1995-362566-normaatualizada-pl.pdf",
        "included_default": {
          "spprev": true,
          "inss": true,
          "previdencia_complementar": false,
          "iamspe": false,
          "iamspe_beneficiarios": false,
          "iamspe_agregados": false,
          "irrf": true,
          "decimo_terceiro": true,
          "terco_ferias": true,
          "pecunia": false
        }
      }
    ]
  }
}$tjsp_patch$::jsonb AS value) AS patch
WHERE cfg.power_name = 'JUDICIARIO_SP' AND cfg.config_key = 'state_civil_payroll_rules' AND cfg.valid_to IS NULL;

COMMIT;
