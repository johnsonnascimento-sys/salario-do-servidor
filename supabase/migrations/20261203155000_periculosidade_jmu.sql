-- Parâmetros federais e habilitação do recorte mensal da JMU.
DO $migration$
DECLARE
  registered_on constant date := '2026-12-03';
  covered_from constant date := '2025-02-01';
  config_value_expected constant jsonb := jsonb_build_object('versions', jsonb_build_array(jsonb_build_object(
    'valid_from', covered_from, 'valid_to', NULL,
    'rates', jsonb_build_object('danger', 10),
    'source', 'Lei nº 8.270/1991, art. 12, II e § 3º. https://www.planalto.gov.br/ccivil_03/leis/l8270compilado.htm',
    'pss', false,
    'pssSource', 'Lei nº 10.887/2004, art. 4º, § 1º, VII e § 2º, I. https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l10.887.htm',
    'incomeTaxSource', 'Decreto nº 9.580/2018, art. 36. https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm?sck=direto',
    'funprespSource', 'Lei nº 12.618/2012, art. 16, § 1º. https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2012/lei/l12618.htm'
  )));
  evidence constant text := 'supabase/migrations/20261203155000_periculosidade_jmu.sql; occupationalPayCalculations.ts; test:danger-pay. Validar no ambiente publicado antes de marcar Implementado.';
  item record;
  act_id uuid;
  existing_count integer;
BEGIN
  LOCK TABLE public.global_config, public.org_config, public.normative_acts IN SHARE ROW EXCLUSIVE MODE;

  IF NOT EXISTS (SELECT 1 FROM public.org_config WHERE org_slug = 'jmu' AND power_name = 'PJU') THEN
    RAISE EXCEPTION 'Órgão JMU não encontrado no PJU.';
  END IF;

  SELECT count(*) INTO existing_count FROM public.global_config WHERE config_key = 'periculosidade_pay' AND valid_to IS NULL;
  IF NOT EXISTS (SELECT 1 FROM public.global_config WHERE config_key = 'periculosidade_pay') THEN
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
      VALUES ('periculosidade_pay', config_value_expected, registered_on, NULL);
  ELSIF existing_count <> 1 OR NOT EXISTS (
    SELECT 1 FROM public.global_config WHERE config_key = 'periculosidade_pay'
      AND valid_to IS NULL AND config_value = config_value_expected
  ) THEN
    RAISE EXCEPTION 'Revise a configuração ativa de periculosidade antes de aplicar a migration.';
  END IF;

  UPDATE public.org_config SET configuration = jsonb_set(
    coalesce(configuration, '{}'::jsonb), '{periculosidade_activation}', '{"enabled":true}'::jsonb
  )
    WHERE org_slug = 'jmu' AND power_name = 'PJU'
      AND NOT (coalesce(configuration, '{}'::jsonb) ? 'periculosidade_activation');

  FOR item IN SELECT * FROM (VALUES
    ('União', 'Lei', '8.270', '1991', 'Percentual e base do cargo efetivo', 'Art. 12, II e § 3º; art. 26', '1991-12-01',
      'Calcula o adicional cujo ato cobre a folha mensal integral. Cobertura inicial do simulador em 02/2025.'),
    ('União', 'Lei', '8.112', '1990', 'Opção entre adicionais', 'Art. 68, §§ 1º e 2º', '1991-01-01',
      'Bloqueia o acúmulo com insalubridade na mesma competência de origem.'),
    ('União', 'Lei', '10.887', '2004', 'PSS e opção de inclusão', 'Art. 4º, § 1º, VII e § 2º, I', '2025-02-01',
      'Exclusão na ausência de opção. Data do vínculo indica início da cobertura do simulador.'),
    ('União', 'Lei', '12.618', '2012', 'Opção de inclusão na Funpresp', 'Art. 16, § 1º', '2025-02-01',
      'Apuração mensal deste recorte exige ausência de opção. Data do vínculo indica início da cobertura do simulador.'),
    ('União', 'Decreto', '9.580', '2018', 'IR sobre adicional remuneratório', 'Art. 36', '2025-02-01',
      'Integra a base mensal. Data do vínculo indica início da cobertura do simulador.'),
    ('CNJ', 'Resolução', '14', '2006', 'Inclusão no teto remuneratório', 'Art. 2º, I', '2026-11-01',
      'Integra a base mensal no recorte do piloto de abate-teto.')
  ) AS rows(issuer, kind, number, year, rule, provision, effects_from, impact) LOOP
    SELECT id INTO STRICT act_id FROM public.normative_acts
      WHERE document->>'issuer' = item.issuer AND document->>'kind' = item.kind
        AND document->>'number' = item.number AND document->>'year' = item.year;

    UPDATE public.normative_acts
      SET document = jsonb_set(document, '{applications}', coalesce(document->'applications', '[]'::jsonb) ||
        jsonb_build_array(jsonb_build_object(
          'id', gen_random_uuid(), 'org', 'jmu', 'subject', 'Periculosidade',
          'rule', item.rule, 'provision', item.provision, 'from', item.effects_from, 'to', '',
          'impact', item.impact, 'status', 'update', 'evidence', evidence
        ))), revision = revision + 1, updated_at = now()
      WHERE id = act_id AND NOT EXISTS (
        SELECT 1 FROM jsonb_array_elements(document->'applications') application
        WHERE application->>'org' = 'jmu' AND application->>'subject' = 'Periculosidade'
      );
  END LOOP;
END
$migration$;
