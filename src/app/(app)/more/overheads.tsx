"use client";

import { IndianRupee, Plus, Repeat } from "lucide-react";
import { startTransition, useActionState, useEffect, useOptimistic, useRef } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { formatINR } from "@/lib/format";
import type { RecurringOverhead } from "@/lib/types";
import { addOverheadAction, setOverheadActiveAction, type MoreState } from "./actions";

export function Overheads({ items }: { items: RecurringOverhead[] }) {
  const [list, flip] = useOptimistic(items, (cur, op: { id: string; active: boolean }) => cur.map((o) => (o.id === op.id ? { ...o, is_active: op.active } : o)));
  const [state, action, pending] = useActionState<MoreState, FormData>(addOverheadAction, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  const total = list.filter((o) => o.is_active).reduce((s, o) => s + o.monthly_cost, 0);
  return (
    <div>
      {list.length > 0 && (
        <ul className="mb-4 divide-y divide-line">
          {list.map((o) => (
            <li key={o.id}>
              <label className="flex min-h-12 cursor-pointer items-center gap-3 py-2">
                <input
                  type="checkbox"
                  checked={o.is_active}
                  onChange={(e) => { const v = e.target.checked; startTransition(async () => { flip({ id: o.id, active: v }); await setOverheadActiveAction(o.id, v); }); }}
                  className="size-5 accent-navy-800"
                  aria-label={`${o.name} is active`}
                />
                <span className={`flex-1 text-[15px] ${o.is_active ? "text-ink" : "text-ink-3 line-through"}`}>{o.name}</span>
                <span className="text-sm text-ink-2 tabular-nums">{formatINR(o.monthly_cost)}/mo</span>
              </label>
            </li>
          ))}
          <li className="flex justify-between py-3 text-sm font-medium text-ink"><span>Each month</span><span className="tabular-nums">{formatINR(total)}</span></li>
        </ul>
      )}
      <form ref={ref} onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); startTransition(() => action(d)); }} className="grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_auto] md:items-end">
        <Field label="Subscription" icon={Repeat} name="name" placeholder="Adobe Lightroom" maxLength={80} className="col-span-2 md:col-span-1" />
        <Field label="Per month" icon={IndianRupee} name="monthly_cost" type="number" inputMode="numeric" min={1} placeholder="1,675" />
        <Button type="submit" variant="secondary" disabled={pending} className="self-end"><Plus className="size-4" aria-hidden /> Add</Button>
      </form>
      {state.error && <p role="alert" className="mt-2 text-sm text-loss">{state.error}</p>}
    </div>
  );
}
