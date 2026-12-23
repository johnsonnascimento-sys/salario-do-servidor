-- Cadastra o cargo Auxiliar Judiciário no PJU (Lei nº 11.416/2006, Anexo II,
-- valores-base de 01/02/2025 conforme Lei nº 14.523/2023) e promulga as
-- parcelas de 01/07/2027 (+8%) e 01/07/2028 (+8%) da Lei nº 15.293/2025
-- decorrentes da rejeição do Veto Parcial nº 45/2025 pelo Congresso Nacional
-- (promulgação em 21/12/2026).
--
-- Fonte oficial (Veto nº 45/2025 rejeitado / Lei nº 15.293/2025):
-- https://legis.senado.gov.br/sdleg-getter/documento/download/8bc0d0f5-133c-4ac3-9a20-e7674db741ef?ts=1797968044108&rendition_principal=S&disposition=inline
begin;

do $$
declare
  migration_date date := date '2026-12-23';
  veto_url text := 'https://legis.senado.gov.br/sdleg-getter/documento/download/8bc0d0f5-133c-4ac3-9a20-e7674db741ef?ts=1797968044108&rendition_principal=S&disposition=inline';
  lei_14523_source text := 'Lei nº 14.523/2023, art. 1º, III; tabela oficial do CJF, Analista Judiciário C13. https://www.cjf.jus.br/cjf/unidades/gestao-de-pessoas/tabelas-de-remuneracao/servidores/2025/tabela-de-remuneracao-de-servidores-1/%40%40download/arquivo';
  lei_15293_source text := 'Lei nº 15.293/2025, Anexo I (Anexo II da Lei nº 11.416/2006). https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/l15293.htm';
  veto45_c13_source text := 'Lei nº 15.293/2025, partes vetadas rejeitadas (Veto Parcial nº 45/2025), promulgado em 21/12/2026. ' || veto_url;
  auxiliar_base jsonb := '{
    "A1": 1933.15,
    "A2": 2020.14,
    "A3": 2111.05,
    "A4": 2231.38,
    "A5": 2331.80,
    "B6": 2436.73,
    "B7": 2546.38,
    "B8": 2660.96,
    "B9": 2812.64,
    "B10": 2939.22,
    "C11": 3071.48,
    "C12": 3209.70,
    "C13": 3354.11
  }'::jsonb;
  prev_row public.power_config%rowtype;
  next_val jsonb;
  entry jsonb;
  k text;
  existing_versions jsonb;
  filtered_versions jsonb;
