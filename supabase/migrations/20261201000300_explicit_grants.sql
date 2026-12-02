-- =====================================================================
-- Explicit table grants.
-- Newer Supabase projects no longer grant SELECT/INSERT/UPDATE/DELETE on new
-- public tables to anon/authenticated automatically, so the app got
-- "permission denied" until these grants existed. RLS still decides WHICH
-- rows each user sees; these grants only decide WHICH actions are possible.
-- TRUNCATE ignores RLS, so it is taken away from both API roles.
-- Safe to re-run.
-- =====================================================================

revoke truncate, trigger, references on all tables in schema public from anon, authenticated;

-- signed-in users: full CRUD on their own rows (RLS-limited)
grant select, insert, update, delete on
  public.projects,
  public.project_expenses,
  public.recurring_overheads,
  public.gear_assets,
  public.gear_repairs,
  public.gear_availability,
  public.project_tasks
to authenticated;

-- studio row: read; column-limited update granted in v1_additions; insert via signup trigger
grant select on public.studios to authenticated;

-- "Coming soon" taps: log and read back own picks only
grant select, insert on public.feature_interest to authenticated;

-- public reference data and the profit view
grant select on public.gear_catalog to anon, authenticated;
grant select on public.current_month_profit_summary to authenticated;

-- The signup trigger function runs as owner; nobody should call it as an RPC.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
