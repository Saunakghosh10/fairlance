// Design + accessibility audit of every screen.
// Screenshots at Pixel 7, iPhone 15 and desktop for the demo account and a fresh empty
// account, then axe (WCAG 2.2 AA), small touch targets and sideways scroll per screen.
// Usage: node scripts/audit.mjs [route-filter]   -> .data/audit/<account>-<route>-<device>.png
import AxeBuilder from "@axe-core/playwright";
import fs from "node:fs";
import { chromium, devices, webkit } from "playwright";

const BASE = process.env.BASE ?? "http://localhost:3000";
const only = process.argv[2];
const OUT = ".data/audit";
fs.mkdirSync(OUT, { recursive: true });

const targets = [
  ["android", chromium, devices["Pixel 7"]],
  ["ios", webkit, devices["iPhone 15"]],
  ["desktop", chromium, { viewport: { width: 1280, height: 860 } }],
];
const authed = ["/dashboard", "/projects", "/projects/new", "/gear", "/gear/new", "/more", "/profile"];
const slug = (r) => r.replace(/^\//, "").replace(/\//g, "-") || "home";

async function signIn(p, email, password) {
  await p.goto(`${BASE}/sign-in`, { waitUntil: "networkidle" });
  await p.fill('input[name="email"]', email);
  await p.fill('input[name="password"]', password);
  await p.click('button[aria-label="Sign in"]');
  await p.waitForURL(/\/(dashboard|profile)/, { timeout: 15000 });
}
async function signUp(p, email) {
  await p.goto(`${BASE}/sign-up`, { waitUntil: "networkidle" });
  await p.fill('input[name="studioName"]', "Pixel Frame Studio");
  await p.fill('input[name="email"]', email);
  await p.fill('input[name="password"]', "testpass123");
  await p.click('button[aria-label="Create account"]');
  await p.waitForURL(/\/(dashboard|profile)/, { timeout: 15000 });
}

async function check(p, name, tag, findings) {
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  const small = await p.evaluate(() =>
    [...document.querySelectorAll("a,button,input,select,[role=button]")]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        const s = getComputedStyle(e);
        if (!r.width || s.visibility === "hidden" || e.type === "hidden") return false;
        if (e.matches("input[type=checkbox],input[type=radio]") && e.closest("label")) return false; // label is the target
        if (e.closest("p") && e.tagName === "A") return false; // inline text link
        return r.width < 24 || r.height < 24 || (matchMedia("(pointer: coarse)").matches && r.height < 40);
      })
      .map((e) => `${e.tagName.toLowerCase()}"${(e.getAttribute("aria-label") || e.textContent || e.name || "").trim().slice(0, 24)}" ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`),
  );
  const axe = await new AxeBuilder({ page: p }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  const v = axe.violations.map((x) => `${x.id}(${x.nodes.length}): ${x.nodes.slice(0, 2).map((n) => n.target.join(" ")).join(" ; ")}`);
  if (overflow || small.length || v.length) findings.push({ screen: `${name} [${tag}]`, overflow, small: [...new Set(small)].slice(0, 8), axe: v });
  await p.screenshot({ path: `${OUT}/${name}-${tag}.png`, fullPage: true, caret: "initial" });
}

const findings = [];
for (const [tag, engine, dev] of targets) {
  const b = await engine.launch();
  // signed out
  {
    const p = await (await b.newContext(dev)).newPage();
    for (const r of ["/sign-in", "/sign-up"]) {
      if (only && !r.includes(only)) continue;
      await p.goto(BASE + r, { waitUntil: "networkidle" });
      await check(p, `out-${slug(r)}`, tag, findings);
    }
  }
  for (const acct of ["demo", "empty"]) {
    const ctx = await b.newContext(dev);
    const p = await ctx.newPage();
    const errs = [];
    p.on("pageerror", (e) => errs.push(e.message.slice(0, 140)));
    p.on("console", (m) => m.type() === "error" && errs.push(m.text().slice(0, 140)));
    if (acct === "demo") await signIn(p, "demo@fairlance.in", "fairlance123");
    else await signUp(p, `audit-${tag}-${Date.now()}@test.in`);
    const routes = [...authed];
    if (acct === "demo") {
      // first project and gear detail pages
      await p.goto(`${BASE}/projects`, { waitUntil: "networkidle" });
      const ph = await p.locator('a[href^="/projects/"]:not([href="/projects/new"])').first().getAttribute("href").catch(() => null);
      await p.goto(`${BASE}/gear`, { waitUntil: "networkidle" });
      const gh = await p.locator('a[href^="/gear/"]:not([href="/gear/new"])').first().getAttribute("href").catch(() => null);
      if (ph) routes.push(ph);
      if (gh) routes.push(gh);
    }
    for (const r of routes) {
      if (only && !r.includes(only)) continue;
      await p.goto(BASE + r, { waitUntil: "networkidle" });
      const name = `${acct}-${/[0-9a-f]{8}-/.test(r) ? slug(r).replace(/-[0-9a-f-]{36}$/, "-detail") : slug(r)}`;
      await check(p, name, tag, findings);
    }
    if (errs.length) findings.push({ screen: `${acct} [${tag}] console`, errors: [...new Set(errs)] });
  }
  await b.close();
}
fs.writeFileSync(`${OUT}/findings.json`, JSON.stringify(findings, null, 2));
for (const f of findings) console.log(JSON.stringify(f));
console.log(`${findings.length} screens with findings`);
