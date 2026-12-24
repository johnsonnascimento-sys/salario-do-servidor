-- PM-SP, Entrega 2: Jornadas e alimentação.
-- Versiona UFESP e UBV separadamente, mantém pending_check: true na UFESP 2027 (P-07),
-- adiciona parâmetros de DEJEM (IRRF ordinário PUIL 022), Atividade Delegada (limites e Capital SP),
-- Auxílio-alimentação (LC nº 1.425/2025, arts. 7º e 9º, II) e teto combinado de 30 UFESPs/mês na
-- diária de alimentação (Decreto nº 64.744/2020, art. 3º, parágrafo único).
-- Mantém abate_teto_activation DESLIGADA e Pendência P-01 intacta.

BEGIN;

UPDATE public.power_config
SET config_value = jsonb_set(
  jsonb_set(
    jsonb_set(
      jsonb_set(
        jsonb_set(
          config_value,
          '{reference_unit}',
          $ref_unit${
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
                "pending_id": "P-07",
                "source": "https://doe.sp.gov.br/executivo/secretaria-da-fazenda-e-planejamento/comunicado-dicar-n-89-de-17-de-dezembro-de-2026-2026121711283431992366645"
              }
            ]
          }$ref_unit$::jsonb,
          true
        ),
        '{ubv_unit}',
        $ubv_unit${
          "label": "UBV",
          "versions": [
            {
              "valid_from": "2025-07-01",
              "valid_to": null,
              "value": 126.71,
              "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2025/lei.complementar-1425-02.06.2025.html"
            }
          ]
        }$ubv_unit$::jsonb,
        true
      ),
      '{duty_shift,versions,0}',
      (config_value->'duty_shift'->'versions'->0) || $duty_patch${
        "hours_per_shift": 8,
        "credit_window_months": 2,
        "irrf_default_taxable": true,
        "irrf_source": "https://portal.tjsp.jus.br/NugepNac/Precedentes/EntendimentosFirmadosView?codigoNoticia=95302&pagina=1",
        "irrf_note": "IRRF ordinário conforme PUIL 022/TJSP (sem SPPREV e sem CBPM). A ADI 7436 não decide diretamente o IR, e o rejulgamento do Órgão Especial do TJSP de 09/09/2026 tratou de validade formal sem isentar o imposto federal.",
        "allowed_leave_exceptions": ["licenca_premio"]
      }$duty_patch$::jsonb,
      true
    ),
    '{delegated_activity}',
    (config_value->'delegated_activity') || $delegated_patch${
      "max_daily_hours": 8,
      "max_monthly_hours": 80,
      "extended_max_daily_hours": 12,
      "extended_max_monthly_hours": 96,
      "capital_sp": {
        "municipality_code": "3550308",
        "municipality_label": "São Paulo (Capital)",
        "source": "https://legislacao.prefeitura.sp.gov.br/lei-18038-de-8-de-dezembro-de-2023",
        "units_by_cargo": {
          "oficial": 1.2,
          "praca_especial": 1.0,
          "praca": 1.0
        },
        "multipliers": {
          "comum": 1.0,
          "noturna": 1.2,
          "estrategica": 1.3,
          "simultanea": 1.5
        },
        "night_window": "22h–6h"
      }
    }$delegated_patch$::jsonb,
    true
  ),
  '{food_allowance}',
  $food_allowance${
    "label": "Auxílio-alimentação",
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "daily_value": 12.00,
        "income_limit_ufesp": 240,
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2025/lei.complementar-1425-02.06.2025.html"
      }
    ]
  }$food_allowance$::jsonb,
  true
)
WHERE power_name = 'MILITAR_SP'
  AND config_key = 'military_payroll_rules'
  AND valid_to IS NULL
  AND NOT (config_value ? 'ubv_unit');

UPDATE public.power_config
SET config_value = jsonb_set(
  config_value,
  '{meal_allowance,versions,0,max_monthly_units}',
  '30'::jsonb,
  true
)
WHERE power_name = 'MILITAR_SP'
  AND config_key = 'military_payroll_rules'
  AND valid_to IS NULL
  AND NOT (config_value->'meal_allowance'->'versions'->0 ? 'max_monthly_units');

COMMIT;
