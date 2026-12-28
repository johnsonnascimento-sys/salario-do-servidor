-- Diárias no exterior: tabela em dólar da JMU, da Justiça Federal, da Justiça do Trabalho e do MPU.
-- Só acrescenta dailies_rules.abroad em cada órgão. Diárias nacionais, Regra geral do PJU e demais regras não mudam.
-- JMU e CJF: valores da tabela publicada. TRTs e MPU: percentuais da norma sobre US$ 959,40.
-- Registra as normas em /admin/normas: três fichas novas e um vínculo em cada ficha do CSJT e do MPU.
-- Pode ser aplicada de novo sem efeito.
-- Reversão:
--   UPDATE public.org_config SET configuration = configuration #- '{dailies_rules,abroad}' WHERE org_slug IN ('jmu', 'cjf', 'tst', 'mpu');
BEGIN;

DO $abroad$
DECLARE
  v_rules constant jsonb := $json${
  "jmu": {
    "source": "Ato Normativo STM nº 799/2024, art. 11 e Anexo II",
    "minister_per_diem": 959.4,
    "rates": {
      "cj": 575.64,
      "juiz": 911.43,
      "juiz_titular": 911.43,
      "juiz_substituto": 911.43,
      "analista": 527.67,
      "tecnico": 431.73,
      "auxiliar": 431.73
    },
    "embarkation_currency": "USD",
    "embarkation_additional": {
      "completo": 383.76,
      "metade": 191.88
    },
    "external_gloss": {
      "hospedagem": 0.55,
      "alimentacao": 0.25,
      "transporte": 0.2
    },
    "notices": [
      "As diárias cobrem o período do evento, com chegada até 12 horas antes e volta no dia seguinte ao encerramento. Em viagem de 24 horas ou mais, a chegada é contada até 36 horas antes (art. 11, §§ 1º e 2º).",
      "O Ato prevê o desconto dos auxílios ao tratar da diária nacional (art. 10, § 3º) e não repete a regra para o exterior. Confirme com o STM antes de lançar dias de desconto.",
      "O limite da LDO vale só para viagem no território nacional."
    ]
  },
  "cjf": {
    "source": "Resolução CJF nº 340/2015, arts. 7º a 9º, e Portaria CJF nº 315/2026",
    "minister_per_diem": 959.4,
    "rates": {
      "ministro": 959.4,
      "membro_cjf": 959.4,
      "desembargador": 911.43,
      "juiz": 865.86,
      "juiz_titular": 865.86,
      "juiz_substituto": 865.86,
      "cj": 527.67,
      "analista": 527.67,
      "tecnico": 431.73,
      "auxiliar": 431.73,
      "fc1": 431.73,
      "fc2": 431.73,
      "fc3": 431.73,
      "fc4": 431.73,
      "fc5": 431.73,
      "fc6": 431.73
    },
    "embarkation_currency": "BRL",
    "external_gloss": {
      "hospedagem": 0.5
    },
    "notices": [
      "O adicional de transporte é somado em reais, pelo valor da Portaria CJF nº 315/2026.",
      "O limite da LDO vale só para viagem no território nacional."
    ]
  },
  "tst": {
    "source": "Resolução CSJT nº 124/2013, arts. 17 a 20 e Anexo I, sobre a diária de Ministro do STF no exterior, US$ 959,40 (Portaria CJF nº 315/2026)",
    "minister_per_diem": 959.4,
    "rates": {
      "ministro": 959.4,
      "desembargador": 911.43,
      "juiz": 863.46,
      "juiz_titular": 863.46,
      "juiz_substituto": 863.46,
      "cj": 527.67,
      "analista": 527.67,
      "tecnico": 431.73,
      "auxiliar": 431.73,
      "fc1": 431.73,
      "fc2": 431.73,
      "fc3": 431.73,
      "fc4": 431.73,
      "fc5": 431.73,
      "fc6": 431.73
    },
    "external_gloss": {
      "hospedagem": 0.5
    },
    "reduction_ids": [
      "mais_de_7_dias"
    ],
    "notices": [
      "O adicional de deslocamento só é pago em viagem no território nacional (art. 3º).",
      "O limite da LDO vale só para viagem no território nacional."
    ]
  },
  "mpu": {
    "source": "Portaria PGR/MPU nº 41/2014, arts. 17 a 19 e Anexo I (redação da Portaria nº 28/2025), sobre a diária de Ministro do STF no exterior, US$ 959,40 (Portaria CJF nº 315/2026)",
    "minister_per_diem": 959.4,
    "rates": {
      "pgr": 959.4,
      "procurador_regional": 911.43,
      "procurador_republica": 865.86,
      "cc5": 911.43,
      "cc6": 911.43,
      "cc7": 911.43,
      "cne": 911.43,
      "cc": 527.67,
      "cc1": 527.67,
      "cc2": 527.67,
      "cc3": 527.67,
      "cc4": 527.67,
      "analista": 527.67,
      "analista_do_mpu": 527.67,
      "tecnico": 431.73,
      "tecnico_do_mpu": 431.73,
      "fc1": 431.73,
      "fc2": 431.73,
      "fc3": 431.73
    },
    "external_gloss": {
      "hospedagem": 0.5,
      "alimentacao": 0.5
    },
    "external_gloss_limit": 0.5,
    "notices": [
      "A indenização adicional por trecho não entra: a Portaria não diz se, na viagem ao exterior, os 15% são calculados em dólar ou em reais. Confira com o seu ramo.",
      "A diária cai à metade quando a hospedagem é custeada, ou quando governo estrangeiro ou organismo internacional paga alimentação ou hospedagem (art. 6º, § 1º).",
      "O limite da LDO vale só para viagem no território nacional."
    ]
  }
}$json$::jsonb;
  v_slug text;
  v_current jsonb;
