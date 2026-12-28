-- No 13º do PJU, a previdência da GAE/GAS passa a seguir a mesma opção da folha mensal.
-- Antes, no regime sem teto, o 13º cobrava sempre, mesmo com a opção desmarcada.
-- A regra depende da situação do servidor, não da parcela (mensal ou 13º):
-- * Justiça do Trabalho: a GAS entra na base, exceto para quem ingressou até 31/12/2003 (Resolução CSJT nº 315/2021, art. 48).
-- * TNU, Tema 257: a GAS não se incorpora aos proventos e fica fora da base do regime próprio.
-- * GAE: entra na base (Portaria Conjunta nº 1/2007, Anexo II, art. 4º) e continua marcada por padrão.
-- O padrão da opção segue em payroll_rules.specific_gratification_pss_defaults (GAE sim, GAS não).
-- Troca só a verba gratificacao da linha vigente. Aplicar com o código já publicado.
DO $migration$
DECLARE
  target uuid;
  versions jsonb;
BEGIN
  SELECT id, config_value #> '{thirteenth,gratificacao}' INTO STRICT target, versions FROM public.power_config
    WHERE power_name = 'PJU' AND config_key = 'credit_incidence_rules' AND valid_to IS NULL FOR UPDATE;
  IF versions #> '{0,pssByOption}' = 'true' THEN RETURN; END IF;
  IF jsonb_array_length(versions) <> 1 OR versions #> '{0,pss}' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'Cadastro da GAE/GAS no 13º do PJU diferente do esperado; revisar antes de alterar';
  END IF;
  UPDATE public.power_config
    SET config_value = jsonb_set(config_value, '{thirteenth,gratificacao,0}', versions->0 || jsonb_build_object(
      'pssByOption', true,
      'reference', 'Lei nº 10.887/2004, art. 4º; Portaria Conjunta nº 1/2007; Resolução CSJT nº 315/2021, art. 48; TNU, Tema 257'))
    WHERE id = target;
END
$migration$;
