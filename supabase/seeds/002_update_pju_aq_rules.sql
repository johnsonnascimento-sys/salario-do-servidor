-- =====================================================
-- Seed: Update PJU AQ Rules (history)
-- =====================================================
-- Objective: store AQ rules for pre-2026 and 2026+.
-- Usage: run in Supabase SQL editor.
-- =====================================================

-- Old rules: valid until 2025-12-31
INSERT INTO power_config (power_name, config_key, config_value, valid_from, valid_to)
VALUES (
  'PJU',
  'aq_rules',
  '{
    "graduacao": 0.05,
    "treinamento_coef": 0.01,
    "treinamento_max": 0.03
  }'::jsonb,
  '2025-01-01',
  '2025-12-31'
)
ON CONFLICT (power_name, config_key, valid_from) DO UPDATE
SET
  config_value = EXCLUDED.config_value,
  valid_to = EXCLUDED.valid_to;

-- New rules: valid from 2026-01-01
INSERT INTO power_config (power_name, config_key, config_value, valid_from, valid_to)
VALUES (
  'PJU',
  'aq_rules',
  '{
    "graduacao": 0.0,
    "treinamento_coef": 0.01,
    "treinamento_max": 0.03,
    "percent_options": {
      "source": "Lei nº 11.416/2006, art. 15, na redação vigente até 12/2025 (inciso VI incluído pela Lei nº 13.317/2016; pago ao Técnico como VPNI desde a Lei nº 14.687/2023)",
      "titles": [
        {"value": 0, "label": "Nenhum"},
        {"value": 0.05, "label": "Graduação (5%)", "careers": ["tecnico"]},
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
    },
    "vr_multiples": {
      "source": "Lei nº 15.292/2025",
      "titles": [
        {"value": 0, "label": "Nenhum"},
        {"value": 0.5, "label": "1 certificação profissional (0,5x VR)"},
        {"value": 1, "label": "Especialização, graduação ou 2 certificações (1,0x VR)"},
        {"value": 1.5, "label": "Especialização ou graduação, mais 1 certificação (1,5x VR)"},
        {"value": 2, "label": "2 especializações ou outra soma no limite (2,0x VR)"},
        {"value": 3.5, "label": "Mestrado (3,5x VR)"},
        {"value": 5, "label": "Doutorado (5,0x VR)"}
      ],
      "training": [
        {"value": 0, "label": "Nenhum"},
        {"value": 0.2, "label": "120h (0,2x VR)"},
        {"value": 0.4, "label": "240h (0,4x VR)"},
        {"value": 0.6, "label": "360h (0,6x VR)"}
      ]
    }
  }'::jsonb,
  '2026-01-01',
  NULL
)
ON CONFLICT (power_name, config_key, valid_from) DO UPDATE
SET
  config_value = EXCLUDED.config_value,
  valid_to = EXCLUDED.valid_to;
