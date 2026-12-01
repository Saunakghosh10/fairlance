-- RLS + trigger checks. Run by scripts/check-migrations.sh
\set ON_ERROR_STOP on
insert into auth.users (id, email, raw_user_meta_data) values
 ('aaaaaaaa-1111-4000-8000-000000000001','a@x.in','{"studio_name":"Pixel & Co. Studios!"}'),
 ('bbbbbbbb-2222-4000-8000-000000000002','b@x.in','{}');
select slug from public.studios order by slug;

set role authenticated;
select set_config('request.jwt.claim.sub','aaaaaaaa-1111-4000-8000-000000000001', false);
insert into public.projects (title, client_name, shoot_date, deal_value, advance_paid, category)
  values ('Sharma wedding','Riya & Arjun', current_date, 150000, 50000, 'Wedding') returning id \gset p_
insert into public.project_expenses (project_id, description, amount) values (:'p_id','Second shooter', 12000);
insert into public.recurring_overheads (name, monthly_cost) values ('Adobe CC', 1675);
insert into public.gear_assets (category, name, purchase_price, purchase_date) values ('Camera','Sony Alpha 7 IV', 240000, current_date - 100) returning id \gset g_
insert into public.gear_repairs (gear_id, cost) values (:'g_id', 3500);
insert into public.gear_availability (gear_id, vacant_date) values (:'g_id', current_date + 3);
insert into public.project_tasks (project_id, task_name) values (:'p_id','Cull photos'),(:'p_id','Edit reel'),(:'p_id','Deliver album');
update public.project_tasks set is_completed = true where task_name = 'Cull photos';
select progress_pct as "progress (expect 33)" from public.projects where id = :'p_id';
select balance_due as "balance before" from public.projects;
select advance_paid, balance_due as "balance after 20000" from public.record_payment(:'p_id', 20000);
select gross_revenue, active_shoot_costs, software_costs, depreciation, repair_costs, other_expenses, true_net_profit from public.current_month_profit_summary;
select count(*) as "catalog rows" from public.gear_catalog;
insert into public.feature_interest (feature) values ('rentals');

-- user B must see nothing of A's
select set_config('request.jwt.claim.sub','bbbbbbbb-2222-4000-8000-000000000002', false);
select (select count(*) from public.projects) as b_projects, (select count(*) from public.gear_assets) as b_gear,
       (select count(*) from public.project_tasks) as b_tasks, (select count(*) from public.current_month_profit_summary) as b_summary_rows;
\set ON_ERROR_STOP off
-- each of these must FAIL
insert into public.project_tasks (project_id, task_name) values (:'p_id','sneaky');
insert into public.gear_availability (gear_id, vacant_date) values (:'g_id', current_date);
select public.record_payment(:'p_id', 10);
update public.studios set kyc_status = 'verified';
reset role;
