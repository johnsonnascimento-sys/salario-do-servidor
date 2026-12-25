-- PMESP, Fase 3, grupo 2: jeton, abono de permanência, viagem internacional, margem consignável e aviso de promoção a Cabo.
-- Jeton: Decreto-Lei nº 162/1969, arts. 2º e 4º; LC nº 1.080/2008, art. 43, I.
-- Abono de permanência: LC nº 1.354/2020, art. 28; TJSP, PUIL nº 0000132-75.2023.8.26.9015; STJ, Tema 424. Só com título informado.
-- Margem: Decretos nº 60.435/2014, 61.750/2015, 61.948/2016 e 66.622/2022. Indicador, sem desconto.
-- Promoção: Lei nº 18.442/2026, art. 8º, VI, "b", e art. 4º das Disposições Transitórias. Só avisa.
-- NÃO altera abate_teto_activation. Reaplicar não muda nada nem desfaz edição posterior.

BEGIN;

UPDATE public.power_config
SET config_value = config_value || $group2${
  "session_fee": {
    "label": "Jeton",
    "versions": [{
      "valid_from": "2025-07-01", "valid_to": null,
      "groups": [
        { "code": "especial", "label": "Grupo Especial", "coefficient": 0.70 },
        { "code": "A", "label": "Grupo A", "coefficient": 0.55 },
        { "code": "B", "label": "Grupo B", "coefficient": 0.45 },
        { "code": "C", "label": "Grupo C", "coefficient": 0.30 },
        { "code": "D", "label": "Grupo D", "coefficient": 0.20 }
      ],
      "max_monthly_sessions": 9,
      "limit_source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto.lei/1969/compilacao-decreto.lei-162-18.11.1969.html",
      "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2008/compilacao-lei.complementar-1080-17.12.2008.html"
    }]
  },
  "permanence_allowance": {
    "label": "Abono de permanência",
    "versions": [{
      "valid_from": "2025-07-01", "valid_to": null,
      "reflex_source": "https://www.tjsp.jus.br/NugepNac/Precedentes/EntendimentosFirmadosView?codigoNoticia=99407&pagina=1",
      "tax_source": "https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=424&cod_tema_final=424",
      "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2020/compilacao-lei.complementar-1354-06.03.2020.html"
    }]
  },
  "international_travel": {
    "label": "Viagem internacional",
    "versions": [{
      "valid_from": "2025-07-01", "valid_to": null,
      "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2009/decreto-53980-29.01.2009.html"
    }]
  },
  "consignable_margin": {
    "label": "Margem consignável",
    "versions": [{
      "valid_from": "2025-07-01", "valid_to": null,
      "limits": [
        { "code": "geral", "label": "Empréstimos e demais consignações", "rate": 0.35, "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2015/decreto-61750-23.12.2015.html" },
        { "code": "cartao_credito", "label": "Cartão de crédito consignado", "rate": 0.05, "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2016/decreto-61948-28.04.2016.html" },
        { "code": "cartao_beneficio", "label": "Cartão de benefício consignado", "rate": 0.15, "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2022/decreto-66622-31.03.2022.html",
          "note": "O decreto fala em 15% da margem consignável. Usei 15% da base. Confira o limite no sistema de consignação." }
      ],
      "optional_parcels": ["insalubridade", "pro_labore", "representacao", "compensacao_organica"],
      "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2014/compilacao-decreto-60435-13.05.2014.html"
    }]
  },
  "promotion_notice": {
    "label": "Promoção a Cabo",
    "cargo": "praca",
    "from_padrao": "Soldado",
    "to_padrao": "Cabo",
    "min_years": 5,
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2026/lei-18442-02.04.2026.html",
    "schedule": [
      { "admitted_until_year": 2014, "promotes_on": "2026-12-15" },
      { "admitted_until_year": 2015, "promotes_on": "2027-04-21" },
      { "admitted_until_year": 2016, "promotes_on": "2027-07-09" },
      { "admitted_until_year": 2017, "promotes_on": "2027-09-07" },
      { "admitted_until_year": 2018, "promotes_on": "2027-12-15" },
      { "admitted_until_year": 2019, "promotes_on": "2028-04-21" },
      { "admitted_until_year": 2021, "promotes_on": "2028-07-09" },
      { "admitted_until_year": 2022, "promotes_on": "2028-09-07" },
      { "admitted_until_year": 2023, "promotes_on": "2028-12-15" }
    ]
  }
}$group2$::jsonb
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND NOT config_value ?| ARRAY['session_fee', 'permanence_allowance', 'international_travel', 'consignable_margin', 'promotion_notice'];

UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{versions,0,rubrics}', (config_value#>'{versions,0,rubrics}') || $ceiling_g2${
  "jeton": { "kind": "pending", "provision": "Decreto-Lei nº 162/1969: enquadramento no teto a conferir" },
  "abonoPermanencia": { "kind": "pending", "provision": "LC nº 1.354/2020, art. 28: enquadramento no teto a conferir" },
  "viagemInternacional": { "kind": "excluded", "provision": "CF, art. 37, § 11 (indenização)" }
}$ceiling_g2$::jsonb)
WHERE power_name = 'MILITAR_SP' AND config_key = 'abate_teto_rules' AND valid_to IS NULL
  AND NOT (config_value#>'{versions,0,rubrics}') ? 'jeton';

INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($json$[
  {
    "issuer": "Estado de São Paulo", "kind": "Decreto-Lei", "number": "162", "year": "1969",
    "summary": "Gratificação por sessão de órgãos de deliberação coletiva (jeton).",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto.lei/1969/compilacao-decreto.lei-162-18.11.1969.html",
    "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-25",
    "notes": "Coeficientes atuais do art. 2º na redação da LC nº 1.080/2008, art. 43, I. Texto lido na Alesp.", "archived": false, "relations": [],
    "applications": [{
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5011", "org": "pmesp", "subject": "Jeton",
      "rule": "UBV × coeficiente do grupo, por sessão, até 9 por mês", "provision": "Arts. 2º e 4º", "from": "", "to": "",
      "impact": "Crédito com IRRF. Previdência, CBPM, 13º, férias e teto a conferir.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militarySessionFee.ts; tests/pmSpFase3Grupo2.test.ts"
    }]
  },
  {
    "issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.080", "year": "2008",
    "summary": "Plano geral de cargos e valores do jeton.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2008/compilacao-lei.complementar-1080-17.12.2008.html",
    "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-25",
    "notes": "Só o art. 43, I, interessa à folha da PMESP. Texto lido na Alesp.", "archived": false, "relations": [],
    "applications": [{
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5012", "org": "pmesp", "subject": "Jeton",
      "rule": "Coeficientes de 0,70, 0,55, 0,45, 0,30 e 0,20 da UBV", "provision": "Art. 43, I", "from": "", "to": "",
      "impact": "Valor por sessão de cada grupo.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militarySessionFee.ts; tests/pmSpFase3Grupo2.test.ts"
    }]
  },
  {
    "issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.354", "year": "2020",
    "summary": "Regime próprio de previdência dos servidores estaduais e abono de permanência.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2020/compilacao-lei.complementar-1354-06.03.2020.html",
    "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-25",
    "notes": "O art. 28 fala em servidor titular de cargo efetivo e não cita o militar. Texto lido na Alesp.", "archived": false, "relations": [],
    "applications": [{
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5013", "org": "pmesp", "subject": "Abono de permanência",
      "rule": "Só com decisão judicial ou ato de concessão, até o valor da contribuição", "provision": "Art. 28", "from": "", "to": "",
      "impact": "Crédito com IRRF. Entra na base do 13º, do terço e da licença-prêmio pelo entendimento do TJSP, com opção de retirar. Enquadramento no teto a conferir.",
      "status": "review",
      "evidence": "src/services/agency/engine/modules/militaryPermanence.ts; tests/pmSpFase3Grupo2.test.ts"
    }]
  },
  {
    "issuer": "Estado de São Paulo", "kind": "Decreto", "number": "60.435", "year": "2014",
    "summary": "Consignações em folha de servidores civis e militares.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2014/compilacao-decreto-60435-13.05.2014.html",
    "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-25",
    "notes": "Percentual de 35% e cartão de 5% pelos Decretos nº 61.750/2015 e 61.948/2016. Texto lido na Alesp.", "archived": false, "relations": [],
    "applications": [{
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5014", "org": "pmesp", "subject": "Margem consignável",
      "rule": "35% das parcelas permanentes, menos os descontos obrigatórios, mais 5% para cartão de crédito", "provision": "Arts. 2º e 3º", "from": "", "to": "",
      "impact": "Só indicador, sem desconto. Insalubridade, pro labore, representação e compensação orgânica entram por escolha.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryConsignableMargin.ts; tests/pmSpFase3Grupo2.test.ts"
    }]
  },
  {
    "issuer": "Estado de São Paulo", "kind": "Decreto", "number": "66.622", "year": "2022",
    "summary": "Cartão de benefício consignado.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2022/decreto-66622-31.03.2022.html",
    "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-25",
    "notes": "O texto fala em 15% da margem consignável. A simulação usa 15% da base, com aviso. Texto lido na Alesp.", "archived": false, "relations": [],
    "applications": [{
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5015", "org": "pmesp", "subject": "Margem consignável",
      "rule": "Até 15% para cartão de benefício", "provision": "Art. 1º", "from": "", "to": "",
      "impact": "Só indicador, sem desconto. Base dos 15% a conferir.",
      "status": "review",
      "evidence": "src/services/agency/engine/modules/militaryConsignableMargin.ts; tests/pmSpFase3Grupo2.test.ts"
    }]
  }
]$json$::jsonb) AS act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts AS existing
  WHERE existing.document->>'kind' = act->>'kind' AND existing.document->>'number' = act->>'number'
    AND existing.document->>'year' = act->>'year'
)
ON CONFLICT DO NOTHING;

-- Aviso de promoção: novo vínculo na Lei nº 18.442/2026, já cadastrada.
UPDATE public.normative_acts
SET document = document || jsonb_build_object('checkedOn', '2026-12-25', 'applications', (document->'applications') || $promotion$[{
      "id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5016", "org": "pmesp", "subject": "Promoção a Cabo",
      "rule": "Soldado com mais de 5 anos de efetivo exercício, em datas escalonadas pelo ano de ingresso", "provision": "Art. 8º, VI, \"b\"; Disposições Transitórias, art. 4º", "from": "", "to": "",
      "impact": "Só aviso em Dados básicos. A graduação não muda sozinha.",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryPromotionNotice.ts; tests/pmSpFase3Grupo2.test.ts"
    }]$promotion$::jsonb),
    revision = revision + 1, updated_at = now()
WHERE document->>'kind' = 'Lei' AND document->>'number' = '18.442' AND document->>'year' = '2026'
  AND NOT document->'applications' @> '[{"id": "c2a7d1b3-7a1f-4b66-8d2e-3a3e6c8b5016"}]';

COMMIT;
