import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/data/repo";
import { formatINR } from "@/lib/format";
import { gearBookValue, monthlyWear } from "@/lib/gear";
import { GEAR_CATEGORIES } from "@/lib/types";

export const metadata = { title: "Gear" };

const AddButton = () => (
  <Link href="/gear/new" className="flex h-10 items-center gap-1.5 rounded-full bg-navy-800 px-4 text-sm font-medium text-white transition-transform duration-150 active:scale-[0.96]">
    <Plus className="size-4" strokeWidth={2} aria-hidden /> Add gear
  </Link>
);

async function GearList() {
  const { repo } = await requireUser();
  const gear = await repo.listGear();
  const total = gear.reduce((s, g) => s + gearBookValue(g), 0);
  const wear = gear.reduce((s, g) => s + monthlyWear(g), 0);
  if (gear.length === 0)
    return (
      <>
        <PageHeader title="Gear" />
        <div className="rounded-[var(--radius-card)] bg-surface p-6 text-center shadow-[var(--shadow-card)]">
          <p className="font-medium text-ink">No gear yet</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-ink-2">Add your camera and lenses. Fairlance spreads their cost across their life, so your profit counts gear wear.</p>
          <div className="mt-4 flex justify-center"><AddButton /></div>
        </div>
      </>
    );
  return (
    <>
      <PageHeader title="Gear" sub={<span className="tabular-nums">Worth {formatINR(total)} now · wears {formatINR(wear)} a month</span>} action={<AddButton />} />
      <div className="flex flex-col gap-5">
        {GEAR_CATEGORIES.filter((c) => gear.some((g) => g.category === c)).map((c) => (
          <section key={c}>
            <h2 className="mb-2 px-1 text-sm font-medium text-ink-3">{c}</h2>
            <ul className="divide-y divide-line overflow-hidden rounded-[var(--radius-card)] bg-surface shadow-[var(--shadow-card)]">
              {gear.filter((g) => g.category === c).map((g) => (
                <li key={g.id}>
                  <Link href={`/gear/${g.id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-navy-50/50">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-ink">{g.name}</p>
                      <p className="text-sm text-ink-3 tabular-nums">Bought for {formatINR(g.purchase_price)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-ink tabular-nums">{formatINR(gearBookValue(g))}</p>
                      <p className="text-xs text-ink-3">value now</p>
                    </div>
                    <ChevronRight className="size-4 text-ink-3" aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}

export default function GearPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-[var(--radius-card)] bg-surface" />}>
      <GearList />
    </Suspense>
  );
}
