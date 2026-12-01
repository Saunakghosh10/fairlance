"use client";

import { useState, useTransition } from "react";
import { DELIVERABLE_STATUSES } from "@/lib/types";
import { setStatusAction } from "../actions";

export function StatusSelect({ projectId, status }: { projectId: string; status: string }) {
  const [value, setValue] = useState(status);
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <div>
      <label htmlFor="status" className="mb-1.5 block text-sm font-medium text-ink-2">Delivery status</label>
      <select
        id="status"
        value={value}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.value;
          const prev = value;
          setValue(next);
          setErr(null);
          start(async () => {
            const r = await setStatusAction(projectId, next);
            if (r.error) { setValue(prev); setErr(r.error); }
          });
        }}
        className="h-12 w-full rounded-[var(--radius-control)] border border-line-strong bg-surface px-3.5 text-[15px] text-ink focus:border-navy-700"
      >
        {DELIVERABLE_STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      {err && <p role="alert" className="mt-1 text-sm text-loss">{err}</p>}
    </div>
  );
}
