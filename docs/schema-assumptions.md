# Schema assumptions (check against Sayan's real SQL)

The app was built without access to the live Supabase project. `supabase/migrations/20261201000000_baseline_sayan_schema.sql`
re-creates Sayan's six tables and the `current_month_profit_summary` view from his 30 Nov 2026 handoff. **Before running
anything against the real database, diff that file against his SQL.** Apply only `20261201000100_v1_additions.sql`
to the real project, and only after the diff.

## Columns the app reads from Sayan's tables

| Table | Columns used |
|---|---|
| studios | id, user_id, studio_name, slug, phone, upi_id |
| projects | id, user_id, title, client_name, shoot_date, deal_value, advance_paid, balance_due (generated), invoice_url, created_at |
| project_expenses | id, user_id, project_id, description, amount, expense_date |
| recurring_overheads | id, user_id, name, monthly_cost, is_active |
| gear_assets | id, user_id, category, name, purchase_price, purchase_date, useful_life_months |
| gear_repairs | id, user_id, gear_id, repair_date, cost, note |
| current_month_profit_summary (view, security_invoker = on) | month_start, gross_revenue, amount_received, project_count, active_shoot_costs, software_costs, depreciation, repair_costs, other_expenses, true_net_profit |

If a name differs (for example `amount` vs `cost`), change it in `src/lib/data/supabase-repo.ts` only. The rest of the app goes through the `Repo` interface.

## What the v1 migration adds

- **studios:** avatar_url, address, blood_group, emergency_contact, is_professional_studio, gst_number (GSTIN format check),
  gst_not_registered, kyc_status (users can't update it; column grants only). No Aadhaar column (DPDP; comes in v2).
- **projects:** category, deadline, client_phone, deliverable_status, progress_pct (kept in sync by a trigger), quotation_url.
- **New tables (RLS on, owner-only):** project_tasks, gear_availability (free dates for rentals), feature_interest.
  gear_catalog (116 models) is readable by everyone.
- **record_payment(project_id, amount):** one atomic update, so two taps can't overpay.
- **handle_new_user trigger:** creates the studio row on signup with slug = cleaned studio name + "-" + first 6 chars of user_id.
- **Storage:** public `avatars` and `invoices` buckets; users can only write inside their own `{user_id}/` folder.

## Checking RLS (no Docker)

`bash scripts/rls-check.sh` starts a throwaway Postgres in a temp folder, adds Supabase stand-ins
(`scripts/supabase-stubs.sql`: `anon` / `authenticated` roles, `auth.uid()` reading `request.jwt.claims`
like Supabase does, storage tables), applies every file in `supabase/migrations` (schema + gear_catalog seed),
then runs `scripts/rls-check.sql`. It needs `initdb`, `pg_ctl` and `psql` (`brew install postgresql`)
and never connects to a real database. The temp database is deleted at the end.

It prints one PASS/FAIL line per check and exits 1 on any FAIL:
- For every user-owned table (studios, projects, project_expenses, recurring_overheads, gear_assets,
  gear_repairs, gear_availability, project_tasks, feature_interest): A reads own rows (so the test isn't empty),
  and B can't select, insert-as-A, update or delete A's rows.
- B can't hang own rows on A's project or gear, can't move own rows onto A's, can't record a payment on A's
  project, and can't change own slug or KYC status.
- B can't see A in `current_month_profit_summary`.
- anon can read `gear_catalog` and nothing else. The script also scans every public table, so a new table without RLS shows up as a FAIL.
- RLS is on for every public table, and A's rows are byte-for-byte unchanged at the end.

Each attempt runs in a rolled-back subtransaction, so checks don't affect each other.
To try it on Sayan's real schema, replace the baseline migration with his SQL and run it again.

## Open questions for Sayan

1. Is `balance_due` a generated column? The app never writes it.
2. Does the view already count repairs and depreciation the same way (straight line, purchase_price / useful_life_months)?
3. Does a signup trigger already exist? If yes, merge the slug logic into it instead of adding a second one.
4. Public `invoices` bucket: anyone with the link can open a PDF. File names hold a random project UUID, so links
   can't be guessed. That's fine for WhatsApp sharing, but signed URLs would be safer once there's time.
5. **Time zone of "this month".** The view uses `current_date`, which is UTC on Supabase. From 12:00 to 5:30 AM IST
   on the 1st of a month, the dashboard would still show the previous month. The app itself now treats "today"
   as the date in India (`todayISO()` in `src/lib/format.ts`), and the mock store does the same. Suggested fix in
   the view: replace `current_date` with `(now() at time zone 'Asia/Kolkata')::date`. Not applied here because
   the view is Sayan's.
