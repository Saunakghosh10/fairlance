# Free Vercel deploy (later, only when Saunak says go)

Don't run these until then.

1. **Supabase first:** diff `supabase/migrations/20261201000000_baseline_sayan_schema.sql` with Sayan's real SQL
   (see `docs/schema-assumptions.md`), then run **only** `20261201000100_v1_additions.sql` in the Supabase SQL editor,
   then `20261201000200_gear_catalog_seed.sql` (safe to re-run).
2. **Supabase Auth -> URL configuration:** Site URL = `https://<your-app>.vercel.app`; add
   `https://<your-app>.vercel.app/auth/callback` and `http://localhost:3000/auth/callback` to Redirect URLs.
3. **Google sign-in:** Google Cloud -> OAuth client (Web). Authorised redirect URI =
   `https://<project-ref>.supabase.co/auth/v1/callback`. Paste the client ID and secret in Supabase -> Auth -> Providers -> Google.
4. Push the repo to a **private** GitHub repo (`git remote add origin ... && git push -u origin main`).
5. vercel.com -> Add New -> Project -> import the repo (Hobby plan, framework auto-detected as Next.js).
6. Environment variables (Production and Preview):
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (anon key only)
   - `NEXT_PUBLIC_SITE_URL=https://<your-app>.vercel.app`
   - `PDF_SERVICE_URL`: leave empty until Sayan's service is live
   - Never add the service_role key here.
7. Deploy. Then sign up with a fresh email, make a project, make an invoice, and open the WhatsApp link on a phone.

Notes: the mock database is local only. On Vercel the app refuses to start without the Supabase keys, on purpose.
The PDF fonts are bundled through `outputFileTracingIncludes` in `next.config.ts`.
