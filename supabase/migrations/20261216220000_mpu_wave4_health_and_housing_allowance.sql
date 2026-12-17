-- Onda 4 do MPU: Plan-Assiste (vigência 01/04/2026, NCs nº 47 e nº 49/2026)
-- e Auxílio-Moradia Híbrido (Portaria PGR/MPU nº 7/2025, Anexo I; Portaria PGR/MPU nº 653/2013).
-- Idempotente e incremental sobre o estado consolidado da Onda 3.

DO $mpu_wave4$
DECLARE
  v_health_value jsonb := $health${
    "enabled": false,
    "planName": "Plan-Assiste (MPU)",
    "versions": [
      {
        "valid_from": "2026-04-01",
        "valid_to": null,
        "source": "Boletim de Serviço do MPU de 08/04/2026 — Normas Complementares nº 47 e nº 49/2026",
        "sourceUrl": "https://transparencia.mpf.mp.br/conteudo/diarios-e-boletins/boletim-de-servico-do-mpu-extras/2026/boletim-de-servico-do-mpu-extras_2026_04_1s.pdf/at_download/file",
        "guarantorFundMonthly": 9.00,
        "coparticipationBimonthlyLimitGeneral": 6183.00,
        "coparticipationBimonthlyLimitSpecial": 30923.00,
        "coparticipationLimitsEffectiveFrom": "2026-05-01",
        "monthlyPayrollCap": {
          "rate": 0.075,
          "referenceCargo": "analista",
          "referencePadrao": "C13",
          "includeActivityGratification": true,
          "label": "7,5% da remuneração do Analista C-13"
        },
        "ageBands": [
          { "id": "00_18", "label": "00–18", "holderAndDependent": 222.11, "specialBeneficiary": 756.04 },
          { "id": "19_23", "label": "19–23", "holderAndDependent": 345.09, "specialBeneficiary": 776.88 },
          { "id": "24_28", "label": "24–28", "holderAndDependent": 477.28, "specialBeneficiary": 890.58 },
          { "id": "29_33", "label": "29–33", "holderAndDependent": 480.94, "specialBeneficiary": 947.42 },
          { "id": "34_38", "label": "34–38", "holderAndDependent": 504.81, "specialBeneficiary": 1155.84 },
          { "id": "39_43", "label": "39–43", "holderAndDependent": 556.21, "specialBeneficiary": 1231.64 },
          { "id": "44_48", "label": "44–48", "holderAndDependent": 605.75, "specialBeneficiary": 1477.97 },
          { "id": "49_53", "label": "49–53", "holderAndDependent": 776.63, "specialBeneficiary": 1838.00 },
          { "id": "54_58", "label": "54–58", "holderAndDependent": 837.06, "specialBeneficiary": 2501.18 },
          { "id": "59_plus", "label": "59 ou +", "holderAndDependent": 1070.18, "specialBeneficiary": 2662.25 }
        ]
      }
    ]
  }$health$::jsonb;

  v_housing_value jsonb := $housing${
    "enabled": false,
    "versions": [
      {
        "valid_from": "2025-02-01",
        "valid_to": null,
        "source": "Portaria PGR/MPU nº 7/2025 (Anexo I) · Portaria PGR/MPU nº 653/2013 · Lei nº 8.112/1990, arts. 60-A a 60-E",
        "sourceUrl": "https://basedeconhecimento.cgu.gov.br/bitstreams/af94fdb5-2a24-4426-abab-78135f985574/download",
        "rateOnCommissionCargo": 0.25,
        "eligibleCargoCodes": ["cc4", "cc5", "cc6", "cc7", "cne"],
        "hybridEnabled": true,
        "defaultBusinessDays": 22,
        "minimumGuaranteedCap": 1800,
        "hybridFormulaLabel": "Nº de dias presenciais × (25% do valor integral do cargo) ÷ Nº de dias úteis no mês",
        "nonAccumulationNotice": "Vedada a acumulação com imóvel funcional, imóvel próprio na localidade ou percepção pelo cônjuge/companheiro (Lei nº 8.112/1990, art. 60-B; Portaria PGR/MPU nº 653/2013, arts. 2º e 7º).",
        "documentationNotice": "Regime híbrido exige nota fiscal de hospedagem discriminando as diárias/estada, registro de frequência eletrônica, plano de trabalho aprovado e declaração da chefia imediata (Portaria PGR/MPU nº 7/2025).",
        "incidences": {
          "ir": false,
          "pss": false,
          "funpresp": false,
          "ceiling": false
        }
      }
    ]
  }$housing$::jsonb;

  v_existing_id uuid;
  v_act jsonb;
  v_act_id uuid;
  v_app record;
