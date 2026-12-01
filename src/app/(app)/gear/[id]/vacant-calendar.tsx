"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { Button } from "@/components/button";
import { setVacantDatesAction } from "../actions";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const DOW = ["M", "T", "W", "T", "F", "S", "S"];

export function VacantCalendar({ gearId, initial, today }: { gearId: string; initial: string[]; today: string }) {
  const [sel, setSel] = useState(() => new Set(initial));
  const [saved, setSaved] = useState(() => new Set(initial));
  const [offset, setOffset] = useState(0);
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const base = new Date(today + "T00:00:00");
  const first = new Date(base.getFullYear(), base.getMonth() + offset, 1);
  const days = useMemo(() => {
    const lead = (first.getDay() + 6) % 7;
    const n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return [...Array(lead).fill(null), ...Array.from({ length: n }, (_, i) => new Date(first.getFullYear(), first.getMonth(), i + 1))];
  }, [first.getFullYear(), first.getMonth()]); // eslint-disable-line react-hooks/exhaustive-deps

  const dirty = sel.size !== saved.size || [...sel].some((d) => !saved.has(d));
  const toggle = (d: string) => {
    setMsg(null);
    setSel((s) => { const n = new Set(s); if (n.has(d)) n.delete(d); else n.add(d); return n; });
  };

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button type="button" onClick={() => setOffset((o) => o - 1)} disabled={offset === 0} aria-label="Previous month" className="grid size-10 place-items-center rounded-full text-ink-2 hover:bg-navy-50 disabled:opacity-30">
          <ChevronLeft className="size-5" aria-hidden />
        </button>
        <p className="font-medium text-ink" aria-live="polite">{first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
        <button type="button" onClick={() => setOffset((o) => o + 1)} disabled={offset >= 3} aria-label="Next month" className="grid size-10 place-items-center rounded-full text-ink-2 hover:bg-navy-50 disabled:opacity-30">
          <ChevronRight className="size-5" aria-hidden />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center" role="grid">
        {DOW.map((d, i) => <span key={i} className="pb-1 text-xs text-ink-3" aria-hidden>{d}</span>)}
        {days.map((d, i) => {
          if (!d) return <span key={i} />;
          const k = iso(d);
          const past = k < today;
          const on = sel.has(k);
          return (
            <button
              key={k}
              type="button"
              disabled={past}
              aria-pressed={on}
              aria-label={`${d.toLocaleDateString("en-IN", { day: "numeric", month: "long" })}${on ? ", free" : ""}`}
              onClick={() => toggle(k)}
              className={`mx-auto grid aspect-square w-full max-w-11 place-items-center rounded-full text-[15px] tabular-nums transition-colors duration-150 ${
                on ? "bg-gain text-white" : past ? "text-ink-3/50" : "text-ink hover:bg-navy-50"
              } ${k === today && !on ? "ring-1 ring-navy-700 ring-inset" : ""}`}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          type="button"
          disabled={!dirty || pending}
          onClick={() =>
            start(async () => {
              const r = await setVacantDatesAction(gearId, [...sel]);
              if (r.error) setMsg({ ok: false, text: r.error });
              else { setSaved(new Set(sel)); setMsg({ ok: true, text: "Free dates saved." }); }
            })
          }
        >
          {pending ? "Saving…" : "Save free dates"}
        </Button>
        <p role="status" className={`text-sm ${msg?.ok === false ? "text-loss" : "text-ink-3"}`}>
          {msg?.text ?? `${sel.size} ${sel.size === 1 ? "day" : "days"} marked free`}
        </p>
      </div>
    </div>
  );
}
