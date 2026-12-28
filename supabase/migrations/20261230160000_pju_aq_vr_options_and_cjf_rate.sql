-- Judiciário, desde 2026: Lei nº 11.416/2006, art. 15 e Anexo X, na redação da Lei nº 15.292/2025.
-- 1. Inclui graduação, certificação profissional e as somas até 2 VR nas opções de AQ.
-- 2. O valor de referência do CJF volta a ser 6,5% da CJ-1, herdado do poder. O cadastro próprio usava 5%.
DO $migration$
DECLARE
  registration_date constant date := DATE '2026-12-31';
  titles constant jsonb := $aq$[
    {"value": 0, "label": "Nenhum"},
    {"value": 0.5, "label": "1 certificação profissional (0,5x VR)"},
    {"value": 1, "label": "Especialização, graduação ou 2 certificações (1,0x VR)"},
    {"value": 1.5, "label": "Especialização ou graduação, mais 1 certificação (1,5x VR)"},
    {"value": 2, "label": "2 especializações ou outra soma no limite (2,0x VR)"},
    {"value": 3.5, "label": "Mestrado (3,5x VR)"},
    {"value": 5, "label": "Doutorado (5,0x VR)"}
  ]$aq$::jsonb;
  previous public.power_config%rowtype;
  candidate jsonb;
BEGIN
  LOCK TABLE public.power_config IN SHARE ROW EXCLUSIVE MODE;

  SELECT * INTO previous FROM public.power_config
    WHERE power_name = 'PJU' AND config_key = 'aq_rules' AND valid_to IS NULL FOR UPDATE;
  -- Instalação nova: a configuração do poder entra depois, pela semente.
  IF FOUND AND previous.config_value #> '{vr_multiples,titles}' IS NOT NULL THEN
    candidate := jsonb_set(previous.config_value, '{vr_multiples,titles}', titles);
    IF candidate IS DISTINCT FROM previous.config_value THEN
      IF previous.valid_from >= registration_date THEN
        RAISE EXCEPTION 'A versão ativa de PJU.aq_rules exige revisão da data de sucessão';
      END IF;
      UPDATE public.power_config SET valid_to = registration_date - 1 WHERE id = previous.id;
      INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
        VALUES ('PJU', 'aq_rules', candidate, registration_date, NULL);
    END IF;
  END IF;

  IF EXISTS (SELECT 1 FROM public.power_config WHERE power_name = 'PJU' AND config_key = 'payroll_rules'
      AND valid_to IS NULL AND (config_value->>'vr_rate_on_cj1')::numeric = 0.065) THEN
    UPDATE public.org_config SET configuration = configuration #- '{payroll_rules,vr_rate_on_cj1}'
      WHERE org_slug = 'cjf' AND configuration #> '{payroll_rules,vr_rate_on_cj1}' IS NOT NULL;
  ELSE
    -- Sem a taxa do poder, o CJF precisa da própria.
    UPDATE public.org_config SET configuration = jsonb_set(configuration, '{payroll_rules,vr_rate_on_cj1}', '0.065')
      WHERE org_slug = 'cjf' AND configuration #> '{payroll_rules}' IS NOT NULL;
  END IF;
END
$migration$;
