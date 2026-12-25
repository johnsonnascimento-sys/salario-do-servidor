-- PM-SP, Fase 2: CBPM no 13º e no terço, IRRF de bancas e comissões e tabela de representação do MPSP.
-- P-05: LC nº 644/1989, art. 10; Decreto nº 42.564/1997, art. 3º (cada parcela, até 31/12/2025); Decreto nº 70.310/2025, arts. 1º, II, e 5º (dezembro).
-- P-06: Decreto nº 29.439/1988, art. 8º (Títulos II e III da Lei nº 452/1974); LC nº 1.013/2007, arts. 7º, § 1º, item 8, e 9º (terço fora da previdência).
-- P-04: Decreto nº 38.542/1994, art. 4º; Lei nº 7.713/1988, art. 3º, § 4º.
-- P-02: Resolução nº 2.351/2026-PGJ, republicada no DOE de 05/10/2026, com efeitos desde 01/08/2026.
-- NÃO altera abate_teto_activation. Reaplicar não muda o cadastro nem duplica vínculos.

BEGIN;

-- CBPM no 13º: em cada parcela até 2025 e só no acerto desde 2026. A alíquota continua em medical_assistance.
UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{thirteenth,versions}', (
  SELECT jsonb_agg(version || $medical_13${
      "medical_withheld": true,
      "medical_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1989/compilacao-lei.complementar-644-26.12.1989.html"
    }$medical_13$::jsonb || jsonb_build_object('advance_medical_withheld', version->'advance_pension_withheld') ORDER BY position)
  FROM jsonb_array_elements(config_value#>'{thirteenth,versions}') WITH ORDINALITY AS list(version, position)))
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND jsonb_path_query_array(config_value, '$.thirteenth.versions[*].valid_from') = '["2025-07-01", "2026-01-01"]'::jsonb
  AND NOT jsonb_path_exists(config_value, '$.thirteenth.versions[*].medical_withheld');

-- CBPM no terço de férias, sem previdência.
UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{vacation,versions,0}', (config_value#>'{vacation,versions,0}') || $vacation_medical${
    "medical_withheld": true,
    "pension_exclusion_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2007/compilacao-lei.complementar-1013-06.07.2007.html"
  }$vacation_medical$::jsonb)
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND jsonb_array_length(config_value#>'{vacation,versions}') = 1
  AND NOT jsonb_path_exists(config_value, '$.vacation.versions[*].medical_withheld');

-- Bancas e comissões no IRRF do mês.
UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{teaching_and_exams,versions,0}', (config_value#>'{teaching_and_exams,versions,0}') || $exam_tax${
    "exam_taxable": true,
    "exam_tax_source": "https://www.planalto.gov.br/ccivil_03/leis/l7713.htm"
  }$exam_tax$::jsonb)
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND jsonb_array_length(config_value#>'{teaching_and_exams,versions}') = 1
  AND NOT jsonb_path_exists(config_value, '$.teaching_and_exams.versions[*].exam_taxable');

-- Tabela do MPSP desde 08/2026 e outros órgãos do Estado por valor informado.
UPDATE public.power_config
SET config_value = jsonb_set(config_value, '{representation_gratification}', (config_value->'representation_gratification') || $representation_f2${
    "mpsp": {
      "label": "Assessoria Policial Militar — MPSP",
      "automatic_table_suspended": false,
      "source": "https://doe.sp.gov.br/executivo/ministerio-publico/resolucao-n-2351-2026-pgj-de-11-de-setembro-de-2026-202610021142112202179196",
      "versions": [
        {
          "valid_from": "2026-08-01",
          "valid_to": null,
          "coefficients_by_padrao": {
            "Tenente-Coronel": 67.06,
            "Major": 63.85,
            "Capitão": 59.97,
            "Subtenente": 30.12,
            "1º Sargento": 30.12,
            "2º Sargento": 30.12,
            "3º Sargento": 30.12,
            "Cabo": 27.75,
            "Soldado": 27.75
          },
          "source": "https://doe.sp.gov.br/executivo/ministerio-publico/resolucao-n-2351-2026-pgj-de-11-de-setembro-de-2026-202610021142112202179196"
        }
      ]
    },
    "other_state": {
      "label": "Gratificação de representação — outro órgão do Estado",
      "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/1974/compilacao-lei-452-02.10.1974.html"
    }
  }$representation_f2$::jsonb)
WHERE power_name = 'MILITAR_SP' AND config_key = 'military_payroll_rules' AND valid_to IS NULL
  AND config_value#>>'{representation_gratification,mpsp,automatic_table_suspended}' = 'true';

-- Vínculos já cadastrados: só os que ainda estão em revisão.
WITH patches AS (
  SELECT item->>'id' AS id, item - 'id' AS patch FROM jsonb_array_elements($json$[
    {
      "id": "5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c6004", "status": "implemented",
      "rule": "Desconto da CBPM (2%) sobre o 13º de quem contribui",
      "impact": "Retido no acerto, menos o já descontado na 1ª parte. Pode ser retirado em Personalizar cálculo. A prática da folha continua a conferir (P-05).",
      "evidence": "supabase/migrations/20261225040000_pm_sp_fase2_contributions_and_representation.sql; tests/pmSpFase2.test.ts"
    },
    {
      "id": "5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c4002", "status": "implemented",
      "rule": "Contribuição à Caixa Beneficente (Lei nº 452/1974, Título III) sobre o terço",
      "impact": "CBPM de 2% sobre o terço de quem contribui, com opção de retirar. A previdência fica fora pela LC nº 1.013/2007. A prática da folha continua a conferir (P-06).",
      "evidence": "supabase/migrations/20261225040000_pm_sp_fase2_contributions_and_representation.sql; tests/pmSpFase2.test.ts"
    },
    {
      "id": "5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c7002", "status": "implemented",
      "impact": "Previdência e CBPM retidas só no acerto. Falta conferir em holerite se há retenção na 1ª parte.",
      "evidence": "src/services/agency/engine/modules/militaryThirteenth.ts; tests/pmSpEntrega4.test.ts; tests/pmSpFase2.test.ts"
    },
    {
      "id": "5b0f4c1e-8d0a-4c52-9a53-1f2b6a7c3001",
      "rule": "1ª parte de 50% da remuneração do mês anterior, com previdência e CBPM em cada parcela",
      "evidence": "src/services/agency/engine/modules/militaryThirteenth.ts; tests/pmSpEntrega4.test.ts; tests/pmSpFase2.test.ts"
    },
    {
      "id": "dcde0850-38da-5def-bc08-e3be80b0d9b8", "status": "implemented",
      "provision": "Art. 31, caput e § 3º",
      "impact": "Desconto de assistência médica de 2%, sem representações de qualquer natureza na base. Vale na folha mensal, no 13º e no terço.",
      "evidence": "src/services/agency/engine/modules/militaryPayroll.ts; tests/pmSpHolerite.test.ts; tests/pmSpFase2.test.ts"
    }
  ]$json$::jsonb) AS item
), targets AS (
  SELECT act.id AS act_id, jsonb_agg(CASE WHEN patches.id IS NOT NULL AND item->>'status' = 'review' THEN item || patches.patch ELSE item END ORDER BY position) AS applications
  FROM public.normative_acts AS act
  CROSS JOIN LATERAL jsonb_array_elements(act.document->'applications') WITH ORDINALITY AS list(item, position)
  LEFT JOIN patches ON patches.id = item->>'id'
  GROUP BY act.id
)
UPDATE public.normative_acts AS act
SET document = act.document || jsonb_build_object('applications', targets.applications, 'checkedOn', '2026-12-25'),
    revision = act.revision + 1, updated_at = now()
FROM targets
WHERE targets.act_id = act.id AND targets.applications IS DISTINCT FROM act.document->'applications';

-- Lei nº 7.713/1988 já cadastrada: acrescenta o vínculo da PM-SP.
UPDATE public.normative_acts
SET document = document || jsonb_build_object('applications', (document->'applications') || $json$[{
      "id": "b1f6c0a2-6f0e-4a55-9c1d-2f2d5b7a4001", "org": "pm-sp", "subject": "IRRF",
      "rule": "A tributação independe da denominação dos rendimentos", "provision": "Art. 3º, § 4º", "from": "", "to": "",
      "impact": "Bancas e comissões examinadoras entram no IRRF do mês. A prática da folha continua a conferir (P-04).",
      "status": "implemented",
      "evidence": "supabase/migrations/20261225040000_pm_sp_fase2_contributions_and_representation.sql; tests/pmSpFase2.test.ts"
    }]$json$::jsonb),
    revision = revision + 1, updated_at = now()
WHERE document->>'issuer' = 'União' AND document->>'kind' = 'Lei' AND document->>'number' = '7.713' AND document->>'year' = '1988'
  AND NOT document->'applications' @> '[{"id":"b1f6c0a2-6f0e-4a55-9c1d-2f2d5b7a4001"}]'::jsonb;

INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($json$[
  {
    "issuer": "Estado de São Paulo", "kind": "Decreto", "number": "38.542", "year": "1994",
    "summary": "Honorários de aulas, bancas e comissões examinadoras da Polícia Militar.",
    "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/1994/decreto-38542-19.04.1994.html",
    "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-25",
    "notes": "Texto lido na Alesp. Data no Diário Oficial a conferir.", "archived": false, "relations": [],
    "applications": [{
      "id": "b1f6c0a2-6f0e-4a55-9c1d-2f2d5b7a4002", "org": "pm-sp", "subject": "Bancas e comissões",
      "rule": "A retribuição não se incorpora, e nenhuma vantagem incide sobre ela", "provision": "Art. 4º", "from": "", "to": "",
      "impact": "Sem quinquênio, sexta-parte e incorporação sobre bancas e comissões. Previdência, CBPM, 13º, férias e teto continuam a conferir (P-04).",
      "status": "implemented",
      "evidence": "src/services/agency/engine/modules/militaryTeachingAndExams.ts; tests/pmSpFase2.test.ts"
    }]
  },
  {
    "issuer": "Ministério Público do Estado de São Paulo", "kind": "Resolução", "number": "2.351/2026-PGJ", "year": "2026",
    "summary": "Gratificação de representação da Assessoria Policial Militar do MPSP em UBV.",
    "source": "https://doe.sp.gov.br/executivo/ministerio-publico/resolucao-n-2351-2026-pgj-de-11-de-setembro-de-2026-202610021142112202179196",
    "publication": "2026-10-05", "validFrom": "2026-08-01", "validTo": "", "checkedOn": "2026-12-25",
    "notes": "Republicada por incorreção no Diário Oficial de 05/10/2026: 59,97 UBVs para Capitão. Altera o Anexo III da Resolução nº 693/2011-PGJ.", "archived": false, "relations": [],
    "applications": [{
      "id": "b1f6c0a2-6f0e-4a55-9c1d-2f2d5b7a4003", "org": "pm-sp", "subject": "Representação no MPSP",
      "rule": "Coeficientes em UBV por função e posto", "provision": "Anexo", "from": "2026-08-01", "to": "",
      "impact": "Cálculo automático desde 08/2026 (encerra a P-02). Antes disso, e para posto fora do anexo, só por valor informado.",
      "status": "implemented",
      "evidence": "supabase/migrations/20261225040000_pm_sp_fase2_contributions_and_representation.sql; tests/pmSpFase2.test.ts"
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
