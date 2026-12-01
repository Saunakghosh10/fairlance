"use client";

import { Plus, X } from "lucide-react";
import { startTransition, useActionState, useEffect, useOptimistic, useRef } from "react";
import type { ProjectTask } from "@/lib/types";
import { addTaskAction, deleteTaskAction, toggleTaskAction, type FormState } from "../actions";

type Op = { id: string; done?: boolean; remove?: boolean };

export function Tasks({ projectId, tasks }: { projectId: string; tasks: ProjectTask[] }) {
  const [list, apply] = useOptimistic(tasks, (cur, op: Op) =>
    op.remove ? cur.filter((t) => t.id !== op.id) : cur.map((t) => (t.id === op.id ? { ...t, is_completed: !!op.done } : t)),
  );
  const [state, add, adding] = useActionState<FormState, FormData>(addTaskAction.bind(null, projectId), {});
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (state.ok && input.current) { input.current.value = ""; input.current.focus(); } }, [state]);
  const done = list.filter((t) => t.is_completed).length;
  const pct = list.length ? Math.round((done / list.length) * 100) : 0;

  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-navy-50" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Tasks done">
          <div className="h-full rounded-full bg-navy-700 transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-sm text-ink-2 tabular-nums">{done} of {list.length}</span>
      </div>
      <ul className="divide-y divide-line">
        {list.map((t) => (
          <li key={t.id} className="group flex min-h-12 items-center gap-3">
            <label className="flex flex-1 cursor-pointer items-center gap-3 py-2">
              <input
                type="checkbox"
                checked={t.is_completed}
                onChange={(e) => {
                  const v = e.target.checked;
                  startTransition(async () => { apply({ id: t.id, done: v }); await toggleTaskAction(projectId, t.id, v); });
                }}
                className="size-5 shrink-0 accent-navy-800"
              />
              <span className={`text-[15px] ${t.is_completed ? "text-ink-3 line-through" : "text-ink"}`}>{t.task_name}</span>
            </label>
            <button
              type="button"
              aria-label={`Remove ${t.task_name}`}
              onClick={() => startTransition(async () => { apply({ id: t.id, remove: true }); await deleteTaskAction(projectId, t.id); })}
              className="grid size-10 place-items-center rounded-full text-ink-3 hover:bg-navy-50 hover:text-ink-2 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100"
            >
              <X className="size-4" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form
        onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); startTransition(() => add(d)); }}
        className="mt-2 flex h-12 items-center gap-2 rounded-[var(--radius-control)] border border-line-strong px-3.5 focus-within:border-navy-700"
      >
        <Plus className="size-[18px] text-ink-3" strokeWidth={1.75} aria-hidden />
        <input ref={input} name="task_name" maxLength={200} placeholder="Add a task, like Edit teaser" aria-label="New task" className="h-full flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-ink-3" />
        <button type="submit" disabled={adding} className="-mr-2 h-10 rounded-[var(--radius-control)] px-3 text-sm font-medium text-navy-800 transition-colors duration-150 hover:bg-navy-50 disabled:opacity-50">Add</button>
      </form>
      {state.error && <p role="alert" className="mt-1 text-sm text-loss">{state.error}</p>}
    </div>
  );
}
