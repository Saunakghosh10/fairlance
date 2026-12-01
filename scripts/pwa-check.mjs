// Checks the service worker against a production build. Usage:
//   npx next build && node scripts/pwa-check.mjs
// It starts/stops `next start` itself on port 3100 to cut the network for real, because
// Playwright setOffline() is not used: stopping the server is closer to a real dropped connection.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const URL = "http://localhost:3100";
const start = async () => {
  const s = spawn("npx", ["next", "start", "-p", "3100"], { stdio: "ignore", detached: true });
  for (let i = 0; i < 40; i++) {
    if (await fetch(URL + "/sign-in").then((r) => r.ok, () => false)) return s;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("server did not start");
};
const stop = (s) => process.kill(-s.pid);
const check = (name, ok) => { console.log(ok ? "PASS" : "FAIL", name); if (!ok) process.exitCode = 1; };

let server = await start();
const b = await chromium.launch();
const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, isMobile: true, hasTouch: true });
const p = await ctx.newPage();
await p.goto(URL + "/sign-in", { waitUntil: "networkidle" });
await p.evaluate(() => navigator.serviceWorker.ready);
await p.waitForTimeout(500);

const manifest = await (await fetch(URL + "/manifest.webmanifest")).json();
check("manifest has 192, 512 and maskable icons", manifest.icons.length === 3 && manifest.icons.some((i) => i.purpose === "maskable"));
check("service worker active", !!(await p.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active)));
const cached = await p.evaluate(async () => {
  const out = [];
  for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(new URL(r.url).pathname);
  return out;
});
check(`only the offline page is cached (${cached.join(", ")})`, cached.length === 1 && cached[0] === "/offline.html");

stop(server);
await new Promise((r) => setTimeout(r, 800));
await p.goto(URL + "/dashboard").catch(() => {});
check("server down: offline page shown", (await p.locator("h1").innerText()) === "You're offline");
await p.screenshot({ path: ".data/screenshots/offline-android.png" });

server = await start();
await p.getByRole("button", { name: "Try again" }).click();
await p.waitForURL(/sign-in/, { timeout: 10000 }).catch(() => {});
check("server back: Try again reaches the app", (await p.locator("h1").innerText()) === "Sign in");

await b.close();
stop(server);
