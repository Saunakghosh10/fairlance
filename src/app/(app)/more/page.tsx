import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/data/repo";
import { ComingSoon } from "./coming-soon";
import { Overheads } from "./overheads";

export const metadata = { title: "More" };

const Card = ({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) => (
  <section className="rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)] md:p-6">
    <h2 className="text-[17px] font-semibold text-ink">{title}</h2>
    <p className="mb-4 text-sm text-ink-3">{sub}</p>
    {children}
  </section>
);

async function OverheadsCard() {
  const { repo } = await requireUser();
  return <Overheads items={await repo.listOverheads()} />;
}

async function ComingSoonCard() {
  const { repo } = await requireUser();
  return <ComingSoon picked={await repo.listFeatureInterest()} />;
}

export default function MorePage() {
  return (
    <>
      <PageHeader title="More" />
      <div className="grid gap-3 md:grid-cols-2">
        <Card title="Monthly subscriptions" sub="Software and other fixed costs. Counted in every month's profit.">
          <Suspense fallback={<div className="h-40" />}><OverheadsCard /></Suspense>
        </Card>
        <Card title="Coming soon" sub="Tap the ones you'd use. It helps us decide what to build next.">
          <Suspense fallback={<div className="h-40" />}><ComingSoonCard /></Suspense>
        </Card>
      </div>
    </>
  );
}
