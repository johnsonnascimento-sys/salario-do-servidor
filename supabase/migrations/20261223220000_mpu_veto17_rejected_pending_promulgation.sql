-- MPU: o Congresso Nacional rejeitou o Veto Parcial nº 17/2026 em 17/12/2026.
-- As parcelas de 8% de 01/07/2027 e 01/07/2028 (Lei nº 15.373/2026) aguardam
-- promulgação: passam de "vetadas" para "previstas" (projected). Quando a
-- promulgação for publicada, uma nova versão deve marcá-las como promulgated.
-- Fonte: https://www12.senado.leg.br/noticias/materias/2026/12/17/congresso-derruba-vetos-a-reajustes-de-servidores-da-justica-mpu-senado-e-tcu
begin;

do $$
declare
  migration_date date := date '2026-12-23';
  source_url text := 'https://www12.senado.leg.br/noticias/materias/2026/12/17/congresso-derruba-vetos-a-reajustes-de-servidores-da-justica-mpu-senado-e-tcu';
  prev_row public.power_config%rowtype;
  next_val jsonb;
  k text;
  veto_id uuid;
  veto_app jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('MPU:adjustment_schedule'));
  select * into prev_row
    from public.power_config
   where power_name = 'MPU'
     and config_key = 'adjustment_schedule'
     and valid_to is null
   order by valid_from desc
   limit 1
   for update;

  if found and prev_row.valid_from < migration_date then
    next_val := prev_row.config_value;
    foreach k in array array['2', '3'] loop
      if next_val->k->>'status' = 'vetoed' then
        next_val := jsonb_set(next_val, array[k], (next_val->k) || jsonb_build_object(
          'status', 'projected',
          'vetoed', false,
          'label', case k when '2' then 'Jul/2027' else 'Jul/2028' end || ' (+8% · aguardando promulgação)',
          'veto_reference', 'Veto nº 17/2026 rejeitado em 17/12/2026 — aguardando promulgação',
          'status_source', source_url
        ));
      end if;
    end loop;

    if next_val is distinct from prev_row.config_value then
      update public.power_config set valid_to = migration_date - 1 where id = prev_row.id;
      insert into public.power_config (power_name, config_key, config_value, valid_from, valid_to)
      values ('MPU', 'adjustment_schedule', next_val, migration_date, null);
    end if;
  end if;

  -- Ficha do veto em /admin/normas
  select id, document->'applications'->0 into veto_id, veto_app
    from public.normative_acts
   where document->>'kind' = 'Veto' and document->>'number' = '17' and document->>'year' = '2026'
   for update;

  if veto_id is not null and veto_app is not null then
    veto_app := veto_app || jsonb_build_object(
      'rule', 'Parcelas de +8% (07/2027) e +8% (07/2028) previstas, aguardando promulgação após a rejeição do veto',
      'impact', 'O simulador e o comparador as apresentam como projeção de reajuste; passam a vigentes somente após a promulgação ser cadastrada.',
      'evidence', 'power_config(MPU).adjustment_schedule[2..3] (status = projected)'
    );
    update public.normative_acts
       set document = jsonb_set(
             document || jsonb_build_object(
               'notes', 'Veto rejeitado pelo Congresso Nacional em 17/12/2026; incisos II e III do caput do art. 1º aguardam promulgação. ' || source_url,
               'checkedOn', '2026-12-23'
             ),
             '{applications,0}', veto_app
           ),
           revision = revision + 1,
           updated_at = now()
     where id = veto_id
       and position('Veto rejeitado' in coalesce(document->>'notes', '')) = 0;
  end if;
end $$;

commit;
