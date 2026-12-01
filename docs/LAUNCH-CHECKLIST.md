# Launch checklist: from "keys and assets arrive" to "first 10–15 photographers"

Do these in order. **Who** is Saunak (S), Sayan (Y) or the coding agent (A).

## 1. Assets and keys (S)
1. S sends the Fairlance logo (SVG or PNG, white and navy versions if they exist) and the Canva Sign In / Sign Up screenshots.
2. S sends the Supabase project URL and the **anon** key. Never the service_role key.
3. Y shares the real schema SQL (Supabase → Database → or `pg_dump --schema-only`).

## 2. Brand swap (A)
1. Put the files in `public/brand/`, set the paths in `src/brand.ts` (see `docs/brand-swap.md`).
2. `node scripts/make-icons.mjs` to rebuild the phone home-screen icons.
3. Match the Sign In / Sign Up screens to the Canva shots; screenshots with `LOGIN=1 node scripts/shoot.mjs`.

## 3. Database (Y with A)
1. A diffs `supabase/migrations/20261201000000_baseline_sayan_schema.sql` against Y's real SQL and fixes any column-name gaps (`docs/schema-assumptions.md` → Open questions).
2. Replace the baseline file with Y's real SQL, then run `bash scripts/rls-check.sh` locally. It must print **76 PASS, 0 FAIL**.
3. Y runs **only** `20261201000100_v1_additions.sql` and `20261201000200_gear_catalog_seed.sql` in the Supabase SQL editor (the baseline already exists live).
4. Y checks the `avatars` and `invoices` buckets exist and are public.

## 4. Auth settings (Y)
1. Supabase → Authentication → URL configuration: Site URL = the Vercel URL; Redirect URLs add `https://<vercel-url>/auth/callback` and `http://localhost:3000/auth/callback`.
2. Google Cloud → OAuth client (Web): authorised redirect URI = `https://<project>.supabase.co/auth/v1/callback`. Paste client ID/secret into Supabase → Providers → Google.
3. Decide on email confirmation (on = safer, off = faster for the test batch).

## 5. Local test against the real project (A, then S)
1. `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
2. `npm run dev`, sign up a fresh test account, run `node scripts/e2e.mjs` and `node scripts/money-e2e.mjs`.
3. Delete the test account afterwards in Supabase → Auth → Users.

## 6. Vercel deploy (S, only when S says go)
Full steps in `docs/deploy-vercel.md`. In short:
1. Push the repo to a private GitHub repo; import it in Vercel (Hobby plan, framework Next.js).
2. Env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL=https://<vercel-url>`. Leave `PDF_SERVICE_URL` empty until step 7. Never add the service_role key.
3. Deploy, then put the final URL back into step 4.1.

## 7. FastAPI PDF service (Y)
1. **Rotate the Supabase service_role key first** (Settings → API → roll), update it only in the FastAPI host's secrets.
2. Add the `doc_type` parameter and the JWT check from `docs/fastapi-pdf-service.md`.
3. Deploy it, then set `PDF_SERVICE_URL` in Vercel and redeploy. Until then the app makes PDFs itself.

## 8. Smoke test on real phones (S)
On one Android phone (Chrome) and one iPhone (Safari), on mobile data:
1. Sign up with email, and once with Google.
2. Fill the studio profile with logo, UPI ID and the GST toggle.
3. Add one gear item, one project, a payment and an expense; check the dashboard numbers move.
4. Make an invoice and a quotation, open the PDF, send it on WhatsApp to yourself.
5. "Add to Home Screen", open from the icon, turn on airplane mode and check the offline page.

## 9. Invite the test batch (S)
1. Send the link and a 3-line "how to start" message to 10–15 photographers.
2. Watch Supabase → Auth → Users and `feature_interest` for the first week; collect feedback in one place.
3. Fix blockers before adding more people.
