-- Sigla e slug da Polícia Militar do Estado de São Paulo: PM-SP / pm-sp -> PMESP / pmesp.
-- PMSP costuma identificar a Prefeitura do Município de São Paulo. Não muda regra nem valor de cálculo.
-- O link antigo /simulador/pm-sp redireciona para /simulador/pmesp. Reaplicar não muda nada.

BEGIN;

UPDATE public.org_config
SET org_slug = 'pmesp', short_name = 'PMESP'
WHERE org_slug = 'pm-sp';

-- Holerites salvos continuam abrindo no simulador certo.
UPDATE public.user_payslips SET agency_slug = 'pmesp' WHERE agency_slug = 'pm-sp';

UPDATE public.normative_acts AS act
SET document = jsonb_set(act.document, '{applications}', (
      SELECT jsonb_agg(
        CASE WHEN item->>'org' = 'pm-sp'
          THEN item || jsonb_build_object('org', 'pmesp', 'impact', replace(item->>'impact', 'PM-SP', 'PMESP'))
          ELSE item END
        ORDER BY position)
      FROM jsonb_array_elements(act.document->'applications') WITH ORDINALITY AS entry(item, position)
    )),
    revision = act.revision + 1, updated_at = now()
WHERE act.document->'applications' @> '[{"org": "pm-sp"}]'::jsonb;

