// Builds the home-screen icons from the placeholder aperture mark, or from brand.appIcon
// when it is set in src/brand.ts. Run: node scripts/make-icons.mjs
// Writes public/icons/icon-192.png, icon-512.png, maskable-512.png, src/app/apple-icon.png, src/app/icon.png
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const brandSrc = fs.readFileSync("src/brand.ts", "utf8");
const pick = (k) => brandSrc.match(new RegExp(`${k}:\\s*"([^"]+)"`))?.[1] ?? null;
const from = pick("gradientFrom") ?? "#0a0f6e";
const to = pick("gradientTo") ?? "#1e258f";
const appIcon = pick("appIcon");

let mark;
if (appIcon) {
  const file = path.join("public", appIcon);
  const mime = file.endsWith(".svg") ? "image/svg+xml" : "image/png";
  mark = `<img src="data:${mime};base64,${fs.readFileSync(file).toString("base64")}" style="width:100%;height:100%;object-fit:contain">`;
} else {
  const blades = [0, 60, 120, 180, 240, 300]
    .map((a) => `<path d="M12 12 L12 2.6" stroke="#fff" stroke-width="1.5" stroke-linecap="round" transform="rotate(${a + 15} 12 12)" opacity="0.9"/>`)
    .join("");
  mark = `<svg viewBox="0 0 24 24" width="100%" height="100%"><circle cx="12" cy="12" r="10.25" fill="none" stroke="#fff" stroke-width="1.5"/>${blades}<circle cx="12" cy="12" r="3.6" fill="#fff"/></svg>`;
}

// markPct: share of the side the mark fills. Maskable icons get cropped to a circle by
// Android, so the mark stays inside the middle 60%.
const page = (size, markPct, radius) => `<html><body style="margin:0">
<div style="width:${size}px;height:${size}px;border-radius:${radius}px;display:grid;place-items:center;background:linear-gradient(160deg,${from},${to})">
<div style="width:${size * markPct}px;height:${size * markPct}px">${mark}</div></div></body></html>`;

const jobs = [
  ["public/icons/icon-192.png", 192, 0.62, 0],
  ["public/icons/icon-512.png", 512, 0.62, 0],
  ["public/icons/maskable-512.png", 512, 0.5, 0],
  ["src/app/apple-icon.png", 180, 0.6, 0], // iOS rounds the corners itself
  ["src/app/icon.png", 64, 0.72, 14],
];

const browser = await chromium.launch();
const p = await browser.newPage();
for (const [out, size, pct, radius] of jobs) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(page(size, pct, radius));
  await p.screenshot({ path: out, omitBackground: radius > 0, clip: { x: 0, y: 0, width: size, height: size } });
  console.log("wrote", out);
}
await browser.close();
