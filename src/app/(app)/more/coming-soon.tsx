"use client";

import { BadgeCheck, BriefcaseBusiness, Camera, Check, Compass, MessagesSquare } from "lucide-react";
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

function Item({ f }: { f: (typeof FEATURES)[number] }) {
  const [done, setDone] = useState(false);
  const [err, setErr] = useState(false);
  const [pending, start] = useTransition();
  const Icon = f.icon;
  return (
    <li className="flex items-start gap-3 py-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy-50 text-navy-800"><Icon className="size-[18px]" strokeWidth={1.75} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <p className="font-medium text-ink">{f.title}</p>
        <p className="text-sm text-ink-3">{f.body}</p>
        {err && <p role="alert" className="text-sm text-loss">Couldn&apos;t save. Try again.</p>}
      </div>
      <button
        type="button"
        disabled={done || pending}
        onClick={() => start(async () => { const r = await notifyMeAction(f.id); if (r.ok) setDone(true); else setErr(true); })}
        className={`flex h-10 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-medium transition-colors duration-150 ${done ? "text-gain" : "text-navy-800 hover:bg-navy-50"}`}
      >
        {done ? <><Check className="size-4" aria-hidden /> We&apos;ll tell you</> : pending ? "Saving…" : "Tell me"}
      </button>
    </li>
  );
}

export function ComingSoon() {
  return <ul className="-my-3 divide-y divide-line">{FEATURES.map((f) => <Item key={f.id} f={f} />)}</ul>;
}
