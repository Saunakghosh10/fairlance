// Mirrors the SQL view public.current_month_profit_summary so the mock layer
// shows the same numbers the real database would. Keep the two in sync.
import { todayISO } from "../format";
import type { GearAsset, GearRepair, Project, ProjectExpense, ProfitSummary, RecurringOverhead } from "../types";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const r2 = (n: number) => Math.round(n * 100) / 100;

// "This month" is the month in India (see todayISO).
export function monthBounds(now = new Date()) {
  const [y, m] = todayISO(now).split("-").map(Number);
  const start = new Date(Date.UTC(y, m - 1, 1));
  const end = new Date(Date.UTC(y, m, 1));
  return { start: iso(start), end: iso(end) };
}

function addMonths(date: string, months: number) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCMonth(d.getUTCMonth() + months);
  return iso(d);
}

export function computeSummary(input: {
  projects: Project[];
  expenses: ProjectExpense[];
  overheads: RecurringOverhead[];
  gear: GearAsset[];
  repairs: GearRepair[];
}): ProfitSummary {
  const { start, end } = monthBounds();
  const inMonth = (d: string | null) => !!d && d >= start && d < end;

  const monthProjects = input.projects.filter((p) => inMonth(p.shoot_date ?? p.created_at.slice(0, 10)));
  const gross_revenue = monthProjects.reduce((s, p) => s + p.deal_value, 0);
  const amount_received = monthProjects.reduce((s, p) => s + p.advance_paid, 0);
  const active_shoot_costs = input.expenses.filter((e) => inMonth(e.expense_date)).reduce((s, e) => s + e.amount, 0);
  const software_costs = input.overheads.filter((o) => o.is_active).reduce((s, o) => s + o.monthly_cost, 0);
  const depreciation = input.gear
    .filter((g) => !g.purchase_date || (g.purchase_date < end && addMonths(g.purchase_date, g.useful_life_months) > start))
    .reduce((s, g) => s + r2(g.purchase_price / g.useful_life_months), 0);
  const repair_costs = input.repairs.filter((r) => inMonth(r.repair_date)).reduce((s, r) => s + r.cost, 0);
  const other_expenses = software_costs + depreciation + repair_costs;

  return {
    month_start: start,
    gross_revenue: r2(gross_revenue),
    amount_received: r2(amount_received),
    project_count: monthProjects.length,
    active_shoot_costs: r2(active_shoot_costs),
    software_costs: r2(software_costs),
    depreciation: r2(depreciation),
    repair_costs: r2(repair_costs),
    other_expenses: r2(other_expenses),
    true_net_profit: r2(gross_revenue - active_shoot_costs - other_expenses),
  };
}
