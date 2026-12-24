-- Catálogo normativo da PM-SP: escopo editorial 'pm-sp' na RPC e fichas com vínculos 'review' (A conferir).
-- Não cadastra órgão, poder nem valores de cálculo. Plano: src/docs/PLANO_PM_SP_2026-12-24.md.

BEGIN;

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
    IF application->>'org' NOT IN ('global', 'federal', 'jmu', 'pju', 'cjf', 'mpu', 'pm-sp')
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

INSERT INTO public.normative_acts (document)
SELECT act
FROM jsonb_array_elements($pmsp$[
    {"issuer": "Estado de São Paulo", "kind": "Constituição Estadual", "number": "1989", "year": "1989", "summary": "Constituição do Estado de São Paulo: teto e tempo de serviço.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/constituicao/1989/compilacao-constituicao-0-05.10.1989.html", "publication": "", "validFrom": "1989-10-05", "validTo": "", "checkedOn": "2026-12-24", "notes": "A ficha oficial indica a EC 46/2018 declarada inconstitucional (ADI 2116917-44.2018.8.26.0000), restaurando o inciso XII da EC 21/2006. Conferir o trânsito em julgado.", "archived": false, "applications": [{"id": "c33e055c-29b0-557b-85ff-10dc185f3505", "org": "pm-sp", "subject": "Teto remuneratório", "rule": "Subsídio do Governador como limite no Poder Executivo", "provision": "Art. 115, XII", "from": "", "to": "", "impact": "Define o subteto da PM-SP.", "status": "review", "evidence": ""}, {"id": "677464c7-410a-5455-8687-093b79a2ce19", "org": "pm-sp", "subject": "Tempo de serviço", "rule": "Quinquênio e sexta-parte aos 20 anos, sem cumulação recíproca", "provision": "Arts. 115, XVI, 129 e 138", "from": "", "to": "", "impact": "Fundamenta os acréscimos por tempo de serviço.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "731", "year": "1993", "summary": "Vencimentos e vantagens das polícias civil e militar.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1993/lei.complementar-731-26.10.1993.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-24", "notes": "", "archived": false, "applications": [{"id": "c279b80c-bc3f-5fa0-8dfc-a0e6cbd22514", "org": "pm-sp", "subject": "Composição remuneratória", "rule": "RETP de 100% do padrão", "provision": "Art. 3º, I", "from": "", "to": "", "impact": "Gratificação secundária sobre o padrão.", "status": "review", "evidence": ""}, {"id": "92181d08-e56b-5562-ab0d-8c3aa7647349", "org": "pm-sp", "subject": "Tempo de serviço", "rule": "Quinquênio de 5% sobre padrão, RETP e pro labore; sexta-parte sobre essas parcelas e o quinquênio", "provision": "Art. 3º, II e III", "from": "", "to": "", "impact": "Bases do quinquênio e da sexta-parte.", "status": "review", "evidence": ""}, {"id": "449984e7-b7a2-514c-a22f-73f9a03cbd1f", "org": "pm-sp", "subject": "Pro labore", "rule": "Percentuais do padrão por função de direção, chefia e comando", "provision": "Art. 6º", "from": "", "to": "", "impact": "Rubrica por função.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Lei", "number": "18.441", "year": "2026", "summary": "Reclassificação dos vencimentos das polícias, com a tabela da PM.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2026/lei-18441-02.04.2026.html", "publication": "2026-04-02", "validFrom": "2026-04-01", "validTo": "", "checkedOn": "2026-12-24", "notes": "", "archived": false, "applications": [{"id": "d5e6e785-424c-5004-8ff9-61d6d380c008", "org": "pm-sp", "subject": "Tabela de padrões", "rule": "Padrões de oficiais, cadetes e praças", "provision": "Art. 1º, III, e Anexo III", "from": "2026-04-01", "to": "", "impact": "Tabela vigente dos padrões.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.425", "year": "2025", "summary": "Reclassificação de vencimentos de servidores e militares.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2025/lei.complementar-1425-02.06.2025.html", "publication": "", "validFrom": "2025-07-01", "validTo": "", "checkedOn": "2026-12-24", "notes": "O Anexo IX é publicado como imagem na ficha oficial.", "archived": false, "applications": [{"id": "89b9e84c-5e78-59fd-89c3-9d1bb1ce108d", "org": "pm-sp", "subject": "Tabela de padrões", "rule": "Padrões da PM desde 07/2025", "provision": "Art. 1º, IX, e Anexo IX", "from": "2025-07-01", "to": "2026-03-31", "impact": "Tabela anterior dos padrões.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Lei", "number": "18.442", "year": "2026", "summary": "Efetivo, regime jurídico e promoções dos militares do Estado.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2026/lei-18442-02.04.2026.html", "publication": "2026-04-02", "validFrom": "", "validTo": "", "checkedOn": "2026-12-24", "notes": "", "archived": false, "applications": [{"id": "cefe6cdf-02c3-5263-87ea-7b35aa31d4e7", "org": "pm-sp", "subject": "Carreira", "rule": "Postos e graduações, com Soldado e Aluno-Soldado sem classes", "provision": "Art. 4º", "from": "", "to": "", "impact": "Nomes dos cargos no simulador.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Lei", "number": "18.152", "year": "2025", "summary": "Subsídios do Governador, do Vice-Governador e dos Secretários.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/compilacao-lei-18152-02.06.2025.html", "publication": "", "validFrom": "2025-07-01", "validTo": "", "checkedOn": "2026-12-24", "notes": "", "archived": false, "applications": [{"id": "db282f2d-3c72-5f38-9a46-0319661c2892", "org": "pm-sp", "subject": "Teto remuneratório", "rule": "Subsídio do Governador de R$ 36.301,53", "provision": "Art. 1º, I", "from": "2025-07-01", "to": "2025-12-31", "impact": "Valor do subteto.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Lei", "number": "18.385", "year": "2025", "summary": "Prorroga para 2026 os efeitos da Lei nº 18.152/2025.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2025/lei-18385-23.12.2025.html", "publication": "", "validFrom": "2026-01-01", "validTo": "", "checkedOn": "2026-12-24", "notes": "", "archived": false, "applications": [{"id": "dcdac665-6c3e-5f34-9693-1f34c949e8b9", "org": "pm-sp", "subject": "Teto remuneratório", "rule": "Mantém o subsídio do Governador em 2026", "provision": "Art. 1º", "from": "2026-01-01", "to": "2026-12-31", "impact": "Valor do subteto em 2026.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "432", "year": "1985", "summary": "Adicional de insalubridade.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1985/compilacao-lei.complementar-432-18.12.1985.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-24", "notes": "O art. 1º cita servidores civis e o valor atual (R$ 785,67) não consta do texto. Conferir o fundamento da extensão à PM e o ato do valor.", "archived": false, "applications": [{"id": "558b7077-6de2-51a5-9054-4de8678fdf4d", "org": "pm-sp", "subject": "Insalubridade", "rule": "Valor fixo por grau", "provision": "Arts. 1º e 3º", "from": "", "to": "", "impact": "Adicional de insalubridade da PM.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.013", "year": "2007", "summary": "Regime próprio de previdência dos militares e contribuição à CBPM.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2007/compilacao-lei.complementar-1013-06.07.2007.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-24", "notes": "", "archived": false, "applications": [{"id": "49dc4fde-0510-5f0a-bec9-859c656300cf", "org": "pm-sp", "subject": "Previdência militar", "rule": "Alíquota de 11% e base de contribuição, com exclusões", "provision": "Arts. 7º e 9º", "from": "", "to": "", "impact": "Conflita com os 10,5% descontados em folha.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "União", "kind": "Lei", "number": "13.954", "year": "2019", "summary": "Sistema de Proteção Social dos Militares.", "source": "https://www2.camara.leg.br/legin/fed/lei/2019/lei-13954-16-dezembro-2019-789591-normaatualizada-pl.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-24", "notes": "Conferir o efeito do Tema 1177 do STF sobre a competência estadual para fixar a alíquota.", "archived": false, "applications": [{"id": "08c41e40-6dc8-53b1-9ad2-2bcaefcb8ed4", "org": "pm-sp", "subject": "Previdência militar", "rule": "Contribuição sobre a totalidade da remuneração, à alíquota das Forças Armadas (10,5%)", "provision": "Art. 25, na parte do art. 24-C do Decreto-Lei nº 667/1969", "from": "2021-01-01", "to": "", "impact": "Alíquota descontada em folha.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Lei", "number": "452", "year": "1974", "summary": "Caixa Beneficente da Polícia Militar.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/1974/compilacao-lei-452-02.10.1974.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-24", "notes": "", "archived": false, "applications": [{"id": "dcde0850-38da-5def-bc08-e3be80b0d9b8", "org": "pm-sp", "subject": "CBPM", "rule": "Contribuição de 2% da retribuição-base", "provision": "Art. 31, na redação da LC nº 1.013/2007 e alterações", "from": "", "to": "", "impact": "Desconto de assistência médica.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "644", "year": "1989", "summary": "Décimo terceiro salário dos servidores civis e militares.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1989/compilacao-lei.complementar-644-26.12.1989.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-24", "notes": "", "archived": false, "applications": [{"id": "d6e65cb7-514a-5eba-a3a3-40531b1b9e2b", "org": "pm-sp", "subject": "13º salário", "rule": "Remuneração integral permanente mais 1/12 da média das parcelas variáveis", "provision": "Arts. 1º e 2º", "from": "", "to": "", "impact": "Base do 13º.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Decreto", "number": "70.310", "year": "2025", "summary": "Pagamento e antecipação do 13º salário.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2025/decreto-70310-29.12.2025.html", "publication": "", "validFrom": "2026-01-01", "validTo": "", "checkedOn": "2026-12-24", "notes": "", "archived": false, "applications": [{"id": "8e920ee9-3c15-5c60-974a-2bcb715f6e8c", "org": "pm-sp", "subject": "13º salário", "rule": "Antecipação de 50% no mês do aniversário ou nas férias e diferença em dezembro", "provision": "Arts. 1º, 2º e 5º", "from": "2026-01-01", "to": "", "impact": "Parcelas do 13º.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.227", "year": "2013", "summary": "Diária Especial por Jornada Extraordinária (DEJEM).", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2013/compilacao-lei.complementar-1227-19.12.2013.html", "publication": "", "validFrom": "2014-01-01", "validTo": "", "checkedOn": "2026-12-24", "notes": "Art. 3º na redação da Lei nº 17.293/2020, restaurada no ARE 1.449.987; o STF determinou novo julgamento pelo TJ-SP.", "archived": false, "applications": [{"id": "bbe0d7f0-3e00-5466-8e1d-5fc19e5ab196", "org": "pm-sp", "subject": "DEJEM", "rule": "8 UFESPs para praças e 9,6 para oficiais, até 10 por mês, sem descontos", "provision": "Arts. 1º a 3º", "from": "2014-01-01", "to": "", "impact": "Verba indenizatória.", "status": "review", "evidence": ""}], "relations": []},
    {"issuer": "Estado de São Paulo", "kind": "Decreto", "number": "64.744", "year": "2020", "summary": "Diária de alimentação do policial militar.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2020/decreto-64744-15.01.2020.html", "publication": "", "validFrom": "2020-01-01", "validTo": "", "checkedOn": "2026-12-24", "notes": "", "archived": false, "applications": [{"id": "6527071d-2a3c-56d7-a8ec-4a0f1c8adca8", "org": "pm-sp", "subject": "Diária de alimentação", "rule": "1, 2 ou 3 UFESPs por turno, com limites mensais", "provision": "Arts. 1º a 4º", "from": "2020-01-01", "to": "", "impact": "Verba não incorporável.", "status": "review", "evidence": ""}], "relations": []}
]$pmsp$::jsonb) AS acts(act)
ON CONFLICT DO NOTHING;

COMMIT;
