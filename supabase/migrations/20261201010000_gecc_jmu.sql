-- GECC JMU. Preserve unrelated rules and prior catalog reviews.
-- Coverage starts 2026-04-01 because the verified federal reference starts then.
-- This is simulator coverage, not the initial legal validity of the local acts.
-- Local: official consolidated ATN 31/2011, arts. 10–13,17–18; ATN 37/2013 annexes.
-- Federal: Portaria SGP/MGI 3.887/2026, arts. 2 and 4.
DO $gecc$
DECLARE
  proposed_reference jsonb := $reference${
  "versions": [
    {
      "valid_from": "2026-04-01",
      "valid_to": null,
      "amount": 32504.91,
      "source": "https://in.gov.br/web/dou/-/portaria-sgp/mgi-n-3.887-de-6-de-maio-de-2026-704094312",
      "publication_date": "2026-05-08"
    }
  ]
}$reference$::jsonb;
  proposed_rule jsonb := $rule${
  "enabled": true,
  "versions": [
    {
      "valid_from": "2026-04-01",
      "valid_to": null,
      "source": "https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/7020-ATN-000031_29-12-2011_STM_1.pdf",
      "minutesPerHour": 60,
      "planningMaxPercent": 30,
      "annualHoursLimit": 120,
      "exceptionalHoursLimit": 120,
      "activities": [
        {
          "id": "instrutoria_presencial",
          "label": "Instrutoria em ações presenciais",
          "kind": "course",
          "allowPlanning": true,
          "rates": {
            "medio": 1.6,
            "superior": 1.9,
            "especializacao": 2,
            "mestrado": 2.1,
            "doutorado": 2.2
          }
        },
        {
          "id": "tutoria_ead",
          "label": "Tutoria em educação a distância",
          "kind": "course",
          "allowPlanning": true,
          "rates": {
            "medio": 1,
            "superior": 1.15,
            "especializacao": 1.25,
            "mestrado": 1.35,
            "doutorado": 1.45
          }
        },
        {
          "id": "coordenacao_tecnica",
          "label": "Coordenação técnica",
          "kind": "course",
          "allowPlanning": true,
          "rates": {
            "medio": 1,
            "superior": 1.15,
            "especializacao": 1.25,
            "mestrado": 1.35,
            "doutorado": 1.45
          }
        },
        {
          "id": "coordenacao_pedagogica",
          "label": "Coordenação pedagógica",
          "kind": "course",
          "allowPlanning": true,
          "rates": {
            "medio": 1,
            "superior": 1.15,
            "especializacao": 1.25,
            "mestrado": 1.35,
            "doutorado": 1.45
          }
        },
        {
          "id": "material_didatico",
          "label": "Elaboração de material didático-pedagógico",
          "kind": "course",
          "allowPlanning": true,
          "rates": {
            "medio": 1,
            "superior": 1.15,
            "especializacao": 1.25,
            "mestrado": 1.35,
            "doutorado": 1.45
          }
        },
        {
          "id": "design_instrucional",
          "label": "Design instrucional",
          "kind": "course",
          "allowPlanning": true,
          "rates": {
            "medio": 1,
            "superior": 1.15,
            "especializacao": 1.25,
            "mestrado": 1.35,
            "doutorado": 1.45
          }
        },
        {
          "id": "exame_oral",
          "label": "Exame oral",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 1.65,
            "superior": 1.75,
            "especializacao": 1.85,
            "mestrado": 1.95,
            "doutorado": 2.05
          }
        },
        {
          "id": "analise_curricular",
          "label": "Análise curricular",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 0.8,
            "superior": 0.9,
            "especializacao": 1,
            "mestrado": 1.1,
            "doutorado": 1.2
          }
        },
        {
          "id": "correcao_discursiva",
          "label": "Correção de prova discursiva",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 1.4,
            "superior": 1.6,
            "especializacao": 1.8,
            "mestrado": 2,
            "doutorado": 2.2
          }
        },
        {
          "id": "elaboracao_questao",
          "label": "Elaboração de questão de prova",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 1.4,
            "superior": 1.6,
            "especializacao": 1.8,
            "mestrado": 2,
            "doutorado": 2.2
          }
        },
        {
          "id": "julgamento_recurso",
          "label": "Julgamento de recurso",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 1.4,
            "superior": 1.6,
            "especializacao": 1.8,
            "mestrado": 2,
            "doutorado": 2.2
          }
        },
        {
          "id": "logistica_planejamento",
          "label": "Logística — Planejamento",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 1.2,
            "superior": 1.2,
            "especializacao": 1.2,
            "mestrado": 1.2,
            "doutorado": 1.2
          }
        },
        {
          "id": "logistica_coordenacao",
          "label": "Logística — Coordenação",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 1.2,
            "superior": 1.2,
            "especializacao": 1.2,
            "mestrado": 1.2,
            "doutorado": 1.2
          }
        },
        {
          "id": "logistica_supervisao",
          "label": "Logística — Supervisão",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 0.9,
            "superior": 0.9,
            "especializacao": 0.9,
            "mestrado": 0.9,
            "doutorado": 0.9
          }
        },
        {
          "id": "logistica_execucao",
          "label": "Logística — Execução",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 0.75,
            "superior": 0.75,
            "especializacao": 0.75,
            "mestrado": 0.75,
            "doutorado": 0.75
          }
        },
        {
          "id": "aplicacao_provas",
          "label": "Aplicação de provas",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 0.45,
            "superior": 0.45,
            "especializacao": 0.45,
            "mestrado": 0.45,
            "doutorado": 0.45
          }
        },
        {
          "id": "fiscalizacao_provas",
          "label": "Fiscalização de provas",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 0.9,
            "superior": 0.9,
            "especializacao": 0.9,
            "mestrado": 0.9,
            "doutorado": 0.9
          }
        },
        {
          "id": "supervisao_provas",
          "label": "Supervisão de provas",
          "kind": "exam",
          "allowPlanning": false,
          "rates": {
            "medio": 1.2,
            "superior": 1.2,
            "especializacao": 1.2,
            "mestrado": 1.2,
            "doutorado": 1.2
          }
        }
      ],
      "educationLevels": [
        {
          "id": "medio",
          "label": "Nível médio"
        },
        {
          "id": "superior",
          "label": "Nível superior"
        },
        {
          "id": "especializacao",
          "label": "Pós-graduação lato sensu"
        },
        {
          "id": "mestrado",
          "label": "Mestrado"
        },
        {
          "id": "doutorado",
          "label": "Doutorado"
        }
      ],
      "incidences": {
        "ir": true,
        "pss": false,
        "funpresp": false,
        "ceiling": false
      }
    }
  ]
}$rule$::jsonb;
  current_value jsonb;
  current_count integer;
  target_org text;
  act jsonb;
  original_act_id uuid;
