-- PM-SP, etapa 4: 13º salário (LC nº 644/1989; Decreto nº 70.310/2025; LC nº 1.013/2007, art. 9º) e 1/3 de férias (CF, art. 7º, XVII).
-- A 1ª parte exclui insalubridade e pro labore, parcelas do art. 1º, § 2º, da LC nº 644/1989. 13º e terço sem CBPM.
-- Terço até o limite de isenção da Lei nº 15.270/2025: imposto zero, como na folha.

BEGIN;

UPDATE public.power_config
SET config_value = config_value || $json${
  "thirteenth": {
    "label": "13º salário",
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "advance_rate": 0.5,
        "advance_excludes_hazard": true,
        "advance_excludes_pro_labore": true,
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1989/compilacao-lei.complementar-644-26.12.1989.html"
      }
    ]
  },
  "vacation": {
    "label": "1/3 de férias",
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "divisor": 3,
        "zero_tax_up_to_exempt_income": true,
        "source": "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm"
      }
    ]
  }
}$json$::jsonb
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND NOT config_value ? 'thirteenth';

COMMIT;
