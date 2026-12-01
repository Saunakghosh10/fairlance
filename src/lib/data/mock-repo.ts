// Local stand-in for Supabase, used when no Supabase keys are set.
// Data lives in .data/mock-db.json (git-ignored). Every query filters by the
// signed-in user's id, the same way the RLS policies do in the real database.
import "server-only";
import { createHmac, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { cookies } from "next/headers";
import catalog from "./gear-catalog.json";
import { computeSummary } from "./summary";
import { studioSlug } from "../slug";
import type { Repo } from "./repo";
import type {
  CatalogItem,
  ComingSoonFeature,
  GearAsset,
  GearRepair,
  Project,
  ProjectExpense,
  ProjectTask,
  RecurringOverhead,
  Studio,
} from "../types";

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DATA_DIR, "mock-db.json");
export const FILES_DIR = path.join(DATA_DIR, "files");
const SESSION_COOKIE = "fl_mock_session";

type MockUser = { id: string; email: string; password_hash: string };
type DB = {
  users: MockUser[];
  studios: Studio[];
  projects: Omit<Project, "balance_due">[];
  project_tasks: ProjectTask[];
  project_expenses: ProjectExpense[];
  recurring_overheads: RecurringOverhead[];
  gear_assets: GearAsset[];
  gear_repairs: GearRepair[];
  gear_availability: { id: string; user_id: string; gear_id: string; vacant_date: string }[];
  feature_interest: { id: string; user_id: string; feature: ComingSoonFeature; created_at: string }[];
};

export const DEMO_EMAIL = "demo@fairlance.in";
export const DEMO_PASSWORD = "fairlance123";

// ---------- storage ----------
function load(): DB {
  if (!fs.existsSync(DB_FILE)) {
    const db = seed();
    save(db);
    return db;
  }
  return JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
}
function save(db: DB) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE + ".tmp", JSON.stringify(db, null, 1));
  fs.renameSync(DB_FILE + ".tmp", DB_FILE);
}
function mutate<T>(fn: (db: DB) => T): T {
  const db = load();
  const out = fn(db);
  save(db);
  return out;
}

