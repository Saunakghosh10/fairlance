-- Run by scripts/rls-check.sh against a throwaway Postgres. Prints one PASS/FAIL line per check.
\set ON_ERROR_STOP on
\set A 'aaaaaaaa-1111-4000-8000-000000000001'
\set B 'bbbbbbbb-2222-4000-8000-000000000002'

-- ---------- test helpers ----------
create schema rls_test;
create table rls_test.ids (k text primary key, v uuid not null);
create function rls_test.id(key text) returns uuid language sql stable as $$ select v from rls_test.ids where k = key $$;
grant usage on schema rls_test to anon, authenticated;
grant select on rls_test.ids to anon, authenticated;
grant execute on function rls_test.id(text) to anon, authenticated;

-- Runs stmt as who ('A', 'B' or 'anon') with Supabase-style JWT claims.
-- want: 'some'    = runs and touches/returns at least one row
--       'none'    = returns/touches zero rows, or is refused
--       'blocked' = refused by RLS or by a missing grant
create function rls_test.check(label text, who text, stmt text, want text) returns text
language plpgsql as $$
declare n bigint := 0; err text; ok boolean; sub uuid;
begin
  sub := case who when 'A' then rls_test.id('userA') when 'B' then rls_test.id('userB') end;
  begin
    perform set_config('request.jwt.claims',
      case when sub is null then '{"role":"anon"}' else json_build_object('sub', sub, 'role', 'authenticated')::text end, true);
    perform set_config('role', case when sub is null then 'anon' else 'authenticated' end, true);
    execute stmt;
    get diagnostics n = row_count;
    raise exception 'rls_test_rollback';            -- undo any write; we only keep n
  exception when others then
    if sqlerrm <> 'rls_test_rollback' then err := sqlerrm; end if;
  end;
  ok := case want
    when 'some'    then err is null and n > 0
    when 'none'    then err is not null or n = 0
    when 'blocked' then err ~ '(row-level security|permission denied)'
  end;
  return case when ok then 'PASS  ' else 'FAIL  ' end || rpad(label, 62)
      || case when err is not null then ' (refused: ' || left(err, 70) || ')' else ' (' || n || ' rows)' end;
end $$;
grant execute on function rls_test.check(text, text, text, text) to anon, authenticated;

-- ---------- data: users A and B, each with one of everything ----------
insert into rls_test.ids values ('userA', :'A'), ('userB', :'B');
insert into auth.users (id, email, raw_user_meta_data) values
  (:'A', 'a@example.in', '{"studio_name":"Pixel & Co. Studios!"}'),
  (:'B', 'b@example.in', '{"studio_name":"Other Studio"}');

do $$
declare u record; pid uuid; gid uuid;
begin
  for u in select * from (values ('A', rls_test.id('userA')), ('B', rls_test.id('userB'))) t(tag, uid) loop
    insert into public.projects (user_id, title, client_name, shoot_date, deal_value, advance_paid, category)
      values (u.uid, 'Wedding ' || u.tag, 'Client ' || u.tag, current_date, 100000, 20000, 'Wedding') returning id into pid;
    insert into public.project_expenses (user_id, project_id, description, amount) values (u.uid, pid, 'Second shooter', 8000);
    insert into public.recurring_overheads (user_id, name, monthly_cost) values (u.uid, 'Adobe CC', 1675);
    insert into public.gear_assets (user_id, category, name, purchase_price, purchase_date)
      values (u.uid, 'Camera', 'Sony Alpha 7 IV', 240000, current_date - 100) returning id into gid;
    insert into public.gear_repairs (user_id, gear_id, cost) values (u.uid, gid, 3500);
    insert into public.gear_availability (user_id, gear_id, vacant_date) values (u.uid, gid, current_date + 3);
    insert into public.project_tasks (user_id, project_id, task_name) values (u.uid, pid, 'Cull photos');
    insert into public.feature_interest (user_id, feature) values (u.uid, 'rentals');
    insert into rls_test.ids values ('project' || u.tag, pid), ('gear' || u.tag, gid);
  end loop;
end $$;

