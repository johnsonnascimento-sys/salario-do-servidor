-- Versiona global_config com metadados históricos de folha (IR 2024/2025),
-- tabela RGPS 2025 (Portaria Interministerial MPS/MF nº 6/2025) e limpeza de URLs.
DO $migration$
DECLARE
  registration_date constant date := DATE '2026-12-10';
  revision_tag constant text := 'ir-global-20261210-v1';
  previous public.global_config%rowtype;
  candidate jsonb;
  rgps_2025 constant jsonb := $rgps${
    "valid_from": "2025-01-01",
    "valid_to": "2025-12-31",
    "teto": 8157.41,
    "faixas": [
      {"ate": 1518.00, "aliq": 0.075},
      {"ate": 2793.88, "aliq": 0.09},
      {"ate": 4190.83, "aliq": 0.12},
      {"ate": 8157.41, "aliq": 0.14}
    ],
    "source": "https://www.gov.br/inss/pt-br/direitos-e-deveres/inscricao-e-contribuicao/tabela-de-contribuicao-mensal"
  }$rgps$::jsonb;
  payroll_564 constant jsonb := '{"simplifiedDeduction": 564.80, "reductionApplicable": false}'::jsonb;
  payroll_607 constant jsonb := '{"simplifiedDeduction": 607.20, "reductionApplicable": false}'::jsonb;
  clean_d9580 constant text := 'Decreto nº 9.580/2018, art. 36. https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm';
  clean_l8270_danger constant text := 'Lei nº 8.270/1991, art. 12, II e § 3º. https://www.planalto.gov.br/ccivil_03/leis/l8270.htm';
BEGIN
  LOCK TABLE public.global_config IN SHARE ROW EXCLUSIVE MODE;

  -- 1. ir_deduction: adiciona bloco payroll em 2024_fev, 2025_jan e 2025_maio e atualiza revision.
  IF (SELECT count(*) FROM public.global_config WHERE config_key = 'ir_deduction' AND valid_to IS NULL) <> 1 THEN
    RAISE EXCEPTION 'Esperada uma configuração global ativa de ir_deduction';
  END IF;
  SELECT * INTO STRICT previous FROM public.global_config
    WHERE config_key = 'ir_deduction' AND valid_to IS NULL FOR UPDATE;

  IF NOT (previous.config_value ?& array['2024_fev', '2025_jan', '2025_maio', '2026_jan']) THEN
    RAISE EXCEPTION 'Estrutura inesperada em ir_deduction ativo';
  END IF;

  candidate := previous.config_value;
  candidate := jsonb_set(candidate, '{2024_fev,payroll}', payroll_564, true);
  candidate := jsonb_set(candidate, '{2024_fev,revision}', to_jsonb(revision_tag), true);
  candidate := jsonb_set(candidate, '{2025_jan,payroll}', payroll_564, true);
  candidate := jsonb_set(candidate, '{2025_jan,revision}', to_jsonb(revision_tag), true);
  candidate := jsonb_set(candidate, '{2025_maio,payroll}', payroll_607, true);
  candidate := jsonb_set(candidate, '{2025_maio,revision}', to_jsonb(revision_tag), true);
  candidate := jsonb_set(candidate, '{2026_jan,revision}', to_jsonb(revision_tag), true);

  IF candidate IS DISTINCT FROM previous.config_value THEN
    IF previous.valid_from >= registration_date THEN
      RAISE EXCEPTION 'A versão ativa de ir_deduction exige revisão da data de sucessão';
    END IF;
    UPDATE public.global_config SET valid_to = registration_date - 1 WHERE id = previous.id;
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
      VALUES ('ir_deduction', candidate, registration_date, NULL);
  END IF;

  -- 2. rgps_tables: inclui tabela RGPS 2025 preservando a tabela 2026.
  IF (SELECT count(*) FROM public.global_config WHERE config_key = 'rgps_tables' AND valid_to IS NULL) <> 1 THEN
    RAISE EXCEPTION 'Esperada uma configuração global ativa de rgps_tables';
  END IF;
  SELECT * INTO STRICT previous FROM public.global_config
    WHERE config_key = 'rgps_tables' AND valid_to IS NULL FOR UPDATE;

  IF NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements(coalesce(previous.config_value->'versions', '[]'::jsonb)) item
    WHERE item->>'valid_from' = '2025-01-01'
  ) THEN
    candidate := jsonb_set(
      previous.config_value,
      '{versions}',
      jsonb_build_array(rgps_2025) || coalesce(previous.config_value->'versions', '[]'::jsonb),
      true
    );
    IF previous.valid_from >= registration_date THEN
      RAISE EXCEPTION 'A versão ativa de rgps_tables exige revisão da data de sucessão';
    END IF;
    UPDATE public.global_config SET valid_to = registration_date - 1 WHERE id = previous.id;
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
      VALUES ('rgps_tables', candidate, registration_date, NULL);
  END IF;

  -- 3. periculosidade_pay: padroniza URLs sem alterar alíquotas nem incidências.
  IF (SELECT count(*) FROM public.global_config WHERE config_key = 'periculosidade_pay' AND valid_to IS NULL) <> 1 THEN
    RAISE EXCEPTION 'Esperada uma configuração global ativa de periculosidade_pay';
  END IF;
  SELECT * INTO STRICT previous FROM public.global_config
    WHERE config_key = 'periculosidade_pay' AND valid_to IS NULL FOR UPDATE;

  candidate := jsonb_set(
    jsonb_set(previous.config_value, '{versions,0,source}', to_jsonb(clean_l8270_danger), true),
    '{versions,0,incomeTaxSource}', to_jsonb(clean_d9580), true
  );
  IF candidate IS DISTINCT FROM previous.config_value THEN
    IF previous.valid_from >= registration_date THEN
      RAISE EXCEPTION 'A versão ativa de periculosidade_pay exige revisão da data de sucessão';
    END IF;
    UPDATE public.global_config SET valid_to = registration_date - 1 WHERE id = previous.id;
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
      VALUES ('periculosidade_pay', candidate, registration_date, NULL);
  END IF;

  -- 4. penosidade_pay: limpa parâmetro ?sck=direto da URL do Decreto 9.580/2018.
  IF (SELECT count(*) FROM public.global_config WHERE config_key = 'penosidade_pay' AND valid_to IS NULL) <> 1 THEN
    RAISE EXCEPTION 'Esperada uma configuração global ativa de penosidade_pay';
  END IF;
  SELECT * INTO STRICT previous FROM public.global_config
    WHERE config_key = 'penosidade_pay' AND valid_to IS NULL FOR UPDATE;

  candidate := jsonb_set(previous.config_value, '{versions,0,incomeTaxSource}', to_jsonb(clean_d9580), true);
  IF candidate IS DISTINCT FROM previous.config_value THEN
    IF previous.valid_from >= registration_date THEN
      RAISE EXCEPTION 'A versão ativa de penosidade_pay exige revisão da data de sucessão';
    END IF;
    UPDATE public.global_config SET valid_to = registration_date - 1 WHERE id = previous.id;
    INSERT INTO public.global_config (config_key, config_value, valid_from, valid_to)
      VALUES ('penosidade_pay', candidate, registration_date, NULL);
  END IF;
END
$migration$;
