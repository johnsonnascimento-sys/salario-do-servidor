-- Onda 3 do MPU: Perfis de Comissão (CC-1 a CC-7, CNE sem vínculo efetivo e opção de 65%).
-- Tabelas integrais verificadas:
--   - Fev/2025 a Jun/2026: Lei nº 13.316/2016 + Lei nº 14.524/2023 (parcela de fev/2025).
--   - Jul/2026 em diante: Lei nº 15.373/2026, Anexos II, III e IV (+8% linear).
-- Verificação normativa (art. 18, § 2º, da Lei nº 13.316/2016; Portaria PGR/MPU nº 32/2019):
--   O servidor efetivo ou cedido nomeado para CC-1..CC-7 ou CNE pode optar pela remuneração
--   do cargo efetivo/origem acrescida de 65% do valor integral do CC/CNE (cj_option_rate = 0.65)
--   ou pelo valor integral (100%). Não há trava legal de 75% na Lei nº 13.316/2016 nem na Lei nº 15.373/2026.

DO $mpu_wave3$
DECLARE
  v_commission_value jsonb := $commission${
    "enabled": false,
    "versions": [
      {
        "valid_from": "2025-02-01",
        "valid_to": "2026-06-30",
        "cj_integral": {
          "cc1": 4128.31,
          "cc2": 5917.30,
          "cc3": 6538.32,
          "cc4": 10990.74,
          "cc5": 13573.81,
          "cc6": 15430.68,
          "cc7": 17419.38,
          "cne": 18290.37
        },
        "fc": {
          "fc1": 1215.34,
          "fc2": 1413.14,
          "fc3": 2015.66
        },
        "cj_option_rate": 0.65,
        "source": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14524.htm"
      },
      {
        "valid_from": "2026-07-01",
        "valid_to": null,
        "cj_integral": {
          "cc1": 4458.57,
          "cc2": 6390.68,
          "cc3": 7061.39,
          "cc4": 11870.00,
          "cc5": 14659.71,
          "cc6": 16665.13,
          "cc7": 18812.93,
          "cne": 19753.60
        },
        "fc": {
          "fc1": 1312.57,
          "fc2": 1526.19,
          "fc3": 2176.91
        },
        "cj_option_rate": 0.65,
        "source": "https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/L15373.htm"
      }
    ]
  }$commission$::jsonb;
  v_rgps_fallback jsonb := $rgps${
    "versions": [
      {
        "valid_from": "2025-01-01",
        "valid_to": "2025-12-31",
        "teto": 8157.41,
        "faixas": [
          {"ate": 1518.00, "aliq": 0.075},
          {"ate": 2793.88, "aliq": 0.09},
          {"ate": 4190.83, "aliq": 0.12},
          {"ate": 8157.41, "aliq": 0.14}
        ],
        "source": "https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal"
      },
      {
        "valid_from": "2026-01-01",
        "valid_to": "2026-12-31",
        "teto": 8475.55,
        "faixas": [
          {"ate": 1621.00, "aliq": 0.075},
          {"ate": 2902.84, "aliq": 0.09},
          {"ate": 4354.27, "aliq": 0.12},
          {"ate": 8475.55, "aliq": 0.14}
        ],
        "source": "https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal"
      }
    ]
  }$rgps$::jsonb;
  v_existing_commission_id uuid;
  v_act_id uuid;
  v_app record;
