import {
  Aperture,
  ArrowRight,
  Check,
  FilePlus2,
  FolderPlus,
  ReceiptIndianRupee,
} from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CostDonut } from "@/components/charts/cost-donut";
import { MarginGauge } from "@/components/charts/margin-gauge";
import { ProgressRing } from "@/components/charts/progress-ring";
import { RevenueBars } from "@/components/charts/revenue-bars";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/data/repo";
import { formatDate, formatINR } from "@/lib/format";
import { ComingSoon } from "../more/coming-soon";

export const metadata = { title: "Dashboard" };

const ACTIONS = [
  { href: "/projects/new", label: "New project", icon: FolderPlus },
  { href: "/projects?bill=1", label: "Make a bill", icon: FilePlus2 },
  {
    href: "/projects?expense=1",
    label: "Add expense",
    icon: ReceiptIndianRupee,
  },
  { href: "/gear/new", label: "Add gear", icon: Aperture },
];

function Card({
  title,
  sub,
  children,
  className = "",
}: {
  title: string;
  sub?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[var(--radius-card)] bg-surface p-5 shadow-[var(--shadow-card)] md:p-6 ${className}`}
    >
      <h2 className={`text-[17px] font-semibold text-ink ${sub ? "" : "mb-4"}`}>
        {title}
      </h2>
      {sub && <p className="mb-4 text-sm text-ink-3">{sub}</p>}
      {children}
    </section>
  );
}

function Stat({
  label,
  value,
  sub,
  className = "",
}: {
  label: string;
  value: number;
  sub?: string;
  className?: string;
}) {
  return (
    <div
      className={`${className} rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)]`}
    >
      <p className="text-sm text-ink-3">{label}</p>
      <p className="mt-1 text-xl font-semibold text-ink tabular-nums">
        {formatINR(value)}
      </p>
      {sub && <p className="mt-0.5 text-xs text-ink-3">{sub}</p>}
    </div>
  );
}

// First run: three steps in the order that makes the numbers above come alive.
function StartHere({
  steps,
}: {
  steps: { done: boolean; href: string; title: string; body: string }[];
}) {
  const next = steps.findIndex((s) => !s.done);
  return (
    <Card
      title="Start here"
      sub={`${steps.filter((s) => s.done).length} of ${steps.length} done. Your profit fills in as you go.`}
    >
      <ol className="-my-1 divide-y divide-line">
        {steps.map((s, i) => (
          <li key={s.href}>
            <Link
              href={s.href}
              className="group flex min-h-14 items-center gap-3 py-3"
            >
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-semibold tabular-nums ${
                  s.done
                    ? "bg-gain-bg text-gain"
                    : i === next
                      ? "bg-navy-800 text-white"
                      : "bg-navy-50 text-ink-2"
                }`}
              >
                {s.done ? (
                  <Check className="size-4" aria-label="Done" />
                ) : (
                  i + 1
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span
                  className={`block font-medium ${s.done ? "text-ink-3 line-through" : "text-ink"}`}
                >
                  {s.title}
                </span>
                {!s.done && (
                  <span className="block text-sm text-ink-3">{s.body}</span>
                )}
              </span>
              {!s.done && (
                <ArrowRight
                  className="size-[18px] shrink-0 text-ink-3 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden
                />
              )}
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  );
}

