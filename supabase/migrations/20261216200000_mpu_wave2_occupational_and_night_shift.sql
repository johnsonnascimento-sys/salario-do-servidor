-- Onda 2 MPU: Adicionais Ocupacionais (Insalubridade, Periculosidade, Irradiação Ionizante e Raios X)
-- e Adicional Noturno / Hora Extra Noturna com divisores da Portaria PGR/MPU nº 78/2019 (200, 150, 100).
-- Idempotente e incremental sobre o estado consolidado da Onda 1.

DO $mpu_wave2$
DECLARE
  v_occ_row public.global_config%ROWTYPE;
  v_versions jsonb;
  v_first jsonb;
  v_new_first jsonb;
  v_act jsonb;
  v_app record;
  v_act_id uuid;
BEGIN
  LOCK TABLE public.global_config, public.power_config, public.org_config, public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  -- 1. Atualiza (ou cria em instalação limpa) global_config.occupational_pay com Irradiação Ionizante (Decreto nº 877/1993)
  SELECT * INTO v_occ_row
  FROM public.global_config
  WHERE config_key = 'occupational_pay'
    AND valid_to IS NULL
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
    VALUES (
      'occupational_pay',
      jsonb_build_object(
        'versions',
        jsonb_build_array(
          jsonb_build_object(
            'valid_from', '2025-02-01',
            'valid_to', NULL,
            'source', 'Lei nº 8.270/1991, art. 12, I e §§ 2º e 3º. https://www.planalto.gov.br/ccivil_03/leis/l8270.htm',
            'ionizingSource', 'Lei nº 8.270/1991, art. 12, § 1º; Decreto nº 877/1993. https://www.planalto.gov.br/ccivil_03/decreto/1990-1994/d0877.htm',
            'rates', jsonb_build_object(
              'minimum', 5,
              'medium', 10,
              'maximum', 20,
              'xray', 10,
              'ionizing_min', 5,
              'ionizing_med', 10,
              'ionizing_max', 20
            ),
            'pss', false,
            'pssSource', 'Lei nº 10.887/2004, art. 4º, § 1º, VII e XXII. https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l10.887.htm',
            'incomeTaxSource', 'Decreto nº 9.580/2018, art. 36; Lei nº 7.713/1988, art. 12-A. https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm · https://www.planalto.gov.br/ccivil_03/leis/l7713compilada.htm',
            'funprespSource', 'Lei nº 12.618/2012, art. 16, § 1º. https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12618.htm'
          )
        )
      ),
      DATE '2026-12-02',
      NULL
    );
  ELSE
    v_versions := coalesce(v_occ_row.config_value->'versions', '[]'::jsonb);
    IF jsonb_array_length(v_versions) = 0 THEN
      RAISE EXCEPTION 'Configuração global occupational_pay sem versões.';
    END IF;

    v_first := v_versions->0;
    v_new_first := jsonb_set(
      jsonb_set(
        v_first,
        '{rates}',
        coalesce(v_first->'rates', '{}'::jsonb) || '{"ionizing_min": 5, "ionizing_med": 10, "ionizing_max": 20}'::jsonb,
        true
      ),
      '{ionizingSource}',
      to_jsonb('Lei nº 8.270/1991, art. 12, § 1º; Decreto nº 877/1993. https://www.planalto.gov.br/ccivil_03/decreto/1990-1994/d0877.htm'::text),
      true
    );

    IF v_new_first IS DISTINCT FROM v_first THEN
      UPDATE public.global_config
      SET config_value = jsonb_set(
            config_value,
            '{versions}',
            jsonb_build_array(v_new_first) || CASE
              WHEN jsonb_array_length(v_versions) > 1 THEN (
                SELECT coalesce(jsonb_agg(elem ORDER BY ord), '[]'::jsonb)
                FROM jsonb_array_elements(v_versions) WITH ORDINALITY AS t(elem, ord)
                WHERE ord > 1
              )
              ELSE '[]'::jsonb
            END,
            true
          ),
          updated_at = now()
      WHERE id = v_occ_row.id;
    END IF;
  END IF;

  -- 2. Registra power_config('MPU', 'occupational_ceiling') com referência à Resolução CNMP nº 10/2006
  IF NOT EXISTS (
    SELECT 1 FROM public.power_config
    WHERE power_name = 'MPU'
      AND config_key = 'occupational_ceiling'
      AND valid_to IS NULL
  ) THEN
    INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
    VALUES (
      'MPU',
      'occupational_ceiling',
      jsonb_build_object(
        'versions',
        jsonb_build_array(
          jsonb_build_object(
            'valid_from', '2025-02-01',
            'valid_to', NULL,
            'source', 'Resolução CNMP nº 10/2006, art. 4º (CF/88, art. 37, XI). https://www.cnmp.mp.br/atos-e-normas/norma/317/'
          )
        )
      ),
      DATE '2025-02-01',
      NULL
    );
  END IF;

  -- 3. Atualiza org_config('mpu') espelhando supabase/catalogs/mpu/mpu.json
  UPDATE public.org_config
  SET configuration = jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              jsonb_set(
                coalesce(configuration, '{}'::jsonb),
                '{periculosidade_activation}',
                '{"enabled": true}'::jsonb,
                true
              ),
              '{adicional_noturno}',
              '{
                "enabled": true,
                "rate": 0.25,
                "reduced_hour_minutes": 52.5,
                "block_for_commissioned": true,
                "apply_to_overtime": true,
                "norm_reference": "Lei nº 8.112/1990, art. 75 · Portaria PGR/MPU nº 78/2019"
              }'::jsonb,
              true
            ),
            '{org_capabilities,overtime}',
            coalesce(configuration #> '{org_capabilities,overtime}', '{}'::jsonb) || '{
              "weeklyHoursPresets": [
                {
                  "hours": 40,
                  "divisor": 200,
                  "label": "40h semanais (Divisor 200) — Regra geral (Portaria PGR/MPU nº 78/2019)",
                  "shortLabel": "40h semanais (Divisor 200) — Regra geral"
                },
                {
                  "hours": 30,
                  "divisor": 150,
                  "label": "30h semanais (Divisor 150) — Demais carreiras da saúde (Portaria PGR/MPU nº 78/2019)",
                  "shortLabel": "30h semanais (Divisor 150) — Saúde"
                },
                {
                  "hours": 20,
                  "divisor": 100,
                  "label": "20h semanais (Divisor 100) — Médicos (Portaria PGR/MPU nº 78/2019)",
                  "shortLabel": "20h semanais (Divisor 100) — Médicos"
                }
              ],
              "nightOvertimeNormReference": "art. 75, parágrafo único, da Lei nº 8.112/1990 e Portaria PGR/MPU nº 78/2019"
            }'::jsonb,
            true
          ),
          '{org_capabilities,nightShiftHelp}',
          '{
            "normProfile": "mpu",
            "commissionBlockTitle": "Atenção para titular de FC/CC/CNE (Lei nº 8.112/1990, art. 19, § 1º · Portaria PGR/MPU nº 78/2019)",
            "commissionBlockMessage": "No MPU, ocupantes de cargo em comissão (CC/CNE) ou função de confiança (FC) submetem-se ao regime de integral dedicação ao serviço, devendo conferir o cabimento administrativo do adicional noturno na unidade. O cálculo permanece liberado para fins de simulação."
          }'::jsonb,
          true
        ),
        '{org_capabilities,occupationalPay}',
        '{
          "usesCjfCommissionReference": false,
          "insalubridadeNormBadge": "Lei nº 8.112/1990, arts. 68–70 · Lei nº 8.270/1991, art. 12 · Decreto nº 877/1993",
          "dangerPayNormativeProfile": "mpu",
          "ionizingRadiationEnabled": true,
          "inaccumulableOccupationalModalities": true
        }'::jsonb,
        true
      ),
      updated_at = now()
  WHERE org_slug = 'mpu'
    AND power_name = 'MPU';

  -- 4. Catálogo de normas (/admin/normas): inserir Decreto nº 877/1993 e Resolução CNMP nº 10/2006
  FOR v_act IN SELECT value FROM jsonb_array_elements($acts$[
    {
      "issuer": "União",
      "kind": "Decreto",
      "number": "877",
      "year": "1993",
      "summary": "Regulamenta a concessão do adicional de irradiação ionizante de que trata o § 1º do art. 12 da Lei nº 8.270, de 17 de dezembro de 1991.",
      "source": "https://www.planalto.gov.br/ccivil_03/decreto/1990-1994/d0877.htm",
      "publication": "1993-07-21",
      "validFrom": "1993-07-21",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Percentuais de 5%, 10% e 20% sobre o vencimento básico mediante laudo técnico de comissão interna e normas da CNEN.",
      "applications": [
        {
          "id": "a0087793-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Irradiação ionizante",
          "rule": "Percentuais de 5%, 10% e 20% sobre o vencimento básico do cargo efetivo, inacumuláveis com insalubridade, periculosidade e raios X",
          "provision": "Arts. 1º a 5º e Anexo Único",
          "from": "2025-02-01",
          "to": "",
          "impact": "Habilita as modalidades ionizing_min, ionizing_med e ionizing_max no simulador do MPU.",
          "status": "implemented",
          "evidence": "global_config.occupational_pay.rates.ionizing_*; org_config(mpu).org_capabilities.occupationalPay.ionizingRadiationEnabled; occupationalPayCalculations.ts"
        }
      ],
      "relations": []
    },
    {
      "issuer": "CNMP",
      "kind": "Resolução",
      "number": "10",
      "year": "2006",
      "summary": "Dispõe sobre a aplicação do teto remuneratório constitucional para os servidores do Ministério Público da União e para os servidores e membros dos Ministérios Públicos dos Estados que não adotam o subsídio.",
      "source": "https://www.cnmp.mp.br/atos-e-normas/norma/317/",
      "publication": "2006-07-07",
      "validFrom": "2006-07-07",
      "validTo": "",
      "checkedOn": "2026-12-16",
      "archived": false,
      "notes": "Art. 4º: sujeita ao teto constitucional as parcelas remuneratórias, incluindo os adicionais ocupacionais de insalubridade, periculosidade, irradiação ionizante e raios X.",
      "applications": [
        {
          "id": "a0001006-0001-4000-8000-000000000001",
          "org": "mpu",
          "subject": "Teto remuneratório — adicionais ocupacionais",
          "rule": "Inclusão dos adicionais ocupacionais no somatório sujeito ao teto remuneratório constitucional do MPU",
          "provision": "Art. 4º",
          "from": "2025-02-01",
          "to": "",
          "impact": "Registra power_config(MPU).occupational_ceiling para enquadramento de periculosidade e adicionais ocupacionais no teto.",
          "status": "implemented",
          "evidence": "power_config(MPU).occupational_ceiling; mapEffectiveConfig.ts; occupationalPayCalculations.ts"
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

  -- 5. Acrescenta vínculos do MPU nas fichas existentes (Lei 8.112/1990, Lei 8.270/1991 e Portaria PGR/MPU 78/2019)
  FOR v_app IN SELECT * FROM (VALUES
    ('União', 'Lei', '8112', '1990', 'Adicionais ocupacionais (MPU)',
      'Opção obrigatória entre adicionais ocupacionais inacumuláveis (insalubridade, periculosidade, irradiação ionizante e raios X) e caráter transitório',
      'Arts. 68 a 70', '2025-02-01',
      'Bloqueia o acúmulo de adicionais ocupacionais na mesma competência de origem no MPU.',
      'org_config(mpu).org_capabilities.occupationalPay.inaccumulableOccupationalModalities; occupationalPayCalculations.ts; tests/mpuCalculator.test.ts'),
    ('União', 'Lei', '8112', '1990', 'Adicional noturno (MPU)',
      'Acréscimo de 25% entre 22h e 5h com hora reduzida de 52m30s (inclusive sobre HE) e dedicação integral para FC/CC/CNE',
      'Art. 19, § 1º e art. 75, caput e parágrafo único', '2025-02-01',
      'Habilita Adicional Noturno ordinário e Hora Extra Noturna no MPU com alerta de dedicação integral para FC/CC/CNE.',
      'org_config(mpu).adicional_noturno; nightShiftCalculations.ts; overtimeCalculations.ts; tests/mpuCalculator.test.ts'),
    ('União', 'Lei', '8270', '1991', 'Adicionais ocupacionais (MPU)',
      'Percentuais sobre o vencimento básico: insalubridade e irradiação ionizante (5%, 10%, 20%), periculosidade e raios X (10%)',
      'Art. 12, I, II e §§ 1º a 3º', '2025-02-01',
      'Aplica as alíquotas federais de insalubridade, periculosidade, irradiação ionizante e raios X sobre o VB do MPU.',
      'global_config.occupational_pay + periculosidade_pay; org_config(mpu).periculosidade_activation; tests/mpuCalculator.test.ts'),
    ('PGR/MPU', 'Portaria', '78', '2019', 'Adicional noturno e divisores (MPU)',
      'Divisores mensais de 200h (regra geral 40h), 150h (saúde 30h) e 100h (médicos 20h) aplicados ao adicional noturno e à HE noturna',
      'Disposições de jornada e plantão', '2025-02-01',
      'Alinha os presets de jornada e divisores do Adicional Noturno e das Horas Extras do MPU à Portaria PGR/MPU nº 78/2019.',
      'org_config(mpu).org_capabilities.overtime.weeklyHoursPresets; NightShiftCard.tsx; tests/mpuCalculator.test.ts')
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
$mpu_wave2$;
