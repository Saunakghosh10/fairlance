# Fairlance

Profit, gear and bills for photographers and studios. Mobile-first Next.js (App Router) + Tailwind + Supabase.

## Run it locally

```bash
npm install
cp .env.example .env.local   # leave the Supabase values empty to use the local mock database
npm run dev                  # http://localhost:3000
```

Demo login in mock mode: `demo@fairlance.in` / `fairlance123`. Mock data lives in `.data/` (git-ignored); delete
`.data/mock-db.json` to reset it. Add the Supabase URL and anon key to `.env.local` to use the real backend instead.

## Where things are

| Path | What |
|---|---|
| `src/lib/data/repo.ts` | One `Repo` interface; `supabase-repo.ts` (anon key + RLS) and `mock-repo.ts` (local JSON) |
| `src/app/(auth)` | Sign in / sign up (navy header + white sheet), Google OAuth |
| `src/app/(app)` | Dashboard, Projects, Gear, More, Profile |
| `src/lib/pdf` | Invoice/quotation PDF (pdf-lib); `PDF_SERVICE_URL` switches to Sayan's FastAPI service |
| `supabase/migrations` | Baseline copy of Sayan's schema + v1 additions |
| `scripts/rls-check.sh` | RLS proof on a throwaway local Postgres, no Docker (`bash scripts/rls-check.sh`); see `docs/schema-assumptions.md` |
| `scripts/shoot.mjs` | Phone and desktop screenshots with Playwright (`LOGIN=1 node scripts/shoot.mjs /dashboard dash`) |
| `docs/` | Schema assumptions, FastAPI change, Vercel deploy steps |

The service_role key never goes in this app.

PDF font: Figtree (SIL Open Font License, `src/lib/pdf/fonts/OFL.txt`).
