-- Leva para o banco regras que estavam no código. Nenhum valor muda.
-- PJU: opções de AQ em múltiplos do VR (Lei nº 15.292/2025); 80% e 90% da diária em assessoramento
--      (Resolução CNJ nº 73/2009, art. 6º, §§ 4º e 5º).
-- PJU e MPU: fatores da hora extra (50%: Lei nº 8.112/1990, art. 73; 100%: domingos e feriados, conforme o regulamento do órgão).
DO $migration$
DECLARE
  registration_date constant date := DATE '2026-12-28';
  multipliers constant jsonb := '{"overtime_multipliers": {"he50": 1.5, "he100": 2}}';
  vr_multiples constant jsonb := $aq${"vr_multiples": {
    "source": "Lei nº 15.292/2025",
    "titles": [
      {"value": 0, "label": "Nenhum"},
      {"value": 1, "label": "Especialização (1,0x VR)"},
      {"value": 2, "label": "2 especializações (2,0x VR)"},
      {"value": 3.5, "label": "Mestrado (3,5x VR)"},
      {"value": 5, "label": "Doutorado (5,0x VR)"}
    ],
    "training": [
      {"value": 0, "label": "Nenhum"},
      {"value": 0.2, "label": "120h (0,2x VR)"},
      {"value": 0.4, "label": "240h (0,4x VR)"},
      {"value": 0.6, "label": "360h (0,6x VR)"}
    ]
  }}$aq$::jsonb;
  assistance constant jsonb := '{"assistance_percentage": 0.8, "full_time_accompaniment_percentage": 0.9}';
  target record;
  previous public.power_config%rowtype;
  candidate jsonb;
BEGIN
  LOCK TABLE public.power_config IN SHARE ROW EXCLUSIVE MODE;

  FOR target IN SELECT * FROM (VALUES
    ('PJU', 'payroll_rules'), ('MPU', 'payroll_rules'), ('PJU', 'aq_rules'), ('PJU', 'dailies_rules')
  ) AS item(power_name, config_key) LOOP
    SELECT * INTO previous FROM public.power_config
      WHERE power_name = target.power_name AND config_key = target.config_key AND valid_to IS NULL FOR UPDATE;
    -- Instalação nova: a configuração do poder entra depois, pela semente.
    CONTINUE WHEN NOT FOUND;

    -- O que já está cadastrado prevalece.
    candidate := CASE target.config_key
      WHEN 'payroll_rules' THEN multipliers || previous.config_value
      WHEN 'aq_rules' THEN vr_multiples || previous.config_value
      ELSE jsonb_set(previous.config_value, '{derived_from_minister}',
        assistance || COALESCE(previous.config_value -> 'derived_from_minister', '{}'::jsonb))
    END;

    IF candidate IS DISTINCT FROM previous.config_value THEN
      IF previous.valid_from >= registration_date THEN
        RAISE EXCEPTION 'A versão ativa de %.% exige revisão da data de sucessão', target.power_name, target.config_key;
      END IF;
      UPDATE public.power_config SET valid_to = registration_date - 1 WHERE id = previous.id;
      INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
        VALUES (target.power_name, target.config_key, candidate, registration_date, NULL);
    END IF;
  END LOOP;
END
$migration$;
