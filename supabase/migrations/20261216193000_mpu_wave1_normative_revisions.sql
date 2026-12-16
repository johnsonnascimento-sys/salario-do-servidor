-- Onda 1 MPU (revisão normativa de 16/12/2026):
-- 1. Substitui a referência revogada da Portaria PGR/MPU nº 707/2006 pela Portaria PGR/MPU nº 78/2019
--    em org_config('mpu').org_capabilities.overtime e atualiza adjustmentLawUrl da Lei nº 15.373/2026.
-- 2. Atualiza fichas existentes em normative_acts com URLs oficiais verificadas e retira pendências já resolvidas.
-- 3. Insere de forma idempotente as Portarias PGR/MPU nº 78/2019, nº 121/2026, nº 350/2010, nº 151/2024,
--    nº 629/2011, nº 64/2026 e nº 131/2025 em normative_acts, com relações normativas dinâmicas.

BEGIN;

-- 1. Atualiza org_config('mpu').org_capabilities (overtime e career.adjustmentLawUrl)
UPDATE public.org_config
SET configuration = jsonb_set(
      jsonb_set(
        coalesce(configuration, '{}'::jsonb),
        '{org_capabilities,overtime}',
        coalesce(configuration #> '{org_capabilities,overtime}', '{}'::jsonb) || '{
          "normBadgePrefix": "Portaria PGR/MPU nº 78/2019 · Lei nº 8.112/1990",
          "capNoticeRegular": "nos limites regulamentares de 2h/dia, 44h/mês e 220h/ano (Portaria PGR/MPU nº 78/2019)",
          "helpNormReference": "Portaria PGR/MPU nº 78/2019 (jornada geral 40h/divisor 200; médicos 20h/100; demais cargos da saúde 30h/150)"
        }'::jsonb,
        true
      ),
      '{org_capabilities,career,adjustmentLawUrl}',
      '"https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/L15373.htm"'::jsonb,
      true
    )
WHERE org_slug = 'mpu'
  AND power_name = 'MPU';

-- 2. Atualiza fichas existentes e insere novos atos normativos do MPU de forma idempotente
DO $mpu_wave1_revisions$
DECLARE
  v_707_id uuid;
  v_78_id uuid;
  v_350_id uuid;
  v_61_id uuid;
  v_app jsonb;
  v_act jsonb;
