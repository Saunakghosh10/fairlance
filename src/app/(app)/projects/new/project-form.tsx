"use client";

import { CalendarDays, CalendarCheck, IndianRupee, Phone, Type, UserRound } from "lucide-react";
import { startTransition, useActionState, useState } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { PROJECT_CATEGORIES } from "@/lib/types";
import { createProjectAction, type FormState } from "../actions";

export function ProjectForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(createProjectAction, {});
  const [category, setCategory] = useState<string>("Wedding");
  const fe = state.fieldErrors ?? {};
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); startTransition(() => action(d)); }}
      className="flex flex-col gap-5 rounded-[var(--radius-card)] bg-surface p-4 shadow-[var(--shadow-card)] md:p-6"
    >
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink-2">Type of shoot</legend>
        <div className="flex flex-wrap gap-2">
          {PROJECT_CATEGORIES.map((c) => (
            <label key={c} className={`flex h-10 cursor-pointer items-center rounded-full border px-4 text-sm transition-colors duration-150 has-focus-visible:outline-2 has-focus-visible:outline-navy-700 ${c === category ? "border-navy-800 bg-navy-800 text-white" : "border-line-strong text-ink-2 hover:bg-navy-50"}`}>
              <input type="radio" name="category" value={c} checked={c === category} onChange={() => setCategory(c)} className="sr-only" />
              {c}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Project name" icon={Type} name="title" placeholder="Sharma wedding" error={fe.title} className="md:col-span-2" />
        <Field label="Client name" icon={UserRound} name="client_name" placeholder="Riya Sharma" error={fe.client_name} autoComplete="off" />
        <Field label="Client phone" icon={Phone} name="client_phone" type="tel" inputMode="tel" placeholder="98300 12345" error={fe.client_phone} hint="For sending the bill on WhatsApp." />
        <Field label="Shoot date" icon={CalendarDays} name="shoot_date" type="date" error={fe.shoot_date} />
        <Field label="Delivery by" icon={CalendarCheck} name="deadline" type="date" error={fe.deadline} />
        <Field label="Deal amount" icon={IndianRupee} name="deal_value" type="number" inputMode="numeric" min={1} placeholder="1,50,000" error={fe.deal_value} />
        <Field label="Advance received" icon={IndianRupee} name="advance_paid" type="number" inputMode="numeric" min={0} placeholder="0" error={fe.advance_paid} />
      </div>
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <Button type="submit" disabled={pending} className="w-full md:w-auto">{pending ? "Creating…" : "Create project"}</Button>
        {state.error && <p role="alert" className="text-sm text-loss">{state.error}</p>}
      </div>
    </form>
  );
}