-- Fingerprint of everything A owns, compared again at the end.
create function rls_test.a_fingerprint() returns text language sql as $$
  select md5(string_agg(j, '|' order by j)) from (
    select row_to_json(t)::text j from public.studios t where user_id = rls_test.id('userA') union all
    select row_to_json(t)::text from public.projects t where user_id = rls_test.id('userA') union all
    select row_to_json(t)::text from public.project_expenses t where user_id = rls_test.id('userA') union all
    select row_to_json(t)::text from public.recurring_overheads t where user_id = rls_test.id('userA') union all
    select row_to_json(t)::text from public.gear_assets t where user_id = rls_test.id('userA') union all
    select row_to_json(t)::text from public.gear_repairs t where user_id = rls_test.id('userA') union all
    select row_to_json(t)::text from public.gear_availability t where user_id = rls_test.id('userA') union all
    select row_to_json(t)::text from public.project_tasks t where user_id = rls_test.id('userA') union all
    select row_to_json(t)::text from public.feature_interest t where user_id = rls_test.id('userA')) x $$;
select rls_test.a_fingerprint() as fp_before \gset

-- ---------- the checks ----------
create table rls_test.cases (n serial, label text, who text, stmt text, want text);
\set uA '(select rls_test.id(''userA''))'
\set uB '(select rls_test.id(''userB''))'

-- Every user-owned table: A sees own rows (proves the test is real); B can't touch them.
insert into rls_test.cases (label, who, stmt, want)
select format(l, t), w, format(s, t, k), want from
  (values ('studios','user_id'), ('projects','title'), ('project_expenses','description'),
          ('recurring_overheads','name'), ('gear_assets','name'), ('gear_repairs','note'),
          ('gear_availability','vacant_date'), ('project_tasks','task_name'), ('feature_interest','feature')) tbl(t, k),
  lateral (values
    ('A reads own %s',            'A', 'select * from public.%s where user_id = ' || :'uA',                 'some'),
    ('B cannot read A''s %s',     'B', 'select * from public.%s where user_id = ' || :'uA',                 'none'),
    ('B cannot update A''s %s',   'B', 'update public.%s set %2$s = %2$s where user_id = ' || :'uA',        'none'),
    ('B cannot delete A''s %s',   'B', 'delete from public.%s where user_id = ' || :'uA',                   'none'),
    ('anon cannot read %s',       'anon', 'select * from public.%s',                                       'none')
  ) c(l, w, s, want)
where not (t = 'studios' and l like 'B cannot update%');   -- studios update done below (column grants)

