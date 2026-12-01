import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/data/repo";
import { formatDate, formatINR, todayISO } from "@/lib/format";
import { gearBookValue, monthlyWear } from "@/lib/gear";
import { RepairForm } from "./repair-form";
import { VacantCalendar } from "./vacant-calendar";

const Card = ({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) => (
  <section className="rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)] md:p-6">
    <h2 className="text-[17px] font-semibold text-ink">{title}</h2>
    {sub && <p className="text-sm text-ink-3">{sub}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

async function Detail({ params }: { params: PageProps<"/gear/[id]">["params"] }) {
  const [{ repo }, { id }] = await Promise.all([requireUser(), params]);
  const g = await repo.getGear(id);
  if (!g) notFound();
  const [dates, repairs] = await Promise.all([repo.listVacantDates(id), repo.listRepairs(id)]);
  const today = todayISO();
  const repairTotal = repairs.reduce((s, r) => s + r.cost, 0);
  const stats = [
    ["Value now", formatINR(gearBookValue(g))],
    ["Wear a month", formatINR(monthlyWear(g))],
    ["Repairs so far", formatINR(repairTotal)],
  ];
  return (
    <>
      <Link href="/gear" className="mb-3 inline-flex h-10 items-center gap-1.5 text-sm font-medium text-ink-2"><ArrowLeft className="size-4" aria-hidden /> Gear</Link>
      <PageHeader title={g.name} sub={`${g.category} · bought ${g.purchase_date ? formatDate(g.purchase_date, { month: "short", year: "numeric" }) : "date not set"} for ${formatINR(g.purchase_price)}`} />
      <dl className="mb-3 grid grid-cols-3 gap-2">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-[var(--radius-card)] bg-surface p-3 shadow-[var(--shadow-card)]">
            <dt className="text-xs text-ink-3">{k}</dt>
            <dd className="mt-0.5 font-semibold text-ink tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-3 md:grid-cols-2">
        <Card title="Free dates" sub="Tap the days this is free. Used for gear rentals when they open.">
          <VacantCalendar gearId={g.id} initial={dates} today={today} />
        </Card>
        <Card title="Repairs" sub="Counted in this month's expenses.">
          <RepairForm gearId={g.id} today={today} />
          {repairs.length > 0 && (
            <ul className="mt-4 divide-y divide-line border-t border-line">
              {repairs.map((r) => (
                <li key={r.id} className="flex items-center gap-3 py-3 text-sm">
                  <span className="w-14 text-ink-3 tabular-nums">{formatDate(r.repair_date)}</span>
                  <span className="min-w-0 flex-1 truncate text-ink-2">{r.note ?? "Repair"}</span>
                  <span className="font-medium text-ink tabular-nums">{formatINR(r.cost)}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

export default function GearDetailPage({ params }: PageProps<"/gear/[id]">) {
  return (
    <Suspense fallback={<div className="h-64 rounded-[var(--radius-card)] bg-surface" />}>
      <Detail params={params} />
    </Suspense>
  );
}
