-- Justiça do Trabalho: notas da GAACTA separam o que é do TST e o que é dos TRTs, e entram em /admin/normas os atos de novembro de 2026.
-- Não muda percentual nem cálculo. Só grava sobre as notas esperadas; reaplicar não muda nada.
-- Para voltar atrás: gravar os textos de "v_old" nas mesmas três chaves de org_capabilities.specialCompensation.

BEGIN;

DO $notes$
DECLARE
  v_path constant text[] := '{org_capabilities,specialCompensation}';
  v_old constant jsonb := $old${
 "gaactaNotes": [
  "Vale para CJ-1 a CJ-4. Nos TRTs, só três CJ-4 por tribunal recebem: Secretário-Geral da Presidência, Secretário-Geral Judiciário e Diretor-Geral (art. 3º, parágrafo único).",
  "Quem é servidor do Judiciário tem 15% sobre a remuneração. Quem ocupa CJ sem vínculo efetivo, ou veio de fora do Judiciário, tem 15% só sobre o valor do CJ (art. 4º).",
  "A GAACTA depende de trabalho presencial. O Ato CSJT.GP.SG.SEJUR nº 154/2026 detalhou a exigência nos TRTs. Confira a sua situação com o tribunal."
 ],
 "gaactaVacationNote": "O art. 5º da Resolução CSJT nº 458/2026 deixa a GAACTA fora da base de adicionais e gratificações, como o terço de férias. A opção GAACTA abaixo serve só para simulação.",
 "gaactaThirteenthNotes": [
  "A GAACTA entra na base do 13º (Resolução CSJT nº 458/2026, art. 5º, parágrafo único, e, no TST, Resolução Administrativa nº 2.921/2026). Ela não é somada automaticamente: em Personalizar cálculo, marque GAACTA na composição ou informe o valor do contracheque.",
  "Nesta simulação, a parte da GAACTA fica sem Imposto de Renda e sem previdência, por ser indenizatória. A opção da composição usa o valor mensal inteiro. Confirme com o tribunal a proporção de meses."
 ]
}$old$::jsonb;
  v_new constant jsonb := $new${
 "gaactaNotes": [
  "No TST, no CSJT e na Enamat, vale para CJ-1 e CJ-3 de gabinete que recebe 4.500 processos novos por ano. Vale também para CJ-1 a CJ-4 das unidades listadas no art. 2º da Resolução Administrativa nº 2.921/2026, como as ligadas à Presidência, à Vice-Presidência, à Corregedoria-Geral, ao CSJT, à Enamat e à Ouvidoria.",
  "Nos TRTs, vale para CJ-1 a CJ-3 e para três CJ-4 por tribunal: Secretário-Geral da Presidência, Secretário-Geral Judiciário e Diretor-Geral (Resolução CSJT nº 458/2026, art. 3º, parágrafo único).",
  "Nos TRTs, quem ocupa CJ sem vínculo efetivo, ou veio de fora do Judiciário, tem 15% só sobre o valor do CJ (art. 4º). Quem é de carreira jurídica e foi cedido ao tribunal não recebe (art. 2º, parágrafo único).",
  "Nos TRTs, a GAACTA depende de trabalho presencial. CJ-2 a CJ-4 do 2º grau e Diretor de Secretaria do 1º grau perdem a verba com qualquer trabalho remoto. Os demais só podem trabalhar a distância com autorização (art. 6º, com o Ato CSJT.GP.SG.SEJUR nº 154/2026).",
  "Continua nos afastamentos contados como efetivo exercício, menos na licença para capacitação."
 ],
 "gaactaVacationNote": "A GAACTA fica fora da base de adicionais e gratificações, como o terço de férias (Resolução CSJT nº 458/2026, art. 5º; no TST, Resolução Administrativa nº 2.921/2026, art. 4º). A opção GAACTA abaixo serve só para simulação.",
 "gaactaThirteenthNotes": [
  "A GAACTA entra na base do 13º (Resolução CSJT nº 458/2026, art. 5º, parágrafo único, e, no TST, Resolução Administrativa nº 2.921/2026, art. 5º, com o texto do Ato nº 661/2026). Ela não é somada automaticamente: em Personalizar cálculo, marque GAACTA na composição ou informe o valor do contracheque.",
  "Nesta simulação, a parte da GAACTA fica sem Imposto de Renda e sem previdência, por ser indenizatória. A opção da composição usa o valor mensal inteiro. Confirme com o tribunal a proporção de meses."
 ]
}$new$::jsonb;
  v_current jsonb;
