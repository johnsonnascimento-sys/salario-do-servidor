-- Auxílio-Natalidade (JMU) e referência global do menor vencimento básico federal.
-- Federal: Portaria SGPRT/MGI nº 2.100/2023 (DOU 11/05/2023) e Portaria SGP/MGI nº 3.887/2026 (DOU 08/05/2026, arts. 2º e 4º).
-- JMU: Ato Normativo STM nº 613, de 03/02/2023 (BJM nº 05, de 10/02/2023), art. 17 e §§ 1º a 4º.
DO $birth_allowance$
DECLARE
  proposed_min_reference jsonb := $reference${
  "versions": [
    {
      "valid_from": "2023-05-01",
      "valid_to": "2026-03-31",
      "amount": 718.58,
      "source": "https://www.in.gov.br/en/web/dou/-/portaria-sgprt/mgi-n-2.100-de-10-de-maio-de-2023-482422548",
      "publication_date": "2023-05-11"
    },
    {
      "valid_from": "2026-04-01",
      "valid_to": null,
      "amount": 718.58,
      "source": "https://in.gov.br/web/dou/-/portaria-sgp/mgi-n-3.887-de-6-de-maio-de-2026-704094312",
      "publication_date": "2026-05-08"
    }
  ]
}$reference$::jsonb;
  proposed_jmu_rule jsonb := $rule${
  "enabled": true,
  "versions": [
    {
      "valid_from": "2023-05-01",
      "valid_to": null,
      "additionalChildPercent": 50,
      "source": "Ato Normativo STM nº 613, de 03/02/2023 (BJM nº 05, de 10/02/2023), art. 17",
      "incidences": {
        "ir": false,
        "pss": false,
        "funpresp": false,
        "ceiling": false
      }
    }
  ]
}$rule$::jsonb;
  proposed_jmu_capability jsonb := $cap${
  "normativeProfile": "stm",
  "normBadge": "Ato Normativo STM nº 613/2023, art. 17"
}$cap$::jsonb;
  current_value jsonb;
  current_count integer;
  target_org text;
  act jsonb;
  birth_app jsonb;
