-- Card de Diárias em uma tela.
-- 1. Justiça Federal: só a hospedagem fornecida reduz a diária (Resolução CJF nº 340/2015, art. 6º, II, c).
--    Os 25% de alimentação vinham da regra geral do PJU, e os 25% de transporte estavam no cadastro do órgão. Nenhum está na norma.
-- 2. Viagem ao exterior: o aviso do adicional e o do desconto dos auxílios ganham chave própria, para aparecer junto do campo.
-- Pode ser aplicada de novo sem efeito.
-- Reversão do item 1:
--   UPDATE public.org_config SET configuration = jsonb_set(configuration, '{dailies_rules,external_gloss}', '{"hospedagem": 0.5, "transporte": 0.25}') WHERE org_slug = 'cjf';

BEGIN;

DO $gloss$
DECLARE
  v_target constant jsonb := '{"hospedagem": 0.5, "alimentacao": 0, "transporte": 0}';
  v_current jsonb;
BEGIN
  SELECT configuration #> '{dailies_rules,external_gloss}' INTO v_current FROM public.org_config WHERE org_slug = 'cjf' FOR UPDATE;
  IF v_current IS NULL OR v_current = v_target THEN RETURN; END IF;
  IF v_current <> '{"hospedagem": 0.5, "transporte": 0.25}'::jsonb THEN
    RAISE EXCEPTION 'org_config(cjf).dailies_rules.external_gloss diferente do esperado: confira antes de aplicar.';
  END IF;
  UPDATE public.org_config SET configuration = jsonb_set(configuration, '{dailies_rules,external_gloss}', v_target) WHERE org_slug = 'cjf';
END
$gloss$;

DO $notices$
DECLARE
  v_moves constant jsonb := $json${
 "cjf": {
  "key": "embarkation_notice",
  "from": "O adicional de transporte é somado em reais, pelo valor da Portaria CJF nº 315/2026.",
  "text": "Na viagem ao exterior, o adicional também é pago em reais."
 },
 "tst": {
  "key": "embarkation_notice",
  "from": "O adicional de deslocamento só é pago em viagem no território nacional (art. 3º).",
  "text": "O adicional de deslocamento só é pago em viagem no território nacional (art. 3º)."
 },
 "mpu": {
  "key": "embarkation_notice",
  "from": "A indenização adicional por trecho não entra: a Portaria não diz se, na viagem ao exterior, os 15% são calculados em dólar ou em reais. Confira com o seu ramo.",
  "text": "Não entra no cálculo: a Portaria não diz se, na viagem ao exterior, os 15% por trecho são calculados em dólar ou em reais. Confira com o seu ramo."
 },
 "jmu": {
  "key": "discount_notice",
  "from": "O Ato prevê o desconto dos auxílios ao tratar da diária nacional (art. 10, § 3º) e não repete a regra para o exterior. Confirme com o STM antes de lançar dias de desconto.",
  "text": "O Ato prevê o desconto dos auxílios ao tratar da diária nacional (art. 10, § 3º) e não repete a regra para o exterior. Confirme com o STM antes de marcar."
 }
}$json$::jsonb;
  v_slug text;
  v_move jsonb;
  v_abroad jsonb;
BEGIN
  FOR v_slug, v_move IN SELECT * FROM jsonb_each(v_moves) LOOP
    SELECT configuration #> '{dailies_rules,abroad}' INTO v_abroad FROM public.org_config WHERE org_slug = v_slug FOR UPDATE;
    CONTINUE WHEN v_abroad IS NULL OR v_abroad->(v_move->>'key') = v_move->'text';
    IF v_abroad ? (v_move->>'key') OR NOT (v_abroad->'notices') ? (v_move->>'from') THEN
      RAISE EXCEPTION 'org_config(%).dailies_rules.abroad: avisos diferentes do esperado. Confira antes de aplicar.', v_slug;
    END IF;
    UPDATE public.org_config
      SET configuration = jsonb_set(configuration, '{dailies_rules,abroad}',
        v_abroad || jsonb_build_object('notices', (v_abroad->'notices') - (v_move->>'from'), v_move->>'key', v_move->'text'))
      WHERE org_slug = v_slug;
  END LOOP;
END
$notices$;

UPDATE public.normative_acts n
SET document = jsonb_set(n.document, '{applications}', (n.document->'applications') || $app$[{"id": "3276dec6-512d-57d8-ab8b-fd06b689cf00", "org": "cjf", "subject": "Redução da diária nacional por benefício fornecido", "rule": "Metade da diária quando a União custeia ou fornece a hospedagem. Alimentação e transporte fornecidos não reduzem", "provision": "Art. 6º, II, c", "from": "", "to": "", "impact": "Card de Diárias: só a hospedagem aparece como redução na Justiça Federal.", "status": "implemented", "evidence": "org_config(cjf).dailies_rules.external_gloss; tests/dailiesAbroad.test.tsx"}]$app$::jsonb),
    revision = n.revision + 1, updated_at = now()
WHERE n.document @> '{"issuer": "CJF", "kind": "Resolução", "number": "340", "year": "2015"}'
  AND NOT n.document->'applications' @> '[{"id": "3276dec6-512d-57d8-ab8b-fd06b689cf00"}]';

COMMIT;
