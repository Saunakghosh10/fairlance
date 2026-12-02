import { connection } from "next/server";
import { getRepo } from "@/lib/data/repo";
import { GEAR_CATEGORIES, type GearCategory } from "@/lib/types";

// Autocomplete for the Add Gear form. Signed-in only (the catalog table is
// readable by authenticated users under RLS; mock mode checks the session).
export async function GET(req: Request) {
  await connection(); // request-time only; never run at build (no keys or session then)
  const repo = await getRepo();
  if (!(await repo.getUser())) return Response.json([], { status: 401 });
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").slice(0, 60);
  const c = url.searchParams.get("category") as GearCategory | null;
  const items = await repo.searchCatalog(c && GEAR_CATEGORIES.includes(c) ? c : null, q);
  return Response.json(items, { headers: { "cache-control": "private, max-age=300" } });
}
