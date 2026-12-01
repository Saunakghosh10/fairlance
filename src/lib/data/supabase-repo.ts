import "server-only";
import { createClient } from "../supabase/server";
import type { Repo } from "./repo";
import type { CatalogItem, ComingSoonFeature, GearAsset, Project, ProfitSummary, Studio } from "../types";

const num = (v: unknown) => (v == null ? 0 : Number(v));

// Postgres numeric arrives as a string; normalise once here.
const toProject = (r: Record<string, unknown>): Project =>
  ({ ...r, deal_value: num(r.deal_value), advance_paid: num(r.advance_paid), balance_due: num(r.balance_due) }) as Project;
const toGear = (r: Record<string, unknown>): GearAsset => ({ ...r, purchase_price: num(r.purchase_price) }) as GearAsset;

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export async function createSupabaseRepo(): Promise<Repo> {
  const sb = await createClient();

  const uid = async () => {
    const { data } = await sb.auth.getUser();
    if (!data.user) throw new Error("Not signed in");
    return data.user.id;
  };

  return {
    mode: "supabase",

    async getUser() {
      const { data } = await sb.auth.getUser();
      return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
    },
    async signUp({ email, password, studioName }) {
      const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
      const { data, error } = await sb.auth.signUp({
        email,
        password,
        options: { data: { studio_name: studioName }, emailRedirectTo: `${site}/auth/callback` },
      });
      if (error) return { error: error.message };
      return { needsEmailConfirm: !data.session };
    },
    async signIn({ email, password }) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      return error ? { error: error.message } : {};
    },
    async signInWithGoogle(redirectTo) {
      const { data, error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
      return error ? { error: error.message } : { url: data.url };
    },
    async signOut() {
      await sb.auth.signOut();
    },
    async getAccessToken() {
      const { data } = await sb.auth.getSession();
      return data.session?.access_token ?? null;
    },

    async getStudio() {
      return check(await sb.from("studios").select("*").maybeSingle()) as Studio | null;
    },
    async updateStudio(patch) {
      check(await sb.from("studios").update({ ...patch, updated_at: new Date().toISOString() }).eq("user_id", await uid()));
    },
    async uploadAvatar(file) {
      const id = await uid();
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const path = `${id}/avatar-${Date.now()}.${ext}`;
      check(await sb.storage.from("avatars").upload(path, file, { contentType: file.type, upsert: true }));
      return sb.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    },

    async getSummary() {
      const row = check(await sb.from("current_month_profit_summary").select("*").maybeSingle()) as Record<string, unknown> | null;
      const keys = ["gross_revenue", "amount_received", "project_count", "active_shoot_costs", "software_costs", "depreciation", "repair_costs", "other_expenses", "true_net_profit"] as const;
      const out = { month_start: String(row?.month_start ?? "") } as ProfitSummary;
      for (const k of keys) (out as Record<string, unknown>)[k] = num(row?.[k]);
      return out;
    },

    async listProjects() {
      const rows = check(await sb.from("projects").select("*").order("shoot_date", { ascending: false, nullsFirst: false }));
      return (rows ?? []).map(toProject);
    },
    async getProject(id) {
      const row = check(await sb.from("projects").select("*").eq("id", id).maybeSingle());
      return row ? toProject(row) : null;
    },
    async createProject(input) {
      return toProject(check(await sb.from("projects").insert(input).select("*").single())!);
    },
    async updateProject(id, patch) {
      check(await sb.from("projects").update(patch).eq("id", id));
    },
    async recordPayment(id, amount) {
      return toProject(check(await sb.rpc("record_payment", { p_project_id: id, p_amount: amount })));
    },
    async setDocumentUrl(id, docType, url) {
      check(await sb.from("projects").update(docType === "invoice" ? { invoice_url: url } : { quotation_url: url }).eq("id", id));
    },
    async saveDocumentFile(path, bytes) {
      const full = `${await uid()}/${path}`;
      check(await sb.storage.from("invoices").upload(full, bytes, { contentType: "application/pdf", upsert: true }));
      return sb.storage.from("invoices").getPublicUrl(full).data.publicUrl;
    },

    async listTasks(projectId) {
      return check(await sb.from("project_tasks").select("*").eq("project_id", projectId).order("created_at")) ?? [];
    },
    async addTask(projectId, task_name) {
      check(await sb.from("project_tasks").insert({ project_id: projectId, task_name }));
    },
    async setTaskDone(taskId, done) {
      // the project_tasks_progress trigger recalculates projects.progress_pct
      check(await sb.from("project_tasks").update({ is_completed: done }).eq("id", taskId));
    },
    async deleteTask(taskId) {
      check(await sb.from("project_tasks").delete().eq("id", taskId));
    },

    async listExpenses(projectId) {
      let q = sb.from("project_expenses").select("*").order("expense_date", { ascending: false });
      if (projectId) q = q.eq("project_id", projectId);
      return (check(await q) ?? []).map((r) => ({ ...r, amount: num(r.amount) }));
    },
    async addExpense(projectId, description, amount, expense_date) {
      check(await sb.from("project_expenses").insert({ project_id: projectId, description, amount, expense_date }));
    },

    async listOverheads() {
      return (check(await sb.from("recurring_overheads").select("*").order("created_at")) ?? []).map((r) => ({ ...r, monthly_cost: num(r.monthly_cost) }));
    },
    async addOverhead(name, monthly_cost) {
      check(await sb.from("recurring_overheads").insert({ name, monthly_cost }));
    },
    async setOverheadActive(id, is_active) {
      check(await sb.from("recurring_overheads").update({ is_active }).eq("id", id));
    },

    async listGear() {
      return (check(await sb.from("gear_assets").select("*").order("created_at", { ascending: false })) ?? []).map(toGear);
    },
    async getGear(id) {
      const row = check(await sb.from("gear_assets").select("*").eq("id", id).maybeSingle());
      return row ? toGear(row) : null;
    },
    async addGear(input) {
      return toGear(check(await sb.from("gear_assets").insert(input).select("*").single())!);
    },
    async searchCatalog(category, query) {
      const safe = query.replace(/[%_,()]/g, " ").trim();
      let q = sb.from("gear_catalog").select("category, standard_name").ilike("standard_name", `%${safe}%`).limit(8);
      if (category) q = q.eq("category", category);
      return (check(await q) ?? []) as CatalogItem[];
    },
    async listVacantDates(gearId) {
      const rows = check(await sb.from("gear_availability").select("vacant_date").eq("gear_id", gearId).order("vacant_date"));
      return (rows ?? []).map((r) => r.vacant_date as string);
    },
    async setVacantDates(gearId, dates) {
      // replace the set: delete dates no longer picked, insert new ones
      const cur = check(await sb.from("gear_availability").select("vacant_date").eq("gear_id", gearId));
      const current = new Set((cur ?? []).map((r) => r.vacant_date as string));
      const wanted = new Set(dates);
      const remove = [...current].filter((d) => !wanted.has(d));
      const add = [...wanted].filter((d) => !current.has(d));
      if (remove.length) check(await sb.from("gear_availability").delete().eq("gear_id", gearId).in("vacant_date", remove));
      if (add.length) check(await sb.from("gear_availability").insert(add.map((vacant_date) => ({ gear_id: gearId, vacant_date }))));
    },
    async listRepairs(gearId) {
      let q = sb.from("gear_repairs").select("*").order("repair_date", { ascending: false });
      if (gearId) q = q.eq("gear_id", gearId);
      return (check(await q) ?? []).map((r) => ({ ...r, cost: num(r.cost) }));
    },
    async addRepair(gearId, input) {
      check(await sb.from("gear_repairs").insert({ gear_id: gearId, ...input }));
    },

    async logFeatureInterest(feature) {
      check(await sb.from("feature_interest").insert({ feature }));
    },

    async listFeatureInterest() {
      const rows = check(await sb.from("feature_interest").select("feature")) as { feature: ComingSoonFeature }[] | null;
      return [...new Set((rows ?? []).map((r) => r.feature))];
    },
  };
}
