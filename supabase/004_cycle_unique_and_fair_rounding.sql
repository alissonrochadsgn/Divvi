-- Divvi · Migração 004
-- 1) Garante unicidade de ciclo por household/ano/mês (permite upsert no app e
--    impede ciclos duplicados quando duas abas abrem o mesmo mês ao mesmo tempo).
-- 2) populate_cycle_from_grants passa a distribuir o resíduo de arredondamento:
--    R$ 20,00 ÷ 3 vira 6,66 + 6,67 + 6,67 (soma bate com o custo do serviço).
-- Aplicar via Supabase Dashboard → SQL Editor (uma vez).

-- 1) Unicidade do ciclo
create unique index if not exists cycles_household_year_month_key
  on public.cycles (household_id, year, month);

-- 2) Função com arredondamento justo
create or replace function public.populate_cycle_from_grants(p_cycle_id uuid)
returns int
language plpgsql
security invoker
set search_path = public, pg_catalog
as $$
declare
  v_household uuid;
  v_year int;
  v_month int;
  v_period_start date;
  v_period_end date;
  v_inserted int := 0;
begin
  select household_id, year, month into v_household, v_year, v_month
  from public.cycles where id = p_cycle_id;
  if v_household is null then
    raise exception 'Ciclo nao encontrado ou sem permissao';
  end if;

  v_period_start := make_date(v_year, v_month, 1);
  v_period_end := (v_period_start + interval '1 month')::date - 1;

  with active as (
    select g.*, s.monthly_cost
    from public.access_grants g
    join public.services s on s.id = g.service_id
    where g.household_id = v_household
      and g.starts_on <= v_period_end
      and (g.months is null
           or (g.starts_on + (g.months || ' months')::interval)::date > v_period_start)
  ),
  counted as (
    select a.*,
           count(*) over (partition by a.service_id) as cnt,
           row_number() over (partition by a.service_id order by a.created_at, a.id) as rn
    from active a
  ),
  priced as (
    select c.*,
           case
             when c.amount_override is not null then c.amount_override
             when c.monthly_cost is null or c.cnt = 0 then 0
             else round(c.monthly_cost / c.cnt, 2)
               -- o resíduo (positivo ou negativo) vai para a primeira cota do serviço
               + case when c.rn = 1
                      then c.monthly_cost - round(c.monthly_cost / c.cnt, 2) * c.cnt
                      else 0 end
           end as amount
    from counted c
  )
  insert into public.shares (cycle_id, service_id, participant_id, amount, paid)
  select p_cycle_id, p.service_id, p.participant_id, p.amount, false
  from priced p
  where not exists (
    select 1 from public.shares sh
    where sh.cycle_id = p_cycle_id
      and sh.service_id = p.service_id
      and sh.participant_id = p.participant_id
  );

  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

revoke execute on function public.populate_cycle_from_grants(uuid) from public, anon;
grant execute on function public.populate_cycle_from_grants(uuid) to authenticated;

notify pgrst, 'reload schema';
