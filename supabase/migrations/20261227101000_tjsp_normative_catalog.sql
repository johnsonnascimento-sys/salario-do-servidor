-- TJSP, fase 2, entrega 2a: escopo editorial 'tjsp' na RPC e fichas em Normas e vigências, com vínculos 'review' (A conferir).
-- Ato já cadastrado (por exemplo, para a PMESP) só recebe os vínculos do TJSP que faltam: nada é sobrescrito.
-- Não altera valores, fórmulas nem configuração de cálculo. Fontes: src/docs/tjsp/FONTES_NORMATIVAS.md. Reaplicar não muda nada.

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
    IF application->>'org' NOT IN ('global', 'federal', 'jmu', 'pju', 'cjf', 'mpu', 'pmesp', 'tjsp')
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

CREATE TEMP TABLE tjsp_acts ON COMMIT DROP AS
SELECT value AS document FROM jsonb_array_elements($tjsp$[
{"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.111", "year": "2010", "summary": "Plano de cargos e carreiras dos servidores do Tribunal de Justiça.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2010/compilacao-lei.complementar-1111-25.05.2010.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "b0a75a03-fca6-54fc-8645-abc6e044192a", "org": "tjsp", "subject": "Padrão e Gratificação Judiciária", "rule": "Escalas de vencimentos por referência e grau e GJ sobre o padrão inicial", "provision": "Arts. 3º, 4º e 35", "from": "", "to": "", "impact": "Composição do vencimento.", "status": "review", "evidence": ""}, {"id": "cf0202a2-55e2-53ec-878c-c6d804bc0cf7", "org": "tjsp", "subject": "Quinquênios e sexta-parte", "rule": "5% por quinquênio e sexta-parte aos 20 anos", "provision": "Art. 7º", "from": "", "to": "", "impact": "Adicionais por tempo de serviço.", "status": "review", "evidence": ""}, {"id": "0c5cca5e-e66a-59d8-bae0-107efe268ed9", "org": "tjsp", "subject": "RETEJ", "rule": "Regime Especial de Trabalho Externo Judicial do Oficial de Justiça", "provision": "Art. 37", "from": "", "to": "", "impact": "Parcela do Oficial de Justiça.", "status": "review", "evidence": ""}, {"id": "fcd57dcd-9adf-502f-9036-e78e1c65d49b", "org": "tjsp", "subject": "Adicional de Qualificação", "rule": "Base do AQ e vedação de incorporação", "provision": "Arts. 37-A e 37-B", "from": "", "to": "", "impact": "Base e reflexos do AQ (pendências T-01, T-02 e T-10).", "status": "review", "evidence": ""}, {"id": "2355a3c6-bbde-5561-b797-52154619cb2b", "org": "tjsp", "subject": "Substituição e opção", "rule": "Substituição e opção pelos vencimentos do cargo efetivo", "provision": "Arts. 5º e 6º", "from": "", "to": "", "impact": "Cargo em comissão e substituição.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.217", "year": "2013", "summary": "Altera o plano de cargos: padrões, AQ, nível 2 dos comissionados e GDAC.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2013/lei.complementar-1217-12.11.2013.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "1e4a9ff3-7338-5090-95d7-4618a70628a9", "org": "tjsp", "subject": "Padrões de vencimento", "rule": "Escalas de padrões por referência e grau", "provision": "Anexos I e II", "from": "2013-12-01", "to": "", "impact": "Padrões em salary_bases.", "status": "review", "evidence": ""}, {"id": "ada248c6-2b63-59e5-8b2d-ff43ade4cf7d", "org": "tjsp", "subject": "Adicional de Qualificação e GDAC", "rule": "Criação do AQ e da Gratificação de Desempenho", "provision": "Arts. 2º, 7º e 11", "from": "2013-12-01", "to": "", "impact": "Gratificações.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.273", "year": "2015", "summary": "Referência 7 e RETEJ do Oficial de Justiça.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2015/lei.complementar-1273-17.09.2015.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "d9b26156-cc24-5917-8c36-3af97a5932ab", "org": "tjsp", "subject": "RETEJ", "rule": "31,74% do padrão, com reflexo em quinquênios e sexta-parte", "provision": "Arts. 1º a 4º", "from": "", "to": "", "impact": "Parcela do Oficial de Justiça.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.441", "year": "2026", "summary": "Percentuais do Adicional de Qualificação.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2026/lei.complementar-1441-05.05.2026.html", "publication": "", "validFrom": "2026-05-06", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "2009d985-d987-5368-9fbb-d5897e9714c4", "org": "tjsp", "subject": "Adicional de Qualificação", "rule": "7,5%, 10%, 15% e 20% conforme o título", "provision": "Dispositivo dos percentuais do AQ", "from": "2026-05-06", "to": "", "impact": "Folha implantada em 06/2026.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.437", "year": "2025", "summary": "Fracionamento das férias e terço.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2025/lei.complementar-1437-23.12.2025.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "6fadc56d-34a7-520a-ac0c-003928702294", "org": "tjsp", "subject": "Férias", "rule": "Até três períodos; terço no primeiro", "provision": "Arts. 177 e 177-A do Estatuto", "from": "2025-12-23", "to": "", "impact": "Evento de férias.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.012", "year": "2007", "summary": "Contribuição previdenciária dos servidores ao SPPREV.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2007/compilacao-lei.complementar-1012-05.07.2007.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "400ca869-1c3e-5b9c-af8a-b29ec3ca6b75", "org": "tjsp", "subject": "SPPREV", "rule": "Alíquotas, base de contribuição, 13º e abono", "provision": "Arts. 8º a 11", "from": "", "to": "", "impact": "Desconto previdenciário.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.354", "year": "2020", "summary": "Regras previdenciárias dos servidores estaduais.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2020/lei.complementar-1354-06.03.2020.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "7b919cc6-8085-51e8-b466-fba2c7d4d6d2", "org": "tjsp", "subject": "SPPREV e abono de permanência", "rule": "Alíquotas progressivas e abono de permanência", "provision": "Art. 28 e alíquotas", "from": "", "to": "", "impact": "Desconto e abono.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei", "number": "14.653", "year": "2011", "summary": "Regime de previdência complementar.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/2011/lei-14653-22.12.2011.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "3f66fcfb-b63b-5d2a-bcbe-6b500ba22f45", "org": "tjsp", "subject": "SP-PREVCOM", "rule": "Patrocínio de até 7,5% sobre o que excede o teto do RGPS", "provision": "Art. 30", "from": "", "to": "", "impact": "Contribuição complementar.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Decreto-Lei", "number": "257", "year": "1970", "summary": "Assistência médica do servidor estadual (IAMSPE).", "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto.lei/1970/compilacao-decreto.lei-257-29.05.1970.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "926d8829-6938-5524-9090-7259b063c4cf", "org": "tjsp", "subject": "IAMSPE", "rule": "Percentuais por idade e vínculo e base de cálculo", "provision": "Art. 20 e § 3º; art. 7º, § 8º", "from": "", "to": "", "impact": "Desconto de assistência médica (pendência T-09).", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "644", "year": "1989", "summary": "Décimo terceiro salário dos servidores civis e militares.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1989/compilacao-lei.complementar-644-26.12.1989.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "4cd59d9e-1fe8-550f-b84e-daa095a51f52", "org": "tjsp", "subject": "13º salário", "rule": "Remuneração integral permanente mais 1/12 da média das parcelas variáveis", "provision": "Arts. 1º a 4º", "from": "", "to": "", "impact": "Base do 13º.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Decreto", "number": "70.310", "year": "2025", "summary": "Pagamento e antecipação do 13º salário.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/decreto/2025/decreto-70310-29.12.2025.html", "publication": "", "validFrom": "2026-01-01", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "76a6471d-1e7c-51e8-9ed9-9353002cb192", "org": "tjsp", "subject": "13º salário", "rule": "Antecipação de 50% e acerto em dezembro", "provision": "Arts. 1º, 2º e 5º", "from": "2026-01-01", "to": "", "impact": "Parcelas do 13º.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "432", "year": "1985", "summary": "Adicional de insalubridade.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1985/compilacao-lei.complementar-432-18.12.1985.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "a6c9f44d-68f3-5f5a-b2a0-cb0e427514c4", "org": "tjsp", "subject": "Insalubridade", "rule": "Valor fixo por grau", "provision": "Regras do adicional", "from": "", "to": "", "impact": "Valores a conferir no TJSP (pendência T-12).", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "506", "year": "1987", "summary": "Trabalho noturno.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/1987/compilacao-lei.complementar-506-27.01.1987.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "7afcf214-701e-52f3-8b4e-fac781311fcc", "org": "tjsp", "subject": "Trabalho noturno", "rule": "Fora da primeira versão; rubrica avulsa", "provision": "Regras do trabalho noturno", "from": "", "to": "", "impact": "Sem cálculo automático.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei", "number": "10.261", "year": "1968", "summary": "Estatuto dos Funcionários Públicos Civis do Estado.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei/1968/compilacao-lei-10261-28.10.1968.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "a60b6d9a-ac70-5530-9b17-a2fe83384b3f", "org": "tjsp", "subject": "Férias, licença-prêmio e diárias", "rule": "Regras gerais do Estatuto", "provision": "Dispositivos de férias, licença-prêmio e diárias", "from": "", "to": "", "impact": "Lida em parte.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Estado de São Paulo", "kind": "Lei Complementar", "number": "1.361", "year": "2021", "summary": "Fim do reajuste automático da insalubridade.", "source": "https://www.al.sp.gov.br/repositorio/legislacao/lei.complementar/2021/compilacao-lei.complementar-1361-21.10.2021.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "ea92f211-cde4-56fd-9fd7-46b535e1af58", "org": "tjsp", "subject": "Insalubridade", "rule": "Sem reajuste automático do valor", "provision": "Dispositivos da insalubridade", "from": "", "to": "", "impact": "Lida em parte.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "SPPREV", "kind": "Portaria", "number": "SPPREV-PRES 25", "year": "2026", "summary": "Faixas de contribuição de 2026.", "source": "https://do-api-publication-pdf.doe.sp.gov.br/v1/editions/9cfedd78-9fb5-4df4-aad3-7fbc627bc6e2#page=43", "publication": "", "validFrom": "2026-01-01", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "565fd499-4054-542d-888d-4aae2411bbd6", "org": "tjsp", "subject": "SPPREV", "rule": "11%, 12%, 14% e 16% por faixa", "provision": "Tabela de ativos", "from": "2026-01-01", "to": "", "impact": "Faixas em reais, entrega 2b.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "SP-PREVCOM e Tribunal de Justiça de São Paulo", "kind": "Instrução Conjunta", "number": "01", "year": "2017", "summary": "Regime complementar no Tribunal de Justiça.", "source": "https://prevcom.com.br/Arquivo/tj.pdf/34033#page=1", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "58432ecb-fb37-548d-ba66-b6c711e48d47", "org": "tjsp", "subject": "Regime complementar", "rule": "Marco de 23/06/2014", "provision": "Marco de ingresso", "from": "2014-06-23", "to": "", "impact": "Pergunta sobre o teto do RGPS (pendência T-16).", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Resolução", "number": "1.014", "year": "2026", "summary": "Percentuais da Gratificação Judiciária e de gratificações.", "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4424&idVolume=4424&pagina=1", "publication": "", "validFrom": "2026-03-01", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "6c77861e-a389-5a1f-a666-d36a5b4d48c6", "org": "tjsp", "subject": "Gratificação Judiciária", "rule": "Percentual do padrão 1-A por cargo e lotação", "provision": "Anexo", "from": "2026-03-01", "to": "", "impact": "Posições e percentuais, entrega 2b.", "status": "review", "evidence": ""}, {"id": "6bd507b2-fcbd-5003-a386-7b6deb833bc6", "org": "tjsp", "subject": "GDAC, Pesquisador e Estenotipista", "rule": "121,0%, 123,4% e 259,1% do padrão 1-A", "provision": "Artigos das gratificações", "from": "2026-03-01", "to": "", "impact": "Gratificações.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Resolução", "number": "1.015", "year": "2026", "summary": "Auxílio-transporte: art. 118 do Regulamento Interno.", "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4427&idVolume=4427&pagina=1#page=4", "publication": "", "validFrom": "2026-04-01", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "7008a438-3161-5f96-950c-7d9e85cba8af", "org": "tjsp", "subject": "Auxílio-transporte", "rule": "Duas tarifas por dia presencial com ponto", "provision": "Art. 118 do Regulamento Interno", "from": "2026-04-01", "to": "", "impact": "Benefício por dia presencial.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Portaria", "number": "10.823", "year": "2026", "summary": "Valor do auxílio-transporte.", "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4424&idVolume=4424&pagina=1#page=5", "publication": "", "validFrom": "2026-04-01", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "7a883cb9-35b8-56a2-bb99-8dcecd8ec159", "org": "tjsp", "subject": "Auxílio-transporte", "rule": "R$ 18,80 por dia", "provision": "Valor diário", "from": "2026-04-01", "to": "", "impact": "Benefício.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Portaria", "number": "10.841", "year": "2026", "summary": "Valor do auxílio-alimentação.", "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4465&idVolume=4465&pagina=1#page=2", "publication": "", "validFrom": "2026-06-01", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "80cf03e3-e016-573a-bbf5-15fd0a574efb", "org": "tjsp", "subject": "Auxílio-alimentação", "rule": "R$ 95,00 por dia trabalhado", "provision": "Valor diário", "from": "2026-06-01", "to": "", "impact": "Benefício.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Portaria", "number": "10.854", "year": "2026", "summary": "Valores do Programa Creche-Escola.", "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4487&idVolume=4487&pagina=1#page=2", "publication": "", "validFrom": "2026-07-01", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "57559fd1-cb7a-5569-bc12-b393b693cf8b", "org": "tjsp", "subject": "Creche-escola e filho com deficiência", "rule": "R$ 855,00 e R$ 1.282,50", "provision": "Valores mensais", "from": "2026-07-01", "to": "", "impact": "Benefício.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Portaria", "number": "10.855", "year": "2026", "summary": "Auxílio-saúde por faixa de idade.", "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4488&idVolume=4488&pagina=1#page=2", "publication": "", "validFrom": "2026-07-01", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "b09554c5-90fa-5c31-a061-ced8827812c8", "org": "tjsp", "subject": "Auxílio-saúde", "rule": "Valor mensal em dez faixas de idade", "provision": "Art. 3º e tabela", "from": "2026-07-01", "to": "", "impact": "Benefício.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Portaria", "number": "10.809", "year": "2026", "summary": "Férias em três períodos e antecipação do 13º.", "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4437&idVolume=4437&pagina=1#page=2", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "a5a9a25e-24b4-5ca6-9a98-d8e51a30d2d5", "org": "tjsp", "subject": "Férias e 13º", "rule": "Três períodos, terço integral ou proporcional e antecipação de 50%", "provision": "Texto da portaria", "from": "2026-05-15", "to": "", "impact": "Eventos do ano.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Portaria", "number": "10.703", "year": "2025", "summary": "Abono de permanência em 2026.", "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4352&idVolume=4352&pagina=1#page=3", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "cb875159-5e88-5ab8-aab7-91f7be7873af", "org": "tjsp", "subject": "Abono de permanência", "rule": "100% da contribuição, com vedações por cargo", "provision": "Arts. 1º e 2º", "from": "2026-01-01", "to": "", "impact": "Abono.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Portaria", "number": "10.579", "year": "2025", "summary": "Equipe de apoio aos gabinetes e gratificação de representação.", "source": "https://esaj.tjsp.jus.br/gcn-services/api/publico/legislacao/find/228484", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "e6197a68-3d3d-5ffc-a478-6aa520e3070b", "org": "tjsp", "subject": "Representação de gabinete", "rule": "Percentual a ser definido pela Presidência", "provision": "Dispositivo da gratificação", "from": "2025-05-15", "to": "", "impact": "Percentual a conferir (pendência T-14).", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Comunicado SGP", "number": "45", "year": "2026", "summary": "AQ novo na folha de 06/2026.", "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4447&idVolume=4447&pagina=1#page=160", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "70365c51-5c69-50d0-8b44-ad090b47941e", "org": "tjsp", "subject": "Adicional de Qualificação", "rule": "Implantação dos novos percentuais em 06/2026", "provision": "Texto do comunicado", "from": "2026-06-01", "to": "", "impact": "Primeira vigência do AQ na configuração.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Comunicado SGP", "number": "87", "year": "2025", "summary": "Base de contribuição à SPPREV.", "source": "https://www.tjsp.jus.br/atcapi/dje/v1/caderno/pagina/download/site?idCaderno=10&idEdicao=4255&idVolume=4255&pagina=79#page=79", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "c2117377-01a2-5e29-8f59-2f136aeb621a", "org": "tjsp", "subject": "SPPREV", "rule": "Base padrão e opção pela base ampliada", "provision": "Texto do comunicado", "from": "2025-09-01", "to": "", "impact": "Não cita o AQ pelo nome (pendência T-03).", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Comunicado SGP", "number": "94", "year": "2024", "summary": "AQ na base dos quinquênios e da sexta-parte.", "source": "https://www.apatej.org.br/wp-content/uploads/2024/12/COMUNICADO-No-94-2024-SGP-1.pdf#page=1", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "A conferir: só a cópia de associação foi lida; o original não foi localizado.", "archived": false, "applications": [{"id": "8f12d7e6-13ac-552d-bc19-8c4886626151", "org": "tjsp", "subject": "Quinquênios e sexta-parte", "rule": "AQ integra a base", "provision": "Item 4", "from": "2025-01-01", "to": "", "impact": "Pendência T-10.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "Tribunal de Justiça de São Paulo", "kind": "Comunicado CG", "number": "960", "year": "2026", "summary": "Mandados gratuitos de 10/2026.", "source": "https://portal.tjsp.jus.br/Corregedoria/Comunicados/Comunicado?codigoComunicado=84100&pagina=3", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "fc15a455-a920-5670-ab56-9f797a03e23e", "org": "tjsp", "subject": "Diligências do Oficial de Justiça", "rule": "Cota e antecipação do mês", "provision": "Texto do comunicado", "from": "2026-10-01", "to": "", "impact": "Os valores mudam todo mês.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "União", "kind": "Lei", "number": "7.713", "year": "1988", "summary": "Imposto de Renda: rendimentos e isenções.", "source": "https://www2.camara.leg.br/legin/fed/lei/1988/lei-7713-22-dezembro-1988-372153-normaatualizada-pl.html", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "41818b59-1ff8-57b9-9a4d-9d51df9d5cca", "org": "tjsp", "subject": "IRRF sobre auxílios", "rule": "Alimentação e transporte pagos em dinheiro tratados como indenização", "provision": "Art. 3º, § 4º, e art. 6º, I e II", "from": "", "to": "", "impact": "Pendência T-20.", "status": "review", "evidence": ""}], "relations": []},
{"issuer": "União", "kind": "Constituição", "number": "1988", "year": "1988", "summary": "Constituição da República Federativa do Brasil.", "source": "https://www.planalto.gov.br/ccivil_03/constituicao/constituicao.htm", "publication": "", "validFrom": "", "validTo": "", "checkedOn": "2026-12-27", "notes": "", "archived": false, "applications": [{"id": "256e458f-a912-5f6c-8a77-078122fb1280", "org": "tjsp", "subject": "Teto remuneratório", "rule": "Subteto de 90,25% do subsídio de Ministro do STF", "provision": "Art. 37, XI e § 11", "from": "2026-01-01", "to": "", "impact": "Subteto cadastrado; abate desligado (pendência T-07).", "status": "review", "evidence": ""}], "relations": []}
]$tjsp$::jsonb);

UPDATE public.normative_acts AS act
SET document = jsonb_set(act.document, '{applications}', (act.document->'applications') || missing.items),
    revision = act.revision + 1, updated_at = now()
FROM (
  SELECT existing.id, jsonb_agg(item.value ORDER BY item.position) AS items
  FROM public.normative_acts AS existing
  JOIN tjsp_acts AS source
    ON lower(btrim(existing.document->>'issuer')) = lower(btrim(source.document->>'issuer'))
   AND lower(btrim(existing.document->>'kind')) = lower(btrim(source.document->>'kind'))
   AND lower(btrim(existing.document->>'number')) = lower(btrim(source.document->>'number'))
   AND existing.document->>'year' = source.document->>'year'
  CROSS JOIN LATERAL jsonb_array_elements(source.document->'applications') WITH ORDINALITY AS item(value, position)
  WHERE NOT existing.document->'applications' @> jsonb_build_array(jsonb_build_object('id', item.value->>'id'))
  GROUP BY existing.id
) AS missing
WHERE act.id = missing.id;

INSERT INTO public.normative_acts (document)
SELECT document FROM tjsp_acts
ON CONFLICT DO NOTHING;

COMMIT;
