-- PMESP, Fase 4, grupo 2: reserva designada, acumulação de benefícios e benefícios à parte.
-- Reserva designada: Decreto-Lei nº 260/1970, art. 26-A, § 2º (redação da Lei nº 17.293/2020); Decreto nº 69.059/2024, art. 7º e Anexo II.
-- Acumulação: LC nº 1.013/2007, art. 8º, parágrafo único; EC nº 103/2019, art. 24. Salário mínimo: Decretos nº 12.342/2024 e 12.797/2025.
-- À parte, fora do líquido: LC nº 1.013/2007, arts. 4º e 6º; Lei nº 14.984/2013; Decreto nº 59.532/2013; Portaria MPS/MF nº 13/2026.
-- NÃO altera a folha da ativa nem abate_teto_activation. Reaplicar não muda nada nem desfaz edição posterior.

BEGIN;

UPDATE public.power_config
SET config_value = config_value || $group2${
  "benefit_accumulation": {
    "label": "Acumulação de benefícios",
    "reducible_statuses": [
      "pensao"
    ],
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "bands": [
          {
            "above": 0,
            "rate": 1
          },
          {
            "above": 1,
            "rate": 0.6
          },
          {
            "above": 2,
            "rate": 0.4
          },
          {
            "above": 3,
            "rate": 0.2
          },
          {
            "above": 4,
            "rate": 0.1
          }
        ],
        "reducer_source": "https://www2.camara.leg.br/legin/fed/emecon/2019/emendaconstitucional-103-12-novembro-2019-789412-publicacaooriginal-159409-pl.html",
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2007/compilacao-lei.complementar-1013-06.07.2007.html"
      }
    ]
  },
  "reserve_designation": {
    "label": "Reserva designada",
    "status": "reserva",
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "coefficients": [
          {
            "cargo": "oficial",
            "label": "Oficial",
            "coefficient": 4.0
          },
          {
            "cargo": "praca",
            "label": "Praça",
            "coefficient": 2.5
          }
        ],
        "max_monthly_days": 25,
        "vacation_days": 20,
        "law_source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto.lei/1970/compilacao-decreto.lei-260-29.05.1970.html",
        "tax_source": "https://www.planalto.gov.br/ccivil_03/leis/l7713compilada.htm",
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2024/decreto-69059-14.11.2024.html"
      }
    ]
  },
  "standalone_benefits": {
    "label": "Benefícios à parte",
    "excluded_statuses": [
      "pensao"
    ],
    "funeral": {
      "label": "Auxílio-funeral",
      "versions": [
        {
          "valid_from": "2025-07-01",
          "valid_to": null,
          "months": 1,
          "in_service_months": 2,
          "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2007/compilacao-lei.complementar-1013-06.07.2007.html"
        }
      ]
    },
    "indemnity": {
      "label": "Indenização por morte ou invalidez",
      "versions": [
        {
          "valid_from": "2025-07-01",
          "valid_to": null,
          "amount": 200000,
          "law_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2013/lei-14984-12.04.2013.html",
          "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2013/decreto-59532-13.09.2013.html"
        }
      ]
    },
    "family_allowance": {
      "label": "Salário-família",
      "max_age": 14,
      "law_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2007/compilacao-lei.complementar-1013-06.07.2007.html",
      "versions": [
        {
          "valid_from": "2025-01-01",
          "valid_to": "2025-12-31",
          "amount": 65.0,
          "income_limit": 1906.04,
          "source": "https://www.gov.br/inss/pt-br/direitos-e-deveres/salario-familia/valor-limite-para-direito-ao-salario-familia"
        },
        {
          "valid_from": "2026-01-01",
          "valid_to": "2026-12-31",
          "amount": 67.54,
          "income_limit": 1980.38,
          "source": "https://www.gov.br/inss/pt-br/direitos-e-deveres/salario-familia/valor-limite-para-direito-ao-salario-familia"
        }
      ]
    }
  }
}$group2$::jsonb
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND NOT config_value ?| ARRAY['benefit_accumulation', 'reserve_designation', 'standalone_benefits'];

UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{versions,0,rubrics}', (config_value#>'{versions,0,rubrics}') || $ceiling_f4${
  "reservaDesignada": {
    "kind": "pending",
    "provision": "Decreto nº 69.059/2024: enquadramento no teto a conferir"
  }
}$ceiling_f4$::jsonb)
WHERE power_name = 'MILITAR_SP' AND config_key = 'abate_teto_rules' AND valid_to IS NULL
  AND NOT (config_value#>'{versions,0,rubrics}') ? 'reservaDesignada';

INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
SELECT 'minimum_wage', $wage${
  "versions": [
    {
      "valid_from": "2025-01-01",
      "valid_to": "2025-12-31",
      "amount": 1518.0,
      "source": "https://www2.camara.leg.br/legin/fed/decret/2024/decreto-12342-30-dezembro-2024-796842-publicacaooriginal-173987-pe.html"
    },
    {
      "valid_from": "2026-01-01",
      "valid_to": "2026-12-31",
      "amount": 1621.0,
      "source": "https://www2.camara.leg.br/legin/fed/decret/2025/decreto-12797-23-dezembro-2025-798569-publicacaooriginal-177587-pe.html"
    }
  ]
}$wage$::jsonb, DATE '2026-12-25', NULL
WHERE NOT EXISTS (SELECT 1 FROM public.global_config WHERE config_key = 'minimum_wage');

INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($acts$[
  {
    "issuer": "Estado de São Paulo",
    "kind": "Decreto-Lei",
    "number": "260",
    "year": "1970",
    "summary": "Inatividade dos policiais militares e designação de militares da reserva.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto.lei/1970/compilacao-decreto.lei-260-29.05.1970.html",
    "publication": "",
    "validFrom": "",
    "validTo": "",
    "checkedOn": "2026-12-25",
    "notes": "Art. 26-A lido na Alesp. A Lei nº 17.293/2020 trocou o abono de um padrão por diária fixada em decreto.",
    "archived": false,
    "relations": [],
    "applications": [
      {
        "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5031",
        "org": "pmesp",
        "subject": "Reserva designada",
        "rule": "Férias e diária fixada em decreto, sem o antigo abono de um padrão",
        "provision": "Art. 26-A, § 2º",
        "from": "",
        "to": "",
        "impact": "Diária somada aos proventos da reserva.",
        "status": "implemented",
        "evidence": "src/services/agency/engine/modules/militaryReserveDesignation.ts; tests/pmSpFase4Grupo2.test.ts"
      }
    ]
  },
  {
    "issuer": "Estado de São Paulo",
    "kind": "Decreto",
    "number": "69.059",
    "year": "2024",
    "summary": "Regulamenta a designação de policiais militares da reserva.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2024/decreto-69059-14.11.2024.html",
    "publication": "",
    "validFrom": "",
    "validTo": "",
    "checkedOn": "2026-12-25",
    "notes": "Texto lido na Alesp. O decreto não diz se a diária é tributável.",
    "archived": false,
    "relations": [],
    "applications": [
      {
        "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5032",
        "org": "pmesp",
        "subject": "Reserva designada",
        "rule": "Diária de 4,0 UBV (oficiais) ou 2,5 UBV (praças), e férias com 1/3 sobre 20 diárias",
        "provision": "Art. 7º e Anexo II",
        "from": "",
        "to": "",
        "impact": "Diária no IRRF do mês, sem previdência, CBPM e 13º. IRRF e teto a conferir em holerite.",
        "status": "review",
        "evidence": "src/services/agency/engine/modules/militaryReserveDesignation.ts; tests/pmSpFase4Grupo2.test.ts"
      }
    ]
  },
  {
    "issuer": "Estado de São Paulo",
    "kind": "Lei",
    "number": "14.984",
    "year": "2013",
    "summary": "Indenização por morte ou invalidez em serviço.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2013/lei-14984-12.04.2013.html",
    "publication": "",
    "validFrom": "",
    "validTo": "",
    "checkedOn": "2026-12-25",
    "notes": "Texto lido na Alesp.",
    "archived": false,
    "relations": [],
    "applications": [
      {
        "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5033",
        "org": "pmesp",
        "subject": "Indenização por morte ou invalidez",
        "rule": "Até R$ 200.000,00, em serviço, no trajeto ou em razão da função",
        "provision": "Arts. 1º e 2º",
        "from": "",
        "to": "",
        "impact": "Cálculo à parte, fora do líquido.",
        "status": "implemented",
        "evidence": "src/services/agency/engine/modules/militaryStandaloneBenefits.ts; tests/pmSpFase4Grupo2.test.ts"
      }
    ]
  },
  {
    "issuer": "Estado de São Paulo",
    "kind": "Decreto",
    "number": "59.532",
    "year": "2013",
    "summary": "Regulamenta a indenização da Lei nº 14.984/2013.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2013/decreto-59532-13.09.2013.html",
    "publication": "",
    "validFrom": "",
    "validTo": "",
    "checkedOn": "2026-12-25",
    "notes": "Texto lido na Alesp. O grau de invalidez parcial segue a tabela da SUSEP e é informado pela pessoa.",
    "archived": false,
    "relations": [],
    "applications": [
      {
        "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5034",
        "org": "pmesp",
        "subject": "Indenização por morte ou invalidez",
        "rule": "R$ 200.000,00 por morte ou invalidez total, fração na parcial, menos o seguro recebido",
        "provision": "Art. 5º",
        "from": "",
        "to": "",
        "impact": "Cálculo à parte, fora do líquido.",
        "status": "implemented",
        "evidence": "src/services/agency/engine/modules/militaryStandaloneBenefits.ts; tests/pmSpFase4Grupo2.test.ts"
      }
    ]
  },
  {
    "issuer": "União",
    "kind": "Decreto",
    "number": "12.797",
    "year": "2025",
    "summary": "Salário mínimo de 2026: R$ 1.621,00.",
    "source": "https://www2.camara.leg.br/legin/fed/decret/2025/decreto-12797-23-dezembro-2025-798569-publicacaooriginal-177587-pe.html",
    "publication": "",
    "validFrom": "",
    "validTo": "",
    "checkedOn": "2026-12-25",
    "notes": "Texto lido na Câmara dos Deputados.",
    "archived": false,
    "relations": [],
    "applications": [
      {
        "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5035",
        "org": "pmesp",
        "subject": "Acumulação de benefícios",
        "rule": "Salário mínimo de 2026 nas faixas do redutor",
        "provision": "Art. 1º",
        "from": "",
        "to": "",
        "impact": "Valor em global_config.minimum_wage.",
        "status": "implemented",
        "evidence": "src/services/agency/engine/modules/militaryAccumulation.ts; tests/pmSpFase4Grupo2.test.ts"
      }
    ]
  },
  {
    "issuer": "União",
    "kind": "Decreto",
    "number": "12.342",
    "year": "2024",
    "summary": "Salário mínimo de 2025: R$ 1.518,00.",
    "source": "https://www2.camara.leg.br/legin/fed/decret/2024/decreto-12342-30-dezembro-2024-796842-publicacaooriginal-173987-pe.html",
    "publication": "",
    "validFrom": "",
    "validTo": "",
    "checkedOn": "2026-12-25",
    "notes": "Valor conferido em busca que cita as páginas da Câmara e do Planalto.",
    "archived": false,
    "relations": [],
    "applications": [
      {
        "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5036",
        "org": "pmesp",
        "subject": "Acumulação de benefícios",
        "rule": "Salário mínimo de 2025 nas faixas do redutor",
        "provision": "Art. 1º",
        "from": "",
        "to": "",
        "impact": "Valor em global_config.minimum_wage.",
        "status": "implemented",
        "evidence": "src/services/agency/engine/modules/militaryAccumulation.ts; tests/pmSpFase4Grupo2.test.ts"
      }
    ]
  }
]$acts$::jsonb) AS act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts AS existing
  WHERE existing.document->>'kind' = act->>'kind' AND existing.document->>'number' = act->>'number'
    AND existing.document->>'year' = act->>'year'
)
ON CONFLICT DO NOTHING;