BEGIN
  -- 2.1 Portaria PGR/MPU nº 707/2006 -> marcar como revogada pela Portaria PGR/MPU nº 78/2019 em 2019-08-21
  SELECT a.id, a.document->'applications'->0
  INTO v_707_id, v_app
  FROM public.normative_acts a
  WHERE lower(btrim(a.document->>'issuer')) = 'pgr/mpu'
    AND lower(btrim(a.document->>'kind')) = 'portaria'
    AND replace(btrim(a.document->>'number'), '.', '') = '707'
    AND a.document->>'year' = '2006'
  FOR UPDATE;

  IF v_707_id IS NOT NULL THEN
    v_app := coalesce(v_app, '{}'::jsonb) || jsonb_build_object(
      'from', '2006-12-20',
      'to', '2019-08-21',
      'impact', 'Substituída integralmente pela Portaria PGR/MPU nº 78/2019 na configuração ativa de horas extras do MPU.'
    );
    UPDATE public.normative_acts
    SET document = jsonb_set(
          jsonb_set(
            jsonb_set(
              jsonb_set(document, '{validTo}', '"2019-08-21"'::jsonb, true),
              '{checkedOn}', '"2026-12-16"'::jsonb, true
            ),
            '{notes}',
            to_jsonb('Revogada pela Portaria PGR/MPU nº 78/2019. Mantida apenas para registro histórico no catálogo normativo.'::text),
            true
          ),
          '{applications}',
          jsonb_build_array(v_app),
          true
        ),
        revision = revision + 1,
        updated_at = now()
    WHERE id = v_707_id
      AND coalesce(document->>'validTo', '') IS DISTINCT FROM '2019-08-21';
  END IF;

  -- 2.2 Portaria PGR/MPU nº 33/2026 -> bitstream oficial e status implemented
  UPDATE public.normative_acts
  SET document = jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(document, '{source}', '"https://biblioteca.mpf.mp.br/repositorio/bitstreams/11568c67-3ca5-4c59-935a-0d9ed81c2499/download"'::jsonb, true),
            '{checkedOn}', '"2026-12-16"'::jsonb, true
          ),
          '{notes}',
          to_jsonb('Fixou o valor de referência da assistência pré-escolar em R$ 1.288,47 a partir de 01/05/2026 (com reconhecimento administrativo de diferenças de 06/02 a 30/04/2026), observados os critérios etários e de custeio da Portaria PGR/MPU nº 629/2011 consolidada.'::text),
          true
        ),
        '{applications}',
        jsonb_build_array(
          coalesce(document->'applications'->0, '{}'::jsonb) || jsonb_build_object(
            'rule', 'Valor de referência de R$ 1.288,47 por dependente para servidores (Portaria nº 33/2026 e Portaria nº 629/2011 consolidada)',
            'provision', 'Art. 1º',
            'impact', 'Valor de R$ 1.288,47 ativo na folha desde 02/2026 e documentação na ajuda do benefício.',
            'status', 'implemented',
            'evidence', 'power_config(MPU).benefits.auxilio_preescolar[''2026_fev06'']; src/components/Calculator/BenefitHelp.tsx'
          )
        ),
        true
      ),
      revision = revision + 1,
      updated_at = now()
  WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
    AND lower(btrim(document->>'kind')) = 'portaria'
    AND replace(btrim(document->>'number'), '.', '') = '33'
    AND document->>'year' = '2026'
    AND (
      coalesce(document->>'source', '') NOT LIKE '%11568c67-3ca5-4c59-935a-0d9ed81c2499%'
      OR coalesce(document->'applications'->0->>'status', '') = 'review'
    );

  -- 2.3 Portaria PGR/MPU nº 93/2022 -> esclarecer que apenas revogou atos antigos (1992/1998) sem substituir a nº 350/2010
  UPDATE public.normative_acts
  SET document = jsonb_set(
        jsonb_set(
          jsonb_set(
            jsonb_set(
              jsonb_set(document, '{source}', '"https://biblioteca.mpf.mp.br/repositorio/bitstreams/50ba78d6-42cb-456b-b5c7-b333b23d9e65/download"'::jsonb, true),
              '{summary}',
              to_jsonb('Revoga portarias antigas de auxílio-transporte no MPU (de 1992 e 1998), permanecendo vigente a disciplina específica da Portaria PGR/MPU nº 350/2010 alterada pela nº 151/2024.'::text),
              true
            ),
            '{notes}',
            to_jsonb('A Portaria nº 93/2022 promoveu apenas a revogação expressa de atos pretéritos; a regulamentação ativa do auxílio-transporte continua na Portaria PGR/MPU nº 350/2010 consolidada com a Portaria nº 151/2024.'::text),
            true
          ),
          '{checkedOn}', '"2026-12-16"'::jsonb, true
        ),
        '{applications}',
        jsonb_build_array(
          coalesce(document->'applications'->0, '{}'::jsonb) || jsonb_build_object(
            'rule', 'Revogação de portarias anteriores de auxílio-transporte, mantida a Portaria PGR/MPU nº 350/2010',
            'provision', 'Art. 1º',
            'impact', 'Nota corretiva exibida na ajuda do auxílio-transporte remetendo à Portaria nº 350/2010 alterada pela nº 151/2024.',
            'status', 'implemented',
            'evidence', 'src/components/Calculator/BenefitHelp.tsx'
          )
        ),
        true
      ),
      revision = revision + 1,
      updated_at = now()
  WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
    AND lower(btrim(document->>'kind')) = 'portaria'
    AND replace(btrim(document->>'number'), '.', '') = '93'
    AND document->>'year' = '2022'
    AND (
      coalesce(document->>'source', '') NOT LIKE '%50ba78d6-42cb-456b-b5c7-b333b23d9e65%'
      OR coalesce(document->'applications'->0->>'status', '') = 'review'
    );

  -- 2.4 Portaria PGR/MPU nº 52/2024 (AQ) -> bitstream oficial e nota arts. 14 e 17
  UPDATE public.normative_acts
  SET document = jsonb_set(
        jsonb_set(
          jsonb_set(document, '{source}', '"https://biblioteca.mpf.mp.br/repositorio/bitstreams/d6bd3d69-a893-4bc9-bcad-22da5d42f5fd/download"'::jsonb, true),
          '{notes}',
          to_jsonb('Arts. 14 e 17: excluem do cômputo do AQ os treinamentos anuais obrigatórios de 40h exigidos para manutenção da GAS e fixam o prazo de 12 meses para apresentação de ações custeadas pelo servidor, além das regras de horas excedentes.'::text),
          true
        ),
        '{checkedOn}', '"2026-12-16"'::jsonb, true
      ),
      revision = revision + 1,
      updated_at = now()
  WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
    AND lower(btrim(document->>'kind')) = 'portaria'
    AND replace(btrim(document->>'number'), '.', '') = '52'
    AND document->>'year' = '2024'
    AND coalesce(document->>'source', '') NOT LIKE '%d6bd3d69-a893-4bc9-bcad-22da5d42f5fd%';

  -- 2.5 Portaria PGR/MPU nº 61/2016 (GAS) -> enriquecer notas com arts. 10 a 13 e 25
  UPDATE public.normative_acts
  SET document = jsonb_set(
        jsonb_set(document, '{notes}', to_jsonb('Arts. 10 a 13 e 25 (e Portaria nº 64/2026): GAS de 35% (segurança) exige 40h anuais de capacitação (sem cômputo para AQ), pode acumular com FC/CC quando preenchidos os requisitos, mantém-se em férias e afastamentos previstos e admite opção pelo PSS. GAS de pesquisa e análise: 25% (art. 11).'::text), true),
        '{checkedOn}', '"2026-12-16"'::jsonb, true
      ),
      revision = revision + 1,
      updated_at = now()
  WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
    AND lower(btrim(document->>'kind')) = 'portaria'
    AND replace(btrim(document->>'number'), '.', '') = '61'
    AND document->>'year' = '2016'
    AND coalesce(document->>'notes', '') NOT LIKE '%64/2026%';

  -- 2.6 Portaria PGR/MPU nº 346/2025 (Projeto) -> bitstream oficial e art. 12, § 1º (365 dias)
  UPDATE public.normative_acts
  SET document = jsonb_set(
        jsonb_set(
          jsonb_set(document, '{source}', '"https://biblioteca.mpf.mp.br/repositorio/bitstreams/8e9b62e7-1f4e-4fea-8bf2-b36ffee73251/download"'::jsonb, true),
          '{notes}',
          to_jsonb('Art. 12, § 1º: percepção limitada a 365 dias corridos por servidor. Art. 15: incompatível com hora extra, Perícia, GAS e GECC sobre o mesmo projeto; vedada em férias e licenças.'::text),
          true
        ),
        '{checkedOn}', '"2026-12-16"'::jsonb, true
      ),
      revision = revision + 1,
      updated_at = now()
  WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
    AND lower(btrim(document->>'kind')) = 'portaria'
    AND replace(btrim(document->>'number'), '.', '') = '346'
    AND document->>'year' = '2025'
    AND coalesce(document->>'source', '') NOT LIKE '%8e9b62e7-1f4e-4fea-8bf2-b36ffee73251%';

  -- 2.7 Portaria PGR/MPU nº 47/2026 (Projeto mensal TI) -> bitstream oficial e art. 12-A, § 4º (365 dias)
  UPDATE public.normative_acts
  SET document = jsonb_set(
        jsonb_set(
          jsonb_set(document, '{source}', '"https://biblioteca.mpf.mp.br/repositorio/bitstreams/3d332fb1-7871-4335-9b33-8e985d5060a4/download"'::jsonb, true),
          '{notes}',
          to_jsonb('Art. 12-A e § 4º: autoriza pagamento mensal em sistemas estruturantes nacionais de TI com entregas quadrimestrais, mantido o limite máximo de 365 dias corridos por servidor.'::text),
          true
        ),
        '{checkedOn}', '"2026-12-16"'::jsonb, true
      ),
      revision = revision + 1,
      updated_at = now()
  WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
    AND lower(btrim(document->>'kind')) = 'portaria'
    AND replace(btrim(document->>'number'), '.', '') = '47'
    AND document->>'year' = '2026'
    AND coalesce(document->>'source', '') NOT LIKE '%3d332fb1-7871-4335-9b33-8e985d5060a4%';

  -- 2.8 Lei nº 15.373/2026 -> URL exata de 2026/lei/L15373.htm
  UPDATE public.normative_acts
  SET document = jsonb_set(
        jsonb_set(document, '{source}', '"https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/L15373.htm"'::jsonb, true),
        '{checkedOn}', '"2026-12-16"'::jsonb, true
      ),
      revision = revision + 1,
      updated_at = now()
  WHERE lower(btrim(document->>'kind')) = 'lei'
    AND replace(btrim(document->>'number'), '.', '') = '15373'
    AND document->>'year' = '2026'
    AND coalesce(document->>'source', '') IS DISTINCT FROM 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/L15373.htm';

  -- 2.9 Veto nº 17/2026 -> URL direta da tramitação no Congresso Nacional
  UPDATE public.normative_acts
  SET document = jsonb_set(
        jsonb_set(document, '{source}', '"https://www.congressonacional.leg.br/propostas-legislativas/vetos/-/veto/detalhe/18129"'::jsonb, true),
        '{checkedOn}', '"2026-12-16"'::jsonb, true
      ),
      revision = revision + 1,
      updated_at = now()
  WHERE lower(btrim(document->>'kind')) = 'veto'
    AND replace(btrim(document->>'number'), '.', '') = '17'
    AND document->>'year' = '2026'
    AND coalesce(document->>'source', '') IS DISTINCT FROM 'https://www.congressonacional.leg.br/propostas-legislativas/vetos/-/veto/detalhe/18129';

  -- 3.1 Inserir Portaria PGR/MPU nº 78/2019 (com relação repeals -> 707/2006 se existir)
  v_act := jsonb_build_object(
    'issuer', 'PGR/MPU',
    'kind', 'Portaria',
    'number', '78',
    'year', '2019',
    'summary', 'Regulamenta a jornada de trabalho, o controle de frequência, os regimes de plantão e recesso e o serviço extraordinário dos servidores do Ministério Público da União.',
    'source', 'https://biblioteca.mpf.mp.br/server/api/core/bitstreams/e0800566-72cd-4ff5-b902-7605b34a72b9/content',
    'publication', '2019-08-21',
    'validFrom', '2019-08-21',
    'validTo', '',
    'checkedOn', '2026-12-16',
    'archived', false,
    'notes', 'Revogou a Portaria PGR/MPU nº 707/2006. Jornada geral de 40h semanais (divisor 200; 7h diárias regulares + até 5h semanais de sobreaviso), médicos 20h (divisor 100) e demais carreiras da saúde 30h (divisor 150). Banco de horas ordinário até 40h; banco de recesso 2:1 com fruição até 30/11 do ano seguinte.',
    'applications', jsonb_build_array(
      jsonb_build_object(
        'id', 'a0007819-0001-4000-8000-000000000001',
        'org', 'mpu',
        'subject', 'Serviço extraordinário (HE)',
        'rule', 'Jornada geral de 40h (divisor 200), médicos 20h (100), saúde 30h (150) e limites de horas extras de 2h/dia, 44h/mês e 220h/ano',
        'provision', 'Disposições gerais de jornada e serviço extraordinário',
        'from', '2025-02-01',
        'to', '',
        'impact', 'Atualiza o badge, o texto normativo e a orientação de divisores diferenciados do card de Horas Extras no MPU.',
        'status', 'implemented',
        'evidence', 'supabase/catalogs/mpu/mpu.json; org_config(mpu).org_capabilities.overtime; src/docs/regras/HORAS_EXTRAS.md'
      )
    ),
    'relations', CASE
      WHEN v_707_id IS NOT NULL THEN jsonb_build_array(
        jsonb_build_object(
          'kind', 'repeals',
          'targetId', v_707_id::text,
          'applicationId', '*',
          'provision', 'Disposições revogatórias (revoga a Portaria PGR/MPU nº 707/2006)',
          'from', '2019-08-21'
        )
      )
      ELSE '[]'::jsonb
    END
  );
  INSERT INTO public.normative_acts (document)
  SELECT v_act
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts n
    WHERE lower(btrim(n.document->>'issuer')) = 'pgr/mpu'
      AND lower(btrim(n.document->>'kind')) = 'portaria'
      AND replace(btrim(n.document->>'number'), '.', '') = '78'
      AND n.document->>'year' = '2019'
  )
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_78_id
  FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
    AND lower(btrim(document->>'kind')) = 'portaria'
    AND replace(btrim(document->>'number'), '.', '') = '78'
    AND document->>'year' = '2019';

  -- 3.2 Inserir Portaria PGR/MPU nº 121/2026 (altera disciplina de consultas e exames a partir de 01/01/2027)
  v_act := jsonb_build_object(
    'issuer', 'PGR/MPU',
    'kind', 'Portaria',
    'number', '121',
    'year', '2026',
    'summary', 'Altera a disciplina das ausências para consultas e exames médicos no âmbito do MPU a partir de 1º de janeiro de 2027.',
    'source', 'https://biblioteca.mpf.mp.br/server/api/core/bitstreams/d3ba89db-f194-455f-9c7f-c585a8ab431c/content',
    'publication', '',
    'validFrom', '2027-01-01',
    'validTo', '',
    'checkedOn', '2026-12-16',
    'archived', false,
    'notes', 'Efeitos a partir de 01/01/2027; registrada como nota informativa na documentação do módulo de Horas Extras / jornada do MPU.',
    'applications', jsonb_build_array(
      jsonb_build_object(
        'id', 'a0012126-0001-4000-8000-000000000001',
        'org', 'mpu',
        'subject', 'Jornada e frequência',
        'rule', 'Disciplina de ausências para consultas e exames médicos a partir de 01/01/2027',
        'provision', 'Disposições de vigência',
        'from', '2027-01-01',
        'to', '',
        'impact', 'Documentada na norma de jornada e horas extras do MPU sem impacto direto em fórmula pecuniária.',
        'status', 'implemented',
        'evidence', 'src/docs/regras/HORAS_EXTRAS.md'
      )
    ),
    'relations', CASE
      WHEN v_78_id IS NOT NULL THEN jsonb_build_array(
        jsonb_build_object(
          'kind', 'amends',
          'targetId', v_78_id::text,
          'applicationId', '',
          'provision', 'Regras de frequência e ausências médicas',
          'from', '2027-01-01'
        )
      )
      ELSE '[]'::jsonb
    END
  );
  INSERT INTO public.normative_acts (document)
  SELECT v_act
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts n
    WHERE lower(btrim(n.document->>'issuer')) = 'pgr/mpu'
      AND lower(btrim(n.document->>'kind')) = 'portaria'
      AND replace(btrim(n.document->>'number'), '.', '') = '121'
      AND n.document->>'year' = '2026'
  )
  ON CONFLICT DO NOTHING;

  -- 3.3 Inserir Portaria PGR/MPU nº 350/2010 (Auxílio-Transporte vigente)
  v_act := jsonb_build_object(
    'issuer', 'PGR/MPU',
    'kind', 'Portaria',
    'number', '350',
    'year', '2010',
    'summary', 'Dispõe sobre a concessão do Auxílio-Transporte aos servidores do Ministério Público da União.',
    'source', 'https://biblioteca.mpf.mp.br/server/api/core/bitstreams/96121978-2b52-44fb-8e61-8a562436db58/content',
    'publication', '2010-07-14',
    'validFrom', '2010-07-14',
    'validTo', '',
    'checkedOn', '2026-12-16',
    'archived', false,
    'notes', 'Texto vigente consolidado com a Portaria PGR/MPU nº 151/2024: desconto de 6% sobre vencimento básico proporcional a 22 dias (ou retribuição do CC para sem vínculo efetivo) e pagamento proporcional aos dias presenciais em regime híbrido ou de plantão.',
    'applications', jsonb_build_array(
      jsonb_build_object(
        'id', 'a0350100-0001-4000-8000-000000000001',
        'org', 'mpu',
        'subject', 'Auxílio-transporte',
        'rule', 'Cota-parte de 6% sobre VB proporcional a 22 dias (ou CC sem vínculo) e proporcionalidade por dias presenciais',
        'provision', 'Arts. 2º e 4º-A',
        'from', '2025-02-01',
        'to', '',
        'impact', 'Fundamenta o cálculo de cota-parte do auxílio-transporte e os textos de ajuda do MPU.',
        'status', 'implemented',
        'evidence', 'src/components/Calculator/BenefitHelp.tsx; power_config(MPU).payroll_rules.transport_*'
      )
    ),
    'relations', '[]'::jsonb
  );
  INSERT INTO public.normative_acts (document)
  SELECT v_act
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts n
    WHERE lower(btrim(n.document->>'issuer')) = 'pgr/mpu'
      AND lower(btrim(n.document->>'kind')) = 'portaria'
      AND replace(btrim(n.document->>'number'), '.', '') = '350'
      AND n.document->>'year' = '2010'
  )
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_350_id
  FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
    AND lower(btrim(document->>'kind')) = 'portaria'
    AND replace(btrim(document->>'number'), '.', '') = '350'
    AND document->>'year' = '2010';

  -- 3.4 Inserir Portaria PGR/MPU nº 151/2024 (altera a nº 350/2010)
  v_act := jsonb_build_object(
    'issuer', 'PGR/MPU',
    'kind', 'Portaria',
    'number', '151',
    'year', '2024',
    'summary', 'Altera a Portaria PGR/MPU nº 350/2010 para atualizar critérios de deslocamento e meios elegíveis de transporte coletivo no Auxílio-Transporte do MPU.',
    'source', 'https://biblioteca.mpf.mp.br/server/api/core/bitstreams/96121978-2b52-44fb-8e61-8a562436db58/content',
    'publication', '2024-09-12',
    'validFrom', '2024-09-12',
    'validTo', '',
    'checkedOn', '2026-12-16',
    'archived', false,
    'notes', 'Texto consolidado junto à Portaria PGR/MPU nº 350/2010.',
    'applications', jsonb_build_array(
      jsonb_build_object(
        'id', 'a0151240-0001-4000-8000-000000000001',
        'org', 'mpu',
        'subject', 'Auxílio-transporte',
        'rule', 'Atualização dos critérios de deslocamento e elegibilidade do auxílio-transporte',
        'provision', 'Disposições alteradoras da Portaria nº 350/2010',
        'from', '2025-02-01',
        'to', '',
        'impact', 'Referenciada junto à Portaria nº 350/2010 na ajuda do auxílio-transporte do MPU.',
        'status', 'implemented',
        'evidence', 'src/components/Calculator/BenefitHelp.tsx'
      )
    ),
    'relations', CASE
      WHEN v_350_id IS NOT NULL THEN jsonb_build_array(
        jsonb_build_object(
          'kind', 'amends',
          'targetId', v_350_id::text,
          'applicationId', 'a0350100-0001-4000-8000-000000000001',
          'provision', 'Critérios de transporte e deslocamento',
          'from', '2024-09-12'
        )
      )
      ELSE '[]'::jsonb
    END
  );
  INSERT INTO public.normative_acts (document)
  SELECT v_act
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts n
    WHERE lower(btrim(n.document->>'issuer')) = 'pgr/mpu'
      AND lower(btrim(n.document->>'kind')) = 'portaria'
      AND replace(btrim(n.document->>'number'), '.', '') = '151'
      AND n.document->>'year' = '2024'
  )
  ON CONFLICT DO NOTHING;

  -- 3.5 Inserir Portaria PGR/MPU nº 629/2011 (Assistência Pré-Escolar consolidada)
  v_act := jsonb_build_object(
    'issuer', 'PGR/MPU',
    'kind', 'Portaria',
    'number', '629',
    'year', '2011',
    'summary', 'Regulamenta o Programa de Auxílio Pré-Escolar no âmbito do Ministério Público da União (texto consolidado).',
    'source', 'https://biblioteca.mpf.mp.br/repositorio/bitstreams/02e13e04-f963-4d2a-a3c5-0366a2474dac/download',
    'publication', '2011-11-21',
    'validFrom', '2011-11-21',
    'validTo', '',
    'checkedOn', '2026-12-16',
    'archived', false,
    'notes', 'Regra geral até o mês do 6º aniversário (ou até 31/12 quando o 6º aniversário ocorrer após 31/03), vedação de duplicidade, regras de deficiência e revogação das antigas cotas de custeio por categoria do art. 3º.',
    'applications', jsonb_build_array(
      jsonb_build_object(
        'id', 'a0629110-0001-4000-8000-000000000001',
        'org', 'mpu',
        'subject', 'Assistência pré-escolar',
        'rule', 'Limite etário (mês do 6º aniversário ou 31/12 após 31/03) e eliminação das antigas cotas de custeio',
        'provision', 'Regulamento geral consolidado',
        'from', '2025-02-01',
        'to', '',
        'impact', 'Fundamenta a ausência de desconto de cota-parte e as orientações de idade limite na ajuda do pré-escolar.',
        'status', 'implemented',
        'evidence', 'src/components/Calculator/BenefitHelp.tsx'
      )
    ),
    'relations', '[]'::jsonb
  );
  INSERT INTO public.normative_acts (document)
  SELECT v_act
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts n
    WHERE lower(btrim(n.document->>'issuer')) = 'pgr/mpu'
      AND lower(btrim(n.document->>'kind')) = 'portaria'
      AND replace(btrim(n.document->>'number'), '.', '') = '629'
      AND n.document->>'year' = '2011'
  )
  ON CONFLICT DO NOTHING;

  SELECT id INTO v_61_id
  FROM public.normative_acts
  WHERE lower(btrim(document->>'issuer')) = 'pgr/mpu'
    AND lower(btrim(document->>'kind')) = 'portaria'
    AND replace(btrim(document->>'number'), '.', '') = '61'
    AND document->>'year' = '2016';

  -- 3.6 Inserir Portaria PGR/MPU nº 64/2026 (GAS — atualização e capacitação anual)
  v_act := jsonb_build_object(
    'issuer', 'PGR/MPU',
    'kind', 'Portaria',
    'number', '64',
    'year', '2026',
    'summary', 'Atualiza disposições regulamentares sobre a Gratificação de Atividade de Segurança (GAS) e sua capacitação anual obrigatória no âmbito do MPU.',
    'source', 'https://biblioteca.mpf.mp.br/repositorio/bitstreams/fe5bf2a3-dca4-4f23-84d1-7fe47b14105c/download',
    'publication', '',
    'validFrom', '2026-01-01',
    'validTo', '',
    'checkedOn', '2026-12-16',
    'archived', false,
    'notes', 'Atua em conjunto com a Portaria PGR/MPU nº 61/2016 (40h anuais de capacitação sem cômputo para o AQ nos termos da Portaria nº 52/2024).',
    'applications', jsonb_build_array(
      jsonb_build_object(
        'id', 'a0006426-0001-4000-8000-000000000001',
        'org', 'mpu',
        'subject', 'GAS — Segurança e capacitação',
        'rule', 'Atualização dos requisitos de capacitação anual (40h) e manutenção da GAS',
        'provision', 'Disposições da GAS',
        'from', '2026-01-01',
        'to', '',
        'impact', 'Documentada nas ajudas de GAS e AQ e na norma canônica de GAE/GAS.',
        'status', 'implemented',
        'evidence', 'src/components/Calculator/DynamicPayrollRemunerationSection.tsx; src/components/Calculator/DynamicPayrollAQSection.tsx; src/docs/regras/GAE_GAS.md'
      )
    ),
    'relations', CASE
      WHEN v_61_id IS NOT NULL THEN jsonb_build_array(
        jsonb_build_object(
          'kind', 'amends',
          'targetId', v_61_id::text,
          'applicationId', 'a0006116-0001-4000-8000-000000000001',
          'provision', 'Requisitos e capacitação da GAS',
          'from', '2026-01-01'
        )
      )
      ELSE '[]'::jsonb
    END
  );
  INSERT INTO public.normative_acts (document)
  SELECT v_act
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts n
    WHERE lower(btrim(n.document->>'issuer')) = 'pgr/mpu'
      AND lower(btrim(n.document->>'kind')) = 'portaria'
      AND replace(btrim(n.document->>'number'), '.', '') = '64'
      AND n.document->>'year' = '2026'
  )
  ON CONFLICT DO NOTHING;

  -- 3.7 Inserir Portaria PGR/MPU nº 131/2025 (PGDC, arts. 30 a 34 — progressão e promoção)
  v_act := jsonb_build_object(
    'issuer', 'PGR/MPU',
    'kind', 'Portaria',
    'number', '131',
    'year', '2025',
    'summary', 'Institui o Programa de Gestão de Desempenho por Competências (PGDC) e disciplina progressão funcional e promoção na carreira do MPU.',
    'source', 'https://biblioteca.mpf.mp.br/server/api/core/bitstreams/31d0806f-feda-421c-97a7-3095523ed551/content',
    'publication', '',
    'validFrom', '2025-01-01',
    'validTo', '',
    'checkedOn', '2026-12-16',
    'archived', false,
    'notes', 'Arts. 30 a 34: interstício ordinário de 1 ano, avaliação mínima de 70% e exigência de 100 horas de capacitação na classe atual para promoção (mínimo de 80h correlatas às atribuições).',
    'applications', jsonb_build_array(
      jsonb_build_object(
        'id', 'a0131250-0001-4000-8000-000000000001',
        'org', 'mpu',
        'subject', 'Progressão e promoção',
        'rule', 'Critérios de interstício (1 ano), desempenho (70%) e capacitação (100h) para evolução entre padrões A1..C13',
        'provision', 'Arts. 30 a 34',
        'from', '2025-02-01',
        'to', '',
        'impact', 'Fundamenta a tabela evolutiva de padrões A1 a C13 do simulador MPU.',
        'status', 'implemented',
        'evidence', 'power_config(MPU).salary_bases.analista + tecnico; src/docs/PLANO_EVOLUCAO_MPU_2026-12-16.md'
      )
    ),
    'relations', '[]'::jsonb
  );
  INSERT INTO public.normative_acts (document)
  SELECT v_act
  WHERE NOT EXISTS (
    SELECT 1 FROM public.normative_acts n
    WHERE lower(btrim(n.document->>'issuer')) = 'pgr/mpu'
      AND lower(btrim(n.document->>'kind')) = 'portaria'
      AND replace(btrim(n.document->>'number'), '.', '') = '131'
      AND n.document->>'year' = '2025'
  )
  ON CONFLICT DO NOTHING;
END
$mpu_wave1_revisions$;

COMMIT;