BEGIN
  SELECT configuration #> v_path INTO v_current FROM public.org_config WHERE org_slug = 'tst' FOR UPDATE;
  IF v_current IS NULL OR v_current || v_new = v_current THEN RETURN; END IF;
  IF v_current->'gaactaNotes' IS DISTINCT FROM v_old->'gaactaNotes'
    OR v_current->'gaactaVacationNote' IS DISTINCT FROM v_old->'gaactaVacationNote'
    OR v_current->'gaactaThirteenthNotes' IS DISTINCT FROM v_old->'gaactaThirteenthNotes' THEN
    RAISE EXCEPTION 'org_config(tst): notas da GAACTA diferentes do esperado. Confira antes de aplicar.';
  END IF;
  UPDATE public.org_config SET configuration = jsonb_set(configuration, v_path, v_current || v_new) WHERE org_slug = 'tst';
END
$notes$;

-- Fichas de /admin/normas. O que já existir fica como está.
INSERT INTO public.normative_acts (document)
SELECT act FROM jsonb_array_elements($acts$[
 {
  "issuer": "TST",
  "kind": "Ato",
  "number": "661",
  "year": "2026",
  "summary": "Altera a GAACTA no TST, no CSJT e na Enamat: 13º, afastamentos e servidores cedidos.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/272995",
  "publication": "2026-11-06",
  "validFrom": "2026-11-06",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Ato TST.SEGPES.GDGSET.GP. Não muda o percentual, que segue em 15% (art. 3º da Resolução Administrativa nº 2.921/2026). Revogou a exclusão de servidores cedidos (art. 2º). Referendado pela Resolução Administrativa nº 3.032/2026.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "7be51943-71fd-58ff-b7b4-f92e0d66d4be",
    "org": "tst",
    "subject": "GAACTA no 13º do TST",
    "rule": "A GAACTA entra na base do 13º; fora da previdência e do imposto",
    "provision": "Art. 1º (arts. 4º e 5º da Resolução Administrativa nº 2.921/2026)",
    "from": "2026-11-06",
    "to": "",
    "impact": "Notas dos cards e tratamento sem IR e previdência.",
    "status": "implemented",
    "evidence": "org_config(tst).org_capabilities.specialCompensation; org_config(tst).credit_incidence_rules.thirteenth.gaacta; tests/laborCourtCalculator.test.ts"
   },
   {
    "id": "be9fa687-2f9c-5879-b316-805d01d47f20",
    "org": "tst",
    "subject": "GAACTA nos afastamentos no TST",
    "rule": "Continua nos afastamentos de efetivo exercício, menos na licença para capacitação",
    "provision": "Art. 1º (art. 5º da Resolução Administrativa nº 2.921/2026)",
    "from": "2026-11-06",
    "to": "",
    "impact": "Nota do card. A calculadora não confere afastamentos.",
    "status": "implemented",
    "evidence": "org_config(tst).org_capabilities.specialCompensation.gaactaNotes; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "TST",
  "kind": "Resolução Administrativa",
  "number": "3032",
  "year": "2026",
  "summary": "Referenda o Ato TST nº 661/2026, sobre a GAACTA.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/273883",
  "publication": "2026-11-30",
  "validFrom": "2026-11-30",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Confirma o Ato nº 661/2026 sem mudar o texto.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "007b1110-1ab4-5e48-b02e-a3bf78940981",
    "org": "tst",
    "subject": "Confirmação do Ato nº 661/2026",
    "rule": "Mantém o texto do ato",
    "provision": "Resolução inteira",
    "from": "2026-11-30",
    "to": "",
    "impact": "Não muda o cálculo.",
    "status": "implemented",
    "evidence": "org_config(tst).gaacta_rules; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Ato",
  "number": "154",
  "year": "2026",
  "summary": "Detalha a exigência de trabalho presencial para a GAACTA nos TRTs.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/273657",
  "publication": "2026-11-19",
  "validFrom": "2026-11-19",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Ato CSJT.GP.SG.SEJUR, ad referendum. Dá nova redação ao art. 6º da Resolução CSJT nº 458/2026.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "ecbbc498-0524-5150-ad9e-83e35ab8f83e",
    "org": "tst",
    "subject": "Trabalho presencial nos TRTs",
    "rule": "CJ-2 a CJ-4 do 2º grau e Diretor de Secretaria do 1º grau perdem a GAACTA com qualquer trabalho remoto; os demais precisam de autorização",
    "provision": "Art. 1º (art. 6º da Resolução CSJT nº 458/2026)",
    "from": "2026-11-19",
    "to": "",
    "impact": "Nota do card. A calculadora não confere o regime de trabalho.",
    "status": "implemented",
    "evidence": "org_config(tst).org_capabilities.specialCompensation.gaactaNotes; tests/laborCourtCalculator.test.ts"
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Ato",
  "number": "151",
  "year": "2026",
  "summary": "Autoriza a GAACTA para servidores sem CJ que atuam na integração das folhas de pagamento dos TRTs.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/273622",
  "publication": "2026-11-18",
  "validFrom": "2026-11-18",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Ato CSJT.GP.SG.SEOFI. Limite de dois a quatro servidores por tribunal, conforme o porte.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "40d9ed82-2c15-56ab-9d3f-8cffa984f1f3",
    "org": "tst",
    "subject": "GAACTA sem cargo em comissão",
    "rule": "Servidor sem CJ, indicado e habilitado, em trabalho presencial",
    "provision": "Arts. 3º, 4º e 7º",
    "from": "2026-12-01",
    "to": "2027-05-31",
    "impact": "Fora do cálculo: o card exige CJ. O valor entra como crédito avulso.",
    "status": "review",
    "evidence": "Leitura do ato em 28/12/2026"
   }
  ]
 },
 {
  "issuer": "CSJT",
  "kind": "Ato",
  "number": "153",
  "year": "2026",
  "summary": "Regula a habilitação e o registro dos servidores do Ato CSJT nº 151/2026.",
  "source": "https://juslaboris.tst.jus.br/handle/20.500.12178/273635",
  "publication": "2026-11-18",
  "validFrom": "2026-11-18",
  "validTo": "",
  "checkedOn": "2026-12-28",
  "notes": "Ato CSJT.GP.SG.SEOFI.",
  "archived": false,
  "relations": [],
  "applications": [
   {
    "id": "9205daf3-53b4-5bb2-a05c-95eb8ee00044",
    "org": "tst",
    "subject": "Habilitação para a GAACTA sem cargo em comissão",
    "rule": "O pagamento depende de habilitação, registro e ateste do CSJT",
    "provision": "Arts. 1º a 4º",
    "from": "2026-12-01",
    "to": "2027-05-31",
    "impact": "Fora do cálculo, como o Ato nº 151/2026.",
    "status": "review",
    "evidence": "Leitura do ato em 28/12/2026"
   }
  ]
 }
]$acts$::jsonb) act
WHERE NOT EXISTS (
  SELECT 1 FROM public.normative_acts n
  WHERE lower(btrim(n.document->>'issuer')) = lower(btrim(act->>'issuer'))
    AND lower(btrim(n.document->>'kind')) = lower(btrim(act->>'kind'))
    AND replace(btrim(n.document->>'number'), '.', '') = replace(btrim(act->>'number'), '.', '')
    AND n.document->>'year' = act->>'year'
)
ON CONFLICT DO NOTHING;

