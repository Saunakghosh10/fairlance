// Full-flow check on phone sizes: sign up -> slug -> gear -> project -> PDF -> dashboard,
// then every main page for console errors and sideways scroll.
// Usage: node scripts/e2e.mjs   (dev server on :3000, mock mode)
import { chromium, webkit, devices } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:3000";
const runs = [
  [chromium, "Pixel 7"],
  [webkit, "iPhone 15"],
];

for (const [engine, dev] of runs) {
  const b = await engine.launch();
  const p = await (await b.newContext(devices[dev])).newPage();
  const errs = [];
  p.on("pageerror", (e) => errs.push(e.message));
  p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 140)));

  const email = `e2e-${dev.replace(/\W/g, "").toLowerCase()}-${Date.now()}@test.in`;
  await p.goto(`${BASE}/sign-up`, { waitUntil: "networkidle" });
  await p.fill('input[name="studioName"]', "Lens & Light Co.");
  await p.fill('input[name="email"]', email);
  await p.fill('input[name="password"]', "testpass123");
  await p.click('button[aria-label="Create account"]');
  await p.waitForURL(/\/(dashboard|profile)/);

  await p.goto(`${BASE}/profile`, { waitUntil: "networkidle" });
  const slug = await p.locator("text=/fairlance\\.in\\//").first().innerText();

  await p.goto(`${BASE}/gear/new`, { waitUntil: "networkidle" });
  await p.fill('input[name="name"]', "Sony A7 IV");
  await p.fill('input[name="purchase_price"]', "180000");
  await p.fill('input[name="purchase_date"]', "2026-06-01");
  await p.click('button:has-text("Add gear")');
  await p.waitForURL(/\/gear\/[0-9a-f-]{36}$/);

  await p.goto(`${BASE}/projects/new`, { waitUntil: "networkidle" });
  await p.fill('input[name="title"]', "Office headshots");
  await p.fill('input[name="client_name"]', "Acme");
  await p.fill('input[name="deal_value"]', "25000");
  await p.fill('input[name="shoot_date"]', "2026-12-03");
  await p.click('button:has-text("Create project")');
  await p.waitForURL(/\/projects\/[0-9a-f-]{36}$/);
  await p.locator('button:has-text("Make PDF")').last().click();
  await p.locator('a:has-text("Open")').first().waitFor({ timeout: 15000 });

  await p.goto(`${BASE}/dashboard`, { waitUntil: "networkidle" });
  const kpis = (await p.locator("p.tabular-nums:visible").allInnerTexts()).slice(0, 4).join(" | ");

  const overflow = [];
  for (const r of ["/dashboard", "/projects", "/gear", "/more", "/profile"]) {
    await p.goto(BASE + r, { waitUntil: "networkidle" });
    if (await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) overflow.push(r);
  }

  console.log(`${dev}: slug=${slug}`);
  console.log(`  KPIs: ${kpis}`);
  console.log(`  overflow: ${JSON.stringify(overflow)}  errors: ${JSON.stringify(errs)}`);
  await b.close();
}
