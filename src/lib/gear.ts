import type { GearAsset } from "./types";

/** Straight-line book value today (matches the view's monthly depreciation). */
export function gearBookValue(g: GearAsset, now = new Date()) {
  if (!g.purchase_date) return g.purchase_price;
  const p = new Date(g.purchase_date + "T00:00:00");
  const months = (now.getFullYear() - p.getFullYear()) * 12 + (now.getMonth() - p.getMonth());
  const left = Math.max(0, g.useful_life_months - Math.max(0, months));
  return Math.round((g.purchase_price * left) / g.useful_life_months);
}

export const monthlyWear = (g: GearAsset) => Math.round(g.purchase_price / g.useful_life_months);
