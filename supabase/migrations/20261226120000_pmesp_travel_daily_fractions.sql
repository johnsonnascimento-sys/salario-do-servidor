-- PMESP: frações da diária parcial passam da engine para a configuração.
-- Decreto nº 48.292/2003, art. 5º, § 2º: sem pernoite, 40% a partir de 12 h de deslocamento e 20% a partir de 6 h;
-- no dia do regresso, 40% com chegada a partir das 19 h e 20% a partir das 13 h.
-- `min_minutes` é a duração (sem pernoite) ou o horário de chegada contado desde 0 h (regresso).
-- Nenhum valor muda. Reaplicar não muda nada nem desfaz edição posterior.

BEGIN;

UPDATE public.power_config AS cfg
SET config_value = jsonb_set(cfg.config_value, '{travel_dailies,versions}', (
  SELECT jsonb_agg($fractions${
    "no_overnight_fractions": [
      { "min_minutes": 720, "fraction": 0.4 },
      { "min_minutes": 360, "fraction": 0.2 }
    ],
    "return_day_fractions": [
      { "min_minutes": 1140, "fraction": 0.4 },
      { "min_minutes": 780, "fraction": 0.2 }
    ]
  }$fractions$::jsonb || version.item ORDER BY version.position)
  FROM jsonb_array_elements(cfg.config_value->'travel_dailies'->'versions') WITH ORDINALITY AS version(item, position)
))
WHERE cfg.power_name = 'MILITAR_SP'
  AND cfg.config_key = 'military_payroll_rules'
  AND cfg.valid_to IS NULL
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements(cfg.config_value->'travel_dailies'->'versions') AS v(item)
    WHERE NOT (v.item ?& ARRAY['no_overnight_fractions', 'return_day_fractions'])
  );

COMMIT;
