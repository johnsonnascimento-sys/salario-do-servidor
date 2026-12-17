-- JMU transport indemnity: ATN STM 1026/2026 (R$ 2.281,00), effective on
-- publication in BJM on 18/12/2026, revoking ATN STM 935/2026 (ended 17/12/2026).
-- Preserves full historical versions[] and updates /admin/normas catalog.
DO $jmu_transport_atn_1026$
DECLARE
  v_hist_596 jsonb := $json$
  {
    "validFrom": "2022-10-21",
    "validTo": "2026-02-12",
    "fullAmount": 2075.88,
    "divisor": 20,
    "incidences": { "ir": false, "pss": false, "funpresp": false },
    "normativeLabel": "ATN STM nº 212/2017 • nº 596/2022",
    "reference": "ATN STM nº 596/2022, arts. 1º a 3º; BJM nº 41, de 21/10/2022, p. 2942"
  }
  $json$::jsonb;

  v_hist_935_closed jsonb := $json$
  {
    "validFrom": "2026-02-13",
    "validTo": "2026-12-17",
    "fullAmount": 2168.46,
    "divisor": 20,
    "incidences": { "ir": false, "pss": false, "funpresp": false },
    "normativeLabel": "ATN STM nº 212/2017 • nº 935/2026",
    "reference": "ATN STM nº 935/2026, arts. 1º a 3º; BJM nº 006, de 13/02/2026, p. 407"
  }
  $json$::jsonb;

  v_new_1026 jsonb := $json$
  {
    "validFrom": "2026-12-18",
    "validTo": null,
    "fullAmount": 2281,
    "divisor": 20,
    "incidences": { "ir": false, "pss": false, "funpresp": false },
    "normativeLabel": "ATN STM nº 212/2017 • nº 1026/2026",
    "reference": "ATN STM nº 1026/2026, arts. 1º a 3º; BJM de 18/12/2026"
  }
  $json$::jsonb;

  v_info text := 'Ressarcimento das despesas com veículo particular utilizado em diligências externas pelo Oficial de Justiça Avaliador Federal ou por servidor designado como oficial de justiça ad hoc. O pagamento é integral a partir de 20 dias de serviço externo no mês e proporcional abaixo desse número.';
  v_new_amount_note text := 'Valor integral: R$ 2.281,00 (20 dias), fixado pelo ATN STM nº 1026/2026, vigente desde 18/12/2026 (revogou o ATN STM nº 935/2026). A simulação não substitui formulário, diligências, certidões e atestação pelo juiz ou diretor exigidos pelo art. 3º do ATN STM nº 212/2017.';
  v_default_notes jsonb := jsonb_build_array(
    'Considere somente dias elegíveis, já excluídos férias, licenças e demais afastamentos, ainda que considerados de efetivo exercício (art. 3º, § 2º, do ATN STM nº 212/2017).',
    'Exclua os dias impedidos pelo recebimento de diárias, nos termos do art. 4º, § 2º, do ATN STM nº 212/2017, incluído pelo ATN nº 536/2022. Havendo diárias no mês, confira as datas; a coincidência mensal não elimina o direito dos demais dias.',
    'Não são elegíveis a remessa de autos à DPU ou ao MPM para intimação (art. 1º, § 4º), nem o uso de veículo oficial ou suprimento de fundos para essa finalidade (art. 4º).',
    'Valor integral: R$ 2.281,00 (20 dias), fixado pelo ATN STM nº 1026/2026, vigente desde 18/12/2026 (revogou o ATN STM nº 935/2026). A simulação não substitui formulário, diligências, certidões e atestação pelo juiz ou diretor exigidos pelo art. 3º do ATN STM nº 212/2017.',
    'IR isento: Decreto nº 9.580/2018, art. 35, I, e. PSS excluído: Lei nº 10.887/2004, art. 4º, § 1º, III. Fora do salário de participação ordinário da Funpresp-Jud.',
    'Nos meses em que houver mudança de vigência, a simulação utiliza o valor atualizado vigente ao final do mês e exibe alerta sobre a data da alteração. Essa convenção de simulação não altera a vigência legal nem substitui a conferência do pagamento devido.'
  );

  current_rule jsonb;
  proposed_rule jsonb;
  next_versions jsonb;
  next_notes jsonb;
  target_org text;

  v_atn935_id uuid;
  v_atn935_doc jsonb;
  v_atn935_apps jsonb;