BEGIN
  LOCK TABLE public.global_config, public.org_config IN SHARE ROW EXCLUSIVE MODE;
  SELECT count(*) INTO current_count FROM public.global_config
    WHERE config_key = 'federal_max_basic_salary_reference' AND valid_to IS NULL;
  IF current_count > 1 THEN
    RAISE EXCEPTION 'Multiple active federal maximum basic salary references';
  ELSIF current_count = 1 THEN
    SELECT config_value INTO STRICT current_value FROM public.global_config
      WHERE config_key = 'federal_max_basic_salary_reference' AND valid_to IS NULL;
    IF current_value IS DISTINCT FROM proposed_reference THEN
      RAISE EXCEPTION 'Existing federal reference differs; preserve and review its history';
    END IF;
  ELSE
    IF EXISTS (SELECT 1 FROM public.global_config WHERE config_key = 'federal_max_basic_salary_reference') THEN
      RAISE EXCEPTION 'Historical federal reference has no active configuration';
    END IF;
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
      VALUES ('federal_max_basic_salary_reference', proposed_reference, DATE '2026-12-01', NULL);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.org_config WHERE org_slug = 'jmu') THEN
    RAISE EXCEPTION 'Register JMU before configuring GECC';
  END IF;
  FOR target_org IN SELECT org_slug FROM public.org_config WHERE org_slug IN ('jmu','stm') LOOP
    SELECT configuration->'gecc_rules' INTO current_value FROM public.org_config WHERE org_slug=target_org;
    IF current_value IS NOT NULL AND current_value IS DISTINCT FROM proposed_rule THEN
      RAISE EXCEPTION 'Existing GECC configuration for % differs; preserve its history', target_org;
    END IF;
    UPDATE public.org_config SET configuration=jsonb_set(coalesce(configuration,'{}'::jsonb),'{gecc_rules}',proposed_rule,true)
      WHERE org_slug=target_org AND current_value IS NULL;
  END LOOP;
  -- Catalog access was unavailable during preparation. Never replace an existing review.
  FOR act IN SELECT value FROM jsonb_array_elements($acts$[
  {
    "issuer": "STM",
    "kind": "Ato Normativo",
    "number": "31",
    "year": "2011",
    "summary": "Dispõe sobre o pagamento da Gratificação por Encargo de Curso ou Concurso no âmbito da JMU.",
    "source": "https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/7020-ATN-000031_29-12-2011_STM_1.pdf",
    "publication": "",
    "validFrom": "",
    "validTo": "",
    "checkedOn": "2026-12-01",
    "notes": "Texto consolidado oficial consultado. Art. 24: vigência na publicação e efeitos retroativos condicionados a atividades em andamento em 09/02/2011. Publicação e evolução posterior pendentes de conferência administrativa. A cobertura inicial começa em 01/04/2026 por disponibilidade da referência federal; essa data não é a vigência formal do ato.",
    "archived": false,
    "applications": [
      {
        "id": "f31e2011-6d1e-4af1-a642-807126f45e01",
        "org": "jmu",
        "subject": "GECC",
        "rule": "Hora de 60 minutos, adicional de instrutoria, limites e incidências",
        "provision": "Arts. 1º, 10 a 13, 17 e 18; Anexos I e II na redação do ATN 37/2013",
        "from": "2026-04-01",
        "to": "",
        "impact": "Calcula GECC conforme atividade e formação, com IR e sem incidência previdenciária ou teto.",
        "status": "review",
        "evidence": "supabase/migrations/20261201010000_gecc_jmu.sql; motor GECC. Conferir publicações e validar antes de marcar Implementado."
      }
    ],
    "relations": []
  },
  {
    "issuer": "STM",
    "kind": "Ato Normativo",
    "number": "37",
    "year": "2013",
    "summary": "Atualiza os Anexos I e II do ATN STM 31/2011, relativos aos percentuais de GECC.",
    "source": "https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/7020-ATN-000031_29-12-2011_STM_1.pdf",
    "publication": "",
    "validFrom": "",
    "validTo": "",
    "checkedOn": "2026-12-01",
    "notes": "Anexos atualizados constam do texto consolidado oficial do ATN 31/2011, páginas 9–10. Ficha individual, publicação e data inicial dos efeitos pendentes de conferência. A data de assinatura não foi usada como data de publicação.",
    "archived": false,
    "applications": [
      {
        "id": "f37e2013-6d1e-4af1-a642-807126f45e02",
        "org": "jmu",
        "subject": "GECC",
        "rule": "Percentuais por atividade e formação",
        "provision": "Anexos I e II",
        "from": "2026-04-01",
        "to": "",
        "impact": "Calcula GECC conforme atividade e formação, com IR e sem incidência previdenciária ou teto.",
        "status": "review",
        "evidence": "supabase/migrations/20261201010000_gecc_jmu.sql; motor GECC. Conferir publicações e validar antes de marcar Implementado."
      }
    ],
    "relations": []
  },
  {
    "issuer": "SGP/MGI",
    "kind": "Portaria",
    "number": "3.887",
    "year": "2026",
    "summary": "Divulga o menor e o maior vencimento básico da Administração Pública Federal.",
    "source": "https://in.gov.br/web/dou/-/portaria-sgp/mgi-n-3.887-de-6-de-maio-de-2026-704094312",
    "publication": "2026-05-08",
    "validFrom": "2026-05-08",
    "validTo": "",
    "checkedOn": "2026-12-01",
    "notes": "Art. 2º: R$ 32.504,91. Art. 4º: efeitos financeiros desde 01/04/2026. Referência adotada na JMU pelo art. 10 do ATN STM 31/2011; não importa as demais regras operacionais do Sipec.",
    "archived": false,
    "applications": [
      {
        "id": "f3887202-6d1e-4af1-a642-807126f45e03",
        "org": "jmu",
        "subject": "GECC",
        "rule": "Referência global do maior vencimento básico federal",
        "provision": "Arts. 2º e 4º",
        "from": "2026-04-01",
        "to": "",
        "impact": "Calcula GECC conforme atividade e formação, com IR e sem incidência previdenciária ou teto.",
        "status": "update",
        "evidence": "global_config.federal_max_basic_salary_reference; validar a integração antes de marcar Implementado."
      }
    ],
    "relations": []
  }
]$acts$::jsonb) LOOP
    IF act->>'issuer' = 'STM' AND act->>'number' = '37' THEN
      SELECT id INTO original_act_id FROM public.normative_acts
        WHERE lower(btrim(document->>'issuer')) = 'stm'
          AND lower(btrim(document->>'kind')) = 'ato normativo'
          AND document->>'number' = '31' AND document->>'year' = '2011';
      IF original_act_id IS NOT NULL AND EXISTS (
        SELECT 1 FROM public.normative_acts,
          jsonb_array_elements(document->'applications') application
        WHERE id = original_act_id AND application->>'id' = 'f31e2011-6d1e-4af1-a642-807126f45e01'
      ) THEN
        act := jsonb_set(act, '{relations}', jsonb_build_array(jsonb_build_object(
          'targetId', original_act_id::text, 'applicationId', 'f31e2011-6d1e-4af1-a642-807126f45e01',
          'kind', 'amends', 'provision', 'Anexos I e II; data de efeitos a conferir', 'from', ''
        )));
      END IF;
    END IF;
    INSERT INTO public.normative_acts(document)
      SELECT act WHERE NOT EXISTS (
        SELECT 1 FROM public.normative_acts
        WHERE lower(btrim(document->>'issuer'))=lower(btrim(act->>'issuer'))
          AND lower(btrim(document->>'kind'))=lower(btrim(act->>'kind'))
          AND replace(btrim(document->>'number'),'.','')=replace(btrim(act->>'number'),'.','')
          AND document->>'year'=act->>'year')
      ON CONFLICT DO NOTHING;
  END LOOP;
END
$gecc$;

