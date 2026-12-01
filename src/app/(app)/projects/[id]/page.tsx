import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/data/repo";
import { formatDate, formatINR, todayISO } from "@/lib/format";
import { Documents } from "./documents";
import { ExpenseForm, PaymentForm } from "./money-forms";
import { StatusSelect } from "./status-select";
import { Tasks } from "./tasks";

const Card = ({ id, title, children, className = "" }: { id?: string; title: string; children: React.ReactNode; className?: string }) => (
  <section id={id} className={`scroll-mt-4 rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)] md:p-6 ${className}`}>
    <h2 className="mb-4 text-[17px] font-semibold text-ink">{title}</h2>
    {children}
  </section>
);

async function Detail({ params }: { params: PageProps<"/projects/[id]">["params"] }) {
  const [{ repo }, { id }] = await Promise.all([requireUser(), params]);
  const p = await repo.getProject(id);
  if (!p) notFound();
  const [tasks, expenses, studio] = await Promise.all([repo.listTasks(id), repo.listExpenses(id), repo.getStudio()]);
  const spent = expenses.reduce((s, e) => s + e.amount, 0);
  const profit = p.deal_value - spent;
  const sub = [p.client_name, p.category, p.shoot_date && `shoot ${formatDate(p.shoot_date)}`, p.deadline && `deliver by ${formatDate(p.deadline)}`].filter(Boolean).join(" · ");
  const stats: [string, number, string][] = [
    ["Deal", p.deal_value, "text-ink"],
    ["Received", p.advance_paid, "text-ink"],
    ["Due", p.balance_due, p.balance_due > 0 ? "text-due" : "text-gain"],
    ["Shoot profit", profit, profit < 0 ? "text-loss" : "text-ink"],
  ];
  return (
    <>
      <Link href="/projects" className="mb-3 inline-flex h-10 items-center gap-1.5 text-sm font-medium text-ink-2"><ArrowLeft className="size-4" aria-hidden /> Projects</Link>
      <PageHeader title={p.title} sub={sub} />
      <dl className="mb-3 grid grid-cols-2 gap-2 md:grid-cols-4">
        {stats.map(([k, v, c]) => (
          <div key={k} className="rounded-[var(--radius-card)] bg-surface p-3 shadow-[var(--shadow-card)]">
            <dt className="text-xs text-ink-3">{k}</dt>
            <dd className={`mt-0.5 text-lg font-semibold tabular-nums ${c}`}>{formatINR(v)}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-3 md:grid-cols-2">
        <Card title="Deliverables">
          <StatusSelect projectId={p.id} status={p.deliverable_status} />
          <div className="mt-5"><Tasks projectId={p.id} tasks={tasks} /></div>
        </Card>
        <div className="flex flex-col gap-3">
          <Card id="documents" title="Bills and quotes">
            <Documents
              siteUrl={(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "")}
              projectId={p.id}
              clientName={p.client_name}
              clientPhone={p.client_phone}
              studioName={studio?.studio_name ?? "us"}
              balanceDue={p.balance_due}
              dealValue={p.deal_value}
              invoiceUrl={p.invoice_url}
              quotationUrl={p.quotation_url}
            />
          </Card>
          <Card title="Payments">
            <PaymentForm projectId={p.id} due={p.balance_due} />
          </Card>
        </div>
        <Card id="expenses" title="Shoot costs" className="md:col-span-2">
          <ExpenseForm projectId={p.id} today={todayISO()} />
          {expenses.length > 0 && (
            <ul className="mt-4 divide-y divide-line border-t border-line">
              {expenses.map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-3 text-sm">
                  <span className="w-14 text-ink-3 tabular-nums">{formatDate(e.expense_date)}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-2">{e.description}</span>
                  <span className="font-medium text-ink tabular-nums">{formatINR(e.amount)}</span>
                </li>
              ))}
              <li className="flex items-center justify-between py-3 text-sm font-medium text-ink"><span>Total</span><span className="tabular-nums">{formatINR(spent)}</span></li>
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

export default function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  return (
    <Suspense fallback={<div className="h-64 rounded-[var(--radius-card)] bg-surface" />}>
      <Detail params={params} />
    </Suspense>
  );
}