BEGIN
  FOR v_slug IN SELECT jsonb_object_keys(v_rules) LOOP
    SELECT configuration->'dailies_rules' INTO v_current FROM public.org_config WHERE org_slug = v_slug FOR UPDATE;
    -- Instalação nova ainda sem a ficha do órgão: nada a acrescentar.
    CONTINUE WHEN v_current IS NULL;
    IF v_current ? 'abroad' THEN
      IF v_current->'abroad' <> v_rules->v_slug THEN
        RAISE EXCEPTION 'org_config(%).dailies_rules.abroad diferente do esperado: confira antes de aplicar.', v_slug;
      END IF;
      CONTINUE;
    END IF;
    UPDATE public.org_config
      SET configuration = jsonb_set(configuration, '{dailies_rules,abroad}', v_rules->v_slug, true)
      WHERE org_slug = v_slug;
  END LOOP;
END
$abroad$;

INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($acts$[
 {
  "issuer": "STM",
  "kind": "Ato Normativo",
  "number": "799",
  "year": "2024",
  "summary": "Diárias e passagens na Justiça Militar da União.",
  "source": "https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/34428-ATN-000799_13-11-2024_STM_1.pdf",
  "publication": "",
  "validFrom": "",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Data de publicação a conferir. O desconto dos auxílios só aparece no artigo da diária nacional (art. 10, § 3º).",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "c8bd81bd-3fd2-53aa-8e63-f19a12a9069f",
    "org": "jmu",
    "subject": "Diárias no exterior",
    "rule": "Tabela em dólar por cargo; adicional de embarque de US$ 383,76; dias do evento, sem meia diária na volta",
    "provision": "Arts. 4º, 7º, 9º e 11 e Anexo II",
    "from": "",
    "to": "",
    "impact": "Opção Internacional do card de Diárias.",
    "status": "implemented",
    "evidence": "org_config(jmu).dailies_rules.abroad; src/utils/dailiesAbroad.ts; tests/dailiesAbroad.test.tsx"
   }
  ]
 },
 {
  "issuer": "CJF",
  "kind": "Resolução",
  "number": "340",
  "year": "2015",
  "summary": "Diárias e passagens no CJF e na Justiça Federal.",
  "source": "https://www.cjf.jus.br/publico/biblioteca/Res%20340-2015%20alt.pdf",
  "publication": "",
  "validFrom": "2015-02-11",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Texto consolidado.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "20676fc3-6055-589e-bbb3-8f6350b7270b",
    "org": "cjf",
    "subject": "Diárias no exterior",
    "rule": "Diária contada da partida à volta, inclusive; metade com hospedagem fornecida; dias no Brasil pela diária nacional",
    "provision": "Arts. 7º, 8º, 10 e 17",
    "from": "",
    "to": "",
    "impact": "Opção Internacional do card de Diárias.",
    "status": "implemented",
    "evidence": "org_config(cjf).dailies_rules.abroad; src/utils/dailiesAbroad.ts; tests/dailiesAbroad.test.tsx"
   }
  ]
 },
 {
  "issuer": "CJF",
  "kind": "Portaria",
  "number": "315",
  "year": "2026",
  "summary": "Valores das diárias e da indenização de deslocamento no CJF e na Justiça Federal.",
  "source": "https://pesquisa.in.gov.br/imprensa/servlet/INPDFViewer?jornal=515&pagina=343&data=10/06/2026&captchafield=firstAccess",
  "publication": "2026-06-10",
  "validFrom": "2026-06-10",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "O limite de R$ 1.165,27 é da diária nacional.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "1b1f4c91-d918-5b33-bc62-2344757528b0",
    "org": "cjf",
    "subject": "Diárias no exterior",
    "rule": "US$ 527,67 para analista e cargo em comissão; US$ 431,73 para técnico e função comissionada; deslocamento de R$ 680,00",
    "provision": "Arts. 1º e 2º",
    "from": "2026-06-10",
    "to": "",
    "impact": "Opção Internacional do card de Diárias.",
    "status": "implemented",
    "evidence": "org_config(cjf).dailies_rules.abroad; src/utils/dailiesAbroad.ts; tests/dailiesAbroad.test.tsx"
   }
  ]
 }
]$acts$::jsonb) act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts n
  WHERE lower(btrim(n.document->>'issuer')) = lower(btrim(act->>'issuer'))
    AND lower(btrim(n.document->>'kind')) = lower(btrim(act->>'kind'))
    AND n.document->>'number' = act->>'number'
    AND n.document->>'year' = act->>'year'
);

