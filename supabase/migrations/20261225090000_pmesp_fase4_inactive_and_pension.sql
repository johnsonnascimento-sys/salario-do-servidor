-- PMESP, Fase 4, grupo 1: reserva, reforma e pensão.
-- Previdência: LC nº 1.013/2007, arts. 8º e 9º. CBPM: Lei nº 452/1974, arts. 31, § 1º, e 32, IV.
-- Insalubridade nos proventos: LC nº 432/1985, art. 6º. 13º: LC nº 644/1989, art. 7º.
-- Imposto de Renda: Lei nº 7.713/1988, art. 6º, XIV, XV e XXI. Parcela mensal desde 04/2015 (Lei nº 13.149/2015).
-- NÃO altera a folha da ativa nem abate_teto_activation. Reaplicar não muda nada nem desfaz edição posterior.

BEGIN;

UPDATE public.power_config
SET config_value = config_value || $inactive${
  "inactive": {
    "label": "Situação funcional",
    "statuses": [
      {
        "code": "reserva",
        "label": "Reserva",
        "benefit_label": "Proventos da reserva",
        "illness_note": "Imposto de Renda: a Lei nº 7.713/1988, art. 6º, XIV, fala em reforma, e não em reserva. Só mantenha a isenção por doença grave se ela já foi reconhecida."
      },
      {
        "code": "reforma",
        "label": "Reforma",
        "benefit_label": "Proventos da reforma"
      },
      {
        "code": "pensao",
        "label": "Pensionista",
        "benefit_label": "Pensão militar",
        "informed_only": true,
        "medical_rate": 0.01,
        "medical_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/1974/compilacao-lei-452-02.10.1974.html"
      }
    ],
    "versions": [
      {
        "valid_from": "2025-07-01",
        "valid_to": null,
        "pension_rate": 0.11,
        "hazard_full_months": 60,
        "hazard_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1985/compilacao-lei.complementar-432-18.12.1985.html",
        "pending": "Previdência militar: 11% sobre o que passa do teto do INSS, conforme a LC nº 1.013/2007, art. 8º. Ainda não há holerite de inativo ou pensionista para conferir, e a folha da ativa desconta 10,5%.",
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2007/compilacao-lei.complementar-1013-06.07.2007.html"
      }
    ]
  }
}$inactive$::jsonb
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND NOT config_value ? 'inactive';

INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
SELECT 'retirement_tax_exemption', $exemption${
  "versions": [
    {
      "valid_from": "2015-04-01",
      "valid_to": null,
      "min_age": 65,
      "monthly_amount": 1903.98,
      "source": "https://www.planalto.gov.br/ccivil_03/leis/l7713compilada.htm"
    }
  ]
}$exemption$::jsonb, DATE '2026-12-25', NULL
WHERE NOT EXISTS (SELECT 1 FROM public.global_config WHERE config_key = 'retirement_tax_exemption');

-- Novos vínculos em normas já cadastradas.
UPDATE public.normative_acts AS act
SET document = act.document || jsonb_build_object('checkedOn', '2026-12-25', 'applications', (act.document->'applications') || jsonb_build_array(item->'application')),
    revision = act.revision + 1, updated_at = now()
FROM jsonb_array_elements($links$[
  {
    "kind": "Lei Complementar",
    "number": "1.013",
    "year": "2007",
    "application": {
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5021",
      "org": "pmesp",
      "subject": "Previdência de inativos e pensionistas",
      "rule": "11% sobre a parcela de proventos e pensões acima do teto do RGPS, também no 13º",
      "provision": "Arts. 8º e 9º",
      "from": "",
      "to": "",
      "impact": "Desconto da reserva, da reforma e da pensão. Falta conferir em holerite se a folha usa 11%. Quem acumula benefícios não é calculado.",
      "status": "review",
      "evidence": "src/services/agency/engine/modules/militaryInactive.ts; tests/pmSpFase4Grupo1.test.ts"
    }
  },
  {
    "kind": "Lei Complementar",
    "number": "432",
    "year": "1985",
    "application": {
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5022",
      "org": "pmesp",
      "subject": "Insalubridade nos proventos",
      "rule": "1/60 por mês com o adicional, nos 60 meses anteriores",
      "provision": "Art. 6º",
      "from": "",
      "to": "",
      "impact": "Proporção informada pela pessoa. Sem os meses, entra inteira, com aviso.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryInactive.ts; tests/pmSpFase4Grupo1.test.ts"
    }
  },
  {
    "kind": "Lei",
    "number": "452",
    "year": "1974",
    "application": {
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5023",
      "org": "pmesp",
      "subject": "CBPM de inativos e pensionistas",
      "rule": "2% dos proventos e 1% da pensão",
      "provision": "Arts. 31, § 1º, e 32, IV",
      "from": "",
      "to": "",
      "impact": "Alíquota conforme a situação, no mês e no 13º.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryInactive.ts; tests/pmSpFase4Grupo1.test.ts"
    }
  },
  {
    "kind": "Lei Complementar",
    "number": "644",
    "year": "1989",
    "application": {
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5024",
      "org": "pmesp",
      "subject": "13º de inativos e pensionistas",
      "rule": "13º sobre os proventos ou a pensão de dezembro",
      "provision": "Arts. 1º e 7º",
      "from": "",
      "to": "",
      "impact": "A insalubridade dos proventos entra como parcela permanente. A conta supõe a mesma situação o ano inteiro.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryInactive.ts; tests/pmSpFase4Grupo1.test.ts"
    }
  },
  {
    "kind": "Lei",
    "number": "7.713",
    "year": "1988",
    "application": {
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5025",
      "org": "pmesp",
      "subject": "Isenção de proventos e pensão",
      "rule": "Parcela mensal a partir de 65 anos e isenção por doença grave ou acidente em serviço",
      "provision": "Art. 6º, XIV, XV e XXI",
      "from": "",
      "to": "",
      "impact": "Só proventos e pensão, no mês e no 13º. Créditos avulsos continuam tributados. Para a reserva, a isenção por doença grave sai com aviso.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryInactive.ts; tests/pmSpFase4Grupo1.test.ts"
    }
  }
]$links$::jsonb) AS item
WHERE act.document->>'kind' = item->>'kind' AND act.document->>'number' = item->>'number' AND act.document->>'year' = item->>'year'
  AND NOT act.document->'applications' @> jsonb_build_array(jsonb_build_object('id', item#>'{application,id}'));

COMMIT;
