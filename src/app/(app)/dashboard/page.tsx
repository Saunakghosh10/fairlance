import { Aperture, FilePlus2, FolderPlus, ReceiptIndianRupee } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CostDonut } from "@/components/charts/cost-donut";
import { MarginGauge } from "@/components/charts/margin-gauge";
import { RevenueBars } from "@/components/charts/revenue-bars";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/data/repo";
import { formatDate, formatINR } from "@/lib/format";

export const metadata = { title: "Dashboard" };

const ACTIONS = [
  { href: "/projects/new", label: "New project", icon: FolderPlus },
  { href: "/projects?bill=1", label: "Make a bill", icon: FilePlus2 },
  { href: "/projects?expense=1", label: "Add expense", icon: ReceiptIndianRupee },
  { href: "/gear/new", label: "Add gear", icon: Aperture },
];

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)] md:p-5 ${className}`}>
      <h2 className="mb-4 text-[15px] font-semibold text-ink">{title}</h2>
      {children}
    </section>
  );
}

function Stat({ label, value, sub, className = "" }: { label: string; value: number; sub?: string; className?: string }) {
  return (
    <div className={`${className} rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)]`}>
      <p className="text-sm text-ink-3">{label}</p>
      <p className="mt-1 text-xl font-semibold text-ink tabular-nums">{formatINR(value)}</p>
      {sub && <p className="mt-0.5 text-xs text-ink-3">{sub}</p>}
    </div>
  );
}

async function Dashboard() {
  const { repo } = await requireUser();
  const [s, studio, projects] = await Promise.all([repo.getSummary(), repo.getStudio(), repo.listProjects()]);
  const month = new Date(s.month_start + "T00:00:00").toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  const expenses = s.active_shoot_costs + s.other_expenses;
  const margin = s.gross_revenue > 0 ? s.true_net_profit / s.gross_revenue : null;
  const due = projects.reduce((t, p) => t + Math.max(p.balance_due, 0), 0);
  const upcoming = projects
    .filter((p) => p.deliverable_status !== "Album Delivered")
    .sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"))
    .slice(0, 3);
  const loss = s.true_net_profit < 0;

  return (
    <>
      <PageHeader title={month} sub={studio?.studio_name} />

      <section className="brand-gradient rounded-[var(--radius-card)] p-5 text-white md:p-6">
        <p className="text-sm text-white/70">True net profit</p>
        <p className="mt-1 text-[36px] leading-tight font-semibold tabular-nums">{formatINR(s.true_net_profit)}</p>
        <p className="mt-1 text-sm text-white/70">
          {loss ? "Costs are ahead of revenue this month." : `After shoot costs, software, gear wear and repairs. ${formatINR(due)} still to collect.`}
        </p>
      </section>

      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Gross revenue" value={s.gross_revenue} sub={`${s.project_count} ${s.project_count === 1 ? "shoot" : "shoots"}`} />
        <Stat label="Active shoot costs" value={s.active_shoot_costs} sub="Travel, crew, hire" />
        <Stat label="Other expenses" value={s.other_expenses} sub="Software, gear wear, repairs" className="col-span-2 md:col-span-1" />
      </div>

      <nav aria-label="Quick actions" className="mt-5 grid grid-cols-4 gap-2">
        {ACTIONS.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} className="flex flex-col items-center gap-1.5 rounded-[var(--radius-card)] py-2 text-center text-xs font-medium text-ink-2 transition-transform duration-150 active:scale-[0.96]">
            <span className="grid size-12 place-items-center rounded-full bg-navy-50 text-navy-800">
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            </span>
            {label}
          </Link>
        ))}
      </nav>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <Card title="Profit margin">
          <MarginGauge margin={margin} />
        </Card>
        <Card title="Revenue vs expenses">
          <RevenueBars revenue={s.gross_revenue} expenses={expenses} />
          <p className="mt-4 text-sm text-ink-3">
            Received so far: <span className="font-medium text-ink-2 tabular-nums">{formatINR(s.amount_received)}</span>
          </p>
        </Card>
        <Card title="Where the money went" className="md:col-span-2">
          <CostDonut
            slices={[
              { label: "Shoot costs", value: s.active_shoot_costs },
              { label: "Software", value: s.software_costs },
              { label: "Gear wear", value: s.depreciation },
              { label: "Repairs", value: s.repair_costs },
            ]}
          />
        </Card>
      </div>

      {upcoming.length > 0 && (
        <Card title="Next deadlines" className="mt-3">
          <ul className="-my-2 divide-y divide-line">
            {upcoming.map((p) => (
              <li key={p.id}>
                <Link href={`/projects/${p.id}`} className="flex min-h-14 items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-ink">{p.title}</p>
                    <p className="truncate text-sm text-ink-3">{p.deliverable_status}</p>
                  </div>
                  <span className="text-sm text-ink-2 tabular-nums">{formatDate(p.deadline)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy>
      <div className="h-9 w-48 rounded bg-navy-50" />
      <div className="h-32 rounded-[var(--radius-card)] bg-navy-100" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => <div key={i} className="h-24 rounded-[var(--radius-card)] bg-surface" />)}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <Dashboard />
    </Suspense>
  );
}
