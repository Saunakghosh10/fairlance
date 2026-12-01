// Lighthouse mobile (simulated slow 4G + 4x CPU) on a production build, signed in as the demo user.
// Usage: npx next build && node scripts/lighthouse.mjs   (writes .data/lighthouse/*.json)
// LH_CPU=2 calibrates the CPU slowdown on a slow or busy Mac. Lighthouse's 4x assumes a host benchmarkIndex
// around 1500+; on a loaded laptop (benchmarkIndex 500-900) 4x behaves like a 10-16x slower phone.
// Each page runs LH_RUNS times (default 3) and the median performance run is kept.
import { chromium } from "playwright";
import { spawn, execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const PORT = 3100, URL = `http://localhost:${PORT}`;
const ROUTES = (process.argv[2] ?? "/sign-in,/dashboard,/projects,/gear").split(",");
const OUT = ".data/lighthouse";
fs.mkdirSync(OUT, { recursive: true });

const server = spawn("npx", ["next", "start", "-p", String(PORT)], { stdio: "ignore", detached: true });
const stop = () => { try { process.kill(-server.pid); } catch {} };
process.on("exit", stop);
for (let i = 0; i < 60; i++) {
  try { if ((await fetch(`${URL}/sign-in`)).ok) break; } catch {}
  await new Promise((r) => setTimeout(r, 500));
}

// Sign in once with Playwright, then hand the session cookie to Lighthouse's own Chrome.
const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(`${URL}/sign-in`);
await page.fill('input[name="email"]', "demo@fairlance.in");
await page.fill('input[name="password"]', "fairlance123");
await page.click('button[aria-label="Sign in"]');
await page.waitForURL(/dashboard/);
for (const r of ROUTES) await page.goto(URL + r, { waitUntil: "networkidle" }); // warm the server
const cookie = (await ctx.cookies()).map((c) => `${c.name}=${c.value}`).join("; ");
await browser.close();
const headers = path.join(os.tmpdir(), "fl-lh-headers.json");
fs.writeFileSync(headers, JSON.stringify({ Cookie: cookie }));

let worst = 100;
const CPU = process.env.LH_CPU ?? "4", RUNS = Number(process.env.LH_RUNS ?? 3);
for (const r of ROUTES) {
  const file = `${OUT}/${r.replace(/\W+/g, "_") || "root"}.json`;
  const runs = [];
  for (let i = 0; i < RUNS; i++) {
    execFileSync("npx", ["-y", "lighthouse@12", URL + r, `--extra-headers=${headers}`, "--chrome-flags=--headless=new",
      `--throttling.cpuSlowdownMultiplier=${CPU}`,
      "--only-categories=performance,accessibility,best-practices", "--output=json", `--output-path=${file}`, "--quiet"],
      { stdio: "ignore" });
    runs.push(JSON.parse(fs.readFileSync(file, "utf8")));
  }
  runs.sort((x, y) => x.categories.performance.score - y.categories.performance.score);
  const lhr = runs[Math.floor(runs.length / 2)];
  fs.writeFileSync(file, JSON.stringify(lhr));
  const s = Object.fromEntries(Object.entries(lhr.categories).map(([k, v]) => [k, Math.round(v.score * 100)]));
  const a = lhr.audits;
  worst = Math.min(worst, s.performance, s.accessibility);
  console.log(`${r.padEnd(12)} [cpu ${CPU}x, bench ${Math.round(lhr.environment.benchmarkIndex)}, runs ${runs.map((x) => Math.round(x.categories.performance.score * 100)).join('/')}] perf ${s.performance}  a11y ${s.accessibility}  bp ${s["best-practices"]}  ` +
    `LCP ${a["largest-contentful-paint"].displayValue}  TBT ${a["total-blocking-time"].displayValue}  CLS ${a["cumulative-layout-shift"].displayValue}  ` +
    `JS ${Math.round((a["resource-summary"]?.details?.items?.find((i) => i.resourceType === "script")?.transferSize ?? 0) / 1024)} KiB`);
  const fails = Object.values(a).filter((x) => x.score !== null && x.score < 0.9 && ["binary", "numeric"].includes(x.scoreDisplayMode) && x.details?.type !== "debugdata");
  for (const f of fails.slice(0, 8)) console.log(`   - ${f.id}: ${f.displayValue ?? ""}`);
}
stop();
console.log(worst >= 90 ? "OK: perf and a11y >= 90 everywhere" : `LOW: worst score ${worst}`);
process.exit(0);