BEGIN
  LOCK TABLE public.global_config, public.power_config, public.org_config IN SHARE ROW EXCLUSIVE MODE;

  -- 1. Registra ou atualiza power_config('MPU', 'commission_rules') com tabelas integrais CC-1..CC-7, CNE e FC-1..FC-3
  SELECT id INTO v_existing_commission_id
  FROM public.power_config
  WHERE power_name = 'MPU'
    AND config_key = 'commission_rules'
    AND valid_to IS NULL
  LIMIT 1;

  IF v_existing_commission_id IS NULL THEN
    INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
    VALUES ('MPU', 'commission_rules', v_commission_value, DATE '2025-02-01', NULL);
  ELSE
    UPDATE public.power_config
    SET config_value = v_commission_value,
        updated_at = now()
    WHERE id = v_existing_commission_id
      AND config_value IS DISTINCT FROM v_commission_value;
  END IF;

  -- 2. Habilita commission_rules no org_config('mpu'), espelhando supabase/catalogs/mpu/mpu.json
  UPDATE public.org_config
  SET configuration = jsonb_set(
        coalesce(configuration, '{}'::jsonb),
        '{commission_rules}',
        coalesce(configuration->'commission_rules', '{}'::jsonb) || '{"enabled": true}'::jsonb,
        true
      ),
      updated_at = now()
  WHERE org_slug = 'mpu'
    AND power_name = 'MPU'
    AND coalesce(configuration #> '{commission_rules,enabled}', 'false'::jsonb) IS DISTINCT FROM 'true'::jsonb;

  -- 3. Garante defensivamente global_config('rgps_tables') para instalações limpas pós-cutoff
  IF NOT EXISTS (
    SELECT 1 FROM public.global_config
    WHERE config_key = 'rgps_tables'
      AND valid_to IS NULL
  ) THEN
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
    VALUES ('rgps_tables', v_rgps_fallback, DATE '2025-01-01', NULL);
  END IF;

  -- 4. Garante defensivamente a ficha da Lei nº 8.212/1991 caso esteja ausente em clean-install
  IF NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'união'
      AND lower(btrim(document->>'kind')) = 'lei'
      AND replace(btrim(document->>'number'), '.', '') = '8212'
      AND document->>'year' = '1991'
  ) THEN
    INSERT INTO public.normative_acts (document)
    VALUES ($act8212${
      "issuer": "União",
      "kind": "Lei",
      "number": "8.212",
      "year": "1991",
      "summary": "Dispõe sobre a organização da Seguridade Social, institui Plano de Custeio, e dá outras providências.",
      "source": "https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm",
      "publication": "1991-07-25",
      "validFrom": "1991-07-25",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Enquadramento previdenciário no RGPS para ocupantes de cargo em comissão sem vínculo efetivo e teto/alíquotas progressivas do INSS.",
      "applications": [],
      "relations": []
    }$act8212$::jsonb);
  END IF;

  -- 5. Acrescenta vínculos do MPU nas fichas de /admin/normas de forma idempotente
  FOR v_app IN SELECT * FROM (VALUES
    ('União', 'Lei', '13316', '2016', 'Perfis de comissão e opção de 65% (MPU)',
      'Retribuição integral dos CCs/CNE para sem vínculo efetivo e opção de 65% sobre o valor integral do CC/CNE para efetivos/cedidos (art. 18, § 2º). Verificação normativa: inexiste trava/teto de 75%.',
      'Art. 18, § 2º, e Anexos IV a VI', '2025-02-01',
      'Habilita os perfis exclusive_cj e external no simulador do MPU com opção de 65% (sem teto de 75%) e valores integrais CC-1..CC-7, CNE e FC-1..FC-3.',
      'power_config(MPU).commission_rules; org_config(mpu).commission_rules; commissionCalculations.ts; tests/mpuCalculator.test.ts'),
    ('União', 'Lei', '14524', '2023', 'Tabelas integrais de CC, CNE e FC (MPU 2025–2026)',
      'Vigência da 3ª parcela de reajuste (fev/2025 a jun/2026) aplicada aos valores integrais dos cargos em comissão (CC-1 a CC-7, CNE) e funções de confiança (FC-1 a FC-3).',
      'Anexos (parcela fev/2025)', '2025-02-01',
      'Fornece os valores integrais de CC-1..CC-7, CNE e FC-1..FC-3 para competências de 2025-02 a 2026-06.',
      'power_config(MPU).commission_rules.versions[0]; tests/mpuCalculator.test.ts'),
    ('União', 'Lei', '15373', '2026', 'Tabelas integrais de CC, CNE e FC (MPU jul/2026+)',
      'Reajuste de 8% sobre os valores integrais de CC-1 a CC-7, CNE e FC-1 a FC-3 a partir de julho de 2026, mantida a opção de 65% sem trava de 75%.',
      'Anexos II, III e IV', '2026-07-01',
      'Fornece os valores integrais atualizados de CC-1..CC-7, CNE e FC-1..FC-3 para competências a partir de 2026-07.',
      'power_config(MPU).commission_rules.versions[1]; tests/mpuCalculator.test.ts'),
    ('PGR/MPU', 'Portaria', '32', '2019', 'Opção remuneratória de CC/CNE e FC (MPU)',
      'Disciplina administrativa da opção pela remuneração do cargo efetivo/origem acrescida de 65% do CC/CNE ou pelo valor integral para comissionados e requisitados.',
      'Disciplina de opção CC/FC', '2025-02-01',
      'Alinha rótulos e opções de vínculo funcional para CC/CNE sem vínculo e cedidos/requisitados de fora do MPU.',
      'CommissionProfileFields.tsx; DynamicPayrollBaseSection.tsx; commissionPresentation.ts'),
    ('União', 'Lei', '8212', '1991', 'RGPS para CC/CNE sem vínculo efetivo (MPU)',
      'Segurado obrigatório do RGPS ao ocupante exclusivamente de cargo em comissão declarado em lei de livre nomeação e exoneração, com alíquotas progressivas até o teto do INSS.',
      'Art. 12, inciso I, alínea "g", e art. 20', '2025-02-01',
      'Calcula INSS mensal e de 13º progressivo até o teto de rgps_tables para o perfil exclusive_cj do MPU sem PSS/Funpresp.',
      'global_config.rgps_tables; commissionCalculations.ts; tests/mpuCalculator.test.ts'),
    ('PGR/MPU', 'Portaria', '350', '2010', 'Auxílio-Transporte para CC/CNE sem vínculo efetivo (MPU)',
      'Cota-parte de 6% incidente sobre a remuneração integral do CC/CNE (proporcional a 22 dias) para ocupante sem cargo efetivo, conforme alteração pela Portaria PGR/MPU nº 151/2024.',
      'Regra de custeio de 6% / 22 dias (alt. Portaria PGR/MPU nº 151/2024)', '2025-02-01',
      'Apura auxTransporteDebito sobre o valor integral do CC/CNE quando não há vencimento básico efetivo.',
      'benefitsCalculations.ts; tests/mpuCalculator.test.ts')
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
$mpu_wave3$;
