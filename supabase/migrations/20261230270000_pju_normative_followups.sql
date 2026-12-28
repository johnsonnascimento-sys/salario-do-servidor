-- Pendências do PJU em /admin/normas: vínculos conferidos no site e nas normas, datas das Resoluções STM nº 374 e 399 e ficha da nº 399.
-- Corrige a citação do limite de horas extras no recesso da JMU (§ 3º, não § 1º). Não muda valor nem limite. Reaplicar não muda nada.
-- Para voltar atrás: gravar "§ 1º" de volta na citação. Nas fichas, a edição volta campo a campo em /admin/normas.

BEGIN;

UPDATE public.org_config
SET configuration = jsonb_set(configuration, '{org_capabilities,overtime,capNoticeRecess}', to_jsonb('no art. 6º, § 3º da Resolução STM Nº 374/2025 para período de recesso forense'::text))
WHERE org_slug = 'jmu'
  AND configuration #>> '{org_capabilities,overtime,capNoticeRecess}' = 'no art. 6º, § 1º da Resolução STM Nº 374/2025 para período de recesso forense';

-- Troca só os campos listados. Vínculo identificado pelo id ou, com "@", por assunto dentro de CJF e PJU, enquanto estiver em "Requer atualização".
WITH changes AS (
  SELECT c.* FROM jsonb_to_recordset($changes$[
 {
  "issuer": "CJF",
  "kind": "Resolução",
  "number": "1.001",
  "year": "2026",
  "document": {
   "checkedOn": "2026-12-28",
   "notes": "Texto lido no DOU de 01/12/2026, Seção 1, p. 214. O art. 4º diz que a GAACTA não é base para fins previdenciários e tributários, ressalvado o art. 5º. O ato não fixa a contagem de meses do 13º de 2026."
  },
  "applications": {
   "9148d7b0-4bcb-465e-a5bf-f217b3e8a029": {
    "status": "implemented",
    "evidence": "A pessoa marca a GAACTA em Personalizar cálculo do 13º ou informa o valor do contracheque, por decisão do responsável em 28/12/2026. ThirteenthCard.tsx; gaactaTexts.ts; credit_incidence_rules.thirteenth do CJF; ajuda do card da GAACTA."
   }
  }
 },
 {
  "issuer": "CJF",
  "kind": "Resolução",
  "number": "1.006",
  "year": "2026",
  "document": {
   "checkedOn": "2026-12-28",
   "notes": "Texto lido no DOU de 02/12/2026, Seção 1, p. 247. O art. 4º diz que a GAACTA não é base para fins previdenciários e tributários, ressalvado o art. 5º. O ato não fixa a contagem de meses do 13º de 2026."
  },
  "applications": {
   "033f34ee-fb9b-4243-86b8-7f9118d64812": {
    "status": "implemented",
    "evidence": "A pessoa marca a GAACTA em Personalizar cálculo do 13º ou informa o valor do contracheque, por decisão do responsável em 28/12/2026. ThirteenthCard.tsx; gaactaTexts.ts; credit_incidence_rules.thirteenth do CJF; ajuda do card da GAACTA."
   }
  }
 },
 {
  "issuer": "CJF",
  "kind": "Resolução",
  "number": "987",
  "year": "2026",
  "document": {
   "checkedOn": "2026-12-28",
   "source": "https://www.cjf.jus.br/publico/biblioteca/Res_987-2026.pdf"
  },
  "applications": {
   "382e1643-37ef-4dbc-9a33-000000000510": {
    "status": "implemented",
    "evidence": "org_config(cjf).gaacta_rules, 15% desde 06/2026. Conferido no site publicado em 28/12/2026 (versão 0ecf523)."
   },
   "382e1643-37ef-4dbc-9a33-000000000511": {
    "status": "implemented",
    "evidence": "A simulação aceita CJ-1 desde 06/2026 e a ajuda do card informa a data da norma e a antecipação possível, por orientação do responsável em 11/12/2026. Conferido no site publicado em 28/12/2026 (versão 0ecf523)."
   }
  }
 },
 {
  "issuer": "CJF",
  "kind": "Resolução",
  "number": "971",
  "year": "2025",
  "document": {
   "checkedOn": "2026-12-28"
  },
  "applications": {
   "382e1643-37ef-4dbc-9a33-000000000504": {
    "status": "implemented",
    "evidence": "org_config(cjf).commission_rules.compensatory_leave; leaveCalculations.ts limita a 4 dias inteiros em todos os vínculos. Para servidor de carreira fora de CJ-2 a CJ-4, o card só avisa, por decisão do responsável em 28/12/2026. tests/compensatoryLeave.test.ts; tests/commissionEngine.test.ts; tests/gaacta.test.ts."
   }
  }
 },
 {
  "issuer": "CJF",
  "kind": "Portaria",
  "number": "43",
  "year": "2025",
  "document": {
   "checkedOn": "2026-12-28",
   "notes": "Publicada no DOU de 13/02/2025, Seção 1, p. 146 (Processo 0002482-64.2024.4.90.8000). Revogada pela Portaria CJF nº 182/2026. O parágrafo único do art. 3º condiciona a vigência à autorização da Corregedoria Nacional de Justiça; o documento dessa autorização não foi localizado."
  },
  "applications": {
   "3d353270-ba22-421a-bd1f-ae6196a31eb7": {
    "status": "implemented",
    "evidence": "org_config(cjf).transport_indemnity, vigência de 01/01/2025 a 31/12/2025. Conferido no site publicado em 28/12/2026 (versão 0ecf523): 10 dias em 2025 resultam em R$ 1.144,61."
   }
  }
 },
 {
  "issuer": "CJF",
  "kind": "Resolução",
  "number": "954",
  "year": "2025",
  "document": {},
  "applications": {
   "64adfd6f-aee6-417d-99a0-71781dece1e7": {
    "status": "implemented",
    "evidence": "global_config.penosidade_pay; tests/hardshipPay.test.tsx. Conferido no site publicado em 28/12/2026 (versão 0ecf523): 20% e sem PSS para carreira, sem vínculo e requisitado."
   }
  }
 },
 {
  "issuer": "CJF",
  "kind": "Resolução",
  "number": "4",
  "year": "2008",
  "document": {},
  "applications": {
   "83e02af5-0b18-428a-99ac-d9d912218bfb": {
    "status": "implemented",
    "evidence": "occupationalPayCalculations.ts; tests/hardshipPay.test.tsx. Conferido no site publicado em 28/12/2026 (versão 0ecf523): sem vínculo usa o C13 (R$ 10.035,51) e requisitado com origem de R$ 12.000,00 fica limitado ao C13."
   }
  }
 },
 {
  "issuer": "União",
  "kind": "Lei",
  "number": "8.112",
  "year": "1990",
  "document": {},
  "applications": {
   "@Penosidade": {
    "status": "implemented",
    "evidence": "HardshipPayCard.tsx; tests/hardshipPay.test.tsx. Conferido no site publicado em 28/12/2026 (versão 0ecf523). A concessão é informada pelo usuário."
   }
  }
 },
 {
  "issuer": "União",
  "kind": "Decreto",
  "number": "9.580",
  "year": "2018",
  "document": {},
  "applications": {
   "@Penosidade": {
    "status": "implemented",
    "evidence": "occupationalPayCalculations.ts; tests/hardshipPay.test.tsx. Conferido no site publicado em 28/12/2026 (versão 0ecf523): IR mensal sobre o adicional."
   }
  }
 },
 {
  "issuer": "CNJ",
  "kind": "Resolução",
  "number": "14",
  "year": "2006",
  "document": {},
  "applications": {
   "@Penosidade": {
    "status": "implemented",
    "evidence": "abateTetoCalculations.ts. Conferido no site publicado em 28/12/2026 (versão 0ecf523): o adicional entra na soma do teto. Quando o excesso atinge parcelas com incidências distintas, a apuração fica pendente, conforme TETO_REMUNERATORIO.md."
   }
  }
 },
 {
  "issuer": "União",
  "kind": "Lei",
  "number": "12.618",
  "year": "2012",
  "document": {},
  "applications": {
   "@Penosidade": {
    "status": "implemented",
    "evidence": "pensionContext.ts; tests/hardshipPay.test.tsx. Conferido no site publicado em 28/12/2026 (versão 0ecf523): ao marcar a inclusão, o adicional entra na base da Funpresp."
   },
   "@Insalubridade e raios X": {
    "status": "implemented",
    "impact": "Inclusão facultativa na base mensal da Funpresp mediante marcação no card. Sem a marcação, a pessoa confirma que não houve opção.",
    "evidence": "OccupationalPayCard.tsx; pensionContext.ts; tests/hardshipPay.test.tsx. Conferido no site publicado em 28/12/2026 (versão 0ecf523): ao marcar a inclusão, o adicional entra na base da Funpresp."
   }
  }
 },
 {
  "issuer": "STM",
  "kind": "Resolução",
  "number": "366",
  "year": "2025",
  "document": {
   "checkedOn": "2026-12-28"
  },
  "applications": {
   "f3141548-310e-4391-b3e2-efbc573bc2f4": {
    "status": "implemented",
    "impact": "Modalidade própria, com aquisição de 1 dia a cada 4 e limite de 7 dias por mês. Afastamentos com a remuneração mantida contam (art. 7º). A licença histórica da Resolução 376/2025 fica à parte.",
    "evidence": "org_config(jmu).compensatory_leave_rules; leaveCalculations.ts; tests/compensatoryLeave.test.ts. Conferido no site publicado em 28/12/2026 (versão 0ecf523)."
   }
  }
 },
 {
  "issuer": "STM",
  "kind": "Resolução",
  "number": "374",
  "year": "2025",
  "document": {
   "checkedOn": "2026-12-28",
   "publication": "2025-08-15",
   "validFrom": "2025-08-15",
   "notes": "Publicada no BJM nº 31, de 15/08/2025, data informada pelo responsável. O art. 13 vincula a vigência à publicação. Texto lido na versão consolidada até a Resolução nº 399/2026."
  },
  "applications": {
   "c92c7e33-3d83-4ae7-bcb8-0c31701267e1": {
    "from": "2025-08-15",
    "impact": "Divisor conforme a jornada semanal."
   },
   "c92c7e33-3d83-4ae7-bcb8-0c31701267e2": {
    "from": "2025-08-15",
    "status": "implemented",
    "provision": "Art. 6º, caput e §§ 1º e 3º",
    "impact": "Avisa acima de 30 horas no mês (caput) ou de 50 horas no recesso, de 20/12 a 06/01 (§ 3º). Não bloqueia: o Diretor-Geral pode autorizar mais horas (§ 1º).",
    "evidence": "org_config(jmu).org_capabilities.overtime; OvertimeCard.tsx; tests/overtimeFederal.test.ts"
   }
  }
 }
]$changes$::jsonb)
    AS c(issuer text, kind text, number text, year text, document jsonb, applications jsonb)
), updated AS (
  SELECT n.id, n.document || c.document || jsonb_build_object('applications', (
    SELECT jsonb_agg(a.item || coalesce(c.applications->(a.item->>'id'),
        CASE WHEN a.item->>'status' = 'update' AND a.item->>'org' IN ('cjf', 'pju') THEN c.applications->('@' || (a.item->>'subject')) END,
        '{}'::jsonb) ORDER BY a.position)
    FROM jsonb_array_elements(n.document->'applications') WITH ORDINALITY a(item, position))) AS document
  FROM changes c JOIN public.normative_acts n
    ON n.document->>'issuer' = c.issuer AND n.document->>'kind' = c.kind
   AND replace(n.document->>'number', '.', '') = replace(c.number, '.', '') AND n.document->>'year' = c.year
)
UPDATE public.normative_acts n
SET document = u.document, revision = n.revision + 1, updated_at = now()
FROM updated u
WHERE n.id = u.id AND n.document IS DISTINCT FROM u.document;

