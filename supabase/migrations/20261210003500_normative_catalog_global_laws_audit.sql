-- Auditoria das normas/leis globais no catálogo normativo:
-- 1. Reclassifica atos federais transversais para org = 'global' preservando UUIDs existentes;
-- 2. Adiciona vínculos 'global' nos atos federais já cadastrados (sem alterar vínculos locais);
-- 3. Cadastra normas estruturantes globais ausentes e relações normativas correspondentes.
DO $migration$
DECLARE
  audit_date constant text := '2026-12-10';
  item record;
  act_id uuid;
  cf_id uuid;
  l9250_id uuid;
  l11482_id uuid;
  in1500_id uuid;
  l15270_id uuid;
  relation_entry jsonb;
BEGIN
  LOCK TABLE public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  -- 1a. Lei nº 14.520/2023: reclassifica vínculo existente para global preservando UUID.
  UPDATE public.normative_acts AS act
  SET document = jsonb_set(
        jsonb_set(act.document, '{applications}', updated.applications),
        '{checkedOn}', to_jsonb(audit_date), true
      ),
      revision = act.revision + 1,
      updated_at = now()
  FROM (
    SELECT source.id, jsonb_agg(
      CASE
        WHEN application->>'id' = '7127a421-6912-4fe1-8e60-9c7b77754c94'
         AND application->>'org' = 'pju'
        THEN application || jsonb_build_object('org', 'global')
        ELSE application
      END ORDER BY position
    ) AS applications
    FROM public.normative_acts AS source
    CROSS JOIN LATERAL jsonb_array_elements(coalesce(source.document->'applications', '[]'::jsonb))
      WITH ORDINALITY AS items(application, position)
    WHERE source.document->>'issuer' = 'União'
      AND source.document->>'kind' = 'Lei'
      AND source.document->>'number' = '14.520'
      AND source.document->>'year' = '2023'
    GROUP BY source.id
  ) AS updated
  WHERE act.id = updated.id
    AND act.document->'applications' IS DISTINCT FROM updated.applications;

  -- 1b. Portaria SGP/MGI nº 3.887/2026: reclassifica vínculo existente para global preservando UUID.
  UPDATE public.normative_acts AS act
  SET document = jsonb_set(
        jsonb_set(act.document, '{applications}', updated.applications),
        '{checkedOn}', to_jsonb(audit_date), true
      ),
      revision = act.revision + 1,
      updated_at = now()
  FROM (
    SELECT source.id, jsonb_agg(
      CASE
        WHEN application->>'id' = 'f3887202-6d1e-4af1-a642-807126f45e03'
         AND application->>'org' = 'jmu'
        THEN application || jsonb_build_object(
          'org', 'global',
          'evidence', 'global_config.federal_max_basic_salary_reference aplicado; cálculo de GECC validado para JMU e CJF em 01/12/2026 (1,9% na JMU e tabela da Res. CJF nº 835/2023 no CJF sobre R$ 32.504,91).'
        )
        ELSE application
      END ORDER BY position
    ) AS applications
    FROM public.normative_acts AS source
    CROSS JOIN LATERAL jsonb_array_elements(coalesce(source.document->'applications', '[]'::jsonb))
      WITH ORDINALITY AS items(application, position)
    WHERE source.document->>'issuer' = 'SGP/MGI'
      AND source.document->>'kind' = 'Portaria'
      AND source.document->>'number' = '3.887'
      AND source.document->>'year' = '2026'
    GROUP BY source.id
  ) AS updated
  WHERE act.id = updated.id
    AND act.document->'applications' IS DISTINCT FROM updated.applications;

  -- 2. Adiciona vínculos 'global' aos 8 atos federais já cadastrados, preservando todos os vínculos existentes.
  FOR item IN SELECT * FROM (VALUES
    ('União', 'Lei', '7.713', '1988', 'IR-EA / RRA',
      'Tributação exclusiva na fonte sobre rendimentos recebidos acumuladamente (RRA)',
      'Art. 12-A', '2024-02-01',
      'Aplica tabela progressiva acumulada (escalonamento por NM) aos rendimentos de exercícios anteriores tributados no mês do pagamento.',
      'global_config.ir_deduction; src/services/agency/engine/modules/irEaCalculations.ts; npm run test:ir-ea.'),
    ('União', 'Decreto', '9.580', '2018', 'Imposto de Renda',
      'Incidência do IRRF sobre rendimentos do trabalho assalariado e vantagens',
      'Arts. 36 e 677 a 681 do RIR/2018', '2024-02-01',
      'Compõe a base mensal, de férias e do 13º salário do Imposto de Renda Retido na Fonte conforme as rubricas tributáveis e deduções legais.',
      'global_config.ir_deduction; src/services/agency/engine/payrollIncomeTax.ts; src/services/agency/engine/modules/deductionsCalculations.ts.'),
    ('União', 'Lei', '10.887', '2004', 'Previdência (PSS/RPPS)',
      'Base de contribuição do servidor ativo ao RPPS da União e exclusões legais',
      'Art. 4º, caput e §§ 1º e 2º', '2025-01-01',
      'Define a base contributiva mensal e do 13º salário no RPPS e as parcelas excluídas ou sujeitas a opção expressa.',
      'global_config.pss_tables; src/services/agency/engine/modules/pensionContext.ts; src/services/agency/engine/modules/deductionsCalculations.ts; npm run test:pension.'),
    ('União', 'Lei', '12.618', '2012', 'Previdência Complementar (Funpresp)',
      'Limite do RGPS no RPPS e regime de previdência complementar federal',
      'Arts. 1º a 3º e 16, §§ 1º a 3º', '2025-01-01',
      'Limita a base do RPPS ao teto do RGPS para participantes do RPC e disciplina o cálculo da contribuição normal e facultativa à Funpresp.',
      'global_config.pss_tables (teto RGPS); src/services/agency/engine/modules/pensionCalculations.ts; npm run test:pension.'),
    ('União', 'Lei', '8.212', '1991', 'Previdência (RGPS / INSS)',
      'Salário de contribuição e teto do RGPS para cargos em comissão sem vínculo efetivo',
      'Arts. 20 e 28, I e § 5º', '2025-01-01',
      'Regula a incidência progressiva do INSS sobre o salário de contribuição até o teto vigente do RGPS na folha mensal e no 13º salário.',
      'global_config.rgps_tables; src/services/agency/engine/modules/commissionCalculations.ts; npm run test:commission.'),
    ('União', 'Lei', '8.270', '1991', 'Adicionais ocupacionais',
      'Percentuais federais de insalubridade (5%, 10%, 20%), raios X (10%) e periculosidade (10%)',
      'Art. 12, I, II e §§ 2º e 3º', '2025-02-01',
      'Fixa os percentuais globais dos adicionais de insalubridade, trabalhos com raios X e periculosidade na União.',
      'global_config.occupational_pay e global_config.periculosidade_pay; src/services/agency/engine/modules/occupationalPayCalculations.ts; npm run test:occupational-pay e test:danger-pay.'),
    ('União', 'Lei', '8.112', '1990', 'Regime Jurídico Único (RJU)',
      'Estrutura geral de vencimento, vantagens, 13º, férias, substituição, serviço extraordinário, adicional noturno, diárias e GECC',
      'Arts. 38, 40 a 41, 58 a 60, 61 a 78 e 76-A', '2025-01-01',
      'Fundamenta os institutos remuneratórios comuns dos servidores civis da União modelados nos módulos do simulador.',
      'Motor em src/services/agency/engine/modules/** e módulos documentados em src/docs/regras/.'),
    ('STF', 'Tema de repercussão geral', '639', '2015', 'Teto remuneratório / Abate-teto',
      'Ordem nacional das retenções (IRRF e RPPS incidem após o abate-teto constitucional)',
      'Tese do Tema 639 (RE 675.978)', '2026-11-01',
      'Determina que o excesso ao teto constitucional seja deduzido antes da apuração do IRRF e da contribuição previdenciária; ativação controlada por órgão.',
      'src/services/agency/engine/modules/deductionsCalculations.ts e src/docs/regras/TETO_REMUNERATORIO.md; ativação controlada por órgão.')
  ) AS rows(issuer, kind, number, year, subject, rule, provision, effects_from, impact, evidence) LOOP
    SELECT id INTO act_id FROM public.normative_acts
    WHERE document->>'issuer' = item.issuer
      AND document->>'kind' = item.kind
      AND document->>'number' = item.number
      AND document->>'year' = item.year
    LIMIT 1;

    IF act_id IS NOT NULL THEN
      UPDATE public.normative_acts
      SET document = jsonb_set(
            jsonb_set(
              document,
              '{applications}',
              coalesce(document->'applications', '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
                'id', gen_random_uuid(),
                'org', 'global',
                'subject', item.subject,
                'rule', item.rule,
                'provision', item.provision,
                'from', item.effects_from,
                'to', '',
                'impact', item.impact,
                'status', 'implemented',
                'evidence', item.evidence
              ))
            ),
            '{checkedOn}', to_jsonb(audit_date), true
          ),
          revision = revision + 1,
          updated_at = now()
      WHERE id = act_id
        AND NOT EXISTS (
          SELECT 1 FROM jsonb_array_elements(coalesce(document->'applications', '[]'::jsonb)) application
          WHERE application->>'org' = 'global'
            AND application->>'subject' = item.subject
        );
    END IF;
  END LOOP;

  -- 3. Insere os 10 atos globais estruturantes ausentes.

  -- 3.1 Constituição Federal de 1988
  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'União', 'kind', 'Constituição', 'number', '1988', 'year', '1988',
    'summary', 'Constituição da República Federativa do Brasil: fixa o subsídio dos Ministros do STF como teto remuneratório e disciplina o cômputo de parcelas indenizatórias.',
    'source', 'https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm',
    'publication', '1988-10-05', 'validFrom', '1988-10-05', 'validTo', '', 'checkedOn', audit_date,
    'notes', 'Art. 37, XI e § 11 (com redação da EC nº 135/2024).',
    'archived', false, 'relations', '[]'::jsonb,
    'applications', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', 'global', 'subject', 'Teto remuneratório',
      'rule', 'Referência constitucional do teto e limites às parcelas indenizatórias',
      'provision', 'Art. 37, XI e § 11', 'from', '2023-04-01', 'to', '',
      'impact', 'Define o subsídio mensal dos Ministros do STF como teto nacional e orienta a exclusão de parcelas indenizatórias previstas em lei.',
      'status', 'implemented',
      'evidence', 'global_config.constitutional_ceiling_reference e src/docs/regras/TETO_REMUNERATORIO.md.'
    ))
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'união'
      AND lower(btrim(document->>'kind')) = 'constituição'
      AND lower(btrim(document->>'number')) = '1988'
      AND document->>'year' = '1988'
  );

  SELECT id INTO STRICT cf_id FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'união'
    AND lower(btrim(document->>'kind')) = 'constituição'
    AND lower(btrim(document->>'number')) = '1988'
    AND document->>'year' = '1988'
  LIMIT 1;

  -- 3.2 Emenda Constitucional nº 103/2019
  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'União', 'kind', 'Emenda Constitucional', 'number', '103', 'year', '2019',
    'summary', 'Altera o sistema de previdência social e institui as alíquotas progressivas do RPPS da União.',
    'source', 'https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc103.htm',
    'publication', '2019-11-13', 'validFrom', '2019-11-13', 'validTo', '', 'checkedOn', audit_date,
    'notes', 'Art. 11, §§ 1º a 3º: alíquotas progressivas de 7,5% a 22% com atualização anual pelo mesmo índice do RGPS.',
    'archived', false, 'relations', '[]'::jsonb,
    'applications', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', 'global', 'subject', 'Previdência (PSS/RPPS)',
      'rule', 'Alíquotas progressivas do RPPS da União e regra de atualização anual das faixas',
      'provision', 'Art. 11, caput e §§ 1º a 3º', 'from', '2025-01-01', 'to', '',
      'impact', 'Estrutura o cálculo progressivo por faixas (7,5% a 22%) aplicado em global_config.pss_tables para 2025 e 2026.',
      'status', 'implemented',
      'evidence', 'global_config.pss_tables e src/core/calculations/taxUtils.ts (calculatePss).'
    ))
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'união'
      AND lower(btrim(document->>'kind')) = 'emenda constitucional'
      AND lower(btrim(document->>'number')) = '103'
      AND document->>'year' = '2019'
  );

  -- 3.3 Emenda Constitucional nº 135/2024
  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'União', 'kind', 'Emenda Constitucional', 'number', '135', 'year', '2024',
    'summary', 'Altera a Constituição Federal (art. 37, § 11) quanto à disciplina das parcelas de caráter indenizatório no teto remuneratório.',
    'source', 'https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc135.htm',
    'publication', '2024-12-20', 'validFrom', '2024-12-20', 'validTo', '', 'checkedOn', audit_date,
    'notes', 'Exige previsão expressa em lei complementar nacional para a exclusão de parcelas indenizatórias do limite constitucional.',
    'archived', false,
    'relations', jsonb_build_array(jsonb_build_object(
      'targetId', cf_id::text, 'applicationId', '', 'kind', 'amends',
      'provision', 'Art. 37, § 11', 'from', '2024-12-20'
    )),
    'applications', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', 'global', 'subject', 'Teto remuneratório',
      'rule', 'Disciplina constitucional de parcelas indenizatórias para fins de teto',
      'provision', 'Art. 1º (altera art. 37, § 11, da CF/88)', 'from', '2024-12-20', 'to', '',
      'impact', 'Fundamenta o tratamento de exclusões e pendências normativas no módulo de teto remuneratório.',
      'status', 'implemented',
      'evidence', 'src/docs/regras/TETO_REMUNERATORIO.md e matriz abate_teto_rules.'
    ))
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'união'
      AND lower(btrim(document->>'kind')) = 'emenda constitucional'
      AND lower(btrim(document->>'number')) = '135'
      AND document->>'year' = '2024'
  );

  -- 3.4 Lei nº 9.250/1995
  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'União', 'kind', 'Lei', 'number', '9.250', 'year', '1995',
    'summary', 'Altera a legislação do Imposto de Renda das pessoas físicas, definindo deduções da base mensal (previdência, dependentes e desconto simplificado).',
    'source', 'https://www.planalto.gov.br/ccivil_03/leis/l9250.htm',
    'publication', '1995-12-27', 'validFrom', '1996-01-01', 'validTo', '', 'checkedOn', audit_date,
    'notes', 'Dedução mensal por dependente vigente de R$ 189,59 (art. 4º, III, i); desconto simplificado mensal alternativo previsto no art. 4º, § 2º.',
    'archived', false, 'relations', '[]'::jsonb,
    'applications', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', 'global', 'subject', 'Imposto de Renda',
      'rule', 'Deduções legais mensais (R$ 189,59 por dependente, previdência) e desconto simplificado alternativo',
      'provision', 'Art. 4º, caput, I a VII, especialmente inciso III, alínea i, e § 2º', 'from', '2024-01-01', 'to', '',
      'impact', 'Fornece a dedução por dependente (global_config.dependent_deduction) e o critério de deduções legais na apuração mensal, de férias e de 13º.',
      'status', 'implemented',
      'evidence', 'global_config.dependent_deduction (189.59) e global_config.ir_deduction; src/services/agency/engine/payrollIncomeTax.ts.'
    ))
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'união'
      AND lower(btrim(document->>'kind')) = 'lei'
      AND lower(btrim(document->>'number')) = '9.250'
      AND document->>'year' = '1995'
  );

  SELECT id INTO STRICT l9250_id FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'união'
    AND lower(btrim(document->>'kind')) = 'lei'
    AND lower(btrim(document->>'number')) = '9.250'
    AND document->>'year' = '1995'
  LIMIT 1;

  -- 3.5 Lei nº 11.482/2007
  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'União', 'kind', 'Lei', 'number', '11.482', 'year', '2007',
    'summary', 'Efetua alterações na tabela progressiva mensal do Imposto sobre a Renda da Pessoa Física.',
    'source', 'https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2007/lei/l11482.htm',
    'publication', '2007-05-31', 'validFrom', '2007-05-31', 'validTo', '', 'checkedOn', audit_date,
    'notes', 'Tabela de fevereiro/2024 a abril/2025 com isenção até R$ 2.259,20 e parcela a deduzir máxima de R$ 896,00 (redação da Lei nº 14.848/2024), alterada a partir de maio/2025 pela Lei nº 15.191/2025.',
    'archived', false, 'relations', '[]'::jsonb,
    'applications', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', 'global', 'subject', 'Imposto de Renda',
      'rule', 'Tabela progressiva mensal de 02/2024 a 04/2025 (faixa isenta até R$ 2.259,20 e dedução simplificada de R$ 564,80)',
      'provision', 'Art. 1º, X (redação da Lei nº 14.848/2024) e art. 4º, § 2º, da Lei nº 9.250/1995', 'from', '2024-02-01', 'to', '2025-04-30',
      'impact', 'Define as tabelas históricas 2024_fev e 2025_jan aplicadas em folha e em IR-EA (RRA) até abril de 2025.',
      'status', 'implemented',
      'evidence', 'global_config.ir_deduction.2024_fev e 2025_jan; npm run test:ir-ea.'
    ))
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'união'
      AND lower(btrim(document->>'kind')) = 'lei'
      AND lower(btrim(document->>'number')) = '11.482'
      AND document->>'year' = '2007'
  );

  SELECT id INTO STRICT l11482_id FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'união'
    AND lower(btrim(document->>'kind')) = 'lei'
    AND lower(btrim(document->>'number')) = '11.482'
    AND document->>'year' = '2007'
  LIMIT 1;

  -- 3.6 Lei nº 15.191/2025
  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'União', 'kind', 'Lei', 'number', '15.191', 'year', '2025',
    'summary', 'Altera a tabela progressiva mensal do IRPF a partir de maio de 2025 (conversão da MP nº 1.294/2025), elevando a primeira faixa para R$ 2.428,80.',
    'source', 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15191.htm',
    'publication', '2025-08-11', 'validFrom', '2025-08-11', 'validTo', '', 'checkedOn', audit_date,
    'notes', 'Eleva a isenção da tabela progressiva mensal para R$ 2.428,80 (parcela a deduzir máxima de R$ 908,73 e desconto simplificado mensal de R$ 607,20) desde 05/2025.',
    'archived', false,
    'relations', jsonb_build_array(jsonb_build_object(
      'targetId', l11482_id::text, 'applicationId', '', 'kind', 'amends',
      'provision', 'Art. 1º', 'from', '2025-05-01'
    )),
    'applications', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', 'global', 'subject', 'Imposto de Renda',
      'rule', 'Tabela progressiva mensal vigente desde 05/2025 (isenção até R$ 2.428,80 e desconto simplificado de R$ 607,20)',
      'provision', 'Art. 1º (altera art. 1º da Lei nº 11.482/2007)', 'from', '2025-05-01', 'to', '',
      'impact', 'Atualiza as faixas progressivas das tabelas 2025_maio e 2026_jan em global_config.ir_deduction.',
      'status', 'implemented',
      'evidence', 'global_config.ir_deduction.2025_maio e 2026_jan; npm run test:ir-ea.'
    ))
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'união'
      AND lower(btrim(document->>'kind')) = 'lei'
      AND lower(btrim(document->>'number')) = '15.191'
      AND document->>'year' = '2025'
  );

  -- 3.7 IN RFB nº 1.500/2014
  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'RFB', 'kind', 'Instrução Normativa', 'number', '1.500', 'year', '2014',
    'summary', 'Dispõe sobre normas gerais de tributação relativas ao Imposto sobre a Renda das Pessoas Físicas, inclusive a apuração de RRA.',
    'source', 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/57670',
    'publication', '2014-10-30', 'validFrom', '2014-10-30', 'validTo', '', 'checkedOn', audit_date,
    'notes', 'Arts. 36 a 40 disciplinam a tributação exclusiva na fonte de rendimentos recebidos acumuladamente (RRA).',
    'archived', false, 'relations', '[]'::jsonb,
    'applications', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', 'global', 'subject', 'IR-EA / RRA',
      'rule', 'Regulamentação do cálculo de RRA por escalonamento da tabela mensal pelo número de meses (NM)',
      'provision', 'Arts. 36 a 40', 'from', '2024-02-01', 'to', '',
      'impact', 'Regula o escalonamento da tabela progressiva por NM e as deduções admitidas na apuração de IR-EA (RRA).',
      'status', 'implemented',
      'evidence', 'global_config.ir_deduction.*.rra; src/services/agency/engine/modules/irEaCalculations.ts; npm run test:ir-ea.'
    ))
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'rfb'
      AND lower(btrim(document->>'kind')) = 'instrução normativa'
      AND lower(btrim(document->>'number')) = '1.500'
      AND document->>'year' = '2014'
  );

  SELECT id INTO STRICT in1500_id FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'rfb'
    AND lower(btrim(document->>'kind')) = 'instrução normativa'
    AND lower(btrim(document->>'number')) = '1.500'
    AND document->>'year' = '2014'
  LIMIT 1;

  -- 3.8 IN RFB nº 2.299/2025
  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'RFB', 'kind', 'Instrução Normativa', 'number', '2.299', 'year', '2025',
    'summary', 'Altera a IN RFB nº 1.500/2014 para regulamentar o redutor do IRRF a partir de janeiro de 2026 (Lei nº 15.270/2025) e inclui o Anexo X.',
    'source', 'https://normasinternet2.receita.fazenda.gov.br/#/consulta/externa/148383',
    'publication', '2025-12-18', 'validFrom', '2026-01-01', 'validTo', '', 'checkedOn', audit_date,
    'notes', 'Inclui o Anexo X na IN RFB nº 1.500/2014 (redução até R$ 312,89 para rendimentos até R$ 5.000,00 e redutor decrescente 978,62 - 0,133145 * rend até R$ 7.350,00) e define aplicação sobre o montante tributável no mês do pagamento em RRA.',
    'archived', false,
    'relations', jsonb_build_array(jsonb_build_object(
      'targetId', in1500_id::text, 'applicationId', '', 'kind', 'amends',
      'provision', 'Art. 37 e Anexo X', 'from', '2026-01-01'
    )),
    'applications', jsonb_build_array(jsonb_build_object(
      'id', gen_random_uuid(), 'org', 'global', 'subject', 'Imposto de Renda (Mensal, Férias, 13º e RRA)',
      'rule', 'Fórmula do redutor 2026 na folha mensal, férias, 13º salário e RRA (sem multiplicação dos limites por NM)',
      'provision', 'Art. 1º (altera art. 37 e inclui Anexo X na IN RFB nº 1.500/2014)', 'from', '2026-01-01', 'to', '',
      'impact', 'Regulamenta a aplicação numérica do redutor da Lei nº 15.270/2025 no cálculo mensal, férias, 13º e IR-EA (RRA) a partir de 01/2026.',
      'status', 'implemented',
      'evidence', 'global_config.ir_deduction.2026_jan; payrollIncomeTax.ts; irEaCalculations.ts; npm run test:ir-ea, test:vacation e test:thirteenth.'
    ))
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'rfb'
      AND lower(btrim(document->>'kind')) = 'instrução normativa'
      AND lower(btrim(document->>'number')) = '2.299'
      AND document->>'year' = '2025'
  );

  -- 3.9 Portaria Interministerial MPS/MF nº 6/2025
  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'MPS/MF', 'kind', 'Portaria Interministerial', 'number', '6', 'year', '2025',
    'summary', 'Atualiza para o exercício de 2025 as faixas progressivas do RPPS da União e a tabela de contribuição do RGPS (piso R$ 1.518,00 e teto R$ 8.157,41).',
    'source', 'https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal',
    'publication', '2025-01-13', 'validFrom', '2025-01-01', 'validTo', '2025-12-31', 'checkedOn', audit_date,
    'notes', 'Portaria Interministerial MPS/MF nº 6, de 10/01/2025 (DOU de 13/01/2025).',
    'archived', false, 'relations', '[]'::jsonb,
    'applications', jsonb_build_array(
      jsonb_build_object(
        'id', gen_random_uuid(), 'org', 'global', 'subject', 'Previdência (PSS/RPPS)',
        'rule', 'Faixas progressivas do RPPS da União e teto de R$ 8.157,41 em 2025',
        'provision', 'Anexo III e art. 7º', 'from', '2025-01-01', 'to', '2025-12-31',
        'impact', 'Define a tabela pss_tables.2025 e o limite do RGPS (R$ 8.157,41) aplicável ao RPPS e à Funpresp no exercício de 2025.',
        'status', 'implemented',
        'evidence', 'global_config.pss_tables.2025; src/services/agency/engine/modules/pensionCalculations.ts.'
      ),
      jsonb_build_object(
        'id', gen_random_uuid(), 'org', 'global', 'subject', 'Previdência (RGPS / INSS)',
        'rule', 'Tabela progressiva de contribuição do RGPS em 2025 (piso R$ 1.518,00 e teto R$ 8.157,41)',
        'provision', 'Anexo II', 'from', '2025-01-01', 'to', '2025-12-31',
        'impact', 'Define a versão 2025 de rgps_tables para cargos em comissão sem vínculo efetivo.',
        'status', 'implemented',
        'evidence', 'global_config.rgps_tables (2025-01-01 a 2025-12-31); src/services/agency/engine/modules/commissionCalculations.ts.'
      )
    )
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'mps/mf'
      AND lower(btrim(document->>'kind')) = 'portaria interministerial'
      AND lower(btrim(document->>'number')) = '6'
      AND document->>'year' = '2025'
  );

  -- 3.10 Portaria Interministerial MPS/MF nº 13/2026
  INSERT INTO public.normative_acts (document)
  SELECT jsonb_build_object(
    'issuer', 'MPS/MF', 'kind', 'Portaria Interministerial', 'number', '13', 'year', '2026',
    'summary', 'Atualiza para o exercício de 2026 as faixas progressivas do RPPS da União e a tabela de contribuição do RGPS (piso R$ 1.621,00 e teto R$ 8.475,55).',
    'source', 'https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal',
    'publication', '2026-01-12', 'validFrom', '2026-01-01', 'validTo', '2026-12-31', 'checkedOn', audit_date,
    'notes', 'Portaria Interministerial MPS/MF nº 13, de 09/01/2026 (DOU de 12/01/2026).',
    'archived', false, 'relations', '[]'::jsonb,
    'applications', jsonb_build_array(
      jsonb_build_object(
        'id', gen_random_uuid(), 'org', 'global', 'subject', 'Previdência (PSS/RPPS)',
        'rule', 'Faixas progressivas do RPPS da União e teto de R$ 8.475,55 em 2026',
        'provision', 'Anexo III e art. 7º', 'from', '2026-01-01', 'to', '2026-12-31',
        'impact', 'Define a tabela pss_tables.2026 e o limite do RGPS (R$ 8.475,55) aplicável ao RPPS e à Funpresp no exercício de 2026.',
        'status', 'implemented',
        'evidence', 'global_config.pss_tables.2026; src/services/agency/engine/modules/pensionCalculations.ts.'
      ),
      jsonb_build_object(
        'id', gen_random_uuid(), 'org', 'global', 'subject', 'Previdência (RGPS / INSS)',
        'rule', 'Tabela progressiva de contribuição do RGPS em 2026 (piso R$ 1.621,00 e teto R$ 8.475,55)',
        'provision', 'Anexo II', 'from', '2026-01-01', 'to', '2026-12-31',
        'impact', 'Define a versão 2026 de rgps_tables para cargos em comissão sem vínculo efetivo.',
        'status', 'implemented',
        'evidence', 'global_config.rgps_tables (2026-01-01 a 2026-12-31); src/services/agency/engine/modules/commissionCalculations.ts.'
      )
    )
  )
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts
    WHERE lower(btrim(document->>'issuer')) = 'mps/mf'
      AND lower(btrim(document->>'kind')) = 'portaria interministerial'
      AND lower(btrim(document->>'number')) = '13'
      AND document->>'year' = '2026'
  );

  -- 4. Vincula relação amends na Lei nº 15.270/2025 apontando para a Lei nº 9.250/1995.
  SELECT id INTO l15270_id FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'união'
    AND lower(btrim(document->>'kind')) = 'lei'
    AND lower(btrim(document->>'number')) = '15.270'
    AND document->>'year' = '2025'
  LIMIT 1;

  IF l15270_id IS NOT NULL THEN
    relation_entry := jsonb_build_object(
      'targetId', l9250_id::text,
      'applicationId', '',
      'kind', 'amends',
      'provision', 'Art. 3º-A',
      'from', '2026-01-01'
    );

    UPDATE public.normative_acts
    SET document = jsonb_set(
          jsonb_set(document, '{relations}', coalesce(document->'relations', '[]'::jsonb) || jsonb_build_array(relation_entry)),
          '{checkedOn}', to_jsonb(audit_date), true
        ),
        revision = revision + 1,
        updated_at = now()
    WHERE id = l15270_id
      AND NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(coalesce(document->'relations', '[]'::jsonb)) rel
        WHERE rel->>'targetId' = l9250_id::text
          AND rel->>'kind' = 'amends'
          AND rel->>'provision' = 'Art. 3º-A'
      );
  END IF;
END
$migration$;
