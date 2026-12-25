-- PM-SP, Fase 3, grupo 1: substituição, ajuda de custo e licença-prêmio em dinheiro.
-- Substituição: LC nº 731/1993, art. 4º; Decreto nº 39.169/1994.
-- Ajuda de custo: LC nº 731/1993, art. 5º; Decreto nº 39.168/1994.
-- Licença-prêmio em dinheiro: LC nº 857/1999, arts. 4º-A e 4º-B; Decreto nº 52.031/2007; Súmula 136 do STJ.
-- NÃO altera abate_teto_activation. Reaplicar não muda nada nem desfaz edição posterior.

BEGIN;

UPDATE public.power_config
SET config_value = config_value || $fase3${
  "substitution": {
    "label": "Substituição",
    "replaced_cargo": "oficial",
    "versions": [{
      "valid_from": "2025-07-01", "valid_to": null,
      "replaced_padroes": ["Capitão", "Major", "Tenente-Coronel", "Coronel", "Comandante-Geral"],
      "day_divisor": 30,
      "pension_default": false,
      "pension_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2007/compilacao-lei.complementar-1013-06.07.2007.html",
      "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/1994/decreto-39169-08.09.1994.html"
    }]
  },
  "relocation_allowance": {
    "label": "Ajuda de custo",
    "annual_limit_cargos": ["oficial"],
    "versions": [{
      "valid_from": "2025-07-01", "valid_to": null,
      "rates": { "above": 1, "between": 0.75, "below": 0.5 },
      "min_km": 50, "max_km": 150,
      "reasons": [
        { "code": "transferencia", "label": "transferência de OPM" },
        { "code": "classificacao", "label": "promoção, reversão, declaração de Aspirante ou conclusão de curso de formação" },
        { "code": "adicao", "label": "adição a outra OPM" },
        { "code": "cessacao_adicao", "label": "retorno à OPM de origem" },
        { "code": "curso", "label": "curso ou estágio", "min_days": 31 },
        { "code": "missao", "label": "missão policial militar", "min_days": 31 },
        { "code": "substituicao", "label": "substituição em outra OPM", "min_days": 30 },
        { "code": "mudanca_sede", "label": "mudança da sede da OPM" }
      ],
      "resort": { "label": "serviço operacional em estância turística", "rate": 0.25, "cargos": ["praca", "praca_especial"], "min_days": 31 },
      "tax_source": "https://www.planalto.gov.br/ccivil_03/leis/l7713.htm",
      "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/1994/decreto-39168-08.09.1994.html"
    }]
  },
  "leave_cash": {
    "label": "Licença-prêmio em dinheiro",
    "versions": [{
      "valid_from": "2025-07-01", "valid_to": null,
      "days": 30,
      "law_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1999/lei.complementar-857-20.05.1999.html",
      "tax_source": "https://scon.stj.jus.br/SCON/sumstj/toc.jsp?sumula=136.num.",
      "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2007/decreto-52031-03.08.2007.html"
    }]
  }
}$fase3$::jsonb
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND NOT config_value ?| ARRAY['substitution', 'relocation_allowance', 'leave_cash'];

UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{versions,0,rubrics}', (config_value#>'{versions,0,rubrics}') || $ceiling_f3${
  "substituicao": { "kind": "monthly", "provision": "CE/SP, art. 115, XII; LC nº 731/1993, art. 4º" },
  "ajudaCusto": { "kind": "excluded", "provision": "CF, art. 37, § 11; Decreto nº 39.168/1994" },
  "licencaPremioPecunia": { "kind": "excluded", "provision": "CF, art. 37, § 11; Decreto nº 52.031/2007, art. 3º (indenização)" }
}$ceiling_f3$::jsonb)
WHERE power_name = 'MILITAR_SP' AND config_key = 'abate_teto_rules' AND valid_to IS NULL
  AND NOT (config_value#>'{versions,0,rubrics}') ? 'substituicao';

INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($json$[
  {
    "issuer": "Estado de São Paulo", "kind": "Decreto", "number": "39.169", "year": "1994",
    "summary": "Substituição remunerada na Polícia Militar.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/1994/decreto-39169-08.09.1994.html",
    "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-25",
    "notes": "Regulamenta o art. 4º da LC nº 731/1993. Texto lido na Alesp, com a retificação do art. 4º. Data no Diário Oficial a conferir.", "archived": false, "relations": [],
    "applications": [{
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5001", "org": "pm-sp", "subject": "Substituição",
      "rule": "Diferença de padrão, RETP, tempo de serviço e pro labore, por dia, quando o substituído é Capitão ou superior", "provision": "Arts. 2º a 4º e 7º", "from": "", "to": "",
      "impact": "Crédito com IRRF e CBPM, sem previdência por padrão. Divisor de 30 dias e previdência a conferir em holerite.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militarySubstitution.ts; tests/pmSpFase3.test.ts"
    }]
  },
  {
    "issuer": "Estado de São Paulo", "kind": "Decreto", "number": "39.168", "year": "1994",
    "summary": "Ajuda de custo na Polícia Militar.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/1994/decreto-39168-08.09.1994.html",
    "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-25",
    "notes": "Regulamenta o art. 5º da LC nº 731/1993. Texto lido na Alesp. Data no Diário Oficial a conferir.", "archived": false, "relations": [],
    "applications": [{
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5002", "org": "pm-sp", "subject": "Ajuda de custo",
      "rule": "100%, 75% ou 50% do padrão pela distância; 25% para praça em estância", "provision": "Arts. 1º a 4º", "from": "", "to": "",
      "impact": "Sem previdência e CBPM. Isenta de IRRF na remoção entre municípios; a de estância entra no IRRF. Oficial: uma por ano.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryRelocation.ts; tests/pmSpFase3.test.ts"
    }]
  },
  {
    "issuer": "Estado de São Paulo", "kind": "Decreto", "number": "52.031", "year": "2007",
    "summary": "Conversão de 30 dias de licença-prêmio em dinheiro nas polícias.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2007/decreto-52031-03.08.2007.html",
    "publication": "", "validFrom": "2007-08-03", "validTo": "", "checkedOn": "2026-12-25",
    "notes": "Disciplina o art. 4º-A da LC nº 857/1999, incluído pela LC nº 989/2006. Texto lido na Alesp. Data no Diário Oficial a conferir.", "archived": false, "relations": [],
    "applications": [{
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5003", "org": "pm-sp", "subject": "Licença-prêmio em dinheiro",
      "rule": "Uma parcela de 30 dias por ano, igual à remuneração do mês de aniversário", "provision": "Arts. 2º e 3º", "from": "", "to": "",
      "impact": "Crédito indenizatório, sem IRRF (Súmula 136 do STJ), previdência e CBPM. Parcelas da remuneração a conferir em holerite.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryLeaveCash.ts; tests/pmSpFase3.test.ts"
    }]
  }
]$json$::jsonb) AS act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts AS existing
  WHERE existing.document->>'kind' = act->>'kind' AND existing.document->>'number' = act->>'number'
    AND existing.document->>'year' = act->>'year'
)
ON CONFLICT DO NOTHING;

COMMIT;
