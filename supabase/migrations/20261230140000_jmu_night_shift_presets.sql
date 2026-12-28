-- Leva para o banco as jornadas oferecidas no card de adicional noturno da JMU.
-- A opção de 40h vinha do código. A lista da hora extra não muda.
UPDATE public.org_config
  SET configuration = jsonb_set(configuration, '{adicional_noturno,weekly_hours_presets}', $presets$[
    {"hours": 35, "divisor": 175, "label": "35h semanais (Divisor 175) — Padrão da JMU"},
    {"hours": 40, "divisor": 200, "label": "40h semanais (Divisor 200)"},
    {"hours": 30, "divisor": 150, "label": "30h semanais (Divisor 150) — Jornada especial (art. 7º, § 1º, II)"},
    {"hours": 20, "divisor": 100, "label": "20h semanais (Divisor 100) — Jornada especial (art. 7º, § 1º, III)"}
  ]$presets$::jsonb)
  WHERE org_slug = 'jmu'
    AND configuration #> '{adicional_noturno}' IS NOT NULL
    AND configuration #> '{adicional_noturno,weekly_hours_presets}' IS NULL;