// ---------- passwords + session ----------
function hashPassword(pw: string) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(pw, salt, 32).toString("hex")}`;
}
function verifyPassword(pw: string, stored: string) {
  const [salt, hash] = stored.split(":");
  const a = Buffer.from(hash, "hex");
  const b = scryptSync(pw, salt, 32);
  return a.length === b.length && timingSafeEqual(a, b);
}
function secret() {
  if (process.env.MOCK_SESSION_SECRET) return process.env.MOCK_SESSION_SECRET;
  const f = path.join(DATA_DIR, "session-secret");
  if (!fs.existsSync(f)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(f, randomBytes(32).toString("hex"));
  }
  return fs.readFileSync(f, "utf8");
}
const sign = (v: string) => `${v}.${createHmac("sha256", secret()).update(v).digest("base64url")}`;
function unsign(token: string | undefined) {
  if (!token) return null;
  const i = token.lastIndexOf(".");
  const v = token.slice(0, i);
  const expected = Buffer.from(sign(v));
  const given = Buffer.from(token);
  return expected.length === given.length && timingSafeEqual(expected, given) ? v : null;
}

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const daysFromNow = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return iso(d);
};
const thisMonthDay = (day: number) => {
  const d = new Date();
  // capped at today so seeded costs are never in the future (early in a month)
  return iso(new Date(d.getFullYear(), d.getMonth(), Math.min(day, d.getDate())));
};

function newStudio(userId: string, studioName: string): Studio {
  return {
    id: randomUUID(),
    user_id: userId,
    studio_name: studioName,
    slug: studioSlug(studioName, userId),
    phone: null,
    upi_id: null,
    avatar_url: null,
    address: null,
    blood_group: null,
    emergency_contact: null,
    is_professional_studio: false,
    gst_number: null,
    gst_not_registered: false,
    kyc_status: "not_started",
  };
}

// ---------- demo data so the dashboard has something real to show ----------
function seed(): DB {
  const uid = randomUUID();
  const now = new Date().toISOString();
  const db: DB = {
    users: [{ id: uid, email: DEMO_EMAIL, password_hash: hashPassword(DEMO_PASSWORD) }],
    studios: [
      {
        ...newStudio(uid, "Golden Hour Studios"),
        phone: "+91 98300 12345",
        upi_id: "goldenhour@okhdfcbank",
        address: "14 Lake Road, Kolkata 700029",
        blood_group: "B+",
        emergency_contact: "Ananya Ghosh, +91 98310 55555",
      },
    ],
    projects: [],
    project_tasks: [],
    project_expenses: [],
    recurring_overheads: [],
    gear_assets: [],
    gear_repairs: [],
    gear_availability: [],
    feature_interest: [],
  };
  const P = (p: Partial<Project> & Pick<Project, "title" | "client_name" | "deal_value" | "advance_paid">) => {
    const row = {
      id: randomUUID(),
      user_id: uid,
      client_phone: null,
      shoot_date: null,
      deadline: null,
      category: null,
      deliverable_status: "Not started",
      progress_pct: 0,
      invoice_url: null,
      quotation_url: null,
      created_at: now,
      ...p,
    } as Omit<Project, "balance_due">;
    db.projects.push(row);
    return row.id;
  };
  const wedding = P({ title: "Sharma wedding", client_name: "Riya & Arjun Sharma", client_phone: "+91 98311 22334", category: "Wedding", deal_value: 185000, advance_paid: 90000, shoot_date: thisMonthDay(6), deadline: daysFromNow(24), deliverable_status: "Editing" });
  const brand = P({ title: "Biba festive lookbook", client_name: "Biba Apparels", category: "Brand-Product", deal_value: 65000, advance_paid: 65000, shoot_date: thisMonthDay(11), deadline: daysFromNow(6), deliverable_status: "Photos Delivered" });
  const event = P({ title: "TechSparks after-party", client_name: "YourStory Media", category: "Event", deal_value: 42000, advance_paid: 20000, shoot_date: thisMonthDay(18), deadline: daysFromNow(12), deliverable_status: "Shoot done" });
  P({ title: "Mukherjee reception", client_name: "Sneha & Rahul Mukherjee", category: "Wedding", deal_value: 120000, advance_paid: 30000, shoot_date: daysFromNow(40), deadline: daysFromNow(70) });

  const T = (project_id: string, names: string[], done: number) =>
    names.forEach((task_name, i) =>
      db.project_tasks.push({ id: randomUUID(), project_id, user_id: uid, task_name, is_completed: i < done, created_at: now }),
    ) ?? syncProgress(db, project_id); // the DB trigger does this in Supabase
  T(wedding, ["Back up all cards", "Cull 3,200 photos", "Colour grade highlights", "Edit 60-second reel", "Deliver full gallery", "Print album"], 3);
  T(brand, ["Retouch 40 hero shots", "Export web sizes", "Send final link"], 3);
  T(event, ["Back up cards", "Pick 150 best", "Edit and deliver"], 1);

  const E = (project_id: string, description: string, amount: number, day: number) =>
    db.project_expenses.push({ id: randomUUID(), user_id: uid, project_id, description, amount, expense_date: thisMonthDay(day) });
  E(wedding, "Second shooter", 12000, 6);
  E(wedding, "Cab and travel", 3800, 6);
  E(wedding, "Album printing advance", 9500, 9);
  E(brand, "Studio floor rent", 6000, 11);
  E(brand, "Model fees", 8000, 11);
  E(event, "Lighting assistant", 2500, 18);

  const O = (name: string, monthly_cost: number) =>
    db.recurring_overheads.push({ id: randomUUID(), user_id: uid, name, category: "software", monthly_cost, is_active: true });
  O("Adobe Lightroom + Photoshop", 1675);
  O("Google One 2 TB", 650);
  O("Pixieset gallery", 800);

  const G = (category: GearAsset["category"], name: string, purchase_price: number, monthsAgo: number) => {
    const id = randomUUID();
    db.gear_assets.push({ id, user_id: uid, category, name, purchase_price, purchase_date: daysFromNow(-30 * monthsAgo), useful_life_months: 60, created_at: now });
    return id;
  };
  const a7 = G("Camera", "Sony Alpha 7 IV", 242000, 14);
  G("Lens", "Sony FE 24-70mm F2.8 GM II", 189000, 10);
  G("Lens", "Sony FE 85mm F1.4 GM II", 158000, 4);
  const drone = G("Drone", "DJI Air 3S", 112000, 6);
  G("Gimbals", "DJI RS 4", 46000, 8);
  db.gear_repairs.push({ id: randomUUID(), user_id: uid, gear_id: a7, repair_date: thisMonthDay(3), cost: 4200, note: "Sensor cleaning and shutter check" });
  [3, 4, 10].forEach((n) => db.gear_availability.push({ id: randomUUID(), user_id: uid, gear_id: drone, vacant_date: daysFromNow(n) }));
  return db;
}

// ---------- the repo ----------
const withBalance = (p: Omit<Project, "balance_due">): Project => ({ ...p, balance_due: p.deal_value - p.advance_paid });

function syncProgress(db: DB, projectId: string) {
  const tasks = db.project_tasks.filter((t) => t.project_id === projectId);
  const done = tasks.filter((t) => t.is_completed).length;
  const p = db.projects.find((x) => x.id === projectId);
  if (p) p.progress_pct = tasks.length ? Math.round((100 * done) / tasks.length) : 0;
}

export async function createMockRepo(): Promise<Repo> {
  const jar = await cookies();
  const sessionUserId = unsign(jar.get(SESSION_COOKIE)?.value);

  const me = () => {
    if (!sessionUserId) throw new Error("Not signed in");
    return sessionUserId;
  };
  const startSession = (userId: string) =>
    jar.set(SESSION_COOKIE, sign(userId), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });

  // owned-row helpers: the mock equivalent of `user_id = auth.uid()`
  const mine = <T extends { user_id: string }>(rows: T[]) => rows.filter((r) => r.user_id === me());
  const findMine = <T extends { id: string; user_id: string }>(rows: T[], id: string) => {
    const row = rows.find((r) => r.id === id && r.user_id === me());
    if (!row) throw new Error("Not found");
    return row;
  };

  return {
    mode: "mock",

    async getUser() {
      if (!sessionUserId) return null;
      const u = load().users.find((x) => x.id === sessionUserId);
      return u ? { id: u.id, email: u.email } : null;
    },
    async signUp({ email, password, studioName }) {
      const e = email.trim().toLowerCase();
      return mutate((db) => {
        if (db.users.some((u) => u.email === e)) return { error: "An account with this email already exists. Sign in instead." };
        const id = randomUUID();
        db.users.push({ id, email: e, password_hash: hashPassword(password) });
        db.studios.push(newStudio(id, studioName.trim() || e.split("@")[0]));
        startSession(id);
        return {};
      });
    },
    async signIn({ email, password }) {
      const u = load().users.find((x) => x.email === email.trim().toLowerCase());
      if (!u || !verifyPassword(password, u.password_hash)) return { error: "Email or password is wrong." };
      startSession(u.id);
      return {};
    },
    async signInWithGoogle() {
      return { error: "Google sign-in turns on once the Supabase keys are added. Use email for now." };
    },
    async signOut() {
      jar.delete(SESSION_COOKIE);
    },
    async getAccessToken() {
      return null;
    },

    async getStudio() {
      return load().studios.find((s) => s.user_id === me()) ?? null;
    },
    async updateStudio(patch) {
      mutate((db) => Object.assign(db.studios.find((s) => s.user_id === me())!, patch));
    },
    async uploadAvatar(file) {
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase().replace(/[^a-z0-9]/g, "");
      const rel = `avatars/${me()}/avatar-${Date.now()}.${ext}`;
      fs.mkdirSync(path.dirname(path.join(FILES_DIR, rel)), { recursive: true });
      fs.writeFileSync(path.join(FILES_DIR, rel), Buffer.from(await file.arrayBuffer()));
      return `/api/mock-files/${rel}`;
    },

    async getSummary() {
      const db = load();
      return computeSummary({
        projects: mine(db.projects).map(withBalance),
        expenses: mine(db.project_expenses),
        overheads: mine(db.recurring_overheads),
        gear: mine(db.gear_assets),
        repairs: mine(db.gear_repairs),
      });
    },

    async listProjects() {
      return mine(load().projects)
        .map(withBalance)
        .sort((a, b) => (b.shoot_date ?? "").localeCompare(a.shoot_date ?? ""));
    },
    async getProject(id) {
      const p = load().projects.find((x) => x.id === id && x.user_id === me());
      return p ? withBalance(p) : null;
    },
    async createProject(input) {
      if ((input.advance_paid ?? 0) > input.deal_value) throw new Error("Amount received can't be more than the deal value");
      return mutate((db) => {
        const row: Omit<Project, "balance_due"> = {
          id: randomUUID(),
          user_id: me(),
          title: input.title,
          client_name: input.client_name,
          client_phone: input.client_phone ?? null,
          shoot_date: input.shoot_date ?? null,
          deadline: input.deadline ?? null,
          category: input.category ?? null,
          deal_value: input.deal_value,
          advance_paid: input.advance_paid ?? 0,
          deliverable_status: "Not started",
          progress_pct: 0,
          invoice_url: null,
          quotation_url: null,
          created_at: new Date().toISOString(),
        };
        db.projects.push(row);
        return withBalance(row);
      });
    },
    async updateProject(id, patch) {
      mutate((db) => {
        const p = findMine(db.projects, id);
        const next = { ...p, ...patch };
        if (next.advance_paid > next.deal_value) throw new Error("Deal value can't be less than the amount already received");
        Object.assign(p, patch);
      });
    },
    async recordPayment(id, amount) {
      if (!(amount > 0)) throw new Error("Payment must be more than zero");
      return mutate((db) => {
        const p = findMine(db.projects, id);
        if (p.advance_paid + amount > p.deal_value) throw new Error("This is more than the balance due");
        p.advance_paid += amount;
        return withBalance(p);
      });
    },
    async setDocumentUrl(id, docType, url) {
      mutate((db) => {
        const p = findMine(db.projects, id);
        if (docType === "invoice") p.invoice_url = url;
        else p.quotation_url = url;
      });
    },
    async saveDocumentFile(rel, bytes) {
      const full = `invoices/${me()}/${rel}`;
      fs.mkdirSync(path.dirname(path.join(FILES_DIR, full)), { recursive: true });
      fs.writeFileSync(path.join(FILES_DIR, full), bytes);
      return `/api/mock-files/${full}`;
    },

    async listTasks(projectId) {
      return mine(load().project_tasks).filter((t) => t.project_id === projectId);
    },
    async addTask(projectId, task_name) {
      mutate((db) => {
        findMine(db.projects, projectId);
        db.project_tasks.push({ id: randomUUID(), project_id: projectId, user_id: me(), task_name, is_completed: false, created_at: new Date().toISOString() });
        syncProgress(db, projectId);
      });
    },
    async setTaskDone(taskId, done) {
      mutate((db) => {
        const t = findMine(db.project_tasks, taskId);
        t.is_completed = done;
        syncProgress(db, t.project_id);
      });
    },
    async deleteTask(taskId) {
      mutate((db) => {
        const t = findMine(db.project_tasks, taskId);
        db.project_tasks = db.project_tasks.filter((x) => x.id !== taskId);
        syncProgress(db, t.project_id);
      });
    },

    async listExpenses(projectId) {
      return mine(load().project_expenses)
        .filter((e) => !projectId || e.project_id === projectId)
        .sort((a, b) => b.expense_date.localeCompare(a.expense_date));
    },
    async addExpense(projectId, description, amount, expense_date) {
      mutate((db) => {
        findMine(db.projects, projectId);
        db.project_expenses.push({ id: randomUUID(), user_id: me(), project_id: projectId, description, amount, expense_date });
      });
    },

    async listOverheads() {
      return mine(load().recurring_overheads);
    },
    async addOverhead(name, monthly_cost) {
      mutate((db) => db.recurring_overheads.push({ id: randomUUID(), user_id: me(), name, category: "software", monthly_cost, is_active: true }));
    },
    async setOverheadActive(id, active) {
      mutate((db) => (findMine(db.recurring_overheads, id).is_active = active));
    },

    async listGear() {
      return mine(load().gear_assets).sort((a, b) => b.created_at.localeCompare(a.created_at));
    },
    async getGear(id) {
      return load().gear_assets.find((g) => g.id === id && g.user_id === me()) ?? null;
    },
    async addGear(input) {
      return mutate((db) => {
        const row: GearAsset = {
          id: randomUUID(),
          user_id: me(),
          category: input.category,
          name: input.name,
          purchase_price: input.purchase_price ?? 0,
          purchase_date: input.purchase_date ?? null,
          useful_life_months: input.useful_life_months ?? 60,
          created_at: new Date().toISOString(),
        };
        db.gear_assets.push(row);
        return row;
      });
    },
    async searchCatalog(category, query) {
      const q = query.trim().toLowerCase();
      return (catalog as CatalogItem[])
        .filter((c) => (!category || c.category === category) && c.standard_name.toLowerCase().includes(q))
        .slice(0, 8);
    },
    async listVacantDates(gearId) {
      return mine(load().gear_availability)
        .filter((a) => a.gear_id === gearId)
        .map((a) => a.vacant_date)
        .sort();
    },
    async setVacantDates(gearId, dates) {
      mutate((db) => {
        findMine(db.gear_assets, gearId);
        db.gear_availability = db.gear_availability.filter((a) => a.gear_id !== gearId);
        [...new Set(dates)].forEach((vacant_date) =>
          db.gear_availability.push({ id: randomUUID(), user_id: me(), gear_id: gearId, vacant_date }),
        );
      });
    },
    async listRepairs(gearId) {
      return mine(load().gear_repairs)
        .filter((r) => !gearId || r.gear_id === gearId)
        .sort((a, b) => b.repair_date.localeCompare(a.repair_date));
    },
    async addRepair(gearId, input) {
      mutate((db) => {
        findMine(db.gear_assets, gearId);
        db.gear_repairs.push({ id: randomUUID(), user_id: me(), gear_id: gearId, repair_date: input.repair_date, cost: input.cost, note: input.note ?? null });
      });
    },

    async logFeatureInterest(feature) {
      mutate((db) => db.feature_interest.push({ id: randomUUID(), user_id: me(), feature, created_at: new Date().toISOString() }));
    },

    async listFeatureInterest() {
      return [...new Set(mine(load().feature_interest).map((r) => r.feature))];
    },
  };
}
