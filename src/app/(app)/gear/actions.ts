"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/data/repo";
import { GEAR_CATEGORIES, type GearCategory } from "@/lib/types";

export type GearState = { error?: string; fieldErrors?: Record<string, string>; ok?: boolean };
const ISO = /^\d{4}-\d{2}-\d{2}$/;

export async function addGearAction(_p: GearState, f: FormData): Promise<GearState> {
  const { repo } = await requireUser();
  const category = String(f.get("category") ?? "") as GearCategory;
  const name = String(f.get("name") ?? "").trim();
  const price = Number(f.get("purchase_price") || 0);
  const date = String(f.get("purchase_date") ?? "");
  const life = Number(f.get("useful_life_months") || 60);
  const errs: Record<string, string> = {};
  if (!GEAR_CATEGORIES.includes(category)) errs.category = "Pick a category.";
  if (name.length < 2) errs.name = "Enter the model name.";
  if (!Number.isFinite(price) || price < 0) errs.purchase_price = "Enter the price you paid.";
  if (date && (!ISO.test(date) || date > new Date().toISOString().slice(0, 10))) errs.purchase_date = "Pick a date that isn't in the future.";
  if (!Number.isInteger(life) || life < 1 || life > 240) errs.useful_life_months = "Between 1 and 240 months.";
  if (Object.keys(errs).length) return { error: "Fix the marked fields.", fieldErrors: errs };
  let id: string;
  try {
    id = (await repo.addGear({ category, name, purchase_price: price, purchase_date: date || null, useful_life_months: life })).id;
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't add the gear." };
  }
  revalidatePath("/gear");
  redirect(`/gear/${id}`);
}

export async function setVacantDatesAction(gearId: string, dates: string[]): Promise<GearState> {
  const { repo } = await requireUser();
  const today = new Date().toISOString().slice(0, 10);
  const clean = [...new Set(dates)].filter((d) => ISO.test(d) && d >= today).slice(0, 120);
  try {
    await repo.setVacantDates(gearId, clean);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't save dates." };
  }
  revalidatePath(`/gear/${gearId}`);
  return { ok: true };
}

export async function addRepairAction(gearId: string, _p: GearState, f: FormData): Promise<GearState> {
  const { repo } = await requireUser();
  const cost = Number(f.get("cost") || 0);
  const repair_date = String(f.get("repair_date") ?? "");
  const note = String(f.get("note") ?? "").trim().slice(0, 200) || undefined;
  if (!(cost > 0)) return { error: "Enter what the repair cost.", fieldErrors: { cost: "Enter what the repair cost." } };
  if (!ISO.test(repair_date) || repair_date > new Date().toISOString().slice(0, 10))
    return { error: "Pick the repair date.", fieldErrors: { repair_date: "Pick a date that isn't in the future." } };
  try {
    await repo.addRepair(gearId, { repair_date, cost, note });
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Couldn't save the repair." };
  }
  revalidatePath(`/gear/${gearId}`);
  revalidatePath("/dashboard");
  return { ok: true };
}
