-- PM-SP, etapa 5: DEJEM (LC nº 1.227/2013, arts. 1º a 3º), Atividade Delegada (valor informado) e diária de alimentação (Decreto nº 64.744/2020).
-- Nenhuma das três entra na base de previdência, CBPM, IRRF, 13º ou férias. UFESP de 2027 a conferir no ato oficial.

BEGIN;

UPDATE public.power_config
SET config_value = config_value || $json${
  "reference_unit": {
    "label": "UFESP",
    "versions": [
      {
        "valid_from": "2026-01-01",
        "valid_to": "2026-12-31",
        "value": 38.42,
        "source": "https://legislacao.fazenda.sp.gov.br/Paginas/Comunicado-DICAR-88-de-2025.aspx"
      },
      {
        "valid_from": "2027-01-01",
        "valid_to": "2027-12-31",
        "value": 40.07,
        "pending_check": true,
        "source": "https://legislacao.fazenda.sp.gov.br/"
      }
    ]
  },
  "duty_shift": {
    "label": "DEJEM",
    "excluded_padroes": [
      "Aluno-Soldado"
    ],
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "units_by_cargo": {
          "oficial": 9.6,
          "praca_especial": 8,
          "praca": 8
        },
        "max_shifts": 10,
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2013/compilacao-lei.complementar-1227-19.12.2013.html"
      }
    ]
  },
  "delegated_activity": {
    "label": "Atividade Delegada",
    "excluded_padroes": [
      "Aluno-Soldado"
    ]
  },
  "meal_allowance": {
    "label": "Diária de alimentação",
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2020/decreto-64744-15.01.2020.html",
        "shifts": [
          {
            "code": "8-12",
            "label": "De 8 a menos de 12 horas",
            "units": 1,
            "max_shifts": 30
          },
          {
            "code": "12-18",
            "label": "De 12 a menos de 18 horas",
            "units": 2,
            "max_shifts": 15
          },
          {
            "code": "18-24",
            "label": "De 18 a 24 horas",
            "units": 3,
            "max_shifts": 10
          }
        ]
      }
    ]
  }
}$json$::jsonb
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND NOT config_value ? 'duty_shift';

COMMIT;
