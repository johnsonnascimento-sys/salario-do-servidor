-- Parâmetros federais e habilitação do adicional de atividade penosa (penosidade) na CJF.
DO $migration$
DECLARE
  registered_on constant date := '2026-12-03';
  covered_from constant date := '2025-02-01';
  cjf_res_954 constant text := 'https://www.cjf.jus.br/publico/biblioteca/Res%20954-2025.pdf';
  config_value_expected constant jsonb := jsonb_build_object('versions', jsonb_build_array(jsonb_build_object(
    'valid_from', covered_from, 'valid_to', NULL,
    'rates', jsonb_build_object('hardship', 20),
    'source', 'Lei nº 8.112/1990, art. 71; Resolução CJF nº 954/2025. ' || cjf_res_954,
    'pss', false,
    'pssSource', 'Resolução CJF nº 954/2025, art. 4º (não se incorpora aos proventos de aposentadoria ou disponibilidade e não serve de base de cálculo para contribuição previdenciária).',
    'incomeTaxSource', 'Decreto nº 9.580/2018, art. 36. https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm?sck=direto',
    'funprespSource', 'Lei nº 12.618/2012, art. 16, § 1º. https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12618.htm'
  )));
  evidence constant text := 'supabase/migrations/20261203193500_penosidade_cjf.sql; occupationalPayCalculations.ts; HardshipPayCard.tsx; tests/hardshipPay.test.tsx. Validar no ambiente publicado antes de marcar Implementado.';
  item record;
  act_id uuid;
  existing_count integer;
BEGIN
  LOCK TABLE public.global_config, public.org_config, public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  IF NOT EXISTS (SELECT 1 FROM public.org_config WHERE org_slug = 'cjf' AND power_name = 'PJU') THEN
    RAISE EXCEPTION 'Órgão CJF não encontrado no PJU.';
  END IF;

  SELECT count(*) INTO existing_count FROM public.global_config WHERE config_key = 'penosidade_pay' AND valid_to IS NULL;
  IF NOT EXISTS (SELECT 1 FROM public.global_config WHERE config_key = 'penosidade_pay') THEN
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
      VALUES ('penosidade_pay', config_value_expected, registered_on, NULL);
  ELSIF existing_count <> 1 OR NOT EXISTS (
    SELECT 1 FROM public.global_config WHERE config_key = 'penosidade_pay'
      AND valid_to IS NULL AND config_value = config_value_expected
  ) THEN
    RAISE EXCEPTION 'Revise a configuração ativa de penosidade antes de aplicar a migration.';
  END IF;

  UPDATE public.org_config SET configuration = jsonb_set(
    coalesce(configuration, '{}'::jsonb), '{penosidade_activation}', '{"enabled":true}'::jsonb
  )
    WHERE org_slug = 'cjf' AND power_name = 'PJU'
      AND NOT (coalesce(configuration, '{}'::jsonb) ? 'penosidade_activation');

  INSERT INTO public.normative_acts(document)
  SELECT jsonb_build_object(
    'issuer', 'CJF', 'kind', 'Resolução', 'number', '954', 'year', '2025',
    'summary', 'Regulamenta a concessão do Adicional de Atividade Penosa no âmbito da Justiça Federal.',
    'source', cjf_res_954,
    'publication', 'DOU / Portal CJF, 20/05/2025',
    'validFrom', '2025-05-20', 'validTo', '', 'checkedOn', registered_on,
    'notes', 'Art. 4º: O Adicional de Atividade Penosa não se incorpora aos proventos de aposentadoria ou disponibilidade e não servirá de base de cálculo para a contribuição previdenciária.',
    'archived', false, 'relations', '[]'::jsonb,
    'applications', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', 'cjf', 'subject', 'Penosidade',
      'rule', 'Percentual de 20% e vedação de incidência previdenciária (art. 4º)',
      'provision', 'Resolução CJF nº 954/2025, art. 4º',
      'from', covered_from, 'to', '',
      'impact', 'Calcula 20% sobre o vencimento básico (ou Analista C13 para sem vínculo e limite de requisitado por analogia ao art. 37, § 2º, da Res. CJF nº 4/2008), sem PSS. Cobertura do simulador a partir de 02/2025.',
      'status', 'update', 'evidence', evidence
    ))
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE document->>'issuer' = 'CJF' AND document->>'kind' = 'Resolução'
      AND document->>'number' = '954' AND document->>'year' = '2025'
  );

  FOR item IN SELECT * FROM (VALUES
    ('União', 'Lei', '8.112', '1990', 'Previsão legal do adicional de atividade penosa', 'Art. 71', '1991-01-01',
      'Prevê o adicional de atividade penosa em zonas de fronteira ou localidades que o justifiquem.'),
    ('CJF', 'Resolução', '4', '2008', 'Analogia de base para requisitado e sem vínculo', 'Art. 37, § 2º', '2025-02-01',
      'Aplica a referência do último padrão de Analista Judiciário (classe C, padrão 15, atual C13) aos sem vínculo e como limite de requisitados.'),
    ('União', 'Lei', '12.618', '2012', 'Opção de inclusão na Funpresp', 'Art. 16, § 1º', '2025-02-01',
      'Inclusão facultativa na base mensal da Funpresp mediante marcação no card.'),
    ('União', 'Decreto', '9.580', '2018', 'IR sobre adicional remuneratório', 'Art. 36', '2025-02-01',
      'Integra a base mensal do Imposto de Renda.'),
    ('CNJ', 'Resolução', '14', '2006', 'Inclusão no teto remuneratório', 'Art. 2º, I', '2026-11-01',
      'Integra a base mensal no recorte do piloto de abate-teto.')
  ) AS rows(issuer, kind, number, year, rule, provision, effects_from, impact) LOOP
    SELECT id INTO act_id FROM public.normative_acts
      WHERE document->>'issuer' = item.issuer AND document->>'kind' = item.kind
        AND document->>'number' = item.number AND document->>'year' = item.year
      LIMIT 1;

    IF act_id IS NOT NULL THEN
      UPDATE public.normative_acts
        SET document = jsonb_set(document, '{applications}', coalesce(document->'applications', '[]'::jsonb) ||
          jsonb_build_array(jsonb_build_object(
            'id', gen_random_uuid(), 'org', 'cjf', 'subject', 'Penosidade',
            'rule', item.rule, 'provision', item.provision, 'from', item.effects_from, 'to', '',
            'impact', item.impact, 'status', 'update', 'evidence', evidence
          ))), revision = revision + 1, updated_at = now()
        WHERE id = act_id AND NOT EXISTS (
          SELECT 1 FROM jsonb_array_elements(document->'applications') application
          WHERE application->>'org' = 'cjf' AND application->>'subject' = 'Penosidade'
        );
    END IF;
  END LOOP;
END
$migration$;