BEGIN
  LOCK TABLE public.global_config, public.org_config IN SHARE ROW EXCLUSIVE MODE;

  SELECT count(*) INTO current_count FROM public.global_config
    WHERE config_key = 'federal_min_basic_salary_reference' AND valid_to IS NULL;
  IF current_count > 1 THEN
    RAISE EXCEPTION 'Multiple active federal minimum basic salary references';
  ELSIF current_count = 1 THEN
    SELECT config_value INTO STRICT current_value FROM public.global_config
      WHERE config_key = 'federal_min_basic_salary_reference' AND valid_to IS NULL;
    IF current_value IS DISTINCT FROM proposed_min_reference THEN
      RAISE EXCEPTION 'Existing federal minimum reference differs; preserve and review its history';
    END IF;
  ELSE
    IF EXISTS (SELECT 1 FROM public.global_config WHERE config_key = 'federal_min_basic_salary_reference') THEN
      RAISE EXCEPTION 'Historical federal minimum reference has no active configuration';
    END IF;
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
      VALUES ('federal_min_basic_salary_reference', proposed_min_reference, DATE '2026-12-14', NULL);
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.org_config WHERE org_slug = 'jmu') THEN
    RAISE EXCEPTION 'Register JMU before configuring Auxílio-Natalidade';
  END IF;

  FOR target_org IN SELECT org_slug FROM public.org_config WHERE org_slug IN ('jmu', 'stm') LOOP
    SELECT configuration->'birth_allowance_rules' INTO current_value FROM public.org_config WHERE org_slug = target_org;
    IF current_value IS NOT NULL AND current_value IS DISTINCT FROM proposed_jmu_rule THEN
      RAISE EXCEPTION 'Existing Auxílio-Natalidade configuration for % differs; preserve its history', target_org;
    END IF;
    UPDATE public.org_config
      SET configuration = jsonb_set(coalesce(configuration, '{}'::jsonb), '{birth_allowance_rules}', proposed_jmu_rule, true)
      WHERE org_slug = target_org AND current_value IS NULL;

    UPDATE public.org_config
      SET configuration = jsonb_set(
        coalesce(configuration, '{}'::jsonb),
        '{org_capabilities,birthAllowance}',
        proposed_jmu_capability,
        true
      )
      WHERE org_slug = target_org
        AND configuration->'org_capabilities'->'birthAllowance' IS NULL;
  END LOOP;

  -- Registrar atos no catálogo normativo sem sobrescrever revisões existentes.
  FOR act IN SELECT value FROM jsonb_array_elements($acts$[
    {
      "issuer": "STM",
      "kind": "Ato Normativo",
      "number": "613",
      "year": "2023",
      "summary": "Dispõe sobre a regulamentação, no âmbito da Justiça Militar da União, da licença parental e sua respectiva prorrogação, do horário especial para amamentação, da estabilidade e do auxílio-natalidade.",
      "source": "https://www2.stm.jus.br/sislegis/",
      "publication": "2023-02-10",
      "validFrom": "2023-02-10",
      "validTo": "",
      "checkedOn": "2026-12-14",
      "notes": "Publicado no BJM nº 05, de 10/02/2023 (SEI 3051228). Art. 17 e §§ 1º a 4º disciplinam o auxílio-natalidade (inclusive natimorto e adoção), acréscimo de 50% por nascituro no parto múltiplo e vigência na data de nascimento.",
      "archived": false,
      "applications": [
        {
          "id": "a6132023-6d1e-4af1-a642-807126f45e10",
          "org": "jmu",
          "subject": "Auxílio-Natalidade",
          "rule": "Auxílio-natalidade equivalente ao menor vencimento do serviço público, com acréscimo de 50% por nascituro",
          "provision": "Art. 17, caput e §§ 1º a 4º",
          "from": "2023-05-01",
          "to": "",
          "impact": "Concede auxílio-natalidade isento de IR, PSS, Funpresp e fora do teto remuneratório, com fórmula base * (1 + 0,5 * (n - 1)).",
          "status": "implemented",
          "evidence": "org_config.jmu.birth_allowance_rules; src/services/agency/engine/modules/birthAllowanceCalculations.ts; tests/birthAllowance.test.ts."
        }
      ],
      "relations": []
    },
    {
      "issuer": "SGPRT/MGI",
      "kind": "Portaria",
      "number": "2.100",
      "year": "2023",
      "summary": "Divulga o valor do menor e maior vencimento básico da Administração Pública Federal, para efeito de pagamento de Auxílio-Natalidade e da Gratificação por Encargo de Curso ou Concurso.",
      "source": "https://www.in.gov.br/en/web/dou/-/portaria-sgprt/mgi-n-2.100-de-10-de-maio-de-2023-482422548",
      "publication": "2023-05-11",
      "validFrom": "2023-05-01",
      "validTo": "2026-03-31",
      "checkedOn": "2026-12-14",
      "notes": "DOU de 11/05/2023, Edição 89, Seção 1, p. 186. Fixou o menor vencimento básico federal em R$ 718,58 até a revogação pela Portaria SGP/MGI nº 3.887/2026.",
      "archived": false,
      "applications": [
        {
          "id": "f2100202-3d1e-4af1-a642-807126f45e11",
          "org": "federal",
          "subject": "Auxílio-Natalidade",
          "rule": "Referência global do menor vencimento básico federal (R$ 718,58)",
          "provision": "Art. 2º",
          "from": "2023-05-01",
          "to": "2026-03-31",
          "impact": "Fornece o valor-base de R$ 718,58 para cálculo do auxílio-natalidade nas competências de 05/2023 a 03/2026.",
          "status": "implemented",
          "evidence": "global_config.federal_min_basic_salary_reference (2023-05-01 a 2026-03-31)."
        }
      ],
      "relations": []
    }
  ]$acts$::jsonb) LOOP
    INSERT INTO public.normative_acts(document)
      SELECT act WHERE NOT EXISTS (
        SELECT 1 FROM public.normative_acts
        WHERE lower(btrim(document->>'issuer')) = lower(btrim(act->>'issuer'))
          AND lower(btrim(document->>'kind')) = lower(btrim(act->>'kind'))
          AND replace(btrim(document->>'number'), '.', '') = replace(btrim(act->>'number'), '.', '')
          AND document->>'year' = act->>'year'
      )
      ON CONFLICT DO NOTHING;
  END LOOP;

  -- Vincular também o Auxílio-Natalidade à Portaria SGP/MGI nº 3.887/2026 (art. 2º e art. 4º).
  birth_app := jsonb_build_object(
    'id', 'f3887202-6d1e-4af1-a642-807126f45e12',
    'org', 'federal',
    'subject', 'Auxílio-Natalidade',
    'rule', 'Referência global do menor vencimento básico federal (R$ 718,58)',
    'provision', 'Arts. 2º e 4º',
    'from', '2026-04-01',
    'to', '',
    'impact', 'Atualiza a referência do menor vencimento básico federal para R$ 718,58 a partir de 01/04/2026.',
    'status', 'implemented',
    'evidence', 'global_config.federal_min_basic_salary_reference (vigência a partir de 2026-04-01).'
  );

  UPDATE public.normative_acts
  SET document = jsonb_set(
        jsonb_set(
          document,
          '{applications}',
          coalesce(document->'applications', '[]'::jsonb) || jsonb_build_array(birth_app),
          true
        ),
        '{checkedOn}',
        to_jsonb('2026-12-14'::text),
        true
      ),
      revision = revision + 1,
      updated_at = now()
  WHERE lower(btrim(document->>'issuer')) = 'sgp/mgi'
    AND lower(btrim(document->>'kind')) = 'portaria'
    AND replace(btrim(document->>'number'), '.', '') = '3887'
    AND document->>'year' = '2026'
    AND NOT EXISTS (
      SELECT 1
      FROM jsonb_array_elements(coalesce(document->'applications', '[]'::jsonb)) AS app
      WHERE app->>'id' = 'f3887202-6d1e-4af1-a642-807126f45e12'
         OR app->>'subject' = 'Auxílio-Natalidade'
    );
END
$birth_allowance$;
