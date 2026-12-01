-- =====================================================================
-- BASELINE: Sayan's existing Fairlance schema, RECREATED FROM THE SPEC.
--
-- !!! TO BE MATCHED AGAINST SAYAN'S REAL SCHEMA !!!
-- This file was written without access to the live Supabase project.
-- Table and column names follow the 30 Nov 2026 handoff note. Before this
-- touches the real database, diff it against Sayan's SQL:
--   * If his tables already exist, DO NOT run this file there. Mark it as
--     applied (`supabase migration repair --status applied 20261201000000`)
--     and keep only the columns the later migrations depend on.
--   * Columns the app relies on are listed in docs/schema-assumptions.md.
-- =====================================================================

-- ---------- studios: one per user ----------
create table if not exists public.studios (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references auth.users (id) on delete cascade,
  studio_name text not null default '',
  slug        text not null unique,
  phone       text,
  upi_id      text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------- projects: one shoot / client job ----------
create table if not exists public.projects (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title              text not null,
  client_name        text not null default '',
  shoot_date         date,
  deal_value         numeric(12, 2) not null default 0 check (deal_value >= 0),
  advance_paid       numeric(12, 2) not null default 0 check (advance_paid >= 0),
  -- balance is always derived, so it can never drift from the two inputs
  balance_due        numeric(12, 2) generated always as (deal_value - advance_paid) stored,
  deliverable_status text not null default 'Not started',
  invoice_url        text,
  created_at         timestamptz not null default now()
);
create index if not exists projects_user_id_idx on public.projects (user_id);
create index if not exists projects_user_shoot_date_idx on public.projects (user_id, shoot_date);

-- ---------- project_expenses: direct shoot costs ----------
create table if not exists public.project_expenses (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id   uuid not null references public.projects (id) on delete cascade,
  description  text not null,
  amount       numeric(12, 2) not null check (amount >= 0),
  expense_date date not null default current_date,
  created_at   timestamptz not null default now()
);
create index if not exists project_expenses_user_date_idx on public.project_expenses (user_id, expense_date);
create index if not exists project_expenses_project_idx on public.project_expenses (project_id);

-- ---------- recurring_overheads: software, rent, subscriptions ----------
create table if not exists public.recurring_overheads (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name         text not null,
  category     text not null default 'software',
  monthly_cost numeric(12, 2) not null check (monthly_cost >= 0),
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);
create index if not exists recurring_overheads_user_idx on public.recurring_overheads (user_id);

-- ---------- gear_assets: owned equipment ----------
create table if not exists public.gear_assets (
  id                 uuid primary key default gen_random_uuid(),
  user_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category           text not null,
  name               text not null,
  purchase_price     numeric(12, 2) not null default 0 check (purchase_price >= 0),
  purchase_date      date,
  useful_life_months int not null default 60 check (useful_life_months > 0),
  created_at         timestamptz not null default now()
);
create index if not exists gear_assets_user_idx on public.gear_assets (user_id);

-- ---------- gear_repairs: private service / repair costs ----------
create table if not exists public.gear_repairs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  gear_id     uuid not null references public.gear_assets (id) on delete cascade,
  repair_date date not null default current_date,
  cost        numeric(12, 2) not null check (cost >= 0),
  note        text,
  created_at  timestamptz not null default now()
);
create index if not exists gear_repairs_user_date_idx on public.gear_repairs (user_id, repair_date);
create index if not exists gear_repairs_gear_idx on public.gear_repairs (gear_id);

-- ---------- RLS: every row belongs to exactly one user ----------
alter table public.studios             enable row level security;
alter table public.projects            enable row level security;
alter table public.project_expenses    enable row level security;
alter table public.recurring_overheads enable row level security;
alter table public.gear_assets         enable row level security;
alter table public.gear_repairs        enable row level security;

-- (select auth.uid()) is evaluated once per statement instead of per row.
create policy "studios: owner reads"   on public.studios for select to authenticated using (user_id = (select auth.uid()));
create policy "studios: owner updates" on public.studios for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
-- inserts come from the signup trigger (security definer); no direct insert policy.