insert into rls_test.cases (label, who, stmt, want) values
  -- studios: column-level update grant, so test with an allowed column
  ('B cannot update A''s studios', 'B', 'update public.studios set studio_name = ''hacked'' where user_id = ' || :'uA', 'none'),
  ('B cannot change own slug or KYC status', 'B', 'update public.studios set kyc_status = ''verified'' where user_id = ' || :'uB', 'blocked'),
  -- inserts stamped as A
  ('B cannot insert a studios row as A',            'B', format('insert into public.studios (user_id, slug) values (%s, ''x-a'')', :'uA'), 'blocked'),
  ('B cannot insert projects as A',                 'B', format('insert into public.projects (user_id, title) values (%s, ''x'')', :'uA'), 'blocked'),
  ('B cannot insert project_expenses as A',         'B', format('insert into public.project_expenses (user_id, project_id, description, amount) values (%s, rls_test.id(''projectA''), ''x'', 1)', :'uA'), 'blocked'),
  ('B cannot insert recurring_overheads as A',      'B', format('insert into public.recurring_overheads (user_id, name, monthly_cost) values (%s, ''x'', 1)', :'uA'), 'blocked'),
  ('B cannot insert gear_assets as A',              'B', format('insert into public.gear_assets (user_id, category, name) values (%s, ''Camera'', ''x'')', :'uA'), 'blocked'),
  ('B cannot insert gear_repairs as A',             'B', format('insert into public.gear_repairs (user_id, gear_id, cost) values (%s, rls_test.id(''gearA''), 1)', :'uA'), 'blocked'),
  ('B cannot insert gear_availability as A',        'B', format('insert into public.gear_availability (user_id, gear_id, vacant_date) values (%s, rls_test.id(''gearA''), current_date)', :'uA'), 'blocked'),
  ('B cannot insert project_tasks as A',            'B', format('insert into public.project_tasks (user_id, project_id, task_name) values (%s, rls_test.id(''projectA''), ''x'')', :'uA'), 'blocked'),
  ('B cannot insert feature_interest as A',         'B', format('insert into public.feature_interest (user_id, feature) values (%s, ''jobs'')', :'uA'), 'blocked'),
  -- own rows hung on A's parents
  ('B cannot add own expense to A''s project',      'B', 'insert into public.project_expenses (project_id, description, amount) values (rls_test.id(''projectA''), ''x'', 1)', 'blocked'),
  ('B cannot add own task to A''s project',         'B', 'insert into public.project_tasks (project_id, task_name) values (rls_test.id(''projectA''), ''x'')', 'blocked'),
  ('B cannot add own repair to A''s gear',          'B', 'insert into public.gear_repairs (gear_id, cost) values (rls_test.id(''gearA''), 1)', 'blocked'),
  ('B cannot add own free date to A''s gear',       'B', 'insert into public.gear_availability (gear_id, vacant_date) values (rls_test.id(''gearA''), current_date)', 'blocked'),
  -- moving own rows onto A
  ('B cannot hand own project over to A',           'B', format('update public.projects set user_id = %s where user_id = %s', :'uA', :'uB'), 'blocked'),
  ('B cannot move own task onto A''s project',      'B', format('update public.project_tasks set project_id = rls_test.id(''projectA'') where user_id = %s', :'uB'), 'blocked'),
  ('B cannot move own repair onto A''s gear',       'B', format('update public.gear_repairs set gear_id = rls_test.id(''gearA'') where user_id = %s', :'uB'), 'blocked'),
  -- payment function
  ('B cannot record a payment on A''s project',     'B', 'select public.record_payment(rls_test.id(''projectA''), 10)', 'none'),
  ('A can record a payment on own project',         'A', 'select public.record_payment(rls_test.id(''projectA''), 10)', 'some'),
  -- profit summary view
  ('A sees own row in profit summary',              'A', 'select * from public.current_month_profit_summary where user_id = ' || :'uA', 'some'),
  ('B cannot see A in profit summary',              'B', 'select * from public.current_month_profit_summary where user_id = ' || :'uA', 'none'),
  ('B sees only own row in profit summary',         'B', 'select * from public.current_month_profit_summary where user_id <> ' || :'uB', 'none'),
  -- anon
  ('anon can read gear_catalog',                    'anon', 'select * from public.gear_catalog', 'some'),
  ('anon cannot write gear_catalog',                'anon', 'insert into public.gear_catalog (category, standard_name) values (''Camera'', ''x'')', 'blocked'),
  ('B cannot write gear_catalog',                   'B',    'insert into public.gear_catalog (category, standard_name) values (''Camera'', ''x'')', 'blocked'),
  ('anon cannot read profit summary',               'anon', 'select * from public.current_month_profit_summary', 'none'),
  ('anon cannot insert projects',                   'anon', 'insert into public.projects (user_id, title) values (rls_test.id(''userA''), ''x'')', 'blocked'),
  ('anon cannot call record_payment',               'anon', 'select public.record_payment(rls_test.id(''projectA''), 10)', 'blocked');

select rls_test.check(label, who, stmt, want) from rls_test.cases order by n;

-- Anon can read nothing in public except gear_catalog (catches tables added later).
select case when count(*) = 0 then 'PASS  ' else 'FAIL  ' end
       || rpad('anon has no readable rows outside gear_catalog', 62)
       || coalesce(' (readable: ' || string_agg(rel, ', ') || ')', '')
from (
  select c.relname as rel
  from pg_class c join pg_namespace s on s.oid = c.relnamespace
  where s.nspname = 'public' and c.relkind in ('r','v') and c.relname <> 'gear_catalog'
    and rls_test.check('', 'anon', format('select * from public.%I', c.relname), 'some') like 'PASS%'
) x;

-- Every public table has RLS on.
select case when count(*) = 0 then 'PASS  ' else 'FAIL  ' end
       || rpad('RLS enabled on every public table', 62)
       || coalesce(' (missing: ' || string_agg(relname, ', ') || ')', '')
from pg_class c join pg_namespace s on s.oid = c.relnamespace
where s.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;

select case when rls_test.a_fingerprint() = :'fp_before' then 'PASS  ' else 'FAIL  ' end
       || rpad('A''s rows unchanged after all of B''s and anon''s attempts', 62);
