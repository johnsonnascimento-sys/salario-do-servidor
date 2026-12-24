-- PM-SP, Entrega 4: 13º salário por vigência e 1/3 de férias proporcional.
-- 1ª parte até 31/12/2025: Decreto nº 42.564/1997 (arts. 1º, I, e 3º: metade do mês anterior, previdência em cada parcela).
-- 1ª parte desde 01/01/2026: Decreto nº 70.310/2025 (art. 1º, I e II: metade das permanentes do mês anterior, descontos no acerto).
-- Base, variáveis e avos: LC nº 644/1989, arts. 1º a 3º. Férias: Decreto nº 29.439/1988, arts. 1º a 3º e 7º, I.
-- CBPM no 13º (P-05) e previdência e CBPM no terço (P-06) seguem sem desconto e sinalizadas pelo motor.

BEGIN;

UPDATE public.power_config
SET config_value = config_value || $entrega4${
  "thirteenth": {
    "label": "13º salário",
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": "2025-12-31",
        "advance_rate": 0.5,
        "advance_excludes_hazard": true,
        "advance_excludes_pro_labore": true,
        "advance_pension_withheld": true,
        "advance_pending": "Até 2025, o Decreto nº 42.564/1997 não dizia se insalubridade, pro labore e outras variáveis entravam na 1ª parte. A simulação usa só as parcelas permanentes.",
        "full_month_min_days": 15,
        "settlement_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1989/compilacao-lei.complementar-644-26.12.1989.html",
        "organic_compensation_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/lei.complementar-745-29.12.1993.html",
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/1997/decreto-42564-01.12.1997.html"
      },
      {
        "valid_from": "2026-01-01",
        "valid_to": null,
        "advance_rate": 0.5,
        "advance_excludes_hazard": true,
        "advance_excludes_pro_labore": true,
        "advance_pension_withheld": false,
        "advance_pending": "Previdência: retida só no acerto, sobre o 13º inteiro. O Decreto nº 70.310/2025 prevê os descontos em dezembro, mas falta conferir em holerite se há retenção na 1ª parte.",
        "full_month_min_days": 15,
        "settlement_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1989/compilacao-lei.complementar-644-26.12.1989.html",
        "organic_compensation_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/lei.complementar-745-29.12.1993.html",
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2025/decreto-70310-29.12.2025.html"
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
        "full_days": 30,
        "zero_tax_up_to_exempt_income": true,
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/1988/decreto-29439-28.12.1988.html"
      }
    ]
  }
}$entrega4$::jsonb
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL;

COMMIT;
