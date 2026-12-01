export type Studio = {
  id: string;
  user_id: string;
  studio_name: string;
  slug: string;
  phone: string | null;
  upi_id: string | null;
  avatar_url: string | null;
  address: string | null;
  blood_group: string | null;
  emergency_contact: string | null;
  is_professional_studio: boolean;
  gst_number: string | null;
  gst_not_registered: boolean;
  kyc_status: "not_started" | "pending" | "verified" | "rejected";
};

export type StudioPatch = Partial<
  Pick<
    Studio,
    | "studio_name"
    | "phone"
    | "upi_id"
    | "avatar_url"
    | "address"
    | "blood_group"
    | "emergency_contact"
    | "is_professional_studio"
    | "gst_number"
    | "gst_not_registered"
  >
>;

export const PROJECT_CATEGORIES = ["Wedding", "Commercial", "Brand-Product", "Event"] as const;
export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export const DELIVERABLE_STATUSES = [
  "Not started",
  "Shoot done",
  "Editing",
  "Photos Delivered",
  "Reel Delivered",
  "Video Delivered",
  "Album Delivered",
  "All Delivered",
] as const;

export type Project = {
  id: string;
  user_id: string;
  title: string;
  client_name: string;
  client_phone: string | null;
  shoot_date: string | null;
  deadline: string | null;
  category: ProjectCategory | null;
  deal_value: number;
  advance_paid: number;
  balance_due: number;
  deliverable_status: string;
  progress_pct: number;
  invoice_url: string | null;
  quotation_url: string | null;
  created_at: string;
};

export type NewProject = Pick<Project, "title" | "client_name" | "deal_value"> &
  Partial<Pick<Project, "client_phone" | "shoot_date" | "deadline" | "category" | "advance_paid">>;

export type ProjectPatch = Partial<
  Pick<Project, "title" | "client_name" | "client_phone" | "shoot_date" | "deadline" | "category" | "deal_value" | "deliverable_status">
>;

export type ProjectTask = {
  id: string;
  project_id: string;
  user_id: string;
  task_name: string;
  is_completed: boolean;
  created_at: string;
};

export type ProjectExpense = {
  id: string;
  user_id: string;
  project_id: string;
  description: string;
  amount: number;
  expense_date: string;
};

export type RecurringOverhead = {
  id: string;
  user_id: string;
  name: string;
  category: string;
  monthly_cost: number;
  is_active: boolean;
};

export const GEAR_CATEGORIES = ["Camera", "Lens", "Drone", "Lights", "Gimbals", "Action Camera", "Other Items"] as const;
export type GearCategory = (typeof GEAR_CATEGORIES)[number];

export type GearAsset = {
  id: string;
  user_id: string;
  category: GearCategory;
  name: string;
  purchase_price: number;
  purchase_date: string | null;
  useful_life_months: number;
  created_at: string;
};

export type NewGear = Pick<GearAsset, "category" | "name"> &
  Partial<Pick<GearAsset, "purchase_price" | "purchase_date" | "useful_life_months">>;

export type GearRepair = {
  id: string;
  user_id: string;
  gear_id: string;
  repair_date: string;
  cost: number;
  note: string | null;
};

export type CatalogItem = { category: GearCategory; standard_name: string };

export type ProfitSummary = {
  month_start: string;
  gross_revenue: number;
  amount_received: number;
  project_count: number;
  active_shoot_costs: number;
  software_costs: number;
  depreciation: number;
  repair_costs: number;
  other_expenses: number;
  true_net_profit: number;
};

export const COMING_SOON_FEATURES = ["rentals", "jobs", "chat", "explore", "kyc"] as const;
export type ComingSoonFeature = (typeof COMING_SOON_FEATURES)[number];

export type DocType = "invoice" | "quotation";

export type SessionUser = { id: string; email: string };
