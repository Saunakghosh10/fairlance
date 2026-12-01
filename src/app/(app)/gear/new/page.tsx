import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/data/repo";
import { todayISO } from "@/lib/format";
import { GearForm } from "./gear-form";

export const metadata = { title: "Add gear" };

async function Form() {
  await requireUser();
  return <GearForm today={todayISO()} />;
}

export default function NewGearPage() {
  return (
    <>
      <Link href="/gear" className="mb-3 inline-flex h-10 items-center gap-1.5 text-sm font-medium text-ink-2"><ArrowLeft className="size-4" aria-hidden /> Gear</Link>
      <PageHeader title="Add gear" sub="Its cost is spread across its life, so your profit counts gear wear." />
      <Suspense fallback={<div className="h-96 rounded-[var(--radius-card)] bg-surface" />}>
        <Form />
      </Suspense>
    </>
  );
}