UPDATE public.normative_acts n
SET document = jsonb_set(n.document, '{applications}', (n.document->'applications') || jsonb_build_array(link->'application')),
    revision = n.revision + 1, updated_at = now()
FROM jsonb_array_elements($links$[
 {
  "act": {
   "issuer": "CSJT",
   "kind": "Resolução",
   "number": "124",
   "year": "2013"
  },
  "application": {
   "id": "6aff3c14-41dd-5ad6-8d90-0b7b445fc647",
   "org": "tst",
   "subject": "Diárias no exterior",
   "rule": "Percentuais do Anexo I sobre US$ 959,40; dias inteiros, inclusive na volta; adicional só em viagem nacional",
   "provision": "Arts. 3º, 17 a 20 e Anexo I",
   "from": "",
   "to": "",
   "impact": "Opção Internacional do card de Diárias.",
   "status": "implemented",
   "evidence": "org_config(tst).dailies_rules.abroad; src/utils/dailiesAbroad.ts; tests/dailiesAbroad.test.tsx"
  }
 },
 {
  "act": {
   "issuer": "PGR/MPU",
   "kind": "Portaria",
   "number": "41",
   "year": "2014"
  },
  "application": {
   "id": "8ecd8f24-f164-5ad6-a36c-529f4017dd8e",
   "org": "mpu",
   "subject": "Diárias no exterior",
   "rule": "Percentuais do Anexo I sobre US$ 959,40; dias inteiros, inclusive na volta. A moeda da indenização por trecho está a conferir e fica fora do cálculo",
   "provision": "Arts. 6º, 17 a 19 e Anexo I",
   "from": "2025-04-22",
   "to": "",
   "impact": "Opção Internacional do card de Diárias.",
   "status": "implemented",
   "evidence": "org_config(mpu).dailies_rules.abroad; src/utils/dailiesAbroad.ts; tests/dailiesAbroad.test.tsx"
  }
 }
]$links$::jsonb) link
WHERE n.document @> (link->'act')
  AND NOT n.document->'applications' @> jsonb_build_array(jsonb_build_object('id', link->'application'->>'id'));

COMMIT;