async function Dashboard() {
  const { repo } = await requireUser();
  const [s, studio, projects, gear, picked] = await Promise.all([
    repo.getSummary(),
    repo.getStudio(),
    repo.listProjects(),
    repo.listGear(),
    repo.listFeatureInterest(),
  ]);
  const month = new Date(`${s.month_start}T00:00:00`).toLocaleDateString(
    "en-IN",
    { month: "long", year: "numeric" },
  );
  const expenses = s.active_shoot_costs + s.other_expenses;
  const margin =
    s.gross_revenue > 0 ? s.true_net_profit / s.gross_revenue : null;
  const due = projects.reduce((t, p) => t + Math.max(p.balance_due, 0), 0);
  const active = projects.filter(
    (p) => p.deliverable_status !== "All Delivered",
  );
  const upcoming = [...active]
    .sort((a, b) => (a.deadline ?? "9999").localeCompare(b.deadline ?? "9999"))
    .slice(0, 4);
  const avgProgress = active.length
    ? active.reduce((t, p) => t + p.progress_pct, 0) / active.length
    : 0;
  const loss = s.true_net_profit < 0;

  const steps = [
    {
      done: Boolean(studio?.upi_id && studio?.phone),
      href: "/profile",
      title: "Add your phone and UPI ID",
      body: "They go on every bill so clients can pay you.",
    },
    {
      done: projects.length > 0,
      href: "/projects/new",
      title: "Add your next shoot",
      body: "Deal value, advance and deadline.",
    },
    {
      done: gear.length > 0,
      href: "/gear/new",
      title: "Add your camera",
      body: "Its monthly wear counts against profit.",
    },
  ];
  const fresh = projects.length === 0 && gear.length === 0;
  const hasMoney = s.gross_revenue > 0 || expenses > 0;

  return (
    <>
      <PageHeader title={month} sub={studio?.studio_name} />

      <section className="brand-gradient rounded-[var(--radius-card)] p-5 text-white md:p-6">
        <p className="text-sm text-white/80">True net profit</p>
        <p
          className={`mt-1 text-[36px] font-semibold leading-tight tabular-nums ${loss ? "text-[#ffb4ab]" : ""}`}
        >
          {formatINR(s.true_net_profit)}
        </p>
        <p className="mt-1 text-sm text-white/80">
          {fresh
            ? "Add a shoot and your camera to see what this month really earned."
            : loss
              ? "Costs are ahead of revenue this month."
              : "After shoot costs, software, gear wear and repairs."}
          {due > 0 && <> {formatINR(due)} still to collect.</>}
        </p>
      </section>

      {!steps.every((x) => x.done) && (
        <div className="mt-3">
          <StartHere steps={steps} />
        </div>
      )}

      {!fresh && (
        <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
          <Stat
            label="Gross revenue"
            value={s.gross_revenue}
            sub={`${s.project_count} ${s.project_count === 1 ? "shoot" : "shoots"}`}
          />
          <Stat
            label="Active shoot costs"
            value={s.active_shoot_costs}
            sub="Travel, crew, hire"
          />
          <Stat
            label="Other expenses"
            value={s.other_expenses}
            sub="Software, gear wear, repairs"
            className="col-span-2 md:col-span-1"
          />
        </div>
      )}

      <nav aria-label="Quick actions" className="mt-5 grid grid-cols-4 gap-2">
        {ACTIONS.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="flex flex-col items-center gap-1.5 rounded-[var(--radius-control)] py-2 text-center text-xs font-medium text-ink-2 transition-[background-color,transform] duration-150 hover:bg-surface active:scale-[0.96]"
          >
            <span className="grid size-11 place-items-center rounded-full bg-navy-50 text-navy-800">
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            </span>
            {label}
          </Link>
        ))}
      </nav>

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {hasMoney && (
          <>
            <Card title="Profit margin">
              <MarginGauge margin={margin} />
            </Card>
            <Card title="Revenue vs expenses">
              <RevenueBars revenue={s.gross_revenue} expenses={expenses} />
              <p className="mt-4 text-sm text-ink-3">
                Received so far:{" "}
                <span className="font-medium text-ink-2 tabular-nums">
                  {formatINR(s.amount_received)}
                </span>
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
          </>
        )}

        {active.length > 0 && (
          <Card
            title="Deliverables"
            sub={`${active.length} ${active.length === 1 ? "shoot" : "shoots"} still to deliver`}
            className={hasMoney ? "md:col-span-2" : ""}
          >
            <div className="flex flex-col gap-5 md:flex-row md:items-start">
              <div className="flex items-center gap-4 md:w-56 md:flex-col md:items-start">
                <ProgressRing
                  pct={avgProgress}
                  size={88}
                  stroke={8}
                  label="All deliverables"
                />
                <p className="text-sm text-ink-3">
                  Tasks done across all active shoots
                </p>
              </div>
              <ul className="-my-2 flex-1 divide-y divide-line">
                {upcoming.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/projects/${p.id}`}
                      className="flex min-h-14 items-center gap-3 py-2"
                    >
                      <ProgressRing pct={p.progress_pct} label={p.title} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-ink">
                          {p.title}
                        </span>
                        <span className="block truncate text-sm text-ink-3">
                          {p.deliverable_status}
                        </span>
                      </span>
                      <span className="shrink-0 text-sm text-ink-2 tabular-nums">
                        {p.deadline ? formatDate(p.deadline) : "No date"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        )}

        <Card
          title="Coming soon"
          sub="Tap the ones you'd use. It helps us decide what to build next."
          className="md:col-span-2"
        >
          <ComingSoon compact picked={picked} />
        </Card>
      </div>
    </>
  );
}

function Skeleton() {
  return (
    <div
      className="flex flex-col gap-3"
      aria-busy="true"
      aria-label="Loading dashboard"
    >
      <div className="h-9 w-48 rounded-[var(--radius-control)] bg-navy-50" />
      <div className="h-32 rounded-[var(--radius-card)] bg-navy-100" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-24 rounded-[var(--radius-card)] bg-surface"
          />
        ))}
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
