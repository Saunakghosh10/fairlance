"use client";

import { BadgeCheck, BriefcaseBusiness, Camera, Check, Compass, MessagesSquare, Plus } from "lucide-react";
import { useState, useTransition } from "react";
import type { ComingSoonFeature } from "@/lib/types";
import { notifyMeAction } from "./actions";

const FEATURES: { id: ComingSoonFeature; title: string; body: string; icon: typeof Camera }[] = [
  { id: "rentals", title: "Gear rentals", body: "Rent out gear on the dates you marked free.", icon: Camera },
  { id: "jobs", title: "Shoot jobs", body: "Get second-shooter and editing work from studios near you.", icon: BriefcaseBusiness },
  { id: "chat", title: "Client chat", body: "Talk to clients and share drafts in one place.", icon: MessagesSquare },
  { id: "explore", title: "Explore", body: "A public page at your fairlance.in link with your best work.", icon: Compass },
  { id: "kyc", title: "Verified badge", body: "Verify your ID so clients and renters can trust you.", icon: BadgeCheck },
];

// One tap records interest (feature_interest). Picks are remembered, so the button
// stays "We'll tell you" after a reload, on both the dashboard and More.
function useInterest(feature: ComingSoonFeature, picked: boolean) {
  const [done, setDone] = useState(picked);
  const [err, setErr] = useState(false);
  const [pending, start] = useTransition();
  const tap = () =>
    start(async () => {
      setErr(false);
      const r = await notifyMeAction(feature);
      if (r.ok) setDone(true);
      else setErr(true);
    });
  return { done, err, pending, tap };
}

function Row({ f, picked }: { f: (typeof FEATURES)[number]; picked: boolean }) {
  const { done, err, pending, tap } = useInterest(f.id, picked);
  const Icon = f.icon;
  return (
    <li className="flex items-start gap-3 py-3">
      <Icon className="mt-0.5 size-[18px] shrink-0 text-ink-3" strokeWidth={1.75} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">{f.title}</p>
        <p className="text-sm text-ink-3">{f.body}</p>
        {err && <p role="alert" className="text-sm text-loss">Couldn&apos;t save. Try again.</p>}
      </div>
      <button
        type="button"
        disabled={done || pending}
        aria-label={done ? `${f.title}: we'll tell you when it's ready` : `Tell me when ${f.title} is ready`}
        onClick={tap}
        className={`flex h-10 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-medium transition-colors duration-150 ${done ? "text-gain" : "text-navy-800 hover:bg-navy-50"}`}
      >
        {done ? <><Check className="size-4" aria-hidden /> We&apos;ll tell you</> : pending ? "Saving…" : "Tell me"}
      </button>
    </li>
  );
}

function Chip({ f, picked }: { f: (typeof FEATURES)[number]; picked: boolean }) {
  const { done, err, pending, tap } = useInterest(f.id, picked);
  return (
    <li>
      <button
        type="button"
        disabled={done || pending}
        aria-pressed={done}
        onClick={tap}
        className={`flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors duration-150 ${
          done ? "border-transparent bg-gain-bg text-gain" : err ? "border-loss text-loss" : "border-line-strong bg-surface text-ink hover:bg-navy-50"
        }`}
      >
        {done ? <Check className="size-4" aria-hidden /> : <Plus className="size-4 text-ink-3" aria-hidden />}
        {f.title}
      </button>
    </li>
  );
}

export function ComingSoon({ picked = [], compact = false }: { picked?: ComingSoonFeature[]; compact?: boolean }) {
  if (compact)
    return (
      <ul className="flex flex-wrap gap-2" aria-label="Tap the ones you'd use">
        {FEATURES.map((f) => <Chip key={f.id} f={f} picked={picked.includes(f.id)} />)}
      </ul>
    );
  return <ul className="-my-3 divide-y divide-line">{FEATURES.map((f) => <Row key={f.id} f={f} picked={picked.includes(f.id)} />)}</ul>;
}
