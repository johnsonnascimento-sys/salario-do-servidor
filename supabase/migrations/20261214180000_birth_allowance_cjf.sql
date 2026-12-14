-- Auxílio-Natalidade na Justiça Federal (CJF e TRFs).
-- Norma: Resolução CJF nº 2, de 20/02/2008, art. 5º e § 1º (redação dada pela Resolução CJF nº 542, de 02/05/2019).
-- Referência monetária global: global_config.federal_min_basic_salary_reference (Portarias SGPRT/MGI nº 2.100/2023 e SGP/MGI nº 3.887/2026).
DO $birth_allowance_cjf$
DECLARE
  proposed_cjf_rule jsonb := $rule${
  "enabled": true,
  "versions": [
    {
      "valid_from": "2023-05-01",
      "valid_to": null,
      "additionalChildPercent": 50,
      "source": "Resolução CJF nº 2, de 20/02/2008, art. 5º e § 1º (redação dada pela Resolução CJF nº 542, de 02/05/2019)",
      "incidences": {
        "ir": false,
        "pss": false,
        "funpresp": false,
        "ceiling": false
      }
    }
  ]
}$rule$::jsonb;
  proposed_cjf_capability jsonb := $cap${
  "normativeProfile": "cjf",
  "normBadge": "Resolução CJF nº 2/2008, art. 5º (Res. CJF nº 542/2019)"
}$cap$::jsonb;
  current_value jsonb;
  act jsonb;
  res2_id uuid;
BEGIN
  LOCK TABLE public.org_config IN SHARE ROW EXCLUSIVE MODE;

  IF NOT EXISTS (SELECT 1 FROM public.org_config WHERE org_slug = 'cjf') THEN
    RAISE EXCEPTION 'Register CJF before configuring Auxílio-Natalidade';
  END IF;

  SELECT configuration->'birth_allowance_rules' INTO current_value FROM public.org_config WHERE org_slug = 'cjf';
  IF current_value IS NOT NULL AND current_value IS DISTINCT FROM proposed_cjf_rule THEN
    RAISE EXCEPTION 'Existing Auxílio-Natalidade configuration for cjf differs; preserve its history';
  END IF;

  UPDATE public.org_config
    SET configuration = jsonb_set(coalesce(configuration, '{}'::jsonb), '{birth_allowance_rules}', proposed_cjf_rule, true)
    WHERE org_slug = 'cjf' AND current_value IS NULL;

  UPDATE public.org_config
    SET configuration = jsonb_set(
      coalesce(configuration, '{}'::jsonb),
      '{org_capabilities,birthAllowance}',
      proposed_cjf_capability,
      true
    )
    WHERE org_slug = 'cjf'
      AND configuration->'org_capabilities'->'birthAllowance' IS NULL;

  -- Registrar atos no catálogo normativo sem sobrescrever revisões existentes.
  FOR act IN SELECT value FROM jsonb_array_elements($acts$[
    {
      "issuer": "CJF",
      "kind": "Resolução",
      "number": "2",
      "year": "2008",
      "summary": "Regulamenta a concessão de benefícios e auxílios no âmbito do Conselho e da Justiça Federal de primeiro e segundo graus.",
      "source": "https://www.cjf.jus.br/publico/biblioteca/Res%20002-2008.pdf",
      "publication": "",
      "validFrom": "2008-02-20",
      "validTo": "",
      "checkedOn": "2026-12-14",
      "notes": "Art. 5º e § 1º com redação dada pela Resolução CJF nº 542/2019 disciplinam o auxílio-natalidade (inclusive natimorto e adoção) com acréscimo de 50% por filho em parto múltiplo ou adoção múltipla. Cobertura inicial no simulador a partir de 01/05/2023 conforme disponibilidade da referência global do menor vencimento federal.",
      "archived": false,
      "applications": [
        {
          "id": "c0022008-6d1e-4af1-a642-807126f45e20",
          "org": "cjf",
          "subject": "Auxílio-Natalidade",
          "rule": "Auxílio-natalidade equivalente ao menor vencimento do serviço público, com acréscimo de 50% por filho excedente",
          "provision": "Art. 5º, caput e § 1º (redação da Res. CJF nº 542/2019)",
          "from": "2023-05-01",
          "to": "",
          "impact": "Concede auxílio-natalidade isento de IR, PSS, Funpresp e fora do teto remuneratório, com fórmula base * (1 + 0,5 * (n - 1)).",
          "status": "implemented",
          "evidence": "org_config.cjf.birth_allowance_rules; src/services/agency/engine/modules/birthAllowanceCalculations.ts; tests/birthAllowance.test.ts."
        }
      ],
      "relations": []
    },
    {
      "issuer": "CJF",
      "kind": "Resolução",
      "number": "542",
      "year": "2019",
      "summary": "Altera a Resolução CJF nº 2, de 20 de fevereiro de 2008, no tocante ao auxílio-natalidade.",
      "source": "https://www.cjf.jus.br/publico/biblioteca/Res%20542-2019.pdf",
      "publication": "",
      "validFrom": "2019-05-02",
      "validTo": "",
      "checkedOn": "2026-12-14",
      "notes": "Dá nova redação ao art. 5º e § 1º da Resolução CJF nº 2/2008 para contemplar nascimento, adoção e natimorto, com acréscimo de 50% por filho em parto múltiplo ou adoção de mais de uma criança.",
      "archived": false,
      "applications": [
        {
          "id": "c5422019-6d1e-4af1-a642-807126f45e21",
          "org": "cjf",
          "subject": "Auxílio-Natalidade",
          "rule": "Redação vigente do art. 5º e § 1º da Resolução CJF nº 2/2008",
          "provision": "Art. 1º (altera art. 5º e § 1º da Res. CJF nº 2/2008)",
          "from": "2023-05-01",
          "to": "",
          "impact": "Estabelece as hipóteses de concessão (nascimento, adoção, natimorto) e o acréscimo de 50% por filho em parto ou adoção múltipla.",
          "status": "implemented",
          "evidence": "org_config.cjf.birth_allowance_rules; supabase/migrations/20261214180000_birth_allowance_cjf.sql."
        }
      ],
      "relations": []
    }
  ]$acts$::jsonb) LOOP
    IF act->>'issuer' = 'CJF' AND act->>'number' = '542' THEN
      SELECT id INTO res2_id FROM public.normative_acts
        WHERE lower(btrim(document->>'issuer')) = 'cjf'
          AND lower(btrim(document->>'kind')) = 'resolução'
          AND document->>'number' = '2' AND document->>'year' = '2008'
        LIMIT 1;
      IF res2_id IS NOT NULL THEN
        act := jsonb_set(act, '{relations}', jsonb_build_array(jsonb_build_object(
          'targetId', res2_id::text,
          'applicationId', 'c0022008-6d1e-4af1-a642-807126f45e20',
          'kind', 'amends',
          'provision', 'Art. 5º, caput e § 1º',
          'from', '2019-05-02'
        )));
      END IF;
    END IF;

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
END
$birth_allowance_cjf$;