BEGIN
  LOCK TABLE public.power_config, public.org_config, public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  -- 1. power_config('MPU', 'health_plan_rules')
  SELECT id INTO v_existing_id
  FROM public.power_config
  WHERE power_name = 'MPU'
    AND config_key = 'health_plan_rules'
    AND valid_to IS NULL
  LIMIT 1;

  IF v_existing_id IS NULL THEN
    INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
    VALUES ('MPU', 'health_plan_rules', v_health_value, DATE '2026-04-01', NULL);
  ELSE
    UPDATE public.power_config
    SET config_value = v_health_value,
        updated_at = now()
    WHERE id = v_existing_id
      AND config_value IS DISTINCT FROM v_health_value;
  END IF;

  -- 2. power_config('MPU', 'housing_allowance_rules')
  SELECT id INTO v_existing_id
  FROM public.power_config
  WHERE power_name = 'MPU'
    AND config_key = 'housing_allowance_rules'
    AND valid_to IS NULL
  LIMIT 1;

  IF v_existing_id IS NULL THEN
    INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
    VALUES ('MPU', 'housing_allowance_rules', v_housing_value, DATE '2025-02-01', NULL);
  ELSE
    UPDATE public.power_config
    SET config_value = v_housing_value,
        updated_at = now()
    WHERE id = v_existing_id
      AND config_value IS DISTINCT FROM v_housing_value;
  END IF;

  -- 3. org_config('mpu'): habilita health_plan_rules, housing_allowance_rules e org_capabilities
  UPDATE public.org_config
  SET configuration = jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              coalesce(configuration, '{}'::jsonb),
              '{health_plan_rules}',
              coalesce(configuration->'health_plan_rules', '{}'::jsonb) || '{"enabled": true}'::jsonb,
              true
            ),
            '{housing_allowance_rules}',
            coalesce(configuration->'housing_allowance_rules', '{}'::jsonb) || '{"enabled": true}'::jsonb,
            true
          ),
          '{org_capabilities,healthPlan}',
          '{
            "normativeProfile": "mpu",
            "planName": "Plan-Assiste (MPU)",
            "normBadge": "Boletim de Serviço MPU (08/04/2026) · NCs nº 47 e nº 49/2026"
          }'::jsonb,
          true
        ),
        '{org_capabilities,housingAllowance}',
        '{
          "normativeProfile": "mpu",
          "normBadge": "Portaria PGR/MPU nº 7/2025 (Anexo I) · Portaria PGR/MPU nº 653/2013 · Lei nº 8.112/1990"
        }'::jsonb,
        true
      ),
      updated_at = now()
  WHERE org_slug = 'mpu'
    AND power_name = 'MPU';

  -- 4. Catálogo de normas (/admin/normas): NCs nº 47 e nº 49/2026 (Plan-Assiste) e Portarias PGR/MPU nº 653/2013 e nº 7/2025
  FOR v_act IN SELECT value FROM jsonb_array_elements($acts$[
    {
      "issuer": "Plan-Assiste / MPU",
      "kind": "Norma Complementar",
      "number": "47",
      "year": "2026",
      "summary": "Atualiza a tabela de mensalidades por faixa etária (vigência 01/04/2026), regras de beneficiários e os limites individuais bimestrais de coparticipação (R$ 6.183,00 geral e R$ 30.923,00 especificados desde maio/2026) do Plan-Assiste.",
      "source": "https://transparencia.mpf.mp.br/conteudo/diarios-e-boletins/boletim-de-servico-do-mpu-extras/2026/boletim-de-servico-do-mpu-extras_2026_04_1s.pdf/at_download/file",
      "publication": "2026-04-08",
      "validFrom": "2026-04-01",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Publicada no Boletim de Serviço do MPU Extra de 08/04/2026. Teto mensal de desconto em folha de 7,5% da remuneração do Analista C-13.",
      "applications": [
        {
          "id": "a0004726-4001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Plan-Assiste — Tabela abril/2026 e coparticipação",
          "rule": "Mensalidades por faixa etária (00–18 a 59+) para titulares, dependentes e beneficiários especiais, teto em folha de 7,5% do Analista C-13 e limites bimestrais de coparticipação (R$ 6.183,00 / R$ 30.923,00 a partir de 05/2026).",
          "provision": "Tabela de mensalidades e limites de coparticipação",
          "from": "2026-04-01",
          "to": "",
          "impact": "Habilita o card Plan-Assiste (MPU) na etapa Descontos com apuração automática por faixa etária e teto mensal em folha.",
          "status": "implemented",
          "evidence": "power_config(MPU).health_plan_rules; healthPlanCalculations.ts; HealthPlanCard.tsx; tests/healthPlan.test.ts"
        }
      ],
      "relations": []
    },
    {
      "issuer": "Plan-Assiste / MPU",
      "kind": "Norma Complementar",
      "number": "49",
      "year": "2026",
      "summary": "Reajusta a contribuição mensal ao Fundo Garantidor de Cobertura de Saldo Devedor de Coparticipação (FGC) do Plan-Assiste para R$ 9,00 por titular a partir de abril de 2026.",
      "source": "https://transparencia.mpf.mp.br/conteudo/diarios-e-boletins/boletim-de-servico-do-mpu-extras/2026/boletim-de-servico-do-mpu-extras_2026_04_1s.pdf/at_download/file",
      "publication": "2026-04-08",
      "validFrom": "2026-04-01",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Publicada no Boletim de Serviço do MPU Extra de 08/04/2026; altera a NC nº 15/2019.",
      "applications": [
        {
          "id": "a0004926-4001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Plan-Assiste — Fundo Garantidor de Cobertura (R$ 9,00)",
          "rule": "Cobrança mensal de R$ 9,00 por titular para o Fundo Garantidor de Cobertura, somada à mensalidade etária e sujeita ao teto em folha.",
          "provision": "FGC mensal por titular",
          "from": "2026-04-01",
          "to": "",
          "impact": "Soma automaticamente R$ 9,00 ao desconto mensal quando o titular está incluído na simulação do Plan-Assiste.",
          "status": "implemented",
          "evidence": "power_config(MPU).health_plan_rules.versions[0].guarantorFundMonthly; healthPlanCalculations.ts"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "653",
      "year": "2013",
      "summary": "Dispõe sobre a concessão de auxílio-moradia aos servidores do Ministério Público da União ocupantes de cargos em comissão (CC-4 a CC-7 e CNE).",
      "source": "https://www.mpf.mp.br/pgr/transparencia",
      "publication": "2013-09-18",
      "validFrom": "2013-09-18",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Teto de 25% do valor integral do cargo em comissão ocupado, condicionado à comprovação de despesa e vedações dos arts. 2º e 7º.",
      "applications": [
        {
          "id": "a0653130-4001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Auxílio-Moradia integral (MPU)",
          "rule": "Ressarcimento limitado a 25% do valor integral do cargo em comissão elegível (CC-4 a CC-7 e CNE) e à despesa comprovada, observadas as vedações legais.",
          "provision": "Arts. 1º, 2º e 7º",
          "from": "2025-02-01",
          "to": "",
          "impact": "Calcula o teto mensal integral (25% do valor integral do CC/CNE) e valida a despesa comprovada e os requisitos de não acumulação.",
          "status": "implemented",
          "evidence": "power_config(MPU).housing_allowance_rules; housingAllowanceCalculations.ts; HousingAllowanceCard.tsx"
        }
      ],
      "relations": []
    },
    {
      "issuer": "PGR/MPU",
      "kind": "Portaria",
      "number": "7",
      "year": "2025",
      "summary": "Altera a Portaria PGR/MPU nº 653/2013 para disciplinar o pagamento parcial do auxílio-moradia aos servidores do MPU em regime híbrido de trabalho (Anexo I).",
      "source": "https://basedeconhecimento.cgu.gov.br/bitstreams/af94fdb5-2a24-4426-abab-78135f985574/download",
      "publication": "2025-02-03",
      "validFrom": "2025-02-03",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Anexo I: Valor = (Nº de dias presenciais × 25% do valor do cargo) ÷ Nº de dias úteis no mês, limitado à nota fiscal de hospedagem.",
      "applications": [
        {
          "id": "a0000725-4001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Auxílio-Moradia híbrido (MPU — Anexo I)",
          "rule": "Pagamento proporcional aos dias presenciais frente aos dias úteis do mês sobre 25% do valor integral do cargo em comissão, limitado ao valor da nota fiscal/comprovante.",
          "provision": "Anexo I",
          "from": "2025-02-03",
          "to": "",
          "impact": "Habilita a modalidade híbrida de Auxílio-Moradia com cálculo proporcional e validação documental na etapa Créditos Eventuais.",
          "status": "implemented",
          "evidence": "power_config(MPU).housing_allowance_rules; housingAllowanceCalculations.ts; tests/housingAllowance.test.ts"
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

  -- 5. Vincula também a Lei nº 8.112/1990 (arts. 60-A a 60-E) ao MPU para Auxílio-Moradia
  FOR v_app IN SELECT * FROM (VALUES
    ('União', 'Lei', '8112', '1990', 'Auxílio-Moradia (MPU)',
      'Ressarcimento indenizatório de despesas comprovadas com moradia ou hospedagem (arts. 60-A a 60-E), até 25% do CC-4..CC-7/CNE, isento de IR, PSS/INSS e teto.',
      'Arts. 60-A a 60-E', '2025-02-01',
      'Garante isenção de IR, PSS/INSS, Funpresp e exclusão do teto constitucional para o Auxílio-Moradia no MPU.',
      'power_config(MPU).housing_allowance_rules; housingAllowanceCalculations.ts; AgencyCalculationEngine.ts')
  ) AS rows(issuer, kind, number_norm, year, subject, rule, provision, effects_from, impact, evidence) LOOP
    SELECT id INTO v_act_id
    FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = lower(btrim(v_app.issuer))
      AND lower(btrim(document->>'kind')) = lower(btrim(v_app.kind))
      AND replace(btrim(document->>'number'), '.', '') = v_app.number_norm
      AND document->>'year' = v_app.year
    FOR UPDATE;

    IF v_act_id IS NOT NULL THEN
      UPDATE public.normative_acts
      SET document = jsonb_set(
            document,
            '{applications}',
            coalesce(document->'applications', '[]'::jsonb) || jsonb_build_array(
              jsonb_build_object(
                'id', gen_random_uuid(),
                'org', 'mpu',
                'subject', v_app.subject,
                'rule', v_app.rule,
                'provision', v_app.provision,
                'from', v_app.effects_from,
                'to', '',
                'impact', v_app.impact,
                'status', 'implemented',
                'evidence', v_app.evidence
              )
            ),
            true
          ),
          revision = revision + 1,
          updated_at = now()
      WHERE id = v_act_id
        AND NOT EXISTS (
          SELECT 1 FROM jsonb_array_elements(coalesce(document->'applications', '[]'::jsonb)) item
          WHERE item->>'org' = 'mpu' AND item->>'subject' = v_app.subject
        );
    END IF;
  END LOOP;
END
$mpu_wave4$;
