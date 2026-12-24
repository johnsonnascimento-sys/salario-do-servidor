-- PM-SP, etapa 1: power_config 'MILITAR_SP' (padrões, RETP e subteto) e órgão 'pm-sp' em preparação.
-- Fontes: LC nº 1.425/2025 (Anexo IX), Lei nº 18.441/2026, LC nº 731/1993, Leis nº 18.152 e 18.385/2025.
-- A tabela-base é a de 07/2025; a de 04/2026 resulta do reajuste uniforme de 10% (conferido posto a posto).

BEGIN;

DO $pmsp_power$
DECLARE
  item record;
BEGIN
  LOCK TABLE public.power_config IN SHARE ROW EXCLUSIVE MODE;

  FOR item IN SELECT * FROM (VALUES
    ('remuneration_model', $json${
      "type": "activity_gratification",
      "base_label": "Padrão",
      "gratification_label": "RETP",
      "activity_gratification_rate": 1,
      "round_base_before_gratification": true
    }$json$::jsonb),
    ('payroll_rules', $json${
      "vr_rate_on_cj1": 0,
      "month_day_divisor": 30
    }$json$::jsonb),
    ('salary_bases', $json${
      "oficial": {
        "Comandante-Geral": 10476.40,
        "Coronel": 8632.65,
        "Tenente-Coronel": 8083.82,
        "Major": 7609.89,
        "Capitão": 7192.32,
        "1º Tenente": 6666.12,
        "2º Tenente": 4523.37
      },
      "praca_especial": {
        "Aspirante a Oficial": 4333.25,
        "Aluno-Oficial 4º ano": 2506.79,
        "Aluno-Oficial 3º ano": 2420.19,
        "Aluno-Oficial 2º ano": 2229.40,
        "Aluno-Oficial 1º ano": 2124.99
      },
      "praca": {
        "Subtenente": 3681.94,
        "1º Sargento": 3188.63,
        "2º Sargento": 2871.62,
        "3º Sargento": 2520.17,
        "Cabo": 2442.09,
        "Soldado": 2260.10,
        "Aluno-Soldado": 2134.93
      }
    }$json$::jsonb),
    ('adjustment_schedule', $json${
      "0": {
        "date": "2025-07-01",
        "percentage": 0,
        "label": "Jul/2025 (LC nº 1.425/2025)",
        "status": "promulgated",
        "vetoed": false,
        "status_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2025/lei.complementar-1425-02.06.2025.html"
      },
      "1": {
        "date": "2026-04-01",
        "percentage": 0.1,
        "label": "Abr/2026 (+10% · Lei nº 18.441/2026)",
        "status": "promulgated",
        "vetoed": false,
        "status_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2026/lei-18441-02.04.2026.html"
      }
    }$json$::jsonb),
    ('career_catalog', $json${
      "no_function_code": "0",
      "no_function_label": "Sem função",
      "cargo_labels": {
        "oficial": "Oficial PM",
        "praca_especial": "Aspirante e Aluno-Oficial",
        "praca": "Praça PM"
      }
    }$json$::jsonb),
    ('constitutional_ceiling_subcap', $json${
      "sphere": "estadual",
      "power_scope": "executivo",
      "versions": [
        {
          "valid_from": "2025-07-01",
          "valid_to": "2025-12-31",
          "amount": 36301.53,
          "label": "Subsídio do Governador (Lei nº 18.152/2025)",
          "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/compilacao-lei-18152-02.06.2025.html"
        },
        {
          "valid_from": "2026-01-01",
          "valid_to": null,
          "amount": 36301.53,
          "label": "Subsídio do Governador (Lei nº 18.385/2025; 2027 a conferir)",
          "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/lei-18385-23.12.2025.html"
        }
      ]
    }$json$::jsonb)
  ) AS entries(config_key, config_value) LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.power_config
      WHERE power_name = 'MILITAR_SP' AND config_key = item.config_key AND valid_to IS NULL
    ) THEN
      INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
      VALUES ('MILITAR_SP', item.config_key, item.config_value, DATE '2025-07-01', NULL);
    END IF;
  END LOOP;
END
$pmsp_power$;

INSERT INTO public.org_config (
  org_slug, org_name, short_name, power_name, sphere, branch, status, description, display_order, configuration
)
VALUES (
  'pm-sp', 'Polícia Militar do Estado de São Paulo', 'PM-SP', 'MILITAR_SP', 'estadual', 'estadual',
  'coming_soon', 'Militares da ativa da Polícia Militar do Estado de São Paulo (LC nº 731/1993 e Lei nº 18.441/2026). Simulador em preparação.', 1000, '{}'::jsonb
)
ON CONFLICT (org_slug) DO NOTHING;

COMMIT;