INSERT INTO public.normative_acts (document)
SELECT act FROM (SELECT $act${
 "issuer": "STM",
 "kind": "Resolução",
 "number": "399",
 "year": "2026",
 "summary": "Altera a Resolução STM nº 374/2025, sobre serviço extraordinário na Justiça Militar da União.",
 "source": "https://www2.stm.jus.br/sislegis/index.php/ctrl_publico_pdf/visualizar/35654-RES-000374_06-08-2025_STM_3.pdf",
 "publication": "2026-09-04",
 "validFrom": "",
 "validTo": "",
 "checkedOn": "2026-12-28",
 "notes": "Resolução de 26/08/2026, publicada no BJM nº 34, de 04/09/2026, data informada pelo responsável. As alterações foram lidas no texto consolidado da Resolução nº 374/2025. A cláusula de vigência da própria nº 399 não foi lida.",
 "archived": false,
 "relations": [],
 "applications": [
  {
   "id": "9b03a724-e72c-5d3e-a148-02051ad55f0e",
   "org": "jmu",
   "subject": "Serviço extraordinário",
   "rule": "Limites de horas do serviço extraordinário",
   "provision": "Art. 6º, caput e § 1º, da Resolução STM nº 374/2025",
   "from": "2026-09-04",
   "to": "",
   "impact": "Mantém 30 horas por mês. O limite mensal também pode ser ultrapassado com autorização do Diretor-Geral. As 50 horas do recesso seguem no § 3º, sem mudança.",
   "status": "implemented",
   "evidence": "org_config(jmu).org_capabilities.overtime; OvertimeCard.tsx"
  },
  {
   "id": "e02fe342-c1d2-5d43-ad8e-1a2fc938a7ea",
   "org": "jmu",
   "subject": "Serviço extraordinário",
   "rule": "Base da hora extra de servidor cedido",
   "provision": "Art. 7º, § 5º, da Resolução STM nº 374/2025",
   "from": "2026-09-04",
   "to": "",
   "impact": "A base é a remuneração do órgão de origem mais a FC ou o CJ. O simulador só soma a remuneração de origem quando ela é paga pelo Judiciário.",
   "status": "update",
   "evidence": "overtimeCalculations.ts; commissionCalculations.ts"
  }
 ]
}$act$::jsonb AS act) source
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts n
  WHERE n.document @> '{"issuer": "STM", "kind": "Resolução", "number": "399", "year": "2026"}'
)
ON CONFLICT DO NOTHING;

UPDATE public.normative_acts a
SET document = jsonb_set(a.document, '{relations}', jsonb_build_array(jsonb_build_object(
      'targetId', t.id, 'applicationId', '', 'kind', 'amends', 'provision', 'Arts. 2º, 2º-A, 6º, 7º, 9º e 10', 'from', '2026-09-04'))),
    revision = a.revision + 1, updated_at = now()
FROM public.normative_acts t
WHERE a.document @> '{"issuer": "STM", "kind": "Resolução", "number": "399", "year": "2026", "relations": []}'
  AND a.document->'relations' = '[]'::jsonb
  AND t.document @> '{"issuer": "STM", "kind": "Resolução", "number": "374", "year": "2025"}';

COMMIT;
