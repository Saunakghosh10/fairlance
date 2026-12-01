"use server";
import { todayISO } from "@/lib/format";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/data/repo";
import { DELIVERABLE_STATUSES, PROJECT_CATEGORIES, type ProjectCategory } from "@/lib/types";

export type FormState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const PHONE_RE = /^(\+91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}$/;
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const money = (f: FormData, k: string) => {
  const raw = str(f, k).replace(/[,₹\s]/g, "");
  return raw === "" ? 0 : Number(raw);
};
const fail = (e: unknown, fallback: string): FormState => ({ error: e instanceof Error ? e.message : fallback });
const refresh = (id?: string) => {
  revalidatePath("/projects");
  revalidatePath("/dashboard");
  if (id) revalidatePath(`/projects/${id}`);
};

export async function createProjectAction(_p: FormState, f: FormData): Promise<FormState> {
  const { repo } = await requireUser();
  const title = str(f, "title");
  const client_name = str(f, "client_name");
  const client_phone = str(f, "client_phone") || null;
  const category = (str(f, "category") || null) as ProjectCategory | null;
  const shoot_date = str(f, "shoot_date") || null;
  const deadline = str(f, "deadline") || null;
  const deal_value = money(f, "deal_value");
  const advance_paid = money(f, "advance_paid");
  const errs: Record<string, string> = {};
  if (title.length < 2) errs.title = "Give the project a name.";
  if (client_name.length < 2) errs.client_name = "Enter the client's name.";
  if (client_phone && !PHONE_RE.test(client_phone)) errs.client_phone = "Use a 10-digit Indian mobile number.";
  if (category && !PROJECT_CATEGORIES.includes(category)) errs.category = "Pick a category.";
  if (shoot_date && !ISO.test(shoot_date)) errs.shoot_date = "Pick a valid date.";
  if (deadline && !ISO.test(deadline)) errs.deadline = "Pick a valid date.";
  if (shoot_date && deadline && deadline < shoot_date) errs.deadline = "Delivery can't be before the shoot.";
  if (!Number.isFinite(deal_value) || deal_value <= 0) errs.deal_value = "Enter the agreed amount.";
  if (!Number.isFinite(advance_paid) || advance_paid < 0) errs.advance_paid = "Enter 0 or more.";
  else if (advance_paid > deal_value) errs.advance_paid = "Advance can't be more than the deal.";
  if (Object.keys(errs).length) return { error: "Fix the marked fields.", fieldErrors: errs };
  let id: string;
  try {
    id = (await repo.createProject({ title, client_name, client_phone, category, shoot_date, deadline, deal_value, advance_paid })).id;
  } catch (e) {
    return fail(e, "Couldn't create the project.");
  }
  refresh();
  redirect(`/projects/${id}`);
}

export async function setStatusAction(id: string, status: string): Promise<FormState> {
  const { repo } = await requireUser();
  if (!(DELIVERABLE_STATUSES as readonly string[]).includes(status)) return { error: "Unknown status." };
  try { await repo.updateProject(id, { deliverable_status: status }); } catch (e) { return fail(e, "Couldn't update status."); }
  refresh(id);
  return { ok: true };
}

export async function recordPaymentAction(id: string, _p: FormState, f: FormData): Promise<FormState> {
  const { repo } = await requireUser();
  const amount = money(f, "amount");
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter the amount received.", fieldErrors: { amount: "Enter the amount received." } };
  try { await repo.recordPayment(id, amount); } catch (e) { return fail(e, "Couldn't record the payment."); }
  refresh(id);
  return { ok: true };
}

export async function addExpenseAction(id: string, _p: FormState, f: FormData): Promise<FormState> {
  const { repo } = await requireUser();
  const description = str(f, "description").slice(0, 120);
  const amount = money(f, "amount");
  const date = str(f, "expense_date");
  const errs: Record<string, string> = {};
  if (description.length < 2) errs.description = "What was it for?";
  if (!Number.isFinite(amount) || amount <= 0) errs.amount = "Enter the amount.";
  if (!ISO.test(date) || date > todayISO()) errs.expense_date = "Pick a date that isn't in the future.";
  if (Object.keys(errs).length) return { error: "Fix the marked fields.", fieldErrors: errs };
  try { await repo.addExpense(id, description, amount, date); } catch (e) { return fail(e, "Couldn't add the expense."); }
  refresh(id);
  return { ok: true };
}

export async function addTaskAction(id: string, _p: FormState, f: FormData): Promise<FormState> {
  const { repo } = await requireUser();
  const name = str(f, "task_name").slice(0, 200);
  if (!name) return { error: "Type a task first." };
  try { await repo.addTask(id, name); } catch (e) { return fail(e, "Couldn't add the task."); }
  refresh(id);
  return { ok: true };
}

export async function toggleTaskAction(projectId: string, taskId: string, done: boolean) {
  const { repo } = await requireUser();
  await repo.setTaskDone(taskId, done);
  refresh(projectId);
}

export async function deleteTaskAction(projectId: string, taskId: string) {
  const { repo } = await requireUser();
  await repo.deleteTask(taskId);
  refresh(projectId);
}
