-- TJSP, subfase 11d: correções da revisão independente (src/docs/tjsp/revisao/DIVERGENCIAS.md), no poder 'JUDICIARIO_SP'.
-- V-08: Auxiliar e Oficial de Gabinete Judiciário exigem ensino médio (LC nº 1.111/2010, Anexo VII, Subanexo 2).
-- V-13: GDAC, Pesquisador e Estenotipista são não incorporadas e ficam fora da base padrão da SPPREV (Comunicado SGP nº 87/2025, item 7).
-- V-20: insalubridade entra na SPPREV de quem optou pela base ampliada (LC nº 1.012/2007, art. 8º, § 2º; Comunicado SGP nº 87/2025).
-- V-02: rubrica própria para a designação em substituição ou em cargo vago (011.001 e 011.002), que entra nos quinquênios e na
--       sexta-parte (tutorial da SGP sobre a folha). A substituição eventual fica como estava, sem esses códigos.
-- V-09: Oficial de Justiça que entrou antes da exigência de curso superior (LC nº 1.273/2015, arts. 1º e 4º e disposição transitória):
--       a exigência anterior fica no cargo, e a tela pergunta. A lei entrou em vigor três anos após a publicação, em 18/09/2018.
-- L-13: cargos que se extinguem na vacância (LC nº 1.111/2010, art. 38; Lei nº 18.373/2025, art. 1º, II), para o aviso do abono de
--       permanência (LC nº 1.354/2020, art. 28, § 6º, 1). Inclui a ficha da Lei nº 18.373/2025, A conferir.
-- V-06: rubrica da representação já incorporada (005.001), nos quinquênios e na sexta-parte (tutorial da SGP sobre a folha).
-- Troca só o valor antigo e só acrescenta o que falta: se o banco tiver outro valor, ele fica. O órgão continua coming_soon. Reaplicar não muda nada.

BEGIN;

UPDATE public.power_config AS cfg
SET config_value = jsonb_set(cfg.config_value, '{versions}', (
  SELECT jsonb_agg(jsonb_set(version.item, '{positions}', (
    SELECT jsonb_agg(CASE
      WHEN fix.value IS NOT NULL AND position.item->>'required_education' = fix.value->>'from'
        THEN jsonb_set(position.item, '{required_education}', fix.value->'to')
      ELSE COALESCE(added.fields, '{}'::jsonb) || position.item END ORDER BY position.ord)
    FROM jsonb_array_elements(version.item->'positions') WITH ORDINALITY AS position(item, ord)
    LEFT JOIN LATERAL (SELECT patch.value->'position_fields'->(position.item->>'id') AS fields) AS added ON true
    LEFT JOIN jsonb_array_elements(patch.value->'required_education') AS fix(value) ON fix.value->>'id' = position.item->>'id'
  )) ORDER BY version.ord)
  FROM jsonb_array_elements(cfg.config_value->'versions') WITH ORDINALITY AS version(item, ord)))
FROM (SELECT $tjsp_positions${
  "required_education": [
    {"id": "auxiliar_de_gabinete_judiciario", "from": "superior", "to": "medio"},
    {"id": "oficial_de_gabinete_judiciario", "from": "superior", "to": "medio"}
  ],
  "position_fields": {
    "oficial_de_justica": {
      "prior_requirement": {
        "education": "medio",
        "replaced_on": "2018-09-18",
        "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2015/lei.complementar-1273-17.09.2015.html"
      }
    },
    "auxiliar_de_administracao_publica_judiciario": {"extinction_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2010/compilacao-lei.complementar-1111-25.05.2010.html"},
    "executivo_publico_judiciario": {"extinction_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2010/compilacao-lei.complementar-1111-25.05.2010.html"},
    "auxiliar_de_saude_judiciario": {"extinction_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/lei-18373-23.12.2025.html"},
    "enfermeiro_judiciario": {"extinction_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/lei-18373-23.12.2025.html"},
    "medico_judiciario": {"extinction_source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/lei-18373-23.12.2025.html"}
  }
}$tjsp_positions$::jsonb AS value) AS patch
WHERE cfg.power_name = 'JUDICIARIO_SP' AND cfg.config_key = 'state_civil_positions' AND cfg.valid_to IS NULL;