-- Novos vínculos em normas já cadastradas. A LC nº 1.013/2007 recebe dois de uma vez.
UPDATE public.normative_acts AS act
SET document = act.document || jsonb_build_object('checkedOn', '2026-12-25', 'applications', (act.document->'applications') || added.items),
    revision = act.revision + 1, updated_at = now()
FROM (
  SELECT target.id, jsonb_agg(item->'application' ORDER BY item#>>'{application,id}') AS items
  FROM jsonb_array_elements($links$[
  {
    "kind": "Lei Complementar",
    "number": "1.013",
    "year": "2007",
    "application": {
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5037",
      "org": "pmesp",
      "subject": "Acumulação de benefícios",
      "rule": "Um só limite sem contribuição para a soma de aposentadorias e pensões",
      "provision": "Art. 8º, parágrafo único",
      "from": "",
      "to": "",
      "impact": "A pessoa informa o outro benefício e em qual holerite o limite é usado primeiro. A norma não diz.",
      "status": "review",
      "evidence": "src/services/agency/engine/modules/militaryAccumulation.ts; tests/pmSpFase4Grupo2.test.ts"
    }
  },
  {
    "kind": "Lei Complementar",
    "number": "1.013",
    "year": "2007",
    "application": {
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5038",
      "org": "pmesp",
      "subject": "Auxílio-funeral e salário-família",
      "rule": "Auxílio-funeral de 1 mês, ou 2 em serviço; salário-família pelo critério e valor do INSS",
      "provision": "Arts. 4º e 6º",
      "from": "",
      "to": "",
      "impact": "Cálculo à parte, fora do líquido.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryStandaloneBenefits.ts; tests/pmSpFase4Grupo2.test.ts"
    }
  },
  {
    "kind": "Emenda Constitucional",
    "number": "103",
    "year": "2019",
    "application": {
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5039",
      "org": "pmesp",
      "subject": "Acumulação de benefícios",
      "rule": "Benefício maior inteiro; do menor, 60%, 40%, 20% e 10% por faixas do salário mínimo",
      "provision": "Art. 24, §§ 1º a 4º",
      "from": "",
      "to": "",
      "impact": "Redutor sobre a pensão, só quando a pessoa confirma o caso. Parte até 1 salário mínimo mantida inteira.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryAccumulation.ts; tests/pmSpFase4Grupo2.test.ts"
    }
  },
  {
    "kind": "Portaria Interministerial",
    "number": "13",
    "year": "2026",
    "application": {
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5040",
      "org": "pmesp",
      "subject": "Salário-família",
      "rule": "R$ 67,54 por filho, para remuneração de até R$ 1.980,38",
      "provision": "Salário-família",
      "from": "",
      "to": "",
      "impact": "Cálculo à parte, fora do líquido. Valor conferido na página do INSS.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryStandaloneBenefits.ts; tests/pmSpFase4Grupo2.test.ts"
    }
  }
]$links$::jsonb) AS item
  JOIN public.normative_acts AS target
    ON target.document->>'kind' = item->>'kind' AND target.document->>'number' = item->>'number' AND target.document->>'year' = item->>'year'
  WHERE NOT target.document->'applications' @> jsonb_build_array(jsonb_build_object('id', item#>'{application,id}'))
  GROUP BY target.id
) AS added
WHERE act.id = added.id;

COMMIT;
