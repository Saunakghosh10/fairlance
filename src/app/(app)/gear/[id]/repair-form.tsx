"use client";

import { CalendarDays, IndianRupee, Wrench } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { addRepairAction, type GearState } from "../actions";

export function RepairForm({ gearId, today }: { gearId: string; today: string }) {
  const [state, action, pending] = useActionState<GearState, FormData>(addRepairAction.bind(null, gearId), {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  const fe = state.fieldErrors ?? {};
  return (
    <form ref={ref} onSubmit={(e) => { e.preventDefault(); const d = new FormData(e.currentTarget); startTransition(() => action(d)); }} className="grid gap-3 grid-cols-2 items-end">
      <Field label="Cost" icon={IndianRupee} name="cost" type="number" inputMode="numeric" min={1} error={fe.cost} />
      <Field label="Date" icon={CalendarDays} name="repair_date" type="date" defaultValue={today} max={today} error={fe.repair_date} />
      <div className="col-span-2"><Field label="What was fixed" icon={Wrench} name="note" maxLength={200} placeholder="Sensor cleaning" /></div>
      <Button type="submit" variant="secondary" disabled={pending} className="col-span-2">{pending ? "Saving…" : "Add repair"}</Button>
    </form>
  );
}
