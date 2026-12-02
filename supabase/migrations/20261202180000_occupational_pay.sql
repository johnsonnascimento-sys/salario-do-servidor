-- Occupational pay: federal parameters; Justice Federal rules and PJU salary reference.
DO $migration$
DECLARE
  covered_from constant date := '2025-02-01';
  registered_on constant date := '2026-12-02';
  federal constant text := 'https://www.planalto.gov.br/ccivil_03/leis/l8270.htm';
  rju constant text := 'https://www.planalto.gov.br/ccivil_03/leis/l8112cons.htm';
  cjf constant text := 'https://www.cjf.jus.br/publico/biblioteca/Res%20004-2008.pdf';
  cjf_amendment constant text := 'https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=275&data=03/06/2026&captchafield=firstAccess';
  c13_2025 constant text := 'https://www.cjf.jus.br/cjf/unidades/gestao-de-pessoas/tabelas-de-remuneracao/servidores/2025/tabela-de-remuneracao-de-servidores-1/%40%40download/arquivo';
  salary_law constant text := 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/lei/l14523.htm';
  new_salary_law constant text := 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15293.htm';
  pss constant text := 'https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l10.887.htm';
  rgps constant text := 'https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm';
  funpresp constant text := 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12618.htm';
  income constant text := 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm';
  rra constant text := 'https://www.planalto.gov.br/ccivil_03/leis/l7713compilada.htm';
  ceiling constant text := 'https://atos.cnj.jus.br/files/compilado2002322024122867705958b54a8.pdf';
  evidence constant text := 'supabase/migrations/20261202180000_occupational_pay.sql; motor occupationalPayCalculations e teste test:occupational-pay. Conferir a calculadora publicada antes de marcar Implementado.';
  base_version jsonb;
  proposed record;
  current_value jsonb;
  existing_count integer;
  active_count integer;
  cjf_act uuid;
  cjf_pericia uuid;
