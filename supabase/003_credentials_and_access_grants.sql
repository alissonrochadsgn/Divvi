-- Divvi · Migração 003
-- Credenciais por serviço + tabela access_grants + função populate_cycle_from_grants.
-- Aplicar via Supabase Dashboard → SQL Editor (uma vez).

-- 1) Credenciais e custo do serviço
alter table public.services
  add column if not exists login_email text,
  add column if not exists login_password text,
  add column if not exists monthly_cost numeric(10,2),
  add column if not exists max_slots int;

-- 2) Concessões de acesso: pessoa <-> serviço com duração opcional (months null = indefinido)
create table if not exists public.access_grants (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  service_id uuid not null references public.services(id) on delete cascade,
  participant_id uuid not null references public.participants(id) on delete cascade,
  starts_on date not null default (current_date),
  months int,
  amount_override numeric(10,2),
  notes text,
  created_at timestamptz not null default now(),
  unique (service_id, participant_id, starts_on)
);

alter table public.access_grants enable row level security;

drop policy if exists "access_grants_member_all" on public.access_grants;
create policy "access_grants_member_all" on public.access_grants
  for all to authenticated
  using (public.user_owns_household(household_id))
  with check (public.user_owns_household(household_id));

create index if not exists access_grants_service_idx on public.access_grants (service_id);
create index if not exists access_grants_participant_idx on public.access_grants (participant_id);

grant select, insert, update, delete on public.access_grants to authenticated;

-- 3) Função que gera shares do ciclo a partir dos access_grants ativos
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

  insert into public.shares (cycle_id, service_id, participant_id, amount, paid)
  select
    p_cycle_id,
    g.service_id,
    g.participant_id,
    coalesce(
      g.amount_override,
      case when s.monthly_cost is not null and nullif(slots.cnt, 0) is not null
           then round(s.monthly_cost / slots.cnt, 2)
           else 0 end
    ) as amount,
    false
  from public.access_grants g
  join public.services s on s.id = g.service_id
  join lateral (
    select count(*)::int as cnt
    from public.access_grants g2
    where g2.service_id = g.service_id
      and g2.starts_on <= v_period_end
      and (g2.months is null
           or (g2.starts_on + (g2.months || ' months')::interval)::date > v_period_start)
  ) slots on true
  where g.household_id = v_household
    and g.starts_on <= v_period_end
    and (g.months is null
         or (g.starts_on + (g.months || ' months')::interval)::date > v_period_start)
    and not exists (
      select 1 from public.shares sh
      where sh.cycle_id = p_cycle_id
        and sh.service_id = g.service_id
        and sh.participant_id = g.participant_id
    );

  get diagnostics v_inserted = row_count;
  return v_inserted;
end;
$$;

revoke execute on function public.populate_cycle_from_grants(uuid) from public, anon;
grant execute on function public.populate_cycle_from_grants(uuid) to authenticated;

notify pgrst, 'reload schema';
