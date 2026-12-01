import { getRepo } from "@/lib/data/repo";
import { todayISO } from "@/lib/format";
import { makeDocument } from "@/lib/pdf/provider";

// POST /api/projects/:id/document?type=invoice|quotation  ->  { url }
export async function POST(req: Request, ctx: RouteContext<"/api/projects/[id]/document">) {
  const { id } = await ctx.params;
  const type = new URL(req.url).searchParams.get("type");
  if (type !== "invoice" && type !== "quotation") return Response.json({ error: "type must be invoice or quotation" }, { status: 400 });
  const repo = await getRepo();
  if (!(await repo.getUser())) return Response.json({ error: "Sign in first." }, { status: 401 });
  const [studio, project] = await Promise.all([repo.getStudio(), repo.getProject(id)]);
  if (!project) return Response.json({ error: "Project not found." }, { status: 404 }); // RLS hides other people's projects
  if (!studio) return Response.json({ error: "Set up your studio profile first." }, { status: 409 });
  try {
    const url = await makeDocument(repo, studio, project, type, todayISO());
    return Response.json({ url });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Couldn't make the PDF." }, { status: 502 });
  }
}
