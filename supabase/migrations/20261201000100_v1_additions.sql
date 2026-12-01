-- =====================================================================
-- Fairlance v1 additions (new work, safe to run on top of Sayan's schema
-- once the baseline file has been matched).
-- =====================================================================

-- ---------- studios: profile fields ----------
alter table public.studios
  add column if not exists avatar_url             text,
  add column if not exists address                text,
  add column if not exists blood_group            text,
  add column if not exists emergency_contact      text,
  add column if not exists is_professional_studio boolean not null default false,
  add column if not exists gst_number             text,
  -- "Not GST Registered (Under ₹20L)" bypass. Not in the handoff list, but the
  -- checkbox needs somewhere to live. Flagged in docs/schema-assumptions.md.
  add column if not exists gst_not_registered     boolean not null default false,
  add column if not exists kyc_status             text not null default 'not_started';

alter table public.studios
  add constraint studios_blood_group_chk
    check (blood_group is null or blood_group in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  add constraint studios_gst_format_chk
    check (gst_number is null or gst_number ~ '^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$'),
  add constraint studios_kyc_status_chk
    check (kyc_status in ('not_started','pending','verified','rejected'));

-- Users can edit their profile but not their slug, owner or KYC status.
-- (A column-level revoke does nothing while a table-level grant exists, so
-- swap the table grant for an explicit column list.)
revoke update on public.studios from authenticated, anon;
grant update (studio_name, phone, upi_id, avatar_url, address, blood_group, emergency_contact,
              is_professional_studio, gst_number, gst_not_registered, updated_at)
  on public.studios to authenticated;

-- ---------- projects: category, deadline, progress ----------
alter table public.projects
  add column if not exists category      text,
  add column if not exists deadline      date,
  add column if not exists progress_pct  int not null default 0,
  add column if not exists client_phone  text,
  -- quotations are stored apart from invoices so one never overwrites the other
  add column if not exists quotation_url text;

alter table public.projects
  add constraint projects_category_chk
    check (category is null or category in ('Wedding','Commercial','Brand-Product','Event')),
  add constraint projects_progress_chk check (progress_pct between 0 and 100),
  add constraint projects_paid_not_over_chk check (advance_paid <= deal_value);

-- ---------- gear_catalog: public list of standard gear names ----------
create table if not exists public.gear_catalog (
  id            bigint generated always as identity primary key,
  category      text not null check (category in ('Camera','Lens','Drone','Lights','Gimbals','Action Camera','Other Items')),
  standard_name text not null unique
);
create index if not exists gear_catalog_category_idx on public.gear_catalog (category);

alter table public.gear_catalog enable row level security;
create policy "gear_catalog: anyone reads" on public.gear_catalog for select to anon, authenticated using (true);

-- ---------- gear_availability: vacant dates per gear item ----------
create table if not exists public.gear_availability (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  gear_id     uuid not null references public.gear_assets (id) on delete cascade,
  vacant_date date not null,
  created_at  timestamptz not null default now(),
  unique (gear_id, vacant_date)
);
create index if not exists gear_availability_user_idx on public.gear_availability (user_id);

alter table public.gear_availability enable row level security;
create policy "gear_availability: owner all" on public.gear_availability for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.gear_assets g where g.id = gear_id and g.user_id = (select auth.uid()))
  );

-- ---------- project_tasks: per-project to-do checklist ----------
create table if not exists public.project_tasks (
  id           uuid primary key default gen_random_uuid(),
  project_id   uuid not null references public.projects (id) on delete cascade,
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  task_name    text not null check (length(task_name) between 1 and 200),
  is_completed boolean not null default false,
  created_at   timestamptz not null default now()
);
create index if not exists project_tasks_project_idx on public.project_tasks (project_id);
create index if not exists project_tasks_user_idx on public.project_tasks (user_id);

alter table public.project_tasks enable row level security;
create policy "project_tasks: owner all" on public.project_tasks for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.projects p where p.id = project_id and p.user_id = (select auth.uid()))
  );

-- progress_pct = round(completed / total * 100), kept in sync by the database
-- so every client (web, FastAPI, SQL editor) gets the same number.
create or replace function public.sync_project_progress()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  pid uuid := coalesce(new.project_id, old.project_id);
begin
  update public.projects p
     set progress_pct = coalesce((
           select round(100.0 * count(*) filter (where t.is_completed) / nullif(count(*), 0))::int
             from public.project_tasks t
            where t.project_id = pid), 0)
   where p.id = pid;
  return null;
end;
$$;

drop trigger if exists project_tasks_progress on public.project_tasks;
create trigger project_tasks_progress
  after insert or update of is_completed or delete on public.project_tasks
  for each row execute function public.sync_project_progress();

-- ---------- feature_interest: taps on "Coming soon" nav items ----------
create table if not exists public.feature_interest (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  feature    text not null check (feature in ('rentals','jobs','chat','explore','kyc')),
  created_at timestamptz not null default now()
);
create index if not exists feature_interest_feature_idx on public.feature_interest (feature, created_at);

alter table public.feature_interest enable row level security;
create policy "feature_interest: owner inserts" on public.feature_interest for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "feature_interest: owner reads" on public.feature_interest for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------- record_payment: atomic "+ Record a Payment" ----------
-- Adds to advance_paid in one statement (no read-modify-write race); the
-- generated balance_due column recalculates itself. Runs as the caller, so RLS
-- still applies: you can only pay into your own project.
create or replace function public.record_payment(p_project_id uuid, p_amount numeric)
returns public.projects
language plpgsql
security invoker
set search_path = ''
as $$
declare
  result public.projects;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment must be more than zero' using errcode = '22023';
  end if;

  update public.projects
     set advance_paid = advance_paid + p_amount
   where id = p_project_id
  returning * into result;

  if result.id is null then
    raise exception 'Project not found' using errcode = 'P0002';
  end if;
  return result;
end;
$$;

revoke execute on function public.record_payment(uuid, numeric) from public, anon;
grant execute on function public.record_payment(uuid, numeric) to authenticated;

-- ---------- signup: create the studio row with an automatic slug ----------
-- slug = cleaned studio name + '-' + first 6 characters of user_id
create or replace function public.slugify(value text)
returns text
language sql
immutable
set search_path = ''
as $$
  select coalesce(nullif(trim(both '-' from regexp_replace(lower(coalesce(value, '')), '[^a-z0-9]+', '-', 'g')), ''), 'studio');
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  name text := coalesce(nullif(trim(new.raw_user_meta_data ->> 'studio_name'), ''),
                        nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
                        split_part(new.email, '@', 1));
begin
  insert into public.studios (user_id, studio_name, slug)
  values (new.id, name, left(public.slugify(name), 40) || '-' || left(new.id::text, 6))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- storage buckets ----------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true), ('invoices', 'invoices', true)
on conflict (id) do nothing;

-- Files live under "<user_id>/..." so the first folder proves ownership.
create policy "avatars: owner writes" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatars: owner updates" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "invoices: owner writes" on storage.objects for insert to authenticated
  with check (bucket_id = 'invoices' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "invoices: owner updates" on storage.objects for update to authenticated
  using (bucket_id = 'invoices' and (storage.foldername(name))[1] = (select auth.uid())::text);
-- upsert (overwrite) needs to see the existing object first
create policy "avatars: owner reads" on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "invoices: owner reads" on storage.objects for select to authenticated
  using (bucket_id = 'invoices' and (storage.foldername(name))[1] = (select auth.uid())::text);