CREATE OR REPLACE FUNCTION public.admin_save_normative_act(p_id uuid, p_revision integer, p_document jsonb)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  previous public.normative_acts%rowtype;
  application jsonb;
  relation jsonb;
  field text;
  date_value text;
  target_id uuid;
  saved_id uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Acesso negado' USING errcode = '42501';
  END IF;

  IF jsonb_typeof(p_document) IS DISTINCT FROM 'object'
     OR jsonb_typeof(p_document->'applications') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_document->'relations') IS DISTINCT FROM 'array'
     OR jsonb_typeof(p_document->'archived') IS DISTINCT FROM 'boolean'
     OR coalesce(p_document->>'year', '') !~ '^[0-9]{4}$' THEN
    RAISE EXCEPTION 'Cadastro inválido.' USING errcode = '22023';
  END IF;
  FOREACH field IN ARRAY ARRAY['issuer', 'kind', 'number', 'summary'] LOOP
    IF coalesce(btrim(p_document->>field), '') = '' THEN
      RAISE EXCEPTION 'Preencha emissor, tipo, número e ementa.' USING errcode = '22023';
    END IF;
  END LOOP;
  IF coalesce(p_document->>'source', '') <> '' AND p_document->>'source' !~* '^https://[^[:space:]]+$' THEN
    RAISE EXCEPTION 'Informe um endereço HTTPS para a fonte.' USING errcode = '22023';
  END IF;
  FOREACH field IN ARRAY ARRAY['publication', 'checkedOn', 'validFrom', 'validTo'] LOOP
    date_value := nullif(p_document->>field, '');
    IF date_value IS NOT NULL AND date_value !~ '^\d{4}-\d{2}-\d{2}$' THEN
      RAISE EXCEPTION 'Use datas no formato AAAA-MM-DD.' USING errcode = '22023';
    END IF;
    PERFORM date_value::date;
  END LOOP;
  IF nullif(p_document->>'validFrom', '')::date > nullif(p_document->>'validTo', '')::date THEN
    RAISE EXCEPTION 'O fim da vigência antecede o início.' USING errcode = '22023';
  END IF;

  FOR application IN SELECT value FROM jsonb_array_elements(p_document->'applications') LOOP
    FOREACH field IN ARRAY ARRAY['id', 'org', 'subject', 'rule', 'provision', 'impact'] LOOP
      IF coalesce(btrim(application->>field), '') = '' THEN
        RAISE EXCEPTION 'Preencha órgão, assunto, regra, dispositivo e impacto de cada vínculo.' USING errcode = '22023';
      END IF;
    END LOOP;
    PERFORM (application->>'id')::uuid;
    FOREACH field IN ARRAY ARRAY['from', 'to'] LOOP
      date_value := nullif(application->>field, '');
      IF date_value IS NOT NULL AND date_value !~ '^\d{4}-\d{2}-\d{2}$' THEN
        RAISE EXCEPTION 'Use datas no formato AAAA-MM-DD.' USING errcode = '22023';
      END IF;
      PERFORM date_value::date;
    END LOOP;
    IF application->>'org' NOT IN ('global', 'federal', 'jmu', 'pju', 'cjf', 'mpu', 'pmesp')
       OR coalesce(application->>'status', '') NOT IN ('review', 'implemented', 'update')
       OR (application->>'status' = 'implemented' AND coalesce(btrim(application->>'evidence'), '') = '')
       OR nullif(application->>'from', '')::date > nullif(application->>'to', '')::date THEN
      RAISE EXCEPTION 'Confira a situação, evidência e datas de efeito do vínculo.' USING errcode = '22023';
    END IF;
  END LOOP;
  IF (SELECT count(*) <> count(DISTINCT (value->>'id')::uuid) FROM jsonb_array_elements(p_document->'applications')) THEN
    RAISE EXCEPTION 'Há vínculos de aplicação duplicados.' USING errcode = '22023';
  END IF;

  FOR relation IN SELECT value FROM jsonb_array_elements(p_document->'relations') LOOP
    target_id := nullif(relation->>'targetId', '')::uuid;
    date_value := nullif(relation->>'from', '');
    IF date_value IS NOT NULL AND date_value !~ '^\d{4}-\d{2}-\d{2}$' THEN
      RAISE EXCEPTION 'Use datas no formato AAAA-MM-DD.' USING errcode = '22023';
    END IF;
    PERFORM date_value::date;
    IF target_id IS NULL OR target_id = p_id
       OR coalesce(relation->>'kind', '') NOT IN ('amends', 'repeals')
       OR coalesce(btrim(relation->>'provision'), '') = ''
       OR (coalesce(relation->>'from', '') <> '' AND coalesce(btrim(p_document->>'source'), '') = '')
       OR NOT EXISTS (
         SELECT 1 FROM public.normative_acts a WHERE a.id = target_id
           AND (coalesce(relation->>'applicationId', '') = ''
             OR (relation->>'applicationId' = '*' AND relation->>'kind' = 'repeals')
             OR EXISTS (
             SELECT 1 FROM jsonb_array_elements(a.document->'applications') item
             WHERE item->>'id' = relation->>'applicationId'
           ))
       ) THEN
      RAISE EXCEPTION 'Confira as relações normativas e a fonte para alterações.' USING errcode = '22023';
    END IF;
  END LOOP;

  IF p_id IS NULL THEN
    INSERT INTO public.normative_acts(document) VALUES (p_document) RETURNING id INTO saved_id;
    RETURN saved_id;
  END IF;

  SELECT * INTO previous FROM public.normative_acts WHERE id = p_id FOR UPDATE;
  IF NOT FOUND OR previous.revision IS DISTINCT FROM p_revision THEN
    RAISE EXCEPTION 'Este cadastro mudou. Recarregue antes de salvar.' USING errcode = '40001';
  END IF;
  IF EXISTS (
    SELECT 1 FROM jsonb_array_elements(previous.document->'applications') old_item
    WHERE NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(p_document->'applications') new_item
      WHERE new_item->>'id' = old_item->>'id'
    )
  ) THEN
    RAISE EXCEPTION 'Preserve os vínculos salvos e registre o fim dos efeitos quando comprovado.' USING errcode = '22023';
  END IF;

  INSERT INTO public.normative_act_revisions(act_id, revision, previous_document, changed_by)
    VALUES (p_id, previous.revision, previous.document, auth.uid());
  UPDATE public.normative_acts SET document = p_document, revision = revision + 1, updated_at = now()
    WHERE id = p_id;
  RETURN p_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_save_normative_act(uuid, integer, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_save_normative_act(uuid, integer, jsonb) TO authenticated;

COMMIT;