BEGIN
  LOCK TABLE public.org_config, public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  IF NOT EXISTS (SELECT 1 FROM public.org_config WHERE org_slug = 'jmu') THEN
    RAISE EXCEPTION 'Missing JMU org_config: register organ before transport indemnity update';
  END IF;

  FOR target_org IN
    SELECT org_slug FROM public.org_config WHERE org_slug IN ('jmu', 'stm')
  LOOP
    SELECT configuration -> 'transport_indemnity' INTO current_rule
      FROM public.org_config WHERE org_slug = target_org;

    IF current_rule IS NULL THEN
      proposed_rule := jsonb_build_object(
        'enabled', true,
        'divisor', 20,
        'transitionPolicy', 'latest_in_month',
        'versions', jsonb_build_array(v_hist_596, v_hist_935_closed, v_new_1026),
        'normativeLabel', 'ATN STM nº 212/2017 • nº 1026/2026',
        'info', v_info,
        'notes', v_default_notes,
        'incidences', '{"ir":false,"pss":false,"funpresp":false}'::jsonb
      );
    ELSE
      IF jsonb_typeof(current_rule -> 'versions') IS DISTINCT FROM 'array' THEN
        RAISE EXCEPTION 'Missing transport indemnity versions array for %; preserve and review configuration', target_org;
      END IF;

      IF EXISTS (
        SELECT 1 FROM jsonb_array_elements(current_rule -> 'versions') AS v
        WHERE v ->> 'validFrom' = '2026-12-18'
      ) THEN
        next_versions := current_rule -> 'versions';
      ELSE
        SELECT jsonb_agg(
          CASE
            WHEN elem ->> 'validFrom' = '2026-02-13'
              THEN jsonb_set(elem, '{validTo}', '"2026-12-17"'::jsonb, true)
            ELSE elem
          END
          ORDER BY ordinal
        )
        INTO next_versions
        FROM jsonb_array_elements(current_rule -> 'versions') WITH ORDINALITY AS t(elem, ordinal);

        next_versions := coalesce(next_versions, '[]'::jsonb) || jsonb_build_array(v_new_1026);
      END IF;

      proposed_rule := jsonb_set(current_rule, '{versions}', next_versions, false);
      proposed_rule := jsonb_set(proposed_rule, '{normativeLabel}', '"ATN STM nº 212/2017 • nº 1026/2026"'::jsonb, true);

      IF jsonb_typeof(proposed_rule -> 'notes') = 'array' THEN
        SELECT jsonb_agg(
          CASE
            WHEN elem::text LIKE '"Valor integral: R$ 2.168,46 (20 dias), fixado pelo ATN STM nº 935/2026%'
              THEN to_jsonb(v_new_amount_note)
            ELSE elem
          END
          ORDER BY ordinal
        )
        INTO next_notes
        FROM jsonb_array_elements(proposed_rule -> 'notes') WITH ORDINALITY AS t(elem, ordinal);

        proposed_rule := jsonb_set(proposed_rule, '{notes}', coalesce(next_notes, '[]'::jsonb), false);
      END IF;
    END IF;

    IF proposed_rule IS DISTINCT FROM current_rule THEN
      UPDATE public.org_config
        SET configuration = jsonb_set(coalesce(configuration, '{}'::jsonb), '{transport_indemnity}', proposed_rule, true),
            updated_at = now()
        WHERE org_slug = target_org;
    END IF;
  END LOOP;

  -- Close ATN STM 935/2026 in /admin/normas if present and still open.
  SELECT id, document INTO v_atn935_id, v_atn935_doc
  FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'stm'
    AND lower(btrim(document->>'kind')) = 'ato normativo'
    AND replace(btrim(document->>'number'), '.', '') = '935'
    AND document->>'year' = '2026'
  LIMIT 1;

  IF v_atn935_id IS NOT NULL AND coalesce(v_atn935_doc->>'validTo', '') = '' THEN
    v_atn935_doc := jsonb_set(v_atn935_doc, '{validTo}', '"2026-12-17"'::jsonb, true);

    IF jsonb_typeof(v_atn935_doc -> 'applications') = 'array' THEN
      SELECT jsonb_agg(
        CASE
          WHEN app->>'org' = 'jmu' AND coalesce(app->>'to', '') = ''
            THEN jsonb_set(app, '{to}', '"2026-12-17"'::jsonb, true)
          ELSE app
        END
        ORDER BY ordinal
      )
      INTO v_atn935_apps
      FROM jsonb_array_elements(v_atn935_doc -> 'applications') WITH ORDINALITY AS t(app, ordinal);

      v_atn935_doc := jsonb_set(v_atn935_doc, '{applications}', coalesce(v_atn935_apps, '[]'::jsonb), true);
    END IF;

    UPDATE public.normative_acts
      SET document = v_atn935_doc,
          revision = revision + 1,
          updated_at = now()
      WHERE id = v_atn935_id;
  END IF;

  -- Register ATN STM 1026/2026 in /admin/normas idempotently.
  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'STM',
    'kind', 'Ato Normativo',
    'number', '1026',
    'year', '2026',
    'summary', 'Dispõe sobre o valor da Indenização de Transporte de que trata o Ato Normativo nº 212/2017 no âmbito da Justiça Militar da União (R$ 2.281,00), revogando o Ato Normativo nº 935/2026.',
    'source', '',
    'publication', '2026-12-18',
    'validFrom', '2026-12-18',
    'validTo', '',
    'checkedOn', '2026-12-17',
    'archived', false,
    'notes', 'Publicação prevista no Boletim da Justiça Militar (BJM) de 18/12/2026. Conferir número/página do BJM e adicionar o link oficial do Sislegis após a publicação.',
    'relations', CASE
      WHEN v_atn935_id IS NOT NULL THEN jsonb_build_array(jsonb_build_object(
        'kind', 'repeals',
        'targetId', v_atn935_id::text,
        'from', '',
        'provision', 'Art. 2º'
      ))
      ELSE '[]'::jsonb
    END,
    'applications', jsonb_build_array(jsonb_build_object(
      'id', 'b1026260-4001-4000-8000-000000000001',
      'org', 'jmu',
      'subject', 'Indenização de transporte',
      'rule', 'Valor integral de R$ 2.281,00 (20 dias; proporcional 1/20 abaixo disso), isento de IR, PSS e Funpresp.',
      'provision', 'Arts. 1º a 3º (c/c ATN STM nº 212/2017, art. 1º, § 1º, e art. 2º)',
      'from', '2026-12-18',
      'to', '',
      'impact', 'Atualiza o valor integral da indenização de transporte na JMU para R$ 2.281,00 a partir de 18/12/2026, encerrando o ATN nº 935/2026 em 17/12/2026 e preservando o histórico anterior.',
      'status', 'implemented',
      'evidence', 'supabase/migrations/20261217190000_jmu_transport_indemnity_atn_1026_2026.sql; org_config(jmu).transport_indemnity.versions; tests/transportIndemnity.test.ts'
    ))
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts n
    WHERE lower(btrim(n.document->>'issuer')) = 'stm'
      AND lower(btrim(n.document->>'kind')) = 'ato normativo'
      AND replace(btrim(n.document->>'number'), '.', '') = '1026'
      AND n.document->>'year' = '2026'
  )
  ON CONFLICT DO NOTHING;
END
$jmu_transport_atn_1026$;
