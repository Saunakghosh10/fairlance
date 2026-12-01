import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { StatusPill } from "@/components/status-pill";
import { requireUser } from "@/lib/data/repo";
import { formatDate, formatINR } from "@/lib/format";

export const metadata = { title: "Projects" };

const NewButton = () => (
  <Link href="/projects/new" className="flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-navy-800 px-4 text-sm font-medium text-white transition-transform duration-150 active:scale-[0.96]">
    <Plus className="size-4" strokeWidth={2} aria-hidden /> New
  </Link>
);

async function List({ searchParams }: { searchParams: PageProps<"/projects">["searchParams"] }) {
  const [{ repo }, sp] = await Promise.all([requireUser(), searchParams]);
  const projects = await repo.listProjects();
  const due = projects.reduce((s, p) => s + Math.max(p.balance_due, 0), 0);
  const intent = sp.bill ? "bill" : sp.expense ? "expense" : null;
  const hash = intent === "bill" ? "#documents" : intent === "expense" ? "#expenses" : "";

  return (
    <>
      <PageHeader title="Projects" sub={projects.length ? <span className="tabular-nums">{formatINR(due)} still to collect</span> : undefined} action={<NewButton />} />
      {intent && projects.length > 0 && (
        <p className="mb-3 rounded-[var(--radius-control)] bg-navy-50 px-4 py-3 text-sm text-navy-800">
          {intent === "bill" ? "Pick the project to make a bill or quotation for." : "Pick the project the expense belongs to."}
        </p>
      )}
      {projects.length === 0 ? (
        <div className="rounded-[var(--radius-card)] bg-surface p-6 text-center shadow-[var(--shadow-card)]">
          <p className="font-medium text-ink">No projects yet</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-ink-2">Add your next shoot to track payments, costs and what is left to deliver.</p>
          <div className="mt-4 flex justify-center"><NewButton /></div>
        </div>
      ) : (
        <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] bg-surface shadow-[var(--shadow-card)]">
          {projects.map((p) => (
            <li key={p.id}>
              <Link href={`/projects/${p.id}${hash}`} className="flex items-center gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-navy-50/50">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-ink">{p.title}</p>
                  <p className="truncate text-sm text-ink-3">{p.client_name}{p.shoot_date ? ` · ${formatDate(p.shoot_date)}` : ""}</p>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-navy-50" role="progressbar" aria-valuenow={p.progress_pct} aria-valuemin={0} aria-valuemax={100} aria-label="Tasks done">
                      <div className="h-full rounded-full bg-navy-700" style={{ width: `${p.progress_pct}%` }} />
                    </div>
                    <StatusPill status={p.deliverable_status} />
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-ink tabular-nums">{formatINR(p.deal_value)}</p>
                  <p className={`text-xs tabular-nums ${p.balance_due > 0 ? "text-due" : "text-gain"}`}>{p.balance_due > 0 ? `${formatINR(p.balance_due)} due` : "Paid"}</p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-ink-3" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  return (
    <Suspense fallback={<div className="h-64 rounded-[var(--radius-card)] bg-surface" />}>
      <List searchParams={searchParams} />
    </Suspense>
  );
}
