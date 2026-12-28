-- Vigência das faixas do RPPS da União em global_config.pss_tables, para o resultado informar a tabela usada.
-- Fontes, já no catálogo de normas: Portaria Interministerial MPS/MF nº 6/2025 (2025) e nº 13/2026 (2026).
-- Não altera faixas, alíquotas nem teto.
DO $migration$
DECLARE
  registration_date constant date := DATE '2026-12-28';
  validity constant jsonb := $pss${
    "2025": {"valid_from": "2025-01-01", "valid_to": "2025-12-31", "reference": "Portaria Interministerial MPS/MF nº 6/2025"},
    "2026": {"valid_from": "2026-01-01", "valid_to": "2026-12-31", "reference": "Portaria Interministerial MPS/MF nº 13/2026"}
  }$pss$::jsonb;
  previous public.global_config%rowtype;
  candidate jsonb;
  table_key text;
BEGIN
  LOCK TABLE public.global_config IN SHARE ROW EXCLUSIVE MODE;

  -- Instalação nova: as tabelas entram depois, pela semente, já com a vigência.
  IF NOT EXISTS (SELECT 1 FROM public.global_config WHERE config_key = 'pss_tables') THEN
    RETURN;
  END IF;

  IF (SELECT count(*) FROM public.global_config WHERE config_key = 'pss_tables' AND valid_to IS NULL) <> 1 THEN
    RAISE EXCEPTION 'Esperada uma configuração global ativa de pss_tables';
  END IF;
  SELECT * INTO STRICT previous FROM public.global_config
    WHERE config_key = 'pss_tables' AND valid_to IS NULL FOR UPDATE;

  candidate := previous.config_value;
  FOR table_key IN SELECT jsonb_object_keys(validity) LOOP
    IF candidate ? table_key THEN
      -- O que já está cadastrado prevalece.
      candidate := jsonb_set(candidate, ARRAY[table_key], (validity -> table_key) || (candidate -> table_key));
    END IF;
  END LOOP;

  IF candidate IS DISTINCT FROM previous.config_value THEN
    IF previous.valid_from >= registration_date THEN
      RAISE EXCEPTION 'A versão ativa de pss_tables exige revisão da data de sucessão';
    END IF;
    UPDATE public.global_config SET valid_to = registration_date - 1 WHERE id = previous.id;
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
      VALUES ('pss_tables', candidate, registration_date, NULL);
  END IF;
END
$migration$;
