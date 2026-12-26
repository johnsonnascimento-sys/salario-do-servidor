-- PJU: os múltiplos do adicional de qualificação saem do código e passam para power_config.aq_rules.
-- Lei nº 11.416/2006, art. 15, I a III e V, com a redação da Lei nº 15.292/2025 (texto lido na Câmara em 26/12/2026):
-- https://www2.camara.leg.br/legin/fed/lei/2006/lei-11416-15-dezembro-2006-548306-normaatualizada-pl.html
-- São os mesmos valores que o simulador já usava. `value` é o múltiplo do valor de referência (VR).
-- Reaplicar não muda nada nem desfaz edição posterior: o que já estiver cadastrado prevalece.

BEGIN;

UPDATE public.power_config
SET config_value = $aq${
  "vr_title_options": [
    { "value": 0, "label": "Nenhum" },
    { "value": 1, "label": "Especialização (1,0x VR)" },
    { "value": 2, "label": "2 especializações (2,0x VR)" },
    { "value": 3.5, "label": "Mestrado (3,5x VR)" },
    { "value": 5, "label": "Doutorado (5,0x VR)" }
  ],
  "vr_training_options": [
    { "value": 0, "label": "Nenhum" },
    { "value": 0.2, "label": "120h (0,2x VR)" },
    { "value": 0.4, "label": "240h (0,4x VR)" },
    { "value": 0.6, "label": "360h (0,6x VR)" }
  ]
}$aq$::jsonb || config_value
WHERE power_name = 'PJU'
  AND config_key = 'aq_rules'
  AND valid_to IS NULL
  AND NOT (config_value ? 'vr_title_options' AND config_value ? 'vr_training_options');

COMMIT;
