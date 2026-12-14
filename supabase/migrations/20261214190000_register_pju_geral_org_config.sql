-- Registra o órgão PJU — Regra geral (pju-geral) na tabela org_config de forma idempotente.
-- Carreira comum do PJU (Lei nº 11.416/2006 e Lei nº 15.293/2025) e regras federais gerais da Lei nº 8.112/1990.
INSERT INTO public.org_config (
  org_slug,
  org_name,
  short_name,
  power_name,
  sphere,
  branch,
  status,
  description,
  display_order,
  configuration
)
VALUES (
  'pju-geral',
  'Poder Judiciário da União — Regra geral',
  'PJU (Regra geral)',
  'PJU',
  'federal',
  'pju',
  'active',
  'Carreira comum do PJU (Lei nº 11.416/2006 e Lei nº 15.293/2025) e regras federais gerais da Lei nº 8.112/1990, sem verbas de regulamento local.',
  5,
  $cfg${
    "dailies_rules": {
      "enabled": false
    },
    "payroll_rules": {
      "overtime_month_hours": 200
    },
    "birth_allowance_rules": {
      "enabled": true,
      "versions": [
        {
          "valid_from": "2023-05-01",
          "valid_to": null,
          "additionalChildPercent": 50,
          "source": "Lei nº 8.112/1990, art. 196",
          "incidences": {
            "ir": false,
            "pss": false,
            "funpresp": false,
            "ceiling": false
          }
        }
      ]
    },
    "org_capabilities": {
      "dailies": {
        "enabled": false,
        "normProfile": "generic"
      },
      "overtime": {
        "defaultWeeklyHours": 40,
        "defaultDivisor": 200,
        "monthlyHourCap": 44,
        "normBadgePrefix": "Lei nº 8.112/1990, art. 73",
        "formulaLabel": "Fórmula padrão: (Jornada ÷ 6) × 30",
        "capNoticeRegular": "no limite mensal regulamentar (art. 74 da Lei nº 8.112/1990)",
        "helpNormReference": "art. 73 da Lei nº 8.112/1990",
        "nightOvertimeNormReference": "art. 75 da Lei nº 8.112/1990",
        "customWeeklyHoursLabel": "Outra jornada personalizada..."
      },
      "nightShiftHelp": {
        "normProfile": "generic"
      },
      "transportIndemnity": {
        "allowCommissionedAdHoc": false
      },
      "specialCompensation": {
        "gaactaAvailable": false,
        "historicalLicenseAvailable": false,
        "normativeProfile": "generic"
      },
      "occupationalPay": {
        "usesCjfCommissionReference": false,
        "insalubridadeNormBadge": "Lei nº 8.270/1991, art. 12",
        "dangerPayNormativeProfile": "generic"
      },
      "gecc": {
        "normativeProfile": "generic",
        "normBadge": "Decreto nº 11.069/2022 / Regulamento do órgão"
      },
      "birthAllowance": {
        "normativeProfile": "generic",
        "normBadge": "Lei nº 8.112/1990, art. 196"
      },
      "benefits": {
        "normativeProfile": "pju_generic",
        "showPjuJointOrdinances": true,
        "proportionalFoodLabelTag": "PJU"
      },
      "abateTeto": {
        "allowSubstitutionEstimate": false
      }
    }
  }$cfg$::jsonb
)
ON CONFLICT (org_slug) DO NOTHING;
