-- Registra a carreira do MPU (power_config 'MPU'), o simulador unificado 'mpu' (status 'beta')
-- em org_config, as fichas normativas em normative_acts e o escopo 'mpu' na RPC admin_save_normative_act.
-- Fontes: Lei nº 13.316/2016, Lei nº 14.524/2023, Portaria PGR/MPU nº 52/2024,
--         Lei nº 15.373/2026 (PL nº 3.879/2024), Veto nº 17/2026 e Portarias PGR/MPU nº 17/2025 e 30–32/2026.

BEGIN;

-- 1. Atualiza admin_save_normative_act para aceitar o escopo editorial 'mpu'.
CREATE OR REPLACE FUNCTION public.admin_save_normative_act(p_id uuid, p_revision integer, p_document jsonb)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  previous public.normative_acts%rowtype;
  application jsonb;
  relation jsonb;
  field text;
  date_value text;
  target_id uuid;
  saved_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Acesso negado' USING errcode = '42501';
  END IF;

  IF jsonb_typeof(p_document) IS DISTINCT FROM 'object'
     OR jsonb_typeof(p_document->'applications') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_document->'relations') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_document->'archived') IS DISTINCT FROM 'boolean'
     OR coalesce(p_document->>'year', '') !~ '^[0-9]{4}$' THEN
    RAISE EXCEPTION 'Cadastro inválido.' USING errcode = '22023';
  END IF;
  FOREACH field IN ARRAY ARRAY['issuer', 'kind', 'number', 'summary'] LOOP
    IF coalesce(btrim(p_document->>field), '') = '' THEN
      RAISE EXCEPTION 'Preencha emissor, tipo, número e ementa.' USING errcode = '22023';
    END IF;
  END LOOP;
  IF coalesce(p_document->>'source', '') <> '' AND p_document->>'source' !~* '^https://[^[:space:]]+$' THEN
    RAISE EXCEPTION 'Informe um endereço HTTPS para a fonte.' USING errcode = '22023';
  END IF;
  FOREACH field IN ARRAY ARRAY['publication', 'checkedOn', 'validFrom', 'validTo'] LOOP
    date_value := nullif(p_document->>field, '');
    IF date_value IS NOT NULL AND date_value !~ '^\d{4}-\d{2}-\d{2}$' THEN
      RAISE EXCEPTION 'Use datas no formato AAAA-MM-DD.' USING errcode = '22023';
    END IF;
    PERFORM date_value::date;
  END LOOP;
  IF nullif(p_document->>'validFrom', '')::date > nullif(p_document->>'validTo', '')::date THEN
    RAISE EXCEPTION 'O fim da vigência antecede o início.' USING errcode = '22023';
  END IF;

  FOR application IN SELECT value FROM jsonb_array_elements(p_document->'applications') LOOP
    FOREACH field IN ARRAY ARRAY['id', 'org', 'subject', 'rule', 'provision', 'impact'] LOOP
      IF coalesce(btrim(application->>field), '') = '' THEN
        RAISE EXCEPTION 'Preencha órgão, assunto, regra, dispositivo e impacto de cada vínculo.' USING errcode = '22023';
      END IF;
    END LOOP;
    PERFORM (application->>'id')::uuid;
    FOREACH field IN ARRAY ARRAY['from', 'to'] LOOP
      date_value := nullif(application->>field, '');
      IF date_value IS NOT NULL AND date_value !~ '^\d{4}-\d{2}-\d{2}$' THEN
        RAISE EXCEPTION 'Use datas no formato AAAA-MM-DD.' USING errcode = '22023';
      END IF;
      PERFORM date_value::date;
    END LOOP;
    IF application->>'org' NOT IN ('global', 'federal', 'jmu', 'pju', 'cjf', 'mpu')
       OR coalesce(application->>'status', '') NOT IN ('review', 'implemented', 'update')
       OR (application->>'status' = 'implemented' AND coalesce(btrim(application->>'evidence'), '') = '')
       OR nullif(application->>'from', '')::date > nullif(application->>'to', '')::date THEN
      RAISE EXCEPTION 'Confira a situação, evidência e datas de efeito do vínculo.' USING errcode = '22023';
    END IF;
  END LOOP;
  IF (SELECT count(*) <> count(DISTINCT (value->>'id')::uuid) FROM jsonb_array_elements(p_document->'applications')) THEN
    RAISE EXCEPTION 'Há vínculos de aplicação duplicados.' USING errcode = '22023';
  END IF;

  FOR relation IN SELECT value FROM jsonb_array_elements(p_document->'relations') LOOP
    target_id := nullif(relation->>'targetId', '')::uuid;
    date_value := nullif(relation->>'from', '');
    IF date_value IS NOT NULL AND date_value !~ '^\d{4}-\d{2}-\d{2}$' THEN
      RAISE EXCEPTION 'Use datas no formato AAAA-MM-DD.' USING errcode = '22023';
    END IF;
    PERFORM date_value::date;
    IF target_id IS NULL OR target_id = p_id
       OR coalesce(relation->>'kind', '') NOT IN ('amends', 'repeals')
       OR coalesce(btrim(relation->>'provision'), '') = ''
       OR (coalesce(relation->>'from', '') <> '' AND coalesce(btrim(p_document->>'source'), '') = '')
       OR NOT EXISTS (
         SELECT 1 FROM public.normative_acts a WHERE a.id = target_id
           AND (coalesce(relation->>'applicationId', '') = ''
             OR (relation->>'applicationId' = '*' AND relation->>'kind' = 'repeals')
             OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(a.document->'applications') item
             WHERE item->>'id' = relation->>'applicationId'
           ))
       ) THEN
      RAISE EXCEPTION 'Confira as relações normativas e a fonte para alterações.' USING errcode = '22023';
    END IF;
  END LOOP;

  IF p_id IS NULL THEN
    INSERT INTO public.normative_acts(document) VALUES (p_document) RETURNING id INTO saved_id;
    RETURN saved_id;
  END IF;

  SELECT * INTO previous FROM public.normative_acts WHERE id = p_id FOR UPDATE;
  IF NOT FOUND OR previous.revision IS DISTINCT FROM p_revision THEN
    RAISE EXCEPTION 'Este cadastro mudou. Recarregue antes de salvar.' USING errcode = '40001';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(previous.document->'applications') old_item
    WHERE NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(p_document->'applications') new_item
      WHERE new_item->>'id' = old_item->>'id'
    )
  ) THEN
    RAISE EXCEPTION 'Preserve os vínculos salvos e registre o fim dos efeitos quando comprovado.' USING errcode = '22023';
  END IF;

  INSERT INTO public.normative_act_revisions(act_id, revision, previous_document, changed_by)
    VALUES (p_id, previous.revision, previous.document, auth.uid());
  UPDATE public.normative_acts SET document = p_document, revision = revision + 1, updated_at = now()
    WHERE id = p_id;
  RETURN p_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_save_normative_act(uuid, integer, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_normative_act(uuid, integer, jsonb) TO authenticated;

-- 2. Power config do MPU (idempotente: insere apenas se não houver versão ativa da chave).
DO $mpu_power$
DECLARE
  item record;
  active_count integer;
BEGIN
  LOCK TABLE public.power_config IN SHARE ROW EXCLUSIVE MODE;

  FOR item IN SELECT * FROM (VALUES
    ('remuneration_model', $json${
      "type": "activity_gratification",
      "base_label": "Vencimento Básico",
      "gratification_label": "GAMPU",
      "activity_gratification_rate": 1.4
    }$json$::jsonb),
    ('salary_bases', $json${
      "analista": {
        "C13": 9292.14,
        "C12": 9021.50,
        "C11": 8758.73,
        "C10": 8503.62,
        "C9": 8255.95,
        "B8": 7810.73,
        "B7": 7583.23,
        "B6": 7362.37,
        "B5": 7147.92,
        "B4": 6939.75,
        "A3": 6565.50,
        "A2": 6374.26,
        "A1": 6188.61
      },
      "tecnico": {
        "C13": 5663.47,
        "C12": 5498.51,
        "C11": 5338.36,
        "C10": 5182.88,
        "C9": 5031.90,
        "B8": 4760.56,
        "B7": 4621.90,
        "B6": 4487.29,
        "B5": 4356.59,
        "B4": 4229.69,
        "A3": 4001.60,
        "A2": 3885.06,
        "A1": 3771.88
      },
      "funcoes": {
        "fc1": 1215.34,
        "fc2": 1413.14,
        "fc3": 2015.66,
        "cc1": 2683.40,
        "cc2": 3846.25,
        "cc3": 4249.91,
        "cc4": 7143.98,
        "cc5": 8822.98,
        "cc6": 10029.93,
        "cc7": 11322.60
      }
    }$json$::jsonb),
    ('adjustment_schedule', $json${
      "0": {
        "date": "2025-02-01",
        "percentage": 0,
        "label": "Fev/2025 (Lei nº 14.524/2023)",
        "status": "promulgated",
        "vetoed": false,
        "status_source": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14524.htm"
      },
      "1": {
        "date": "2026-07-01",
        "percentage": 0.08,
        "label": "Jul/2026 (+8% · Lei nº 15.373/2026)",
        "status": "promulgated",
        "vetoed": false,
        "status_source": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15373.htm"
      },
      "2": {
        "date": "2027-07-01",
        "percentage": 0.08,
        "label": "Jul/2027 (+8% · Veto nº 17/2026)",
        "status": "vetoed",
        "vetoed": true,
        "veto_reference": "Veto nº 17/2026 — PL nº 3.879/2024 (inciso II do art. 1º)",
        "status_source": "https://www.congressonacional.leg.br/materias/vetos"
      },
      "3": {
        "date": "2028-07-01",
        "percentage": 0.08,
        "label": "Jul/2028 (+8% · Veto nº 17/2026)",
        "status": "vetoed",
        "vetoed": true,
        "veto_reference": "Veto nº 17/2026 — PL nº 3.879/2024 (inciso III do art. 1º)",
        "status_source": "https://www.congressonacional.leg.br/materias/vetos"
      }
    }$json$::jsonb),
    ('payroll_rules', $json${
      "gaj_rate": 1.4,
      "specific_gratification_rate": 0.35,
      "vr_rate_on_cj1": 0,
      "month_day_divisor": 30,
      "overtime_month_hours": 200,
      "transport_workdays": 22,
      "transport_discount_rate": 0.06,
      "irrf_top_rate": 0.275,
      "ats_percentage_limit": 35,
      "ats_percentage_source": "https://www.planalto.gov.br/ccivil_03/leis/l8112cons.htm#art67",
      "specific_gratification_pss_defaults": {
        "gas": false,
        "pericia": false,
        "projeto": false
      }
    }$json$::jsonb),
    ('gratification_percentages', $json${
      "gaj": 1.4,
      "gas": 0.35,
      "pericia": 0.35,
      "projeto": 0.35
    }$json$::jsonb),
    ('aq_rules', $json${
      "mode": "percentage",
      "old_system": {
        "nenhum": 0,
        "graduacao": 0.05,
        "especializacao": 0.075,
        "mestrado": 0.10,
        "doutorado": 0.125,
        "treinamento_120h": 0.025,
        "treinamento_240h": 0.05
      },
      "new_system": {}
    }$json$::jsonb),
    ('benefits', $json${
      "auxilio_alimentacao": {
        "2024_fev01": 1393.10,
        "2025_fev01": 1460.40,
        "2025_abr01": 1784.42,
        "2026_fev06": 1860.51
      },
      "auxilio_preescolar": {
        "2024_fev01": 1178.82,
        "2025_fev01": 1235.77,
        "2026_fev06": 1288.47
      }
    }$json$::jsonb),
    ('career_catalog', $json${
      "no_function_code": "0",
      "no_function_label": "Sem função",
      "cargo_labels": {
        "analista": "Analista do MPU",
        "tecnico": "Técnico do MPU"
      }
    }$json$::jsonb),
    ('previdencia_complementar', $json${
      "enabled": true,
      "scope": "patrocinado_vinculado",
      "sponsored_rate": {
        "min": 0.065,
        "max": 0.085,
        "step": 0.005,
        "default_rpc": 0.085
      },
      "linked_rate": {
        "min": 0.065,
        "max": 0.22,
        "step": 0.005
      },
      "facultative_rate": {
        "min_if_positive": 0.025,
        "default": 0
      },
      "minimum_urp_units": 10,
      "urp_by_competence": {
        "2024-11": 188.19,
        "2025-11": 197,
        "2026-01": 198,
        "2026-02": 198.66,
        "2026-03": 200.05,
        "2026-04": 201.81,
        "2026-05": 203.16,
        "2026-06": 204.34,
        "2026-07": 204.66,
        "2026-08": 204.81,
        "2026-09": 204.15,
        "2026-10": 205.83,
        "2026-11": 206.11
      },
      "urp_sources_by_competence": {
        "2024-11": "https://www.funprespjud.com.br/urp/index.php",
        "2025-11": "https://www.funprespjud.com.br/urp/index.php",
        "2026-01": "https://www.funprespjud.com.br/urp/index.php",
        "2026-02": "https://www.funprespjud.com.br/urp/index.php",
        "2026-03": "https://www.funprespjud.com.br/urp/index.php",
        "2026-04": "https://www.funprespjud.com.br/urp/index.php",
        "2026-05": "https://www.funprespjud.com.br/urp/index.php",
        "2026-06": "https://www.funprespjud.com.br/urp/index.php",
        "2026-07": "https://www.funprespjud.com.br/urp/index.php",
        "2026-08": "https://www.funprespjud.com.br/urp/index.php",
        "2026-09": "https://www.funprespjud.com.br/urp/index.php",
        "2026-10": "https://www.funprespjud.com.br/urp/index.php",
        "2026-11": "https://www.funprespjud.com.br/urp/index.php"
      },
      "base_rule": "excedente_teto_rgps",
      "include_thirteenth": true,
      "rubric_catalog": [
        {
          "id": "vencimento_basico",
          "label": "Vencimento básico",
          "classification": "obrigatoria",
          "valid_from": "2026-01",
          "valid_to": "2027-01",
          "source": "https://www2.camara.leg.br/legin/fed/lei/2004/lei-10887-18-junho-2004-532688-normaatualizada-pl.html"
        },
        {
          "id": "gampu",
          "label": "Gratificação de Atividade do MPU (GAMPU)",
          "classification": "obrigatoria",
          "valid_from": "2026-01",
          "valid_to": "2027-01",
          "source": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13316.htm"
        },
        {
          "id": "fc_cc",
          "label": "Função de confiança / cargo em comissão (FC/CC)",
          "classification": "facultativa",
          "valid_from": "2026-01",
          "valid_to": "2027-01",
          "source": "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12618.htm"
        },
        {
          "id": "local_trabalho",
          "label": "Parcela remuneratória decorrente do local de trabalho",
          "classification": "facultativa",
          "valid_from": "2026-01",
          "valid_to": "2027-01",
          "source": "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12618.htm"
        },
        {
          "id": "auxilio_alimentacao",
          "label": "Auxílio-alimentação",
          "classification": "excluida",
          "valid_from": "2026-01",
          "valid_to": "2027-01",
          "source": "https://www2.camara.leg.br/legin/fed/lei/2004/lei-10887-18-junho-2004-532688-normaatualizada-pl.html"
        },
        {
          "id": "diarias",
          "label": "Diárias de viagem",
          "classification": "excluida",
          "valid_from": "2026-01",
          "valid_to": "2027-01",
          "source": "https://www2.camara.leg.br/legin/fed/lei/2004/lei-10887-18-junho-2004-532688-normaatualizada-pl.html"
        },
        {
          "id": "gas",
          "label": "GAS — exige enquadramento específico",
          "classification": "pendente",
          "valid_from": "2026-01",
          "valid_to": "2027-01",
          "source": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13316.htm"
        },
        {
          "id": "aq_treinamento",
          "label": "AQ de treinamento — exige enquadramento específico",
          "classification": "pendente",
          "valid_from": "2026-01",
          "valid_to": "2027-01",
          "source": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13316.htm"
        },
        {
          "id": "outra_nao_classificada",
          "label": "Outra verba — enquadramento ainda não cadastrado",
          "classification": "pendente",
          "valid_from": "2026-01",
          "valid_to": "2027-01",
          "source": "https://www.funprespjud.com.br/wp-content/uploads/2021/09/Plano-de-Beneficios-FunprespJud_2018.pdf"
        }
      ],
      "costing_disclosure": {
        "loading_normal": 0.0325,
        "loading_facultative": 0,
        "fcbe_share_of_normal": 0.1348,
        "admin_remido_assistido": 0.0028,
        "effective_from": "2026-04-01"
      },
      "references": {
        "regulamento_version": "2018; arts. 14 e 15",
        "regulamento_url": "https://www.funprespjud.com.br/wp-content/uploads/2021/09/Plano-de-Beneficios-FunprespJud_2018.pdf",
        "base_legal_url": "https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12618.htm",
        "plano_custeio_ref": "2026; vigência 01/04/2026 a 31/03/2027",
        "plano_custeio_url": "https://www.funprespjud.com.br/wp-content/uploads/2026/03/parecer-atuarial-2025-130226.pdf",
        "reviewed_at": "2026-12-14",
        "seed_id": "mpu-funpresp-catalog-2026-12-14"
      },
      "incidence_rules": {
        "fc": true,
        "gas": false,
        "gae": false,
        "aqTreino": false
      }
    }$json$::jsonb)
  ) AS entries(config_key, config_value) LOOP
    SELECT count(*) INTO active_count
    FROM public.power_config
    WHERE power_name = 'MPU'
      AND config_key = item.config_key
      AND valid_to IS NULL;

    IF active_count = 0 THEN
      INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
      VALUES ('MPU', item.config_key, item.config_value, DATE '2025-02-01', NULL);
    END IF;
  END LOOP;
END
$mpu_power$;

-- 3. Registro do órgão unificado 'mpu' (status 'beta') em org_config.
INSERT INTO public.org_config (
  org_slug,
  org_name,
  short_name,
  power_name,
  sphere,
  branch,
  status,
  description,
  display_order,
  configuration
)
VALUES (
  'mpu',
  'MPU (MPM, MPF, MPT, MPDFT e CNMP)',
  'MPU',
  'MPU',
  'federal',
  'mpu',
  'beta',
  'Carreira unificada do Ministério Público da União e CNMP (Lei nº 13.316/2016, Lei nº 15.373/2026 e Portaria PGR/MPU nº 52/2024).',
  200,
  $cfg${
    "dailies_rules": {
      "enabled": false
    },
    "payroll_rules": {
      "overtime_month_hours": 200
    },
    "birth_allowance_rules": {
      "enabled": true,
      "versions": [
        {
          "valid_from": "2023-05-01",
          "valid_to": null,
          "additionalChildPercent": 50,
          "source": "Lei nº 8.112/1990, art. 196",
          "incidences": {
            "ir": false,
            "pss": false,
            "funpresp": false,
            "ceiling": false
          }
        }
      ]
    },
    "org_capabilities": {
      "aq": {
        "mode": "percentage",
        "normativeProfile": "mpu",
        "titleOptions": [
          { "value": 0, "label": "Nenhum" },
          { "value": 0.05, "label": "Graduação (5%)" },
          { "value": 0.075, "label": "Especialização (7,5%)" },
          { "value": 0.1, "label": "Mestrado (10%)" },
          { "value": 0.125, "label": "Doutorado (12,5%)" }
        ],
        "trainingOptions": [
          { "value": 0, "label": "Nenhum" },
          { "value": 0.025, "label": "120h (2,5%)" },
          { "value": 0.05, "label": "240h (5%)" }
        ]
      },
      "specificGratification": {
        "options": ["gas", "pericia", "projeto"],
        "normativeProfile": "mpu"
      },
      "career": {
        "normativeProfile": "mpu",
        "functionFieldLabel": "Função / Cargo (FC/CC)",
        "functionShortLabel": "FC/CC",
        "careerLawLabel": "Lei nº 13.316/2016",
        "careerLawUrl": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13316.htm",
        "adjustmentLawLabel": "Lei nº 15.373/2026",
        "adjustmentLawUrl": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15373.htm"
      },
      "dailies": {
        "enabled": false,
        "normProfile": "generic"
      },
      "overtime": {
        "defaultWeeklyHours": 40,
        "defaultDivisor": 200,
        "monthlyHourCap": 44,
        "normBadgePrefix": "Lei nº 8.112/1990, art. 73",
        "formulaLabel": "Fórmula padrão: (Jornada ÷ 6) × 30",
        "capNoticeRegular": "no limite mensal regulamentar (art. 74 da Lei nº 8.112/1990)",
        "helpNormReference": "art. 73 da Lei nº 8.112/1990",
        "nightOvertimeNormReference": "art. 75 da Lei nº 8.112/1990",
        "customWeeklyHoursLabel": "Outra jornada personalizada..."
      },
      "nightShiftHelp": {
        "normProfile": "generic"
      },
      "transportIndemnity": {
        "allowCommissionedAdHoc": false
      },
      "specialCompensation": {
        "gaactaAvailable": false,
        "historicalLicenseAvailable": false,
        "normativeProfile": "generic"
      },
      "occupationalPay": {
        "usesCjfCommissionReference": false,
        "insalubridadeNormBadge": "Lei nº 8.270/1991, art. 12",
        "dangerPayNormativeProfile": "generic"
      },
      "gecc": {
        "normativeProfile": "generic",
        "normBadge": "Decreto nº 11.069/2022 / Regulamento do órgão"
      },
      "birthAllowance": {
        "normativeProfile": "generic",
        "normBadge": "Lei nº 8.112/1990, art. 196"
      },
      "benefits": {
        "normativeProfile": "mpu",
        "showPjuJointOrdinances": false,
        "proportionalFoodLabelTag": "MPU"
      },
      "abateTeto": {
        "allowSubstitutionEstimate": false
      }
    }
  }$cfg$::jsonb
)
ON CONFLICT (org_slug) DO NOTHING;

-- 4. Catálogo de normas (/admin/normas) para o MPU.
DO $mpu_acts$
DECLARE
  act jsonb;
BEGIN
  LOCK TABLE public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  FOR act IN SELECT value FROM jsonb_array_elements($acts$[
    {
      "issuer": "União",
      "kind": "Lei",
      "number": "13.316",
      "year": "2016",
      "summary": "Dispõe sobre as carreiras dos servidores do Ministério Público da União e as carreiras dos servidores do Conselho Nacional do Ministério Público; fixa valores de sua remuneração; e revoga a Lei nº 11.415, de 15 de dezembro de 2006.",
      "source": "https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2016/lei/l13316.htm",
      "publication": "2016-07-21",
      "validFrom": "2016-07-21",
      "validTo": "",
      "checkedOn": "2026-12-14",
      "archived": false,
      "notes": "Estrutura Analista e Técnico (A1-A3, B4-B8, C9-C13), GAMPU (140%), AQ sobre vencimento básico, Perícia/Projeto/GAS (35%) e FC-1..FC-3 / CC-1..CC-7.",
      "applications": [
        {
          "id": "a1331600-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Carreira e remuneração",
          "rule": "Vencimento básico, GAMPU (140%), FC/CC (opção 65%), AQ percentual e gratificações específicas (GAS, Perícia e Projeto a 35%)",
          "provision": "Arts. 10, 13, 14, 15, 16, 17 e 18–20",
          "from": "2025-02-01",
          "to": "",
          "impact": "Define a composição remuneratória base dos servidores efetivos do MPU e CNMP.",
          "status": "implemented",
          "evidence": "power_config(MPU) + supabase/catalogs/mpu/mpu.json + src/services/agency/engine/modules/baseCalculations.ts"
        }
      ],
      "relations": []
    },
    {
      "issuer": "União",
      "kind": "Lei",
      "number": "14.524",
      "year": "2023",
      "summary": "Altera a Lei nº 13.316/2016 para dispor sobre o reajuste da remuneração das carreiras dos servidores do MPU e do CNMP em três parcelas sucessivas (fev/2023, fev/2024 e fev/2025).",
      "source": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14524.htm",
      "publication": "2023-01-10",
      "validFrom": "2023-02-01",
      "validTo": "",
      "checkedOn": "2026-12-14",
      "archived": false,
      "notes": "A 3ª parcela (6,13% em 01/02/2025) corresponde à tabela-base inicial (período 0) do simulador MPU.",
      "applications": [
        {
          "id": "a1452400-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Tabela salarial",
          "rule": "Valores-base de vencimentos, FC e CC vigentes a partir de 01/02/2025",
          "provision": "Art. 1º, III e Anexos",
          "from": "2025-02-01",
          "to": "2026-06-30",
          "impact": "Fixa a tabela de referência inicial (período 0) do MPU.",
          "status": "implemented",
          "evidence": "power_config(MPU).salary_bases + adjustment_schedule[0]"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "52",
      "year": "2024",
      "summary": "Regulamenta a concessão do Adicional de Qualificação (AQ) aos servidores das carreiras do Ministério Público da União.",
      "source": "https://www.mpf.mp.br/pgr/transparencia",
      "publication": "2024-03-26",
      "validFrom": "2024-03-26",
      "validTo": "",
      "checkedOn": "2026-12-14",
      "archived": false,
      "notes": "Confirma AQ sobre vencimento básico: títulos não cumuláveis (5% a 12,5%) e ações de treinamento de 2,5% a cada 120h até o máximo de 5% (240h), acumulável com títulos.",
      "applications": [
        {
          "id": "a0005200-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Adicional de Qualificação",
          "rule": "Percentuais de títulos (5%, 7,5%, 10%, 12,5%) e ações de treinamento (2,5% por 120h até 5%)",
          "provision": "Art. 2º, I a V",
          "from": "2025-02-01",
          "to": "",
          "impact": "Mantém cálculo percentual sobre o vencimento básico em todas as competências, sem migração para VR.",
          "status": "implemented",
          "evidence": "power_config(MPU).aq_rules + org_capabilities.aq.mode = 'percentage'"
        }
      ],
      "relations": []
    },
    {
      "issuer": "União",
      "kind": "Lei",
      "number": "15.373",
      "year": "2026",
      "summary": "Estabelece o reajuste dos vencimentos básicos dos cargos efetivos, dos cargos em comissão e das funções comissionadas dos servidores do MPU e do CNMP, define a Polícia Institucional do MPU e altera a Lei nº 13.316/2016.",
      "source": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/l15373.htm",
      "publication": "2026-04-02",
      "validFrom": "2026-04-02",
      "validTo": "",
      "checkedOn": "2026-12-14",
      "archived": false,
      "notes": "Oriunda do PL nº 3.879/2024 com veto parcial (Veto nº 17/2026). Sancionada a parcela de 8% a partir de 01/07/2026.",
      "applications": [
        {
          "id": "a1537300-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Reajuste salarial",
          "rule": "Reajuste de 8% sobre vencimentos básicos, FC e CC a partir de 01/07/2026 e formalização da Polícia Institucional",
          "provision": "Arts. 1º, I, e 2º",
          "from": "2026-07-01",
          "to": "",
          "impact": "Aplica +8% na tabela salarial do MPU a partir da competência 07/2026.",
          "status": "implemented",
          "evidence": "power_config(MPU).adjustment_schedule[1]"
        }
      ],
      "relations": []
    },
    {
      "issuer": "Congresso Nacional / Presidência",
      "kind": "Veto",
      "number": "17",
      "year": "2026",
      "summary": "Veto parcial aposto ao Projeto de Lei nº 3.879, de 2024 (Lei nº 15.373/2026), incidindo sobre as parcelas de reajuste de julho de 2027 e julho de 2028.",
      "source": "https://www.congressonacional.leg.br/materias/vetos",
      "publication": "2026-04-02",
      "validFrom": "2026-04-02",
      "validTo": "",
      "checkedOn": "2026-12-14",
      "archived": false,
      "notes": "Vetados os incisos II e III do caput do art. 1º (+8% em 01/07/2027 e +8% em 01/07/2028).",
      "applications": [
        {
          "id": "a0001700-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Projeção de reajuste salarial",
          "rule": "Parcelas vetadas de +8% (07/2027) e +8% (07/2028) aplicadas apenas no modo de projeção",
          "provision": "PL nº 3.879/2024, art. 1º, incisos II e III",
          "from": "2027-07-01",
          "to": "",
          "impact": "Exige seleção do toggle de eventual derrubada do veto para simular as parcelas de 2027 e 2028.",
          "status": "implemented",
          "evidence": "power_config(MPU).adjustment_schedule[2..3] (vetoed = true)"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "17",
      "year": "2025",
      "summary": "Fixa o valor do auxílio-alimentação dos servidores do Ministério Público da União a partir de abril de 2025.",
      "source": "https://www.mpf.mp.br/pgr/transparencia",
      "publication": "2025-03-31",
      "validFrom": "2025-04-01",
      "validTo": "2026-02-05",
      "checkedOn": "2026-12-14",
      "archived": false,
      "notes": "Fixou o auxílio-alimentação em R$ 1.784,42 (substituindo R$ 1.460,40 vigentes em fev/2025).",
      "applications": [
        {
          "id": "a0001725-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Auxílio-alimentação",
          "rule": "Valor mensal do auxílio-alimentação de R$ 1.784,42 a partir de abril/2025",
          "provision": "Art. 1º",
          "from": "2025-04-01",
          "to": "2026-02-05",
          "impact": "Atualiza a tabela de auxílio-alimentação do MPU em 2025.",
          "status": "implemented",
          "evidence": "power_config(MPU).benefits.auxilio_alimentacao['2025_abr01']"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "30",
      "year": "2026",
      "summary": "Reajusta o auxílio-alimentação (R$ 1.860,51) e, em conjunto com as Portarias PGR/MPU nº 31 e 32/2026, a assistência pré-escolar (R$ 1.288,47) no âmbito do MPU com efeitos retroativos a 6 de fevereiro de 2026.",
      "source": "https://www.mpf.mp.br/pgr/transparencia",
      "publication": "2026-03-27",
      "validFrom": "2026-02-06",
      "validTo": "",
      "checkedOn": "2026-12-14",
      "archived": false,
      "notes": "Portaria PGR/MPU nº 30/2026 e nº 32/2026 (alimentação: R$ 1.860,51); Portaria PGR/MPU nº 31/2026 (pré-escolar: R$ 1.288,47).",
      "applications": [
        {
          "id": "a0003026-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Benefícios",
          "rule": "Auxílio-alimentação (R$ 1.860,51) e auxílio pré-escolar (R$ 1.288,47) com efeitos desde 06/02/2026",
          "provision": "Portarias PGR/MPU nº 30, 31 e 32/2026",
          "from": "2026-02-06",
          "to": "",
          "impact": "Atualiza os valores de auxílio-alimentação e pré-escolar do MPU a partir da competência 02/2026.",
          "status": "implemented",
          "evidence": "power_config(MPU).benefits['2026_fev06']"
        }
      ],
      "relations": []
    }
  ]$acts$::jsonb) LOOP
    INSERT INTO public.normative_acts (document)
    SELECT act
    WHERE NOT EXISTS (
      SELECT 1 FROM public.normative_acts n
      WHERE lower(btrim(n.document->>'issuer')) = lower(btrim(act->>'issuer'))
        AND lower(btrim(n.document->>'kind')) = lower(btrim(act->>'kind'))
        AND replace(btrim(n.document->>'number'), '.', '') = replace(btrim(act->>'number'), '.', '')
        AND n.document->>'year' = act->>'year'
    )
    ON CONFLICT DO NOTHING;
  END LOOP;
END
$mpu_acts$;

COMMIT;
