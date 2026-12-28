-- Leva para o banco os valores que ainda vinham do código. Nenhum valor muda.
-- PJU: opções de AQ em percentual, usadas até 12/2025 (Lei nº 11.416/2006, arts. 14 e 15).
-- pju-geral: jornadas da hora extra e o divisor de cada uma: (jornada ÷ 6) × 30.
DO $migration$
DECLARE
  registration_date constant date := DATE '2026-12-29';
  percent_options constant jsonb := $aq${"percent_options": {
    "source": "Lei nº 11.416/2006, arts. 14 e 15",
    "titles": [
      {"value": 0, "label": "Nenhum"},
      {"value": 0.05, "label": "Graduação (5%)"},
      {"value": 0.075, "label": "Especialização (7,5%)"},
      {"value": 0.1, "label": "Mestrado (10%)"},
      {"value": 0.125, "label": "Doutorado (12,5%)"}
    ],
    "training": [
      {"value": 0, "label": "Nenhum"},
      {"value": 0.01, "label": "120h (1%)"},
      {"value": 0.02, "label": "240h (2%)"},
      {"value": 0.03, "label": "360h (3%)"}
    ]
  }}$aq$::jsonb;
  presets constant jsonb := $he$[
    {"hours": 40, "divisor": 200, "label": "40h semanais (Divisor 200) — Padrão", "shortLabel": "40h semanais (Divisor 200) — Padrão"},
    {"hours": 35, "divisor": 175, "label": "35h semanais (Divisor 175)"},
    {"hours": 30, "divisor": 150, "label": "30h semanais (Divisor 150)"},
    {"hours": 20, "divisor": 100, "label": "20h semanais (Divisor 100)"}
  ]$he$::jsonb;
  previous public.power_config%rowtype;
  candidate jsonb;
BEGIN
  LOCK TABLE public.power_config IN SHARE ROW EXCLUSIVE MODE;

  SELECT * INTO previous FROM public.power_config
    WHERE power_name = 'PJU' AND config_key = 'aq_rules' AND valid_to IS NULL FOR UPDATE;
  -- Instalação nova: a configuração do poder entra depois, pela semente.
  IF FOUND THEN
    -- O que já está cadastrado prevalece.
    candidate := percent_options || previous.config_value;
    IF candidate IS DISTINCT FROM previous.config_value THEN
      IF previous.valid_from >= registration_date THEN
        RAISE EXCEPTION 'A versão ativa de PJU.aq_rules exige revisão da data de sucessão';
      END IF;
      UPDATE public.power_config SET valid_to = registration_date - 1 WHERE id = previous.id;
      INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
        VALUES ('PJU', 'aq_rules', candidate, registration_date, NULL);
    END IF;
  END IF;

  UPDATE public.org_config
    SET configuration = jsonb_set(configuration, '{org_capabilities,overtime,weeklyHoursPresets}', presets)
    WHERE org_slug = 'pju-geral'
      AND configuration #> '{org_capabilities,overtime}' IS NOT NULL
      AND configuration #> '{org_capabilities,overtime,weeklyHoursPresets}' IS NULL;
END
$migration$;
