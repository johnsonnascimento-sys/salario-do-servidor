-- Onda 5 do MPU: GECC (Portaria PGR/MPU nº 652/2012 consolidada e nº 170/2024)
-- e Diárias / Veículo Próprio (Portaria PGR/MPU nº 41/2014 consolidada, nº 28/2025 e nº 93/2026).
-- Idempotente e incremental sobre o estado consolidado da Onda 4.

DO $mpu_wave5$
DECLARE
  v_gecc_value jsonb := $gecc${
    "enabled": false,
    "versions": [
      {
        "valid_from": "2026-04-01",
        "valid_to": null,
        "source": "https://biblioteca.mpf.mp.br/server/api/core/bitstreams/63a8d424-0034-461e-ae4b-08923b62dd2c/content",
        "minutesPerHour": 60,
        "planningMaxPercent": 30,
        "annualHoursLimit": 120,
        "exceptionalHoursLimit": 120,
        "educationLevels": [
          { "id": "medio", "label": "Ensino médio ou técnico" },
          { "id": "graduacao", "label": "Graduação" },
          { "id": "especializacao", "label": "Especialização" },
          { "id": "mestrado", "label": "Mestrado" },
          { "id": "doutorado", "label": "Doutorado" },
          { "id": "pos_doutorado", "label": "Pós-doutorado" }
        ],
        "activities": [
          {
            "id": "mpu_instrutor_presencial",
            "label": "Instrutor em ação presencial",
            "kind": "course",
            "allowPlanning": true,
            "hoursBasisNote": "Admite até 30% de preparação/correção mediante autorização prévia (art. 21, § 1º).",
            "rates": { "medio": 0.68, "graduacao": 0.78, "especializacao": 1, "mestrado": 1.18, "doutorado": 1.34, "pos_doutorado": 1.54 }
          },
          {
            "id": "mpu_material_didatico_presencial",
            "label": "Elaborador de material didático em eventos presenciais",
            "kind": "course",
            "allowPlanning": false,
            "rates": { "medio": 0.34, "graduacao": 0.39, "especializacao": 0.5, "mestrado": 0.59, "doutorado": 0.67, "pos_doutorado": 0.77 }
          },
          {
            "id": "mpu_tutor_ead",
            "label": "Tutor em eventos a distância",
            "kind": "course",
            "allowPlanning": false,
            "rates": { "medio": 0.34, "graduacao": 0.39, "especializacao": 0.5, "mestrado": 0.59, "doutorado": 0.67, "pos_doutorado": 0.77 }
          },
          {
            "id": "mpu_conteudista_ead",
            "label": "Conteudista em eventos a distância",
            "kind": "course",
            "allowPlanning": false,
            "rates": { "medio": 0.68, "graduacao": 0.78, "especializacao": 1, "mestrado": 1.18, "doutorado": 1.34, "pos_doutorado": 1.54 }
          },
          {
            "id": "mpu_desenhista_instrucional_ead",
            "label": "Desenhista instrucional em eventos a distância",
            "kind": "course",
            "allowPlanning": false,
            "rates": { "medio": 0.34, "graduacao": 0.39, "especializacao": 0.5, "mestrado": 0.59, "doutorado": 0.67, "pos_doutorado": 0.77 }
          },
          {
            "id": "mpu_examinador_banca",
            "label": "Examinador de banca (eventos de capacitação)",
            "kind": "course",
            "allowPlanning": false,
            "rates": { "medio": 0.77, "graduacao": 0.77, "especializacao": 0.77, "mestrado": 0.77, "doutorado": 0.77, "pos_doutorado": 0.77 }
          },
          {
            "id": "mpu_assistente_evento",
            "label": "Assistente em evento de treinamento",
            "kind": "course",
            "allowPlanning": false,
            "hoursBasisNote": "Limite de 1 assistente por ação de treinamento.",
            "rates": { "medio": 0.35, "graduacao": 0.35, "especializacao": 0.35, "mestrado": 0.35, "doutorado": 0.35, "pos_doutorado": 0.35 }
          },
          {
            "id": "mpu_interprete",
            "label": "Intérprete em evento de capacitação",
            "kind": "course",
            "allowPlanning": false,
            "unitLabel": "blocos de 30 min",
            "unitSingularLabel": "bloco de 30 min",
            "hoursPerUnit": 0.5,
            "hoursBasisNote": "Unidade de referência: 30 minutos (equivale a 0,5 hora no limite anual).",
            "rates": { "medio": 0.77, "graduacao": 0.77, "especializacao": 0.77, "mestrado": 0.77, "doutorado": 0.77, "pos_doutorado": 0.77 }
          },
          {
            "id": "mpu_coordenador_selecao",
            "label": "Coordenador-geral do processo seletivo de estagiários",
            "kind": "exam",
            "allowPlanning": false,
            "maxUnitsPerEntry": 20,
            "hoursBasisNote": "Limite máximo de 20 horas por seleção (1 coordenador por processo seletivo).",
            "rates": { "medio": 0.6, "graduacao": 0.6, "especializacao": 0.6, "mestrado": 0.6, "doutorado": 0.6, "pos_doutorado": 0.6 }
          },
          {
            "id": "mpu_assistente_selecao",
            "label": "Assistente em processo seletivo de estagiários",
            "kind": "exam",
            "allowPlanning": false,
            "maxUnitsPerEntry": 20,
            "hoursBasisNote": "Limite máximo de 20 horas por assistente.",
            "rates": { "medio": 0.5, "graduacao": 0.5, "especializacao": 0.5, "mestrado": 0.5, "doutorado": 0.5, "pos_doutorado": 0.5 }
          },
          {
            "id": "mpu_examinador_objetiva",
            "label": "Examinador de prova objetiva (estagiários)",
            "kind": "exam",
            "allowPlanning": false,
            "unitLabel": "questões",
            "unitSingularLabel": "questão",
            "hoursPerUnit": 0.5,
            "maxUnitsPerEntry": 40,
            "hoursBasisNote": "Limite de até 40 questões por concurso; cada questão equivale a 30 minutos (0,5 hora) no limite anual.",
            "rates": { "medio": 0.4, "graduacao": 0.4, "especializacao": 0.4, "mestrado": 0.4, "doutorado": 0.4, "pos_doutorado": 0.4 }
          },
          {
            "id": "mpu_examinador_discursiva",
            "label": "Examinador de prova discursiva (estagiários)",
            "kind": "exam",
            "allowPlanning": false,
            "unitLabel": "questões",
            "unitSingularLabel": "questão",
            "hoursPerUnit": 0.5,
            "maxUnitsPerEntry": 2,
            "hoursBasisNote": "Limite de até 2 questões por concurso; cada questão equivale a 30 minutos (0,5 hora) no limite anual.",
            "rates": { "medio": 1.1, "graduacao": 1.1, "especializacao": 1.1, "mestrado": 1.1, "doutorado": 1.1, "pos_doutorado": 1.1 }
          },
          {
            "id": "mpu_avaliador_discursiva",
            "label": "Avaliador de prova discursiva (estagiários)",
            "kind": "exam",
            "allowPlanning": false,
            "unitLabel": "questões",
            "unitSingularLabel": "questão",
            "hoursPerUnit": 0.5,
            "hoursBasisNote": "Por prova/questão corrigida; cada unidade equivale a 30 minutos (0,5 hora) no limite anual.",
            "rates": { "medio": 0.1, "graduacao": 0.1, "especializacao": 0.1, "mestrado": 0.1, "doutorado": 0.1, "pos_doutorado": 0.1 }
          },
          {
            "id": "mpu_fiscal_prova",
            "label": "Fiscal de prova (processo seletivo)",
            "kind": "exam",
            "allowPlanning": false,
            "maxUnitsPerEntry": 5,
            "hoursBasisNote": "Limite de 1 fiscal para cada 20 candidatos, até 5 horas.",
            "rates": { "medio": 0.5, "graduacao": 0.5, "especializacao": 0.5, "mestrado": 0.5, "doutorado": 0.5, "pos_doutorado": 0.5 }
          },
          {
            "id": "mpu_plantonista_saude",
            "label": "Plantonista de saúde (processo seletivo)",
            "kind": "exam",
            "allowPlanning": false,
            "maxUnitsPerEntry": 5,
            "hoursBasisNote": "Limite de 1 plantonista por seleção, até 5 horas.",
            "rates": { "medio": 0.6, "graduacao": 0.6, "especializacao": 0.6, "mestrado": 0.6, "doutorado": 0.6, "pos_doutorado": 0.6 }
          },
          {
            "id": "mpu_taf_avaliador_tecnico",
            "label": "Avaliador técnico — Teste de Aptidão Física (TAF)",
            "kind": "exam",
            "allowPlanning": false,
            "hoursBasisNote": "Exige graduação em Educação Física (art. 19-B, parágrafo único).",
            "rates": { "medio": 0.68, "graduacao": 0.78, "especializacao": 1, "mestrado": 1.18, "doutorado": 1.34, "pos_doutorado": 1.54 }
          },
          {
            "id": "mpu_taf_assistente",
            "label": "Assistente — Teste de Aptidão Física (TAF)",
            "kind": "exam",
            "allowPlanning": false,
            "rates": { "medio": 0.35, "graduacao": 0.35, "especializacao": 0.35, "mestrado": 0.35, "doutorado": 0.35, "pos_doutorado": 0.35 }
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
  }$gecc$::jsonb;

  v_dailies_value jsonb := $dailies${
    "enabled": false,
    "tariff_versions": [
      {
        "valid_from": "2025-04-22",
        "valid_to": null,
        "source": "Portaria PGR/MPU nº 41/2014 (Anexo I — redação Portaria PGR/MPU nº 28/2025)",
        "minister_per_diem": 1545.53,
        "per_diem_limit": 1085.00,
        "rates": {
          "analista": 763.60,
          "analista_do_mpu": 763.60,
          "tecnico": 624.76,
          "tecnico_do_mpu": 624.76,
          "cc": 763.60,
          "cc1": 763.60,
          "cc2": 763.60,
          "cc3": 763.60,
          "cc4": 763.60,
          "cc5": 1468.25,
          "cc6": 1468.25,
          "cc7": 1468.25,
          "cne": 1468.25,
          "pgr": 1545.53,
          "procurador_regional": 1468.25,
          "procurador_republica": 1394.84
        },
        "embarkation_additional": {
          "completo": 463.66,
          "metade": 231.83
        },
        "embarkation_description": "Indenização adicional por trecho na origem e no retorno (art. 1º, § 1º, e Anexo I — redação Portaria PGR/MPU nº 28/2025): 15% da diária do PGR por trecho (R$ 231,83 ida ou volta; R$ 463,66 ida e volta), incluída no limite unitário de R$ 1.085,00 (art. 6º, § 7º)."
      }
    ],
    "rates": {
      "analista": 763.60,
      "analista_do_mpu": 763.60,
      "tecnico": 624.76,
      "tecnico_do_mpu": 624.76,
      "cc": 763.60,
      "cc1": 763.60,
      "cc2": 763.60,
      "cc3": 763.60,
      "cc4": 763.60,
      "cc5": 1468.25,
      "cc6": 1468.25,
      "cc7": 1468.25,
      "cne": 1468.25,
      "pgr": 1545.53,
      "procurador_regional": 1468.25,
      "procurador_republica": 1394.84
    },
    "embarkation_label": "Indenização adicional por trecho",
    "embarkation_description": "Indenização adicional por trecho na origem e no retorno (art. 1º, § 1º, e Anexo I — redação Portaria PGR/MPU nº 28/2025): 15% da diária do PGR por trecho, quando não fornecido transporte pela Administração.",
    "embarkation_additional": {
      "completo": 463.66,
      "metade": 231.83
    },
    "derived_from_minister": {
      "enabled": false,
      "minister_per_diem": 1545.53,
      "rates_percentages": {
        "pgr": 1.0,
        "procurador_regional": 0.95,
        "procurador_republica": 0.9025,
        "cc5": 0.95,
        "cc6": 0.95,
        "cc7": 0.95,
        "cne": 0.95
      },
      "embarkation_percentage_full": 0.30,
      "embarkation_percentage_half": 0.15,
      "assistance_percentage": 0.60,
      "full_time_accompaniment_percentage": 0.80
    },
    "external_gloss": {
      "hospedagem": 0.50,
      "alimentacao": 0,
      "transporte": 0
    },
    "ldo_cap": {
      "enabled": true,
      "per_diem_limit": 1085.00
    },
    "discount_rules": {
      "food_divisor": 22,
      "transport_divisor": 22,
      "exclude_weekends_and_holidays": true,
      "holidays": [],
      "return_day_half_diem_business_day": true,
      "return_day_half_discount_business_day": false
    },
    "own_vehicle": {
      "enabled": true,
      "rate_per_km": 1.53,
      "max_km_per_trip": 1000,
      "source": "Portaria PGR/MPU nº 41/2014, art. 6º, § 3º, e Anexo I (Portarias nº 32/2018, nº 111/2019 e nº 28/2025)",
      "notes": "Indenização de R$ 1,53/km limitada a 1.000 km por viagem (ida e volta na rota rodoviária de menor percurso), mediante formulário do Anexo II. Quando houver voo regular, o custo total não pode superar o do transporte aéreo (art. 15, § 2º)."
    },
    "normative_info": {
      "general_rule_label": "Portaria PGR/MPU nº 41/2014 consolidada",
      "branch_rule_label": "Portaria PGR/MPU nº 28/2025 · Portaria PGR/MPU nº 93/2026",
      "notes": [
        "Valores nominais vigentes (Anexo I — Portaria nº 28/2025): R$ 763,60 (Analista / CC-1 a CC-4) e R$ 624,76 (Técnico / FC-1 a FC-3); CC-5 a CC-7 e CNE têm referência de 95% do PGR (R$ 1.468,25), limitada ao teto nacional de servidores.",
        "Limite nacional de servidor (art. 6º, § 7º): R$ 1.085,00 por diária, incluída a indenização adicional por trecho (15% da diária do PGR por trecho).",
        "Assessoramento técnico a membro (art. 7º): 60% da diária do membro (direto) ou 80% (especial, com acompanhamento integral e mesma hospedagem de alto custo), observado o teto de R$ 1.085,00.",
        "Descontos obrigatórios (art. 6º, § 2º): auxílio-alimentação e auxílio-transporte proporcionais (divisor 22), exceto em fins de semana e feriados.",
        "Veículo próprio (art. 6º, § 3º): R$ 1,53/km até 1.000 km por viagem, mediante formulário do Anexo II e compatibilidade com a rota rodoviária de menor percurso."
      ]
    }
  }$dailies$::jsonb;

  v_dailies_fc jsonb := '{
    "valid_from": "2025-04-22",
    "amount": 624.76,
    "source": "Portaria PGR/MPU nº 41/2014, Anexo I (redação Portaria PGR/MPU nº 28/2025)"
  }'::jsonb;

  v_cap_dailies jsonb := '{
    "enabled": true,
    "normProfile": "mpu",
    "embarkationMode": "selector",
    "defaultAssistedAuthority": "pgr_subprocurador",
    "assistedAuthorities": [
      { "id": "pgr_subprocurador", "label": "PGR / PG de Ramo / Subprocurador-Geral (100% PGR)", "rateKey": "pgr", "defaultPercentage": 1 },
      { "id": "procurador_regional", "label": "Procurador Regional / Procurador de Justiça (95% PGR)", "rateKey": "procurador_regional", "defaultPercentage": 0.95 },
      { "id": "procurador_republica", "label": "Procurador da República / Trabalho / Promotor (90,25% PGR)", "rateKey": "procurador_republica", "defaultPercentage": 0.9025 }
    ]
  }'::jsonb;

  v_cap_gecc jsonb := '{
    "normativeProfile": "mpu",
    "normBadge": "Portaria PGR/MPU nº 652/2012 consolidada · Portaria PGR/MPU nº 170/2024"
  }'::jsonb;

  v_existing_id uuid;
  v_act jsonb;
BEGIN
  LOCK TABLE public.power_config, public.org_config, public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  -- 1. power_config('MPU', 'gecc_rules')
  SELECT id INTO v_existing_id
  FROM public.power_config
  WHERE power_name = 'MPU'
    AND config_key = 'gecc_rules'
    AND valid_to IS NULL
  LIMIT 1;

  IF v_existing_id IS NULL THEN
    INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
    VALUES ('MPU', 'gecc_rules', v_gecc_value, DATE '2026-04-01', NULL);
  ELSE
    UPDATE public.power_config
    SET config_value = v_gecc_value,
        updated_at = now()
    WHERE id = v_existing_id
      AND config_value IS DISTINCT FROM v_gecc_value;
  END IF;

  -- 2. power_config('MPU', 'dailies_rules')
  SELECT id INTO v_existing_id
  FROM public.power_config
  WHERE power_name = 'MPU'
    AND config_key = 'dailies_rules'
    AND valid_to IS NULL
  LIMIT 1;

  IF v_existing_id IS NULL THEN
    INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
    VALUES ('MPU', 'dailies_rules', v_dailies_value, DATE '2025-04-22', NULL);
  ELSE
    UPDATE public.power_config
    SET config_value = v_dailies_value,
        updated_at = now()
    WHERE id = v_existing_id
      AND config_value IS DISTINCT FROM v_dailies_value;
  END IF;

  -- 3. power_config('MPU', 'commission_rules').dailies_fc (para requisitados em FC)
  UPDATE public.power_config
  SET config_value = jsonb_set(config_value, '{dailies_fc}', v_dailies_fc, true),
      updated_at = now()
  WHERE power_name = 'MPU'
    AND config_key = 'commission_rules'
    AND valid_to IS NULL
    AND config_value->'dailies_fc' IS DISTINCT FROM v_dailies_fc;

  -- 4. org_config('mpu'): habilita gecc_rules, dailies_rules e org_capabilities
  UPDATE public.org_config
  SET configuration = jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              coalesce(configuration, '{}'::jsonb),
              '{gecc_rules}',
              coalesce(configuration->'gecc_rules', '{}'::jsonb) || '{"enabled": true}'::jsonb,
              true
            ),
            '{dailies_rules}',
            coalesce(configuration->'dailies_rules', '{}'::jsonb) || '{"enabled": true}'::jsonb,
            true
          ),
          '{org_capabilities,gecc}',
          v_cap_gecc,
          true
        ),
        '{org_capabilities,dailies}',
        v_cap_dailies,
        true
      ),
      updated_at = now()
  WHERE org_slug = 'mpu'
    AND power_name = 'MPU';

  -- 5. Catálogo de normas (/admin/normas): Portarias PGR/MPU nº 652/2012, nº 170/2024, nº 41/2014 e nº 28/2025
  FOR v_act IN SELECT value FROM jsonb_array_elements($acts$[
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "652",
      "year": "2012",
      "summary": "Regulamenta o pagamento da Gratificação por Encargo de Curso ou Concurso (GECC) no âmbito do Ministério Público da União (texto consolidado com alterações até a Portaria PGR/MPU nº 170/2024).",
      "source": "https://biblioteca.mpf.mp.br/server/api/core/bitstreams/63a8d424-0034-461e-ae4b-08923b62dd2c/content",
      "publication": "2012-10-31",
      "validFrom": "2012-10-31",
      "validTo": "",
      "checkedOn": "2026-12-17",
      "archived": false,
      "notes": "Anexo III: 0,68% a 1,54% (presencial) e 0,34% a 0,77% (a distância) sobre o maior VB da APF. Limite anual de 120h (+120h excepcionais, art. 20). Adicional de até 30% para preparação/correção na instrutoria (art. 21, § 1º). IR aplicável; sem incorporação ou base previdenciária (art. 24).",
      "applications": [
        {
          "id": "a0652120-5001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "GECC (MPU — Portaria nº 652/2012)",
          "rule": "Percentuais do Anexo III por nível de escolaridade sobre o maior VB da APF, limite de 120h anuais (+120h excepcionais), adicional de até 30% na instrutoria presencial, incidência de IR e exclusão de PSS/Funpresp/teto.",
          "provision": "Arts. 1º, 6º, 20 a 24 e Anexo III",
          "from": "2026-04-01",
          "to": "",
          "impact": "Habilita o card GECC no perfil MPU na etapa Créditos Eventuais com tabela oficial de 6 níveis de escolaridade e tributação mensal ou RRA.",
          "status": "implemented",
          "evidence": "power_config(MPU).gecc_rules; org_config(mpu).gecc_rules; geccCalculations.ts; GeccCard.tsx; tests/mpuCalculator.test.ts"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "170",
      "year": "2024",
      "summary": "Dá nova redação ao Anexo IV (Atividades e Retribuições) da Portaria PGR/MPU nº 652/2012 para eventos de capacitação, processo seletivo de estagiários e aplicação de Teste de Aptidão Física (TAF).",
      "source": "https://biblioteca.mpf.mp.br/server/api/core/bitstreams/f96f1f02-9d73-4edf-b742-7290e6c562b9/content",
      "publication": "2024-10-18",
      "validFrom": "2024-10-18",
      "validTo": "",
      "checkedOn": "2026-12-17",
      "archived": false,
      "notes": "Fixa as 17 atividades do Anexo IV com seus limites por certame/ação (ex.: até 40 questões objetivas a 0,40% e 2 discursivas a 1,10%, 20h para coordenador/assistente de seleção, 5h para fiscal/plantonista e unidade de 30 min para intérprete e questões).",
      "applications": [
        {
          "id": "a0170240-5001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "GECC — Atividades e Limites do Anexo IV (MPU)",
          "rule": "17 atividades oficiais do Anexo IV com limites por atividade (40 questões objetivas, 2 discursivas, 20h seleção, 5h fiscal/plantonista) e conversão de 30 minutos para questões e intérprete no limite anual.",
          "provision": "Art. 1º e Anexo Único (Anexo IV da Portaria nº 652/2012)",
          "from": "2026-04-01",
          "to": "",
          "impact": "Valida limites por lançamento e converte unidades de questões/blocos de 30 min para horas no controle do limite anual da GECC do MPU.",
          "status": "implemented",
          "evidence": "power_config(MPU).gecc_rules.versions[0].activities; geccCalculations.ts; GeccCard.tsx"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "41",
      "year": "2014",
      "summary": "Dispõe sobre a concessão de diárias, passagens e indenização de transporte em veículo próprio aos membros e servidores do Ministério Público da União (texto consolidado).",
      "source": "https://biblioteca.mpf.mp.br/server/api/core/bitstreams/0257da95-b657-4206-83ab-91e845c0e17a/content",
      "publication": "2014-06-25",
      "validFrom": "2014-07-01",
      "validTo": "",
      "checkedOn": "2026-12-17",
      "archived": false,
      "notes": "Disciplina contagem de diárias, meia diária sem pernoite ou no retorno (art. 6º, § 1º), descontos de auxílio-alimentação e transporte (art. 6º, § 2º), veículo próprio a R$ 1,53/km até 1.000 km por viagem (art. 6º, § 3º, alt. Portarias nº 32/2018 e nº 111/2019), equipe de trabalho (art. 6º, § 4º) e assessoramento técnico (art. 7º).",
      "applications": [
        {
          "id": "a0041140-5001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Diárias e Veículo Próprio (MPU — Portaria nº 41/2014)",
          "rule": "Diárias por cargo/CC/FC, meia diária no retorno, descontos de auxílios em dias úteis e indenização de veículo próprio a R$ 1,53/km limitada a 1.000 km por viagem.",
          "provision": "Arts. 1º, 6º, 7º, 15 e Anexo I",
          "from": "2025-04-22",
          "to": "",
          "impact": "Habilita o card Diárias de Viagem e o campo de deslocamento em veículo próprio no simulador do MPU com apuração separada do holerite.",
          "status": "implemented",
          "evidence": "power_config(MPU).dailies_rules; org_config(mpu).dailies_rules; dailiesCalculations.ts; DailiesCard.tsx; tests/mpuCalculator.test.ts"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "28",
      "year": "2025",
      "summary": "Altera a Portaria PGR/MPU nº 41/2014 para atualizar os valores nominais de diárias (R$ 763,60 e R$ 624,76), o teto nacional dos servidores (R$ 1.085,00), a indenização por trecho (15% da diária do PGR) e o assessoramento técnico (60% e 80%).",
      "source": "https://biblioteca.mpf.mp.br/server/api/core/bitstreams/0257da95-b657-4206-83ab-91e845c0e17a/content",
      "publication": "2025-04-22",
      "validFrom": "2025-04-22",
      "validTo": "",
      "checkedOn": "2026-12-17",
      "archived": false,
      "notes": "Fixa Analista/CC-1..4 em R$ 763,60, Técnico/FC-1..3 em R$ 624,76, CC-5..7/CNE em 95% da diária do PGR, teto de R$ 1.085,00 (art. 6º, § 7º), adicional de 15% por trecho, assessoramento direto (60%) e especial (80%) e mantém R$ 1,53/km no veículo próprio.",
      "applications": [
        {
          "id": "a0028250-5001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Tabela vigente de diárias, teto R$ 1.085,00 e assessoramento (MPU)",
          "rule": "Valores vigentes de diárias, adicional de 15%/trecho, limite nacional de R$ 1.085,00 e assessoramento direto (60%) / especial (80%) a membro do MPU.",
          "provision": "Art. 6º, §§ 7º e 8º, art. 7º e Anexo I",
          "from": "2025-04-22",
          "to": "",
          "impact": "Atualiza a tabela ativa e os percentuais de assessoramento e adicional por trecho em power_config(MPU).dailies_rules.",
          "status": "implemented",
          "evidence": "power_config(MPU).dailies_rules.tariff_versions[0]; power_config(MPU).commission_rules.dailies_fc; dailiesRules.ts"
        }
      ],
      "relations": []
    }
  ]$acts$::jsonb) LOOP
    INSERT INTO public.normative_acts (document)
    SELECT v_act
    WHERE NOT EXISTS (
      SELECT 1 FROM public.normative_acts n
      WHERE lower(btrim(n.document->>'issuer')) = lower(btrim(v_act->>'issuer'))
        AND lower(btrim(n.document->>'kind')) = lower(btrim(v_act->>'kind'))
        AND replace(btrim(n.document->>'number'), '.', '') = replace(btrim(v_act->>'number'), '.', '')
        AND n.document->>'year' = v_act->>'year'
    )
    ON CONFLICT DO NOTHING;
  END LOOP;
END
$mpu_wave5$;
