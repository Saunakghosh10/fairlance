// Records the real app (mock mode) at phone size for the landing demo.
// Usage: BASE=http://localhost:3010 node record.mjs
// Output: public/recording.webm + public/recording.json (beat times and click points, in ms / CSS px).
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const base = process.env.BASE ?? "http://localhost:3010";
const W = 390, H = 844;
const out = path.resolve("public");
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();

// Log in outside the recording.
const pre = await browser.newContext({ viewport: { width: W, height: H } });
const p0 = await pre.newPage();
await p0.goto(base + "/sign-in", { waitUntil: "networkidle" });
await p0.fill('input[name="email"]', "demo@fairlance.in");
await p0.fill('input[name="password"]', "fairlance123");
await Promise.all([p0.waitForURL("**/dashboard**", { timeout: 20000 }), p0.click('button[aria-label="Sign in"]')]);
// Warm the routes so the recording has no compile pauses.
await p0.goto(base + "/dashboard", { waitUntil: "networkidle" });
const href = await p0.locator('a:has-text("Sharma wedding")').first().getAttribute("href");
await p0.goto(base + href, { waitUntil: "networkidle" });
const state = await pre.storageState();
await pre.close();

const ctx = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: false,
  storageState: state,
  recordVideo: { dir: out, size: { width: W, height: H } },
});
const page = await ctx.newPage();
const t0 = Date.now();
const events = [];
const mark = (name, extra = {}) => events.push({ name, t: Date.now() - t0, ...extra });
const wait = (ms) => page.waitForTimeout(ms);
const smoothTo = async (y, ms = 1200) => {
  await page.evaluate(async ([y, ms]) => {
    const s = window.scrollY, d = y - s, t = performance.now();
    await new Promise((r) => {
      const f = (n) => {
        const k = Math.min(1, (n - t) / ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
        window.scrollTo(0, s + d * e);
        k < 1 ? requestAnimationFrame(f) : r();
      };
      requestAnimationFrame(f);
    });
  }, [y, ms]);
};
const box = async (loc) => {
  const b = await loc.boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
};

await page.goto(base + "/dashboard", { waitUntil: "networkidle" });
mark("dashboard");
await wait(2600);

const money = page.locator('h2:has-text("Where the money went")').first();
const moneyY = await money.evaluate((el) => el.getBoundingClientRect().top + window.scrollY - 24);
mark("scroll-money");
await smoothTo(moneyY, 1400);
await wait(2600);

const deliv = page.locator('a:has-text("Sharma wedding")').first();
await deliv.scrollIntoViewIfNeeded();
await smoothTo(await deliv.evaluate((el) => el.getBoundingClientRect().top + window.scrollY - 300), 900);
await wait(500);
mark("click-project", await box(deliv));
await wait(450);
await Promise.all([page.waitForURL("**/projects/**"), deliv.click()]);
await page.waitForLoadState("networkidle");
mark("project");
await wait(2800);

const invoiceRow = page.locator('div.rounded-\\[var\\(--radius-control\\)\\]:has(p:text-is("Invoice"))').first();
await smoothTo(await invoiceRow.evaluate((el) => el.getBoundingClientRect().top + window.scrollY - 420), 1200);
await wait(700);
const make = invoiceRow.locator("button").first();
mark("click-make", await box(make));
await wait(450);
await make.click();
await invoiceRow.locator('text="Ready to send"').waitFor({ timeout: 20000 });
mark("ready");
const wa = invoiceRow.locator('a:has-text("WhatsApp")');
await wait(900);
mark("whatsapp", await box(wa));
await wait(2600);
mark("end");

const vpath = await page.video().path();
await ctx.close();
await browser.close();
fs.renameSync(vpath, path.join(out, "recording.webm"));
fs.writeFileSync(path.join(out, "recording.json"), JSON.stringify({ width: W, height: H, events }, null, 2));
console.log(JSON.stringify(events));
