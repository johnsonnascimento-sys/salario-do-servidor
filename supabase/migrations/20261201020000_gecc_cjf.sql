-- GECC da Justiça Federal: Resolução CJF nº 835/2023, arts. 16–18, 25 e Anexo.
DO $gecc$
DECLARE
  resolution_url constant text := 'https://www.cjf.jus.br/publico/biblioteca/Res%20835-2023.pdf';
  education constant jsonb := '[
    {"id":"medio","label":"Nível médio completo"},
    {"id":"superior","label":"Nível superior completo"},
    {"id":"especializacao","label":"Especialização"},
    {"id":"mestrado","label":"Mestrado"},
    {"id":"doutorado","label":"Doutorado"}
  ]';
  instruction_rates constant numeric[] := ARRAY[1.01,1.10,1.19,1.28,1.35];
  tutoring_rates constant numeric[] := ARRAY[0.55,0.64,0.74,0.83,0.89];
  activities jsonb;
  proposed_rule jsonb;
  targets text[];
BEGIN
  LOCK TABLE public.org_config, public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  SELECT array_agg(org_slug ORDER BY org_slug) INTO targets
  FROM public.org_config WHERE power_name = 'PJU' AND org_slug ~ '^(cjf|trf[1-6])$';
  IF targets IS NULL OR NOT ('cjf' = ANY(targets)) THEN
    RAISE EXCEPTION 'Cadastre a Justiça Federal (CJF) antes de configurar a GECC';
  END IF;

  SELECT jsonb_agg(
    jsonb_strip_nulls(jsonb_build_object(
      'id', 'cjf_' || a.id, 'label', a.label, 'kind', a.kind, 'allowPlanning', false,
      'rates', jsonb_object_agg_rates.rates, 'hoursBasisNote', a.basis,
      'simultaneousHourPercent', a.simultaneous
    )) ORDER BY a.position
  ) INTO activities
  FROM (VALUES
    (1, 'instrutoria', 'Instrutoria presencial ou a distância síncrona', 'course', instruction_rates, 'A base é a carga horária da ação. Em atuação simultânea na mesma turma, confira o valor da hora abaixo.', 75),
    (2, 'tutoria', 'Tutoria a distância assíncrona', 'course', tutoring_rates, 'A base é a carga horária da ação.', NULL),
    (3, 'conteudista_inedito_sincrono', 'Conteudoria — material inédito presencial ou síncrono', 'course', instruction_rates, 'Até 40% da carga horária da ação. A base é uma hora-aula por 10 laudas.', NULL),
    (4, 'conteudista_inedito_assincrono', 'Conteudoria — material inédito assíncrono', 'course', instruction_rates, 'Até 100% da carga horária da ação. A base é uma hora-aula por 2 laudas.', NULL),
    (5, 'conteudista_atualizacao_sincrono', 'Conteudoria — atualização presencial ou síncrona', 'course', instruction_rates, 'Pelo autor após um ano da primeira edição. Até 20% da carga horária da ação, com uma hora-aula por 10 laudas.', NULL),
    (6, 'conteudista_atualizacao_assincrono', 'Conteudoria — atualização assíncrona', 'course', instruction_rates, 'Pelo autor após um ano da primeira edição ou por terceiro a qualquer tempo. Até 50% da carga horária da ação, com uma hora-aula por 2 laudas.', NULL),
    (7, 'conteudista_adaptacao_assincrono', 'Conteudoria — adaptação de presencial ou síncrono para assíncrono', 'course', instruction_rates, 'Até 60% da carga horária da ação. A base é uma hora-aula por 2 laudas.', NULL),
    (8, 'conteudista_adaptacao_autoinstrucional', 'Conteudoria — adaptação de curso com tutoria para autoinstrucional', 'course', instruction_rates, 'Até 50% da carga horária da ação. A base é uma hora-aula por 2 laudas.', NULL),
    (9, 'revisao', 'Revisão ortográfica e gramatical', 'course', tutoring_rates, 'A base é 50% da carga horária da ação, considerando uma hora por 20 laudas.', NULL),
    (10, 'coordenacao', 'Coordenação de ação presencial ou a distância', 'course', ARRAY[0.89], 'A base é a carga horária da ação.', NULL),
    (11, 'desenho_interface', 'Desenho de interface em ação a distância assíncrona', 'course', tutoring_rates, 'A base é a carga horária da ação.', NULL),
    (12, 'banca_exame_oral', 'Banca ou comissão — exames orais', 'exam', ARRAY[0.92,1.01,1.10,1.19,1.26], NULL, NULL),
    (13, 'banca_analise_curricular', 'Banca ou comissão — análise curricular', 'exam', ARRAY[0.37,0.46,0.55,0.64,0.74], NULL, NULL),
    (14, 'banca_questoes_trabalhos', 'Banca ou comissão — elaboração e correção de questões ou trabalhos e julgamento de monografias', 'exam', instruction_rates, NULL, NULL),
    (15, 'organizacao_planejamento', 'Organização de concurso — planejamento e coordenação', 'exam', ARRAY[0.74], NULL, NULL),
    (16, 'organizacao_supervisao', 'Organização de concurso — supervisão', 'exam', ARRAY[0.55], NULL, NULL),
    (17, 'organizacao_execucao', 'Organização de concurso — execução', 'exam', ARRAY[0.46], NULL, NULL),
    (18, 'provas_aplicacao', 'Provas de concurso — aplicação', 'exam', ARRAY[0.28], NULL, NULL),
    (19, 'provas_fiscalizacao', 'Provas de concurso — fiscalização', 'exam', ARRAY[0.55], NULL, NULL),
    (20, 'provas_supervisao', 'Provas de concurso — supervisão', 'exam', ARRAY[0.74], NULL, NULL)
  ) AS a(position, id, label, kind, rates, basis, simultaneous)
  CROSS JOIN LATERAL (
    SELECT jsonb_object_agg(level->>'id', COALESCE(a.rates[position::int], a.rates[1])) AS rates
    FROM jsonb_array_elements(education) WITH ORDINALITY AS e(level, position)
  ) AS jsonb_object_agg_rates;

  proposed_rule := jsonb_build_object('enabled', true, 'versions', jsonb_build_array(jsonb_build_object(
    'valid_from', '2023-08-11', 'valid_to', NULL, 'source', resolution_url,
    'minutesPerHour', 60, 'planningMaxPercent', 0, 'annualHoursLimit', 120, 'exceptionalHoursLimit', 120,
    'hoursMode', 'certified', 'educationLevels', education, 'activities', activities,
    'incidences', jsonb_build_object('ir', true, 'pss', false, 'funpresp', false, 'ceiling', false)
  )));

  IF EXISTS (
    SELECT 1 FROM public.org_config
    WHERE org_slug = ANY(targets) AND configuration ? 'gecc_rules'
      AND configuration->'gecc_rules' IS DISTINCT FROM proposed_rule
  ) THEN
    RAISE EXCEPTION 'A configuração de GECC já existe e difere para um órgão da Justiça Federal';
  END IF;

  UPDATE public.org_config
  SET configuration = jsonb_set(coalesce(configuration, '{}'::jsonb), '{gecc_rules}', proposed_rule, true)
  WHERE org_slug = ANY(targets) AND configuration->'gecc_rules' IS NULL;

  INSERT INTO public.normative_acts(document)
  SELECT jsonb_build_object(
    'issuer', 'CJF', 'kind', 'Resolução', 'number', '835', 'year', '2023', 'source', resolution_url,
    'summary', 'Disciplina a concessão e o pagamento da GECC no CJF e na Justiça Federal de 1º e 2º graus.',
    'publication', '2023-08-11', 'validFrom', '2023-08-11', 'validTo', '', 'checkedOn', '2026-12-01',
    'notes', 'Publicada no DOU de 11/08/2023, seção 1. O art. 30 revogou as Resoluções CJF 294/2014, 394/2016 e 482/2018. Cobertura inicial da estimativa desde 04/2026, conforme a série federal. A competência da folha aproxima a referência prescrita no art. 16, § 3º (mês de realização).',
    'archived', false,
    'applications', (
      SELECT jsonb_agg(jsonb_build_object(
        'id', gen_random_uuid(), 'org', org, 'subject', 'GECC',
        'rule', 'Tabela por atividade e formação, regras de horas, limites e incidências',
        'provision', 'Arts. 16 a 18 e 25; Anexo',
        'from', '2026-04-01', 'to', '',
        'impact', 'Estima a GECC pela competência da folha a partir de horas remuneráveis apuradas pelo órgão. Incide IR, sem previdência e sem teto.',
        'status', 'update',
        'evidence', 'supabase/migrations/20261201020000_gecc_cjf.sql e motor GECC. Homologar a calculadora publicada antes de marcar Implementado.'
      ) ORDER BY org) FROM unnest(targets) AS org
    ),
    'relations', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'targetId', id, 'applicationId', '*', 'kind', 'repeals', 'provision', 'Art. 30', 'from', '2023-08-11'
      )), '[]'::jsonb)
      FROM public.normative_acts
      WHERE lower(btrim(document->>'issuer')) = 'cjf' AND lower(btrim(document->>'kind')) = 'resolução'
        AND (document->>'number', document->>'year') IN (('294','2014'), ('394','2016'), ('482','2018'))
    )
  )
  ON CONFLICT DO NOTHING;
END
$gecc$;
