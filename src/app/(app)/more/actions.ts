"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/data/repo";
import { COMING_SOON_FEATURES, type ComingSoonFeature } from "@/lib/types";

export type MoreState = { ok?: boolean; error?: string };

export async function addOverheadAction(_p: MoreState, f: FormData): Promise<MoreState> {
  const { repo } = await requireUser();
  const name = String(f.get("name") ?? "").trim().slice(0, 80);
  const cost = Number(String(f.get("monthly_cost") ?? "").replace(/[,₹\s]/g, ""));
  if (name.length < 2) return { error: "Name the subscription." };
  if (!Number.isFinite(cost) || cost <= 0) return { error: "Enter what it costs a month." };
  try { await repo.addOverhead(name, cost); } catch (e) { return { error: e instanceof Error ? e.message : "Couldn't save." }; }
  revalidatePath("/more");
  revalidatePath("/dashboard");
  return { ok: true };
}

export async function setOverheadActiveAction(id: string, active: boolean) {
  const { repo } = await requireUser();
  await repo.setOverheadActive(id, active);
  revalidatePath("/more");
  revalidatePath("/dashboard");
}

export async function notifyMeAction(feature: string): Promise<MoreState> {
  const { repo } = await requireUser();
  if (!(COMING_SOON_FEATURES as readonly string[]).includes(feature)) return { error: "Unknown feature." };
  try { await repo.logFeatureInterest(feature as ComingSoonFeature); } catch { return { error: "Couldn't save. Try again." }; }
  revalidatePath("/more");
  revalidatePath("/dashboard");
  return { ok: true };
}
