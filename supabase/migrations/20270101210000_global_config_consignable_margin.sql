-- Configura os limites legais da margem consignável federal em global_config (Lei nº 14.509/2022).
-- Teto facultativo de 45% (35% empréstimos + 5% cartão de crédito + 5% cartão benefício)
-- e trava global de 70% (obrigatórios + facultativos).
-- Nota: MP nº 1.355/2026 perdeu eficácia em 31/08/2026 (Ato Declaratório CN nº 89/2026),
-- restabelecendo integralmente o teto legal de 45%.
DO $migration$
DECLARE
  margin_value constant jsonb := $json${
    "facultative_rate": 0.45,
    "global_cap_rate": 0.70,
    "slices": {
      "loans": 0.35,
      "credit_card": 0.05,
      "benefit_card": 0.05
    },
    "default_health_plan_mode": "global_only",
    "source": "Lei nº 14.509/2022, arts. 2º e 5º (45% facultativo: 35% empréstimos e demais descontos + 5% cartão de crédito consignado + 5% cartão consignado de benefício; trava global de 70%). Teto restabelecido após caducidade da MP nº 1.355/2026 pelo Ato Declaratório CN nº 89/2026."
  }$json$::jsonb;
BEGIN
  LOCK TABLE public.global_config IN SHARE ROW EXCLUSIVE MODE;

  IF NOT EXISTS (
    SELECT 1
    FROM public.global_config
    WHERE config_key = 'consignable_margin'
      AND valid_to IS NULL
  ) THEN
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
    VALUES ('consignable_margin', margin_value, DATE '2022-08-04', NULL);
  END IF;
END
$migration$;
