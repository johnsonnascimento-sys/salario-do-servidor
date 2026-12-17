-- Plan-Assiste: NC 34/2023, art. 8º, §§ 1º a 5º, com as redações das NCs 42/2025 e 47/2026.
DO $plan_assiste$
DECLARE
  compiled_source text := 'https://planassiste.mpu.mp.br/o-plan-assiste/normas/normas-cpmplementares/Norma_Complementar_34_Compliada2026.pdf';
  amendment_source text := 'https://planassiste.mpu.mp.br/o-plan-assiste/normas/normas-cpmplementares/Norma_complementar_42_RETIFICADA.pdf';
  reference_id uuid;
  act record;
  revised jsonb;
  cap_rule jsonb := '{
    "rate": 0.085, "basis": "holder_net_pay", "label": "8,5% da remuneração líquida do titular"
  }';
  bimonthly_rules jsonb := '[
    {"valid_from":"2025-05-01","valid_to":"2026-04-30","general":5930.23,"specified":29659.55,"source":"NC Plan-Assiste nº 42/2025, arts. 1º e 2º"},
    {"valid_from":"2026-05-01","valid_to":null,"general":6183,"specified":30923,"source":"NC Plan-Assiste nº 47/2026, arts. 1º e 2º"}
  ]';
BEGIN
  LOCK TABLE public.power_config, public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  WITH corrected AS (
    SELECT p.id, jsonb_agg(
      CASE WHEN version->>'valid_from' = '2026-04-01' THEN
        version || jsonb_build_object(
          'monthlyPayrollCap', cap_rule, 'coparticipationBimonthlyLimits', bimonthly_rules
        )
      ELSE version END ORDER BY sequence
    ) AS versions
    FROM public.power_config p
    CROSS JOIN LATERAL jsonb_array_elements(p.config_value->'versions') WITH ORDINALITY AS rules(version, sequence)
    WHERE p.power_name = 'MPU' AND p.config_key = 'health_plan_rules' AND p.valid_to IS NULL
    GROUP BY p.id
  ), closed AS (
    UPDATE public.power_config p
    SET valid_to = greatest(p.valid_from, DATE '2026-12-17'), updated_at = now()
    FROM corrected
    WHERE p.id = corrected.id AND p.config_value->'versions' IS DISTINCT FROM corrected.versions
    RETURNING p.power_name, p.config_key, p.valid_to, jsonb_set(p.config_value, '{versions}', corrected.versions) AS value
  )
  INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
  SELECT power_name, config_key, value, valid_to, NULL FROM closed;

  INSERT INTO public.normative_acts (document)
  VALUES (jsonb_build_object(
    'issuer', 'Plan-Assiste / MPU', 'kind', 'Norma Complementar', 'number', '34', 'year', '2023',
    'summary', 'Disciplina a contribuição mensal, a coparticipação e os beneficiários do Plan-Assiste.',
    'source', compiled_source, 'publication', '', 'validFrom', '',
    'validTo', '', 'checkedOn', '2026-12-17', 'archived', false,
    'notes', 'Texto compilado. A contribuição etária segue o art. 7º. A consignação e os limites individuais de coparticipação seguem o art. 8º.',
    'applications', '[]'::jsonb, 'relations', '[]'::jsonb
  )) ON CONFLICT DO NOTHING;

  SELECT id INTO reference_id FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'plan-assiste / mpu'
    AND lower(btrim(document->>'kind')) = 'norma complementar'
    AND document->>'number' = '34' AND document->>'year' = '2023';

  INSERT INTO public.normative_acts (document)
  VALUES (jsonb_build_object(
    'issuer', 'Plan-Assiste / MPU', 'kind', 'Norma Complementar', 'number', '42', 'year', '2025',
    'summary', 'Altera a consignação mensal de coparticipação e a proteção individual bimestral.',
    'source', amendment_source, 'publication', '2025-03-14', 'validFrom', '2025-03-14',
    'validTo', '', 'checkedOn', '2026-12-17', 'archived', false,
    'notes', 'A taxa mensal passou a valer em abril de 2025. Os limites individuais tiveram efeitos a partir de maio de 2025.',
    'relations', jsonb_build_array(jsonb_build_object(
      'kind', 'amends', 'targetId', reference_id::text, 'from', '2025-04-01',
      'provision', 'Art. 8º, §§ 1º e 4º, da NC 34/2023', 'source', amendment_source
    )),
    'applications', jsonb_build_array(jsonb_build_object(
      'id', 'a0004225-4001-4000-8000-000000000001', 'org', 'mpu',
      'subject', 'Plan-Assiste — Consignação mensal de coparticipação',
      'rule', 'Limite de 8,5% da remuneração líquida do titular sobre a coparticipação em folha.',
      'provision', 'NC 42/2025, arts. 1º e 2º, c/c NC 34/2023, art. 8º, §§ 1º e 2º',
      'from', '2025-04-01', 'to', '', 'status', 'implemented',
      'impact', 'Aplica a taxa às estimativas cobertas pela tabela do simulador a partir de abril de 2026.',
      'evidence', 'power_config(MPU).health_plan_rules; healthPlanCalculations.ts; tests/healthPlan.test.ts'
    ))
  )) ON CONFLICT DO NOTHING;

  FOR act IN
    SELECT id, document FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'plan-assiste / mpu'
      AND lower(btrim(document->>'kind')) = 'norma complementar'
      AND document->>'year' = '2026' AND document->>'number' IN ('47', '49')
  LOOP
    SELECT jsonb_set(act.document, '{applications}', coalesce(jsonb_agg(
      CASE
        WHEN application->>'id' = 'a0004726-4001-4000-8000-000000000001' THEN
          application || '{"rule":"Mensalidades por faixa etária e limites individuais por bimestre do atendimento, observadas as exceções normativas.","provision":"Arts. 1º a 3º; NC 34/2023, art. 8º, §§ 4º e 5º","impact":"Aplica a tabela de abril/2026 e os limites a partir de maio/2026."}'::jsonb
        WHEN application->>'id' = 'a0004926-4001-4000-8000-000000000001' THEN
          application || '{"rule":"Fundo Garantidor de R$ 9,00 por titular, somado à contribuição mensal."}'::jsonb
        ELSE application
      END ORDER BY sequence
    ), '[]'::jsonb)) INTO revised
    FROM jsonb_array_elements(act.document->'applications') WITH ORDINALITY AS applications(application, sequence);

    IF act.document->>'number' = '47' THEN
      revised := jsonb_set(revised, '{notes}', to_jsonb(
        'Tabela vigente desde abril/2026. Os limites individuais entram em vigor em maio/2026 conforme a data do atendimento.'::text
      ));
    END IF;
    IF revised IS DISTINCT FROM act.document THEN
      -- A migração versionada documenta a revisão, sem atribuição a um usuário do painel.
      UPDATE public.normative_acts SET document = revised, revision = revision + 1, updated_at = now()
      WHERE id = act.id;
    END IF;
  END LOOP;
END;
$plan_assiste$;