begin
  -- 1) salary_bases: preservar analista/tecnico/funcoes e adicionar auxiliar
  perform pg_advisory_xact_lock(hashtext('PJU:salary_bases'));
  select * into prev_row
    from public.power_config
   where power_name = 'PJU'
     and config_key = 'salary_bases'
     and valid_to is null
   order by valid_from desc
   limit 1
   for update;

  if found and prev_row.valid_from < migration_date and not (prev_row.config_value ? 'auxiliar') then
    next_val := prev_row.config_value || jsonb_build_object('auxiliar', auxiliar_base);
    update public.power_config set valid_to = migration_date - 1 where id = prev_row.id;
    insert into public.power_config (power_name, config_key, config_value, valid_from, valid_to)
    values ('PJU', 'salary_bases', next_val, migration_date, null);
  end if;

  -- 2) career_catalog: incluir "auxiliar": "Auxiliar" em cargo_labels
  perform pg_advisory_xact_lock(hashtext('PJU:career_catalog'));
  select * into prev_row
    from public.power_config
   where power_name = 'PJU'
     and config_key = 'career_catalog'
     and valid_to is null
   order by valid_from desc
   limit 1
   for update;

  if found and prev_row.valid_from < migration_date and coalesce(prev_row.config_value->'cargo_labels'->>'auxiliar', '') = '' then
    next_val := jsonb_set(
      prev_row.config_value,
      array['cargo_labels'],
      coalesce(prev_row.config_value->'cargo_labels', '{}'::jsonb) || jsonb_build_object('auxiliar', 'Auxiliar'),
      true
    );
    update public.power_config set valid_to = migration_date - 1 where id = prev_row.id;
    insert into public.power_config (power_name, config_key, config_value, valid_from, valid_to)
    values ('PJU', 'career_catalog', next_val, migration_date, null);
  end if;

  -- 3) adjustment_schedule: promulgar parcelas 3 (2027-07-01) e 4 (2028-07-01)
  perform pg_advisory_xact_lock(hashtext('PJU:adjustment_schedule'));
  select * into prev_row
    from public.power_config
   where power_name = 'PJU'
     and config_key = 'adjustment_schedule'
     and valid_to is null
   order by valid_from desc
   limit 1
   for update;

  if found and prev_row.valid_from < migration_date then
    next_val := prev_row.config_value;
    if (next_val ? '3' and (next_val->'3'->>'status_review_version') is distinct from '2026-12-23-veto45-promulgated')
       or (next_val ? '4' and (next_val->'4'->>'status_review_version') is distinct from '2026-12-23-veto45-promulgated') then
      foreach k in array array['3', '4'] loop
        if next_val ? k then
          entry := ((next_val->k) - 'veto_reference') || jsonb_build_object(
            'status', 'promulgated',
            'vetoed', false,
            'reviewRequired', false,
            'status_review_version', '2026-12-23-veto45-promulgated',
            'status_source', veto_url
          );
          next_val := jsonb_set(next_val, array[k], entry, true);
        end if;
      end loop;
      update public.power_config set valid_to = migration_date - 1 where id = prev_row.id;
      insert into public.power_config (power_name, config_key, config_value, valid_from, valid_to)
      values ('PJU', 'adjustment_schedule', next_val, migration_date, null);
    end if;
  end if;

  -- 4) dailies_rules: equiparar auxiliar ao tecnico (45% / R$ 660,13 na base PJU)
  perform pg_advisory_xact_lock(hashtext('PJU:dailies_rules'));
  select * into prev_row
    from public.power_config
   where power_name = 'PJU'
     and config_key = 'dailies_rules'
     and valid_to is null
   order by valid_from desc
   limit 1
   for update;

  if found and prev_row.valid_from < migration_date and (
    not (coalesce(prev_row.config_value->'rates', '{}'::jsonb) ? 'auxiliar')
    or not (coalesce(prev_row.config_value->'derived_from_minister'->'rates_percentages', '{}'::jsonb) ? 'auxiliar')
  ) then
    next_val := prev_row.config_value;
    if next_val ? 'rates' then
      next_val := jsonb_set(
        next_val,
        array['rates'],
        (next_val->'rates') || jsonb_build_object('auxiliar', 660.13),
        true
      );
    end if;
    if next_val ? 'derived_from_minister' and (next_val->'derived_from_minister') ? 'rates_percentages' then
      next_val := jsonb_set(
        next_val,
        array['derived_from_minister', 'rates_percentages'],
        (next_val->'derived_from_minister'->'rates_percentages') || jsonb_build_object('auxiliar', 0.45),
        true
      );
    end if;
    update public.power_config set valid_to = migration_date - 1 where id = prev_row.id;
    insert into public.power_config (power_name, config_key, config_value, valid_from, valid_to)
    values ('PJU', 'dailies_rules', next_val, migration_date, null);
  end if;

  -- 5) analyst_c13_salary: incluir 2027-07-01 e 2028-07-01 promulgados
  perform pg_advisory_xact_lock(hashtext('PJU:analyst_c13_salary'));
  select * into prev_row
    from public.power_config
   where power_name = 'PJU'
     and config_key = 'analyst_c13_salary'
     and valid_to is null
   order by valid_from desc
   limit 1
   for update;

  if found and prev_row.valid_from < migration_date then
    existing_versions := coalesce(prev_row.config_value->'versions', '[]'::jsonb);
    if not exists (
      select 1
        from jsonb_array_elements(existing_versions) as elem
       where elem->>'valid_from' = '2027-07-01'
    ) then
      next_val := prev_row.config_value || jsonb_build_object(
        'versions',
        jsonb_build_array(
          jsonb_build_object(
            'valid_from', '2025-02-01',
            'valid_to', '2026-06-30',
            'amount', 9292.14,
            'source', lei_14523_source
          ),
          jsonb_build_object(
            'valid_from', '2026-07-01',
            'valid_to', '2027-06-30',
            'amount', 10035.51,
            'source', lei_15293_source
          ),
          jsonb_build_object(
            'valid_from', '2027-07-01',
            'valid_to', '2028-06-30',
            'amount', 10838.35,
            'source', veto45_c13_source
          ),
          jsonb_build_object(
            'valid_from', '2028-07-01',
            'valid_to', null,
            'amount', 11705.42,
            'source', veto45_c13_source
          )
        )
      );
      update public.power_config set valid_to = migration_date - 1 where id = prev_row.id;
      insert into public.power_config (power_name, config_key, config_value, valid_from, valid_to)
      values ('PJU', 'analyst_c13_salary', next_val, migration_date, null);
    end if;
  end if;

  -- 6) commission_rules: encerrar 2026-07-01 em 2027-06-30 e adicionar 2027/2028
  perform pg_advisory_xact_lock(hashtext('PJU:commission_rules'));
  select * into prev_row
    from public.power_config
   where power_name = 'PJU'
     and config_key = 'commission_rules'
     and valid_to is null
   order by valid_from desc
   limit 1
   for update;

  if found and prev_row.valid_from < migration_date then
    existing_versions := coalesce(prev_row.config_value->'versions', '[]'::jsonb);
    if not exists (
      select 1
        from jsonb_array_elements(existing_versions) as elem
       where elem->>'valid_from' = '2027-07-01'
    ) then
      select coalesce(jsonb_agg(
        case
          when elem->>'valid_from' = '2026-07-01' and elem->'valid_to' = 'null'::jsonb
            then elem || jsonb_build_object('valid_to', '2027-06-30')
          else elem
        end
        order by elem->>'valid_from'
      ), '[]'::jsonb)
        into filtered_versions
        from jsonb_array_elements(existing_versions) as elem;

      filtered_versions := filtered_versions || jsonb_build_array(
        jsonb_build_object(
          'valid_from', '2027-07-01',
          'valid_to', '2028-06-30',
          'cj_option_rate', 0.65,
          'cj_integral', jsonb_build_object(
            'cj1', 12819.60,
            'cj2', 15832.49,
            'cj3', 17998.35,
            'cj4', 20317.96
          ),
          'fc', jsonb_build_object(
            'fc1', 1417.57,
            'fc2', 1648.29,
            'fc3', 1918.16,
            'fc4', 2698.20,
            'fc5', 3105.03,
            'fc6', 4273.35
          ),
          'source', veto_url
        ),
        jsonb_build_object(
          'valid_from', '2028-07-01',
          'valid_to', null,
          'cj_option_rate', 0.65,
          'cj_integral', jsonb_build_object(
            'cj1', 13845.17,
            'cj2', 17099.09,
            'cj3', 19438.21,
            'cj4', 21943.40
          ),
          'fc', jsonb_build_object(
            'fc1', 1530.98,
            'fc2', 1780.15,
            'fc3', 2071.61,
            'fc4', 2914.05,
            'fc5', 3353.43,
            'fc6', 4615.22
          ),
          'source', veto_url
        )
      );

      next_val := jsonb_set(prev_row.config_value, array['versions'], filtered_versions, true);
      update public.power_config set valid_to = migration_date - 1 where id = prev_row.id;
      insert into public.power_config (power_name, config_key, config_value, valid_from, valid_to)
      values ('PJU', 'commission_rules', next_val, migration_date, null);
    end if;
  end if;
end $$;

commit;
