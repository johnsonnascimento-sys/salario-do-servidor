-- MPU: após a rejeição do Veto nº 17/2026 (17/12/2026), as parcelas de 8% de
-- 01/07/2027 e 01/07/2028 (Lei nº 15.373/2026, art. 1º, II e III) passam a ser
-- tratadas como certas nos cálculos, ainda que a publicação da promulgação não
-- esteja cadastrada. Os valores integrais de CC/CNE/FC das novas vigências são
-- derivados da tabela de 2025 com o percentual acumulado (1,08^2 e 1,08^3), mesmo
-- critério dos Anexos do PJU (conferir com os Anexos do MPU quando publicados).
begin;

do $$
declare
  migration_date date := date '2026-12-24';
  law_url text := 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/lei/L15373.htm';
  prev_row public.power_config%rowtype;
  next_val jsonb;
  versions jsonb;
  base_version jsonb;
  next_version jsonb;
  original_version jsonb;
  start_year int;
  k text;
  t text;
  act_id uuid;
  act_doc jsonb;
begin
  -- 1) Cronograma de reajustes
  perform pg_advisory_xact_lock(hashtext('MPU:adjustment_schedule'));
  select * into prev_row from public.power_config
   where power_name = 'MPU' and config_key = 'adjustment_schedule' and valid_to is null
   order by valid_from desc limit 1 for update;

  if found and prev_row.valid_from < migration_date then
    next_val := prev_row.config_value;
    foreach k in array array['2', '3'] loop
      if next_val->k->>'status' = 'projected' then
        next_val := jsonb_set(next_val, array[k], ((next_val->k) - 'veto_reference') || jsonb_build_object(
          'status', 'promulgated',
          'vetoed', false,
          'label', case k when '2' then 'Jul/2027 (+8%)' else 'Jul/2028 (+8%)' end,
          'status_review_version', '2026-12-24-veto17-rejected-treated-as-certain'
        ));
      end if;
    end loop;

    if next_val is distinct from prev_row.config_value then
      update public.power_config set valid_to = migration_date - 1 where id = prev_row.id;
      insert into public.power_config (power_name, config_key, config_value, valid_from, valid_to)
      values ('MPU', 'adjustment_schedule', next_val, migration_date, null);
    end if;
  end if;

  -- 2) Tabelas integrais de CC, CNE e FC para 07/2027 e 07/2028
  perform pg_advisory_xact_lock(hashtext('MPU:commission_rules'));
  select * into prev_row from public.power_config
   where power_name = 'MPU' and config_key = 'commission_rules' and valid_to is null
   order by valid_from desc limit 1 for update;

  if found and prev_row.valid_from < migration_date
     and not exists (select 1 from jsonb_array_elements(prev_row.config_value->'versions') v
                      where v->>'valid_from' >= '2027-07-01') then
    select v into base_version from jsonb_array_elements(prev_row.config_value->'versions') v
     where v->>'valid_from' = '2026-07-01';

    select v into original_version from jsonb_array_elements(prev_row.config_value->'versions') v
     where v->>'valid_from' = '2025-02-01';

    if base_version is not null and original_version is not null then
      select jsonb_agg(case when v->>'valid_from' = '2026-07-01'
                            then v || jsonb_build_object('valid_to', '2027-06-30') else v end
                       order by v->>'valid_from')
        into versions from jsonb_array_elements(prev_row.config_value->'versions') v;

      foreach start_year in array array[2027, 2028] loop
        next_version := base_version;
        foreach t in array array['cj_integral', 'fc'] loop
          next_version := jsonb_set(next_version, array[t], (
            select jsonb_object_agg(key, round(value::numeric * power(1.08::numeric, start_year - 2025), 2))
              from jsonb_each_text(original_version->t)
          ));
        end loop;
        next_version := next_version || jsonb_build_object(
          'valid_from', start_year || '-07-01',
          'valid_to', case when start_year = 2027 then '2028-06-30' end,
          'source', law_url
        );
        versions := versions || jsonb_build_array(next_version);
      end loop;

      update public.power_config set valid_to = migration_date - 1 where id = prev_row.id;
      insert into public.power_config (power_name, config_key, config_value, valid_from, valid_to)
      values ('MPU', 'commission_rules', jsonb_set(prev_row.config_value, array['versions'], versions),
              migration_date, null);
    end if;
  end if;

  -- 3) Ficha do veto em /admin/normas
  select id, document into act_id, act_doc from public.normative_acts
   where document->>'kind' = 'Veto' and document->>'number' = '17' and document->>'year' = '2026'
   for update;

  if act_id is not null and act_doc->>'checkedOn' is distinct from '2026-12-24' then
    act_doc := act_doc || jsonb_build_object(
      'checkedOn', '2026-12-24',
      'notes', 'Veto rejeitado pelo Congresso Nacional em 17/12/2026. A publicação da promulgação não está cadastrada; por decisão do projeto, as parcelas de 07/2027 e 07/2028 são tratadas como certas nos cálculos. CC/CNE/FC dessas vigências derivados da tabela de 2025 com o percentual acumulado.'
    );
    act_doc := jsonb_set(act_doc, '{applications,0}', (act_doc->'applications'->0) || jsonb_build_object(
      'rule', 'Parcelas de +8% (07/2027) e +8% (07/2028) aplicadas como certas após a rejeição do veto',
      'subject', 'Reajuste salarial',
      'impact', 'O simulador e o comparador aplicam as parcelas nas competências a partir de 07/2027 e 07/2028.',
      'evidence', 'power_config(MPU).adjustment_schedule[2..3] e commission_rules.versions'
    ));
    update public.normative_acts set document = act_doc, revision = revision + 1, updated_at = now()
     where id = act_id;
  end if;
end $$;

commit;