-- Vínculos "altera" dos Atos nº 661 e nº 154 com as normas de origem.
UPDATE public.normative_acts a
SET document = jsonb_set(a.document, '{relations}', jsonb_build_array(jsonb_build_object(
      'targetId', t.id, 'applicationId', '', 'kind', 'amends', 'provision', l.provision, 'from', l.effective))),
    revision = a.revision + 1, updated_at = now()
FROM (VALUES
  ('TST', '661', '{"issuer": "TST", "kind": "Resolução Administrativa", "number": "2921", "year": "2026"}'::jsonb, 'Arts. 4º e 5º; revoga o parágrafo único do art. 2º', '2026-11-06'),
  ('CSJT', '154', '{"issuer": "CSJT", "kind": "Resolução", "number": "458", "year": "2026"}'::jsonb, 'Art. 6º', '2026-11-19')
) AS l(issuer, number, target, provision, effective)
JOIN public.normative_acts t ON t.document @> l.target
WHERE a.document @> jsonb_build_object('issuer', l.issuer, 'kind', 'Ato', 'number', l.number, 'year', '2026')
  AND a.document->'relations' = '[]'::jsonb;

UPDATE public.normative_acts
SET document = document || '{"notes": "Texto compilado com o Ato TST nº 661/2026. O percentual segue em 15% (art. 3º)."}'::jsonb,
    revision = revision + 1, updated_at = now()
WHERE document @> '{"issuer": "TST", "kind": "Resolução Administrativa", "number": "2921", "year": "2026", "notes": ""}';

COMMIT;
