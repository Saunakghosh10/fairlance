// Money flow check on a phone: Record a Payment -> project balance and dashboard
// "Received so far" move by exactly that amount; add a repair -> true net profit drops
// by exactly the repair cost. Also: a Coming soon tap on the dashboard survives a reload.
// Usage: node scripts/money-e2e.mjs   (dev server on :3000, mock data)
import { chromium, devices } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:3000";
const rupees = (s) => Number(String(s).replace(/[^0-9-]/g, ""));
let failed = 0;
const expect = (name, got, want) => {
  const ok = got === want;
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${got}, want ${want}`);
};

const b = await chromium.launch();
const p = await (await b.newContext(devices["Pixel 7"])).newPage();
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));

await p.goto(`${BASE}/sign-in`, { waitUntil: "networkidle" });
await p.fill('input[name="email"]', "demo@fairlance.in");
await p.fill('input[name="password"]', "fairlance123");
await p.click('button[aria-label="Sign in"]');
await p.waitForURL("**/dashboard");

const dash = async () => {
  await p.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  const net = rupees(await p.locator("section.brand-gradient p").nth(1).innerText());
  const recv = rupees(await p.locator("text=Received so far").locator("span").innerText());
  return { net, recv };
};

// 1. payment
const d0 = await dash();
await p.goto(`${BASE}/projects`, { waitUntil: "networkidle" });
await p.locator('a[href^="/projects/"]', { hasText: "Sharma wedding" }).click();
await p.waitForURL(/\/projects\/[0-9a-f-]{36}$/);
const projUrl = p.url();
const stat = async (label) => rupees(await p.locator("dt", { hasText: new RegExp(`^${label}$`) }).locator("xpath=following-sibling::dd").innerText());
const due0 = await stat("Due");
const got0 = await stat("Received");
// The demo account keeps every run's payments, so pay a small amount the balance can still take.
const pay = Math.min(5000, due0);
if (pay <= 0) throw new Error("Sharma wedding is fully paid. Reset the demo data: rm .data/mock-db.json");
await p.fill('input[name="amount"] >> nth=0', String(pay));
await p.click('button:has-text("Record")');
await p.waitForTimeout(1500);
await p.goto(projUrl, { waitUntil: "networkidle" });
expect(`project Received +${pay}`, (await stat("Received")) - got0, pay);
expect(`project Due -${pay}`, due0 - (await stat("Due")), pay);
const d1 = await dash();
expect(`dashboard Received so far +${pay}`, d1.recv - d0.recv, pay);
expect("net profit unchanged by a payment (profit counts the deal, not cash)", d1.net, d0.net);

// 2. repair
await p.goto(`${BASE}/gear`, { waitUntil: "networkidle" });
await p.locator('a[href^="/gear/"]:not([href="/gear/new"])').first().click();
await p.waitForURL(/\/gear\/[0-9a-f-]{36}$/);
await p.fill('input[name="cost"]', "3500");
const repairNote = `Lens mount repair ${Date.now().toString(36)}`; // unique per run, the demo account keeps old rows
await p.fill('input[name="note"]', repairNote);
await p.click('button:has-text("Add repair")');
await p.locator(`text=${repairNote}`).waitFor({ timeout: 8000 });
const d2 = await dash();
expect("net profit -3,500 after repair", d1.net - d2.net, 3500);

// 3. coming soon tap persists
const chip = p.locator('button[aria-pressed]', { hasText: "Gear rentals" });
if ((await chip.getAttribute("aria-pressed")) !== "true") {
  await chip.click();
  await p.waitForTimeout(1200);
}
await p.reload({ waitUntil: "networkidle" });
expect("Coming soon pick remembered after reload", await chip.getAttribute("aria-pressed"), "true");

expect("page errors", errors.length, 0);
await b.close();
console.log(failed ? `${failed} FAILED` : "ALL PASS");
process.exit(failed ? 1 : 0);