BEGIN
  LOCK TABLE public.global_config, public.power_config, public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  base_version := jsonb_build_object('valid_from', covered_from, 'valid_to', NULL);
  FOR proposed IN SELECT * FROM (VALUES
    ('global', 'occupational_pay', jsonb_build_object('versions', jsonb_build_array(base_version || jsonb_build_object(
      'source', 'Lei nº 8.270/1991, art. 12, I e §§ 2º e 3º. ' || federal,
      'rates', jsonb_build_object('minimum', 5, 'medium', 10, 'maximum', 20, 'xray', 10),
      'pss', false, 'pssSource', 'Lei nº 10.887/2004, art. 4º, § 1º, VII e XXII. ' || pss,
      'incomeTaxSource', 'Decreto nº 9.580/2018, art. 36; Lei nº 7.713/1988, art. 12-A. ' || income || ' · ' || rra,
      'funprespSource', 'Lei nº 12.618/2012, art. 16, § 1º. ' || funpresp
    )))),
    ('power', 'cjf_occupational_pay', jsonb_build_object('versions', jsonb_build_array(base_version || jsonb_build_object(
      'source', 'Resolução CJF nº 4/2008, arts. 32 a 41. ' || cjf,
      'externalBase', 'limited_origin', 'exclusiveBase', 'reference',
      'rgpsSource', 'Lei nº 8.212/1991, art. 28, I. ' || rgps
    )))),
    ('power', 'analyst_c13_salary', jsonb_build_object('versions', jsonb_build_array(
      base_version || jsonb_build_object('valid_to', '2026-06-30', 'amount', 9292.14,
        'source', 'Lei nº 14.523/2023, art. 1º, III; tabela oficial do CJF, Analista Judiciário C13. ' || c13_2025),
      jsonb_build_object('valid_from', '2026-07-01', 'valid_to', NULL, 'amount', 10035.51,
        'source', 'Lei nº 15.293/2025, Anexo I (Anexo II da Lei nº 11.416/2006). ' || new_salary_law)
    ))),
    ('power', 'pju_occupational_ceiling', jsonb_build_object('versions', jsonb_build_array(base_version || jsonb_build_object(
      'source', 'Resolução CNJ nº 14/2006, art. 2º, I, e art. 4º, § 1º. ' || ceiling
    ))))
  ) AS v(layer, key, config) LOOP
    IF proposed.layer = 'global' THEN
      SELECT count(*), count(*) FILTER (WHERE valid_to IS NULL), (jsonb_agg(config_value) FILTER (WHERE valid_to IS NULL))->0
        INTO existing_count, active_count, current_value FROM public.global_config WHERE config_key = proposed.key;
      IF existing_count = 0 THEN
        INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
          VALUES (proposed.key, proposed.config, registered_on, NULL);
      END IF;
    ELSE
      SELECT count(*), count(*) FILTER (WHERE valid_to IS NULL), (jsonb_agg(config_value) FILTER (WHERE valid_to IS NULL))->0
        INTO existing_count, active_count, current_value FROM public.power_config WHERE power_name = 'PJU' AND config_key = proposed.key;
      IF existing_count = 0 THEN
        INSERT INTO public.power_config (power_name, config_key, config_value, valid_from, valid_to)
          VALUES ('PJU', proposed.key, proposed.config, registered_on, NULL);
      END IF;
    END IF;
    IF existing_count > 0 AND (active_count <> 1 OR current_value IS DISTINCT FROM proposed.config) THEN
      RAISE EXCEPTION 'Configuração divergente ou sem sucessora ativa para %', proposed.key;
    END IF;
  END LOOP;

  INSERT INTO public.normative_acts(document)
  SELECT jsonb_build_object(
    'issuer', row.issuer, 'kind', row.kind, 'number', row.number, 'year', row.year,
    'summary', row.summary, 'source', row.source, 'publication', row.publication,
    'validFrom', row.valid_from, 'validTo', '', 'checkedOn', registered_on, 'notes', row.notes,
    'archived', false, 'relations', '[]'::jsonb,
    'applications', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', row.org, 'subject', 'Insalubridade e raios X',
      'rule', row.rule, 'provision', row.provision, 'from', row.effects_from, 'to', row.effects_to,
      'impact', row.impact, 'status', 'update', 'evidence', evidence
    )) || CASE WHEN row.issuer = 'CJF' AND row.number = '4' THEN jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', 'cjf', 'subject', 'Insalubridade e raios X',
      'rule', 'Caracterização do ambiente de trabalho e nova perícia', 'provision', 'Art. 39, § 2º',
      'from', '2008-03-19', 'to', '2026-06-02', 'impact', 'Histórico do procedimento de concessão.',
      'status', 'update', 'evidence', 'Publicação original e texto compilado; a aplicação coleta o ato de concessão.'
    )) ELSE '[]'::jsonb END
  )
  FROM (VALUES
    ('União','Lei','8.270','1991','pju','1991-12-19','1991-12-19','1991-12-01','',federal,
      'Reajuste da remuneração dos servidores públicos.', 'Cobertura inicial do simulador em 02/2025.',
      'Percentuais e base federal', 'Art. 12, I e §§ 2º e 3º; art. 26', 'Calcula insalubridade e trabalhos com raios X a partir da modalidade reconhecida.'),
    ('União','Lei','8.112','1990','pju','1990-12-12','1990-12-12','1991-01-01','',rju,
      'Regime jurídico dos servidores federais.', 'A concessão é confirmada pelo usuário.',
      'Opção entre adicionais', 'Arts. 68 a 72, especialmente art. 68, § 1º', 'O servidor que fizer jus a insalubridade e periculosidade deve escolher uma delas.'),
    ('CJF','Resolução','4','2008','cjf','2008-03-19','2008-03-19','2008-03-19','',cjf,
      'Adicionais no CJF e na Justiça Federal de primeiro e segundo graus.', 'Republicada em 31/03/2008. Art. 39, § 2º, alterado pela Resolução CJF nº 988/2026. Cobertura inicial do cálculo em 02/2025.',
      'Base e percentuais no CJF', 'Arts. 32 a 41, especialmente art. 37, I e II, §§ 1º a 3º, e art. 41',
      'Cargo efetivo, requisitado e comissionado sem vínculo. Usa a referência salarial C13 vigente quando exigida.'),
    ('União','Lei','12.774','2012','pju','2012-12-31','2012-12-31','2012-12-31','',
      'https://www2.camara.leg.br/legin/fed/lei/2012/lei-12774-28-dezembro-2012-774888-norma-pl.html',
      'Reestrutura as carreiras do Poder Judiciário da União.', 'A nova posição consta do Anexo V da Lei nº 11.416/2006.',
      'Correlação do padrão de Analista Judiciário', 'Anexos I e IV', 'Identifica o padrão C13 que corresponde ao C15 citado na Resolução CJF nº 4/2008.'),
    ('União','Decreto','9.580','2018','pju','2018-11-23','2018-11-23','2025-02-01','',income,
      'Regulamento do Imposto sobre a Renda.', 'Início da cobertura do simulador em 02/2025.',
      'IR mensal sobre vantagens e gratificações do trabalho', 'Art. 36, I e IV, do Regulamento', 'A parcela compõe a base mensal de IR por padrão.'),
    ('União','Lei','14.523','2023','pju','2023-01-10','2023-01-10','2025-02-01','2026-06-30',salary_law,
      'Reajuste das carreiras do Poder Judiciário da União.', 'Tabela oficial do CJF: ' || c13_2025,
      'Vencimento básico Analista Judiciário C13', 'Art. 1º, III', 'Referência para a base do adicional no CJF até 06/2026.'),
    ('União','Lei','15.293','2025','pju','2025-12-22','2025-12-22','2026-07-01','',new_salary_law,
      'Reajuste e novas tabelas de vencimento no PJU.', 'O Anexo I altera o Anexo II da Lei nº 11.416/2006. Reajustes de 2027 e 2028 vetados.',
      'Vencimento básico Analista Judiciário C13', 'Arts. 1º a 3º e Anexo I', 'Referência para a base do adicional no CJF desde 07/2026.'),
    ('União','Lei','10.887','2004','pju','2004-06-21','2004-06-21','2025-02-01','',pss,
      'Contribuição do servidor ativo ao regime próprio.', 'A data do vínculo identifica o início da cobertura no simulador. A Lei prevê hipóteses de opção contributiva fora deste recorte.',
      'Ausência de PSS na parcela', 'Art. 4º, § 1º, VII e XXII', 'Não altera a base do PSS.'),
    ('União','Lei','12.618','2012','pju','2012-05-02','2012-05-02','2025-02-01','',funpresp,
      'Previdência complementar do servidor público federal.', 'Início da cobertura do simulador em 02/2025.',
      'Opção de inclusão na previdência complementar', 'Art. 16, § 1º', 'Participação exige confirmação de que não houve opção pela parcela. Inclusão permanece pendente.'),
    ('União','Lei','8.212','1991','cjf','1991-07-25','1991-07-25','2026-01-01','',rgps,
      'Custeio da Seguridade Social e salário de contribuição.', 'Início da cobertura do perfil CJ na configuração vigente em 2026.',
      'Contribuição devida no RGPS', 'Art. 28, I', 'Compõe o salário de contribuição do comissionado exclusivo. Requisitado informa a retenção documentada.'),
    ('União','Lei','7.713','1988','pju','1988-12-23','1989-01-01','2025-02-01','',rra,
      'Legislação do imposto de renda.', 'Início da cobertura do simulador em 02/2025. Ver também Decreto nº 9.580/2018, art. 36: ' || income,
      'IR mensal e rendimentos recebidos acumuladamente', 'Art. 12-A', 'Ajuste usa a apuração conjunta do IR-EA pelo mês do pagamento e os meses de origem informados.')
  ) AS row(issuer,kind,number,year,org,publication,valid_from,effects_from,effects_to,source,summary,notes,rule,provision,impact)
  ON CONFLICT DO NOTHING;

  SELECT act.id, (application->>'id')::uuid INTO cjf_act, cjf_pericia
    FROM public.normative_acts act CROSS JOIN LATERAL jsonb_array_elements(act.document->'applications') AS application
    WHERE act.document->>'issuer' = 'CJF' AND act.document->>'number' = '4' AND act.document->>'year' = '2008'
      AND application->>'provision' = 'Art. 39, § 2º';

  INSERT INTO public.normative_acts(document)
  SELECT jsonb_build_object(
    'issuer', 'CJF', 'kind', 'Resolução', 'number', '988', 'year', '2026',
    'summary', 'Altera o art. 39, § 2º da Resolução CJF nº 4/2008.', 'source', cjf_amendment,
    'publication', '2026-06-03', 'validFrom', '2026-06-03', 'validTo', '', 'checkedOn', registered_on,
    'notes', 'Alteração consta no texto compilado da Resolução CJF nº 4/2008, p. 15.', 'archived', false,
    'applications', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', 'cjf', 'subject', 'Insalubridade e raios X',
      'rule', 'Caracterização do ambiente e nova perícia', 'provision', 'Art. 1º',
      'from', '2026-06-03', 'to', '', 'impact', 'Inclui adoção do regime híbrido de teletrabalho entre as alterações da organização do trabalho.',
      'status', 'update', 'evidence', 'O simulador usa o enquadramento reconhecido pelo órgão.'
    )),
    'relations', CASE WHEN cjf_act IS NULL THEN '[]'::jsonb ELSE jsonb_build_array(jsonb_build_object(
      'targetId', cjf_act, 'applicationId', cjf_pericia, 'kind', 'amends', 'provision', 'Art. 39, § 2º', 'from', '2026-06-03'
    )) END
  ) ON CONFLICT DO NOTHING;
END
$migration$;