UPDATE public.power_config AS cfg
SET config_value = cfg.config_value || jsonb_build_object(
  'rubrics', (
    SELECT jsonb_agg(CASE
      WHEN rubric.item#>fix.path = fix.value->'from' THEN jsonb_set(rubric.item, fix.path, fix.value->'to')
      ELSE rubric.item END ORDER BY rubric.ord)
    FROM jsonb_array_elements(cfg.config_value->'rubrics') WITH ORDINALITY AS rubric(item, ord)
    LEFT JOIN LATERAL (
      SELECT correction.value, string_to_array(correction.value->>'field', '.') AS path
      FROM jsonb_array_elements(patch.value->'corrections') AS correction(value)
      WHERE correction.value->>'id' = rubric.item->>'id') AS fix ON true
  ) || COALESCE((
    SELECT jsonb_agg(item) FROM jsonb_array_elements(patch.value->'rubrics') AS item
    WHERE NOT EXISTS (SELECT 1 FROM jsonb_array_elements(cfg.config_value->'rubrics') AS current WHERE current->>'id' = item->>'id')), '[]'::jsonb),
  'leave_cash', jsonb_set(cfg.config_value->'leave_cash', '{optional_rubrics}', (cfg.config_value#>'{leave_cash,optional_rubrics}') || COALESCE((
    SELECT jsonb_agg(item) FROM jsonb_array_elements(patch.value->'leave_cash_optional_rubrics') AS item
    WHERE NOT (cfg.config_value#>'{leave_cash,optional_rubrics}') @> jsonb_build_array(item)), '[]'::jsonb)))
FROM (SELECT $tjsp_rules${
  "corrections": [
    {"id": "gdac", "field": "bases.spprev", "from": "yes", "to": "option_off"},
    {"id": "pesquisador", "field": "bases.spprev", "from": "yes", "to": "option_off"},
    {"id": "estenotipista", "field": "bases.spprev", "from": "yes", "to": "option_off"},
    {"id": "insalubridade", "field": "bases.spprev", "from": "no", "to": "option_off"},
    {"id": "substituicao", "field": "code", "from": ["011.001", "011.002"], "to": []}
  ],
  "rubrics": [
    {
      "id": "designacao",
      "label": "Designação em substituição",
      "code": ["011.001", "011.002"],
      "nature": "nao_incorporada",
      "bases": {
        "qualification": "undecided",
        "service_time": "yes",
        "sixth_part": "yes",
        "spprev": "option_off",
        "iamspe": "yes",
        "irrf": "yes",
        "thirteenth": "average",
        "vacation": "option_off",
        "ceiling": "yes"
      },
      "pending": {
        "qualification": "T-11",
        "vacation": "T-11"
      }
    },
    {
      "id": "representacao_incorporada",
      "label": "Representação incorporada",
      "code": ["005.001"],
      "nature": "incorporada",
      "bases": {
        "qualification": "undecided",
        "service_time": "yes",
        "sixth_part": "yes",
        "spprev": "yes",
        "iamspe": "yes",
        "irrf": "yes",
        "thirteenth": "yes",
        "vacation": "yes",
        "ceiling": "yes"
      },
      "pending": {
        "qualification": "T-14"
      }
    }
  ],
  "leave_cash_optional_rubrics": ["designacao"]
}$tjsp_rules$::jsonb AS value) AS patch
WHERE cfg.power_name = 'JUDICIARIO_SP' AND cfg.config_key = 'state_civil_payroll_rules' AND cfg.valid_to IS NULL;

UPDATE public.power_config AS cfg
SET config_value = jsonb_set(cfg.config_value, '{versions}', (
  SELECT jsonb_agg(jsonb_set(version.item, '{rubrics}', patch.value || (version.item->'rubrics')) ORDER BY version.ord)
  FROM jsonb_array_elements(cfg.config_value->'versions') WITH ORDINALITY AS version(item, ord)))
FROM (SELECT $tjsp_ceiling${
  "designacao": {"kind": "monthly", "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, II, c"},
  "representacao_incorporada": {"kind": "monthly", "provision": "CE/SP, art. 115, XII; Resolução CNJ nº 14/2006, art. 2º, I"}
}$tjsp_ceiling$::jsonb AS value) AS patch
WHERE cfg.power_name = 'JUDICIARIO_SP' AND cfg.config_key = 'abate_teto_rules' AND cfg.valid_to IS NULL;

INSERT INTO public.normative_acts (document) VALUES ($tjsp_act${"issuer": "Estado de São Paulo", "kind": "Lei", "number": "18.373", "year": "2025", "summary": "Extinção dos cargos da área da saúde do Tribunal de Justiça.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/lei-18373-23.12.2025.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "5f0f9b0e-3a53-5c0a-9d0e-7c1a2f6b18d3", "org": "tjsp", "subject": "Cargos em extinção", "rule": "Auxiliar de Saúde, Enfermeiro e Médico Judiciário: os cargos providos se extinguem na vacância", "provision": "Art. 1º, II", "from": "", "to": "", "impact": "Aviso no abono de permanência.", "status": "review", "evidence": ""}], "relations": []}$tjsp_act$::jsonb)
ON CONFLICT DO NOTHING;

COMMIT;