create policy "projects: owner all" on public.projects for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "project_expenses: owner all" on public.project_expenses for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid()))
  );

create policy "recurring_overheads: owner all" on public.recurring_overheads for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "gear_assets: owner all" on public.gear_assets for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "gear_repairs: owner all" on public.gear_repairs for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.gear_assets g where g.id = gear_id and g.user_id = (select auth.uid()))
  );

-- ---------- current_month_profit_summary ----------
-- security_invoker = on: the view runs with the caller's rights, so the RLS
-- policies above decide which rows feed it. One row per studio.
--
-- Definitions (also mirrored in src/lib/data/summary.ts for the mock layer):
--   gross_revenue      = deal_value of projects shot this month
--   active_shoot_costs = project_expenses dated this month
--   software_costs     = active recurring_overheads (monthly)
--   depreciation       = purchase_price / useful_life_months, for gear still inside its life
--   repair_costs       = gear_repairs dated this month
--   true_net_profit    = gross_revenue - active_shoot_costs - other_expenses
create or replace view public.current_month_profit_summary
with (security_invoker = on) as
with bounds as (
  select date_trunc('month', current_date)::date as m_start,
         (date_trunc('month', current_date) + interval '1 month')::date as m_end
),
rev as (
  select p.user_id, sum(p.deal_value) as gross_revenue, sum(p.advance_paid) as amount_received, count(*) as project_count
  from public.projects p, bounds b
  where coalesce(p.shoot_date, p.created_at::date) >= b.m_start and coalesce(p.shoot_date, p.created_at::date) < b.m_end
  group by p.user_id
),
shoot as (
  select e.user_id, sum(e.amount) as active_shoot_costs
  from public.project_expenses e, bounds b
  where e.expense_date >= b.m_start and e.expense_date < b.m_end
  group by e.user_id
),
soft as (
  select o.user_id, sum(o.monthly_cost) as software_costs
  from public.recurring_overheads o
  where o.is_active
  group by o.user_id
),
dep as (
  select g.user_id, sum(round(g.purchase_price / g.useful_life_months, 2)) as depreciation
  from public.gear_assets g, bounds b
  where g.purchase_date is null
     or (g.purchase_date < b.m_end and g.purchase_date + make_interval(months => g.useful_life_months) > b.m_start)
  group by g.user_id
),
rep as (
  select r.user_id, sum(r.cost) as repair_costs
  from public.gear_repairs r, bounds b
  where r.repair_date >= b.m_start and r.repair_date < b.m_end
  group by r.user_id
)
select
  s.user_id,
  (select m_start from bounds)                                   as month_start,
  coalesce(rev.gross_revenue, 0)::numeric(12, 2)                 as gross_revenue,
  coalesce(rev.amount_received, 0)::numeric(12, 2)               as amount_received,
  coalesce(rev.project_count, 0)::int                            as project_count,
  coalesce(shoot.active_shoot_costs, 0)::numeric(12, 2)          as active_shoot_costs,
  coalesce(soft.software_costs, 0)::numeric(12, 2)               as software_costs,
  coalesce(dep.depreciation, 0)::numeric(12, 2)                  as depreciation,
  coalesce(rep.repair_costs, 0)::numeric(12, 2)                  as repair_costs,
  (coalesce(soft.software_costs, 0) + coalesce(dep.depreciation, 0) + coalesce(rep.repair_costs, 0))::numeric(12, 2)
                                                                 as other_expenses,
  (coalesce(rev.gross_revenue, 0) - coalesce(shoot.active_shoot_costs, 0)
     - coalesce(soft.software_costs, 0) - coalesce(dep.depreciation, 0) - coalesce(rep.repair_costs, 0))::numeric(12, 2)
                                                                 as true_net_profit
from public.studios s
left join rev   on rev.user_id   = s.user_id
left join shoot on shoot.user_id = s.user_id
left join soft  on soft.user_id  = s.user_id
left join dep   on dep.user_id   = s.user_id
left join rep   on rep.user_id   = s.user_id;

grant select on public.current_month_profit_summary to authenticated;
