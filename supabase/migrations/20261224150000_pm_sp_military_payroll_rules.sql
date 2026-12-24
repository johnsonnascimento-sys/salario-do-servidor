-- PM-SP, etapa 2: regras da folha militar em power_config 'MILITAR_SP'.
-- Alíquota de 10,5% (Lei nº 13.954/2019) e base sobre a totalidade: decisão do produto, "A conferir" até holerite real.
-- Insalubridade: LC nº 432/1985; o valor de R$ 785,67 vem da folha pública (ato não localizado).

BEGIN;

INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
SELECT 'MILITAR_SP', 'military_payroll_rules', $json${
  "hazard_pay": {
    "label": "Adicional de insalubridade",
    "default_enabled": true,
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "amount": 785.67,
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1985/compilacao-lei.complementar-432-18.12.1985.html"
      }
    ]
  },
  "pension": {
    "label": "Previdência militar",
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "rate": 0.105,
        "source": "https://www2.camara.leg.br/legin/fed/lei/2019/lei-13954-16-dezembro-2019-789591-normaatualizada-pl.html"
      }
    ]
  },
  "medical_assistance": {
    "label": "Contribuição CBPM",
    "default_enabled": true,
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "rate": 0.02,
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/1974/compilacao-lei-452-02.10.1974.html"
      }
    ]
  }
}$json$::jsonb, DATE '2025-07-01', NULL
WHERE NOT EXISTS (
  SELECT 1 FROM public.power_config
  WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
);

COMMIT;
