// Serves files saved by the mock layer (avatars, PDFs). Mirrors Supabase's
// public buckets, so no auth check, but paths are locked inside .data/files.
import fs from "node:fs";
import path from "node:path";
import { FILES_DIR } from "@/lib/data/mock-repo";

const TYPES: Record<string, string> = { pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif" };

export async function GET(_req: Request, ctx: RouteContext<"/api/mock-files/[...path]">) {
  const { path: parts } = await ctx.params;
  const file = path.resolve(FILES_DIR, ...parts);
  if (!file.startsWith(FILES_DIR + path.sep) || !fs.existsSync(file)) return new Response("Not found", { status: 404 });
  const ext = file.split(".").pop()!.toLowerCase();
  return new Response(fs.readFileSync(file), {
    headers: { "content-type": TYPES[ext] ?? "application/octet-stream", "cache-control": "private, max-age=60", "x-content-type-options": "nosniff" },
  });
}
