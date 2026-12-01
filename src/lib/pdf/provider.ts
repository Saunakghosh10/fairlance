import "server-only";
import type { Repo } from "../data/repo";
import type { DocType, Project, Studio } from "../types";
import { buildDocumentPdf } from "./build";

/**
 * Makes an invoice or quotation and returns its public URL.
 *  - PDF_SERVICE_URL set  -> Sayan's FastAPI service (Supabase JWT in Authorization,
 *                            it uploads to the `invoices` bucket and writes the URL column)
 *  - otherwise            -> built here with pdf-lib and stored through the Repo
 * See docs/fastapi-pdf-service.md for the service contract.
 */
export async function makeDocument(repo: Repo, studio: Studio, project: Project, docType: DocType, issuedOn: string): Promise<string> {
  const service = process.env.PDF_SERVICE_URL;
  if (service) {
    const token = await repo.getAccessToken();
    if (!token) throw new Error("Sign in again to make documents.");
    const res = await fetch(`${service.replace(/\/$/, "")}/generate`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
      body: JSON.stringify({ project_id: project.id, doc_type: docType }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) throw new Error(`PDF service failed (${res.status}).`);
    const { url } = (await res.json()) as { url?: string };
    if (!url) throw new Error("PDF service returned no URL.");
    return url;
  }
  const bytes = await buildDocumentPdf({ docType, studio, project, issuedOn });
  const url = await repo.saveDocumentFile(`${project.id}/${docType}-${Date.now()}.pdf`, bytes);
  await repo.setDocumentUrl(project.id, docType, url);
  return url;
}
