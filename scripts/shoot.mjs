// Usage: node scripts/shoot.mjs <path> [name]  -> .data/screenshots/<name>-<device>.png
import { chromium, webkit, devices } from "playwright";
const [, , route = "/sign-in", name = "page"] = process.argv;
const base = process.env.BASE ?? "http://localhost:3000";
const targets = [
  ["android", chromium, devices["Pixel 7"]],
  ["ios", webkit, devices["iPhone 15"]],
  ["desktop", chromium, { viewport: { width: 1280, height: 860 } }],
];
for (const [tag, engine, dev] of targets) {
  const browser = await engine.launch();
  const ctx = await browser.newContext(dev);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(base + route, { waitUntil: "networkidle" });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  await page.screenshot({ path: `.data/screenshots/${name}-${tag}.png`, fullPage: true });
  console.log(tag, "overflowX:", overflow, errors.length ? "ERRORS: " + errors.join(" | ") : "no console errors");
  await browser.close();
}
