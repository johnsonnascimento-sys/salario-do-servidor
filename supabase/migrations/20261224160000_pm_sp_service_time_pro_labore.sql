-- PM-SP, etapa 3: quinquênio, sexta-parte e pro labore (LC nº 731/1993, arts. 3º e 6º; CE, arts. 115, XVI, e 129).
-- Insalubridade fora do quinquênio por padrão (IRDR TJ-SP 0026477-31.2021.8.26.0000) e dentro da sexta-parte, como na folha.

BEGIN;

UPDATE public.power_config
SET config_value = config_value || $json${
  "service_time": {
    "label": "Quinquênio",
    "sixth_label": "Sexta-parte",
    "max_input_periods": 9,
    "hazard_in_base_default": false,
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "period_rate": 0.05,
        "sixth_min_periods": 4,
        "sixth_divisor": 6,
        "sixth_includes_hazard": true,
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/lei.complementar-731-26.10.1993.html"
      }
    ]
  },
  "pro_labore": {
    "label": "Gratificação pro labore",
    "cargos": [
      "oficial"
    ],
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "functions": [
          {
            "code": "casa_militar",
            "label": "Chefe da Casa Militar",
            "rate": 0.165
          },
          {
            "code": "assistencia_subcomando",
            "label": "Chefe de Assistência PM ou Subcomandante (CPM, CPI, CCB)",
            "rate": 0.124
          },
          {
            "code": "diretoria_cpa",
            "label": "Diretor, Subchefe do EM ou Comandante de CPA e equivalentes",
            "rate": 0.116
          },
          {
            "code": "batalhao_centro",
            "label": "Comandante de Batalhão, chefe de Centro ou de Seção e equivalentes",
            "rate": 0.083
          }
        ],
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/lei.complementar-731-26.10.1993.html"
      }
    ]
  }
}$json$::jsonb
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND NOT config_value ? 'service_time';

COMMIT;
