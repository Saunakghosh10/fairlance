// One interface, two backends:
//   * SupabaseRepo – real Supabase (anon key + RLS), used when NEXT_PUBLIC_SUPABASE_URL is set
//   * MockRepo     – local JSON file in .data/, used when no keys are configured
// Pages and server actions only ever talk to `Repo`, so switching is an env change.
import "server-only";
import type {
  CatalogItem,
  ComingSoonFeature,
  DocType,
  GearAsset,
  GearCategory,
  GearRepair,
  NewGear,
  NewProject,
  ProfitSummary,
  Project,
  ProjectExpense,
  ProjectPatch,
  ProjectTask,
  RecurringOverhead,
  SessionUser,
  Studio,
  StudioPatch,
} from "../types";

export type AuthResult = { error?: string; needsEmailConfirm?: boolean };

export interface Repo {
  readonly mode: "supabase" | "mock";

  // auth
  getUser(): Promise<SessionUser | null>;
  signUp(input: { email: string; password: string; studioName: string }): Promise<AuthResult>;
  signIn(input: { email: string; password: string }): Promise<AuthResult>;
  signInWithGoogle(redirectTo: string): Promise<{ url?: string; error?: string }>;
  signOut(): Promise<void>;
  /** Short-lived token Sayan's FastAPI can verify (Supabase JWT). Null in mock mode. */
  getAccessToken(): Promise<string | null>;

  // studio profile
  getStudio(): Promise<Studio | null>;
  updateStudio(patch: StudioPatch): Promise<void>;
  uploadAvatar(file: File): Promise<string>;

  // dashboard
  getSummary(): Promise<ProfitSummary>;

  // projects
  listProjects(): Promise<Project[]>;
  getProject(id: string): Promise<Project | null>;
  createProject(input: NewProject): Promise<Project>;
  updateProject(id: string, patch: ProjectPatch): Promise<void>;
  recordPayment(id: string, amount: number): Promise<Project>;
  setDocumentUrl(id: string, docType: DocType, url: string): Promise<void>;
  saveDocumentFile(path: string, bytes: Uint8Array): Promise<string>;

  listTasks(projectId: string): Promise<ProjectTask[]>;
  addTask(projectId: string, taskName: string): Promise<void>;
  setTaskDone(taskId: string, done: boolean): Promise<void>;
  deleteTask(taskId: string): Promise<void>;

  listExpenses(projectId?: string): Promise<ProjectExpense[]>;
  addExpense(projectId: string, description: string, amount: number, date: string): Promise<void>;

  listOverheads(): Promise<RecurringOverhead[]>;
  addOverhead(name: string, monthlyCost: number): Promise<void>;
  setOverheadActive(id: string, active: boolean): Promise<void>;

  // gear
  listGear(): Promise<GearAsset[]>;
  getGear(id: string): Promise<GearAsset | null>;
  addGear(input: NewGear): Promise<GearAsset>;
  searchCatalog(category: GearCategory | null, query: string): Promise<CatalogItem[]>;
  listVacantDates(gearId: string): Promise<string[]>;
  setVacantDates(gearId: string, dates: string[]): Promise<void>;
  listRepairs(gearId?: string): Promise<GearRepair[]>;
  addRepair(gearId: string, input: { repair_date: string; cost: number; note?: string }): Promise<void>;

  logFeatureInterest(feature: ComingSoonFeature): Promise<void>;
  listFeatureInterest(): Promise<ComingSoonFeature[]>;
}

export const isSupabaseConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

export async function getRepo(): Promise<Repo> {
  if (isSupabaseConfigured()) {
    const { createSupabaseRepo } = await import("./supabase-repo");
    return createSupabaseRepo();
  }
  if (process.env.VERCEL) {
    // The mock store writes to local disk, which Vercel doesn't keep. Fail loudly.
    throw new Error("Supabase is not configured: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in Vercel.");
  }
  const { createMockRepo } = await import("./mock-repo");
  return createMockRepo();
}

/** Repo + signed-in user, or redirect to sign-in. Use in every protected page/action. */
export async function requireUser() {
  // Signed-in pages are always per-request (they read the session and "today"),
  // so tell Cache Components up front instead of tripping on new Date() later.
  const { connection } = await import("next/server");
  await connection();
  const repo = await getRepo();
  const user = await repo.getUser();
  if (!user) {
    const { redirect } = await import("next/navigation");
    redirect("/sign-in");
  }
  return { repo, user: user as SessionUser };
}
