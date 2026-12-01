"use client";

import { CalendarDays, IndianRupee, Receipt } from "lucide-react";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/button";
import { Field } from "@/components/field";
import { formatINR } from "@/lib/format";
import { addExpenseAction, recordPaymentAction, type FormState } from "../actions";

const submit = (action: (d: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  const d = new FormData(e.currentTarget);
  startTransition(() => action(d));
};

export function PaymentForm({ projectId, due }: { projectId: string; due: number }) {
  const [state, action, pending] = useActionState<FormState, FormData>(recordPaymentAction.bind(null, projectId), {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  if (due <= 0) return <p className="text-sm text-gain">Fully paid.</p>;
  return (
    <form ref={ref} onSubmit={submit(action)} className="flex items-end gap-2">
      <Field label="Payment received" icon={IndianRupee} name="amount" type="number" inputMode="numeric" min={1} max={due} placeholder={String(due)} error={state.fieldErrors?.amount ?? state.error} className="flex-1" />
      <Button type="submit" variant="secondary" disabled={pending}>{pending ? "Saving…" : "Record"}</Button>
    </form>
  );
}

export function ExpenseForm({ projectId, today }: { projectId: string; today: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addExpenseAction.bind(null, projectId), {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (state.ok) ref.current?.reset(); }, [state]);
  const fe = state.fieldErrors ?? {};
  return (
    <form ref={ref} onSubmit={submit(action)} className="grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr_1fr_auto] md:items-end">
      <Field label="What for" icon={Receipt} name="description" maxLength={120} placeholder="Second shooter" error={fe.description} className="col-span-2 md:col-span-1" />
      <Field label="Amount" icon={IndianRupee} name="amount" type="number" inputMode="numeric" min={1} error={fe.amount} />
      <Field label="Date" icon={CalendarDays} name="expense_date" type="date" defaultValue={today} max={today} error={fe.expense_date} />
      <Button type="submit" variant="secondary" disabled={pending} className="col-span-2 md:col-span-1">{pending ? "Saving…" : "Add expense"}</Button>
    </form>
  );
}

export const Money = ({ n }: { n: number }) => <span className="tabular-nums">{formatINR(n)}</span>;
