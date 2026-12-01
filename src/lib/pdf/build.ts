import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { DocType, Project, Studio } from "../types";

// Local stand-in for Sayan's FastAPI PDF service. Same inputs, same output
// (a branded A4 PDF stamped fairlance.in/{slug}), so swapping is an env change.

const NAVY = rgb(0x1e / 255, 0x25 / 255, 0x8f / 255);
const INK = rgb(0x13 / 255, 0x15 / 255, 0x2b / 255);
const INK2 = rgb(0x4a / 255, 0x4e / 255, 0x66 / 255);
const INK3 = rgb(0x7b / 255, 0x80 / 255, 0x98 / 255);
const LINE = rgb(0xe3 / 255, 0xe5 / 255, 0xee / 255);
const TINT = rgb(0xf1 / 255, 0xf2 / 255, 0xfb / 255);

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const money = (n: number) => inr.format(Math.round(n));
const day = (iso: string) => new Date(iso + (iso.length === 10 ? "T00:00:00" : "")).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

const fontDir = path.join(process.cwd(), "src/lib/pdf/fonts");
let fontBytes: Promise<[Buffer, Buffer]> | null = null;
const loadFonts = () =>
  (fontBytes ??= Promise.all([fs.readFile(path.join(fontDir, "Figtree-Regular.ttf")), fs.readFile(path.join(fontDir, "Figtree-SemiBold.ttf"))]));

export type DocInput = { docType: DocType; studio: Studio; project: Project; issuedOn: string };

export function documentNumber({ docType, project, issuedOn }: Pick<DocInput, "docType" | "project" | "issuedOn">) {
  return `${docType === "invoice" ? "INV" : "QT"}-${issuedOn.slice(0, 7).replace("-", "")}-${project.id.slice(0, 6).toUpperCase()}`;
}

export async function buildDocumentPdf(input: DocInput): Promise<Uint8Array> {
  const { docType, studio, project, issuedOn } = input;
  const isInvoice = docType === "invoice";
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [reg, semi] = await loadFonts();
  const R = await doc.embedFont(reg, { subset: true });
  const B = await doc.embedFont(semi, { subset: true });
  doc.setTitle(`${isInvoice ? "Invoice" : "Quotation"} ${documentNumber(input)}`);
  doc.setAuthor(studio.studio_name);
  doc.setCreator("Fairlance");

  const page = doc.addPage([595.28, 841.89]); // A4
  const W = page.getWidth();
  const M = 48;
  const text = (p: PDFPage, s: string, x: number, y: number, f: PDFFont, size: number, color = INK) => p.drawText(s, { x, y, font: f, size, color });
  const right = (s: string, xr: number, y: number, f: PDFFont, size: number, color = INK) => text(page, s, xr - f.widthOfTextAtSize(s, size), y, f, size, color);
  const wrap = (s: string, f: PDFFont, size: number, max: number) => {
    const out: string[] = [];
    let cur = "";
    for (const w of s.split(/\s+/)) {
      const next = cur ? `${cur} ${w}` : w;
      if (f.widthOfTextAtSize(next, size) > max && cur) { out.push(cur); cur = w; } else cur = next;
    }
    if (cur) out.push(cur);
    return out;
  };

  // header band
  page.drawRectangle({ x: 0, y: 841.89 - 120, width: W, height: 120, color: NAVY });
  text(page, studio.studio_name, M, 841.89 - 62, B, 20, rgb(1, 1, 1));
  const contact = [studio.phone, studio.address].filter(Boolean).join("  ·  ");
  if (contact) text(page, wrap(contact, R, 9.5, 300)[0], M, 841.89 - 82, R, 9.5, rgb(0.85, 0.86, 0.95));
  right(isInvoice ? "Invoice" : "Quotation", W - M, 841.89 - 62, B, 20, rgb(1, 1, 1));
  right(documentNumber(input), W - M, 841.89 - 82, R, 9.5, rgb(0.85, 0.86, 0.95));

  // meta row
  let y = 841.89 - 160;
  const meta: [string, string][] = [
    [isInvoice ? "Issued" : "Quoted on", day(issuedOn)],
    ...(isInvoice ? [] : [["Valid until", day(new Date(Date.parse(issuedOn) + 15 * 864e5).toISOString().slice(0, 10))] as [string, string]]),
    ...(project.shoot_date ? [["Shoot date", day(project.shoot_date)] as [string, string]] : []),
    ...(project.deadline ? [["Delivery by", day(project.deadline)] as [string, string]] : []),
  ];
  meta.forEach(([k, v], i) => {
    const x = M + i * 125;
    text(page, k, x, y, R, 9, INK3);
    text(page, v, x, y - 15, B, 11);
  });

  // parties
  y -= 58;
  text(page, isInvoice ? "Bill to" : "Prepared for", M, y, R, 9, INK3);
  text(page, project.client_name, M, y - 16, B, 12);
  if (project.client_phone) text(page, project.client_phone, M, y - 31, R, 10, INK2);
  text(page, "Tax", W / 2 + 10, y, R, 9, INK3);
  const tax = !studio.is_professional_studio
    ? "Individual photographer"
    : studio.gst_not_registered || !studio.gst_number
      ? "GST not applicable (not registered, under ₹20L)"
      : `GSTIN ${studio.gst_number}`;
  wrap(tax, R, 10, W / 2 - M - 10).forEach((l, i) => text(page, l, W / 2 + 10, y - 16 - i * 14, R, 10, INK2));

  // line items
  y -= 78;
  page.drawRectangle({ x: M, y: y - 8, width: W - 2 * M, height: 26, color: TINT });
  text(page, "Description", M + 12, y, B, 9.5, INK2);
  right("Amount", W - M - 12, y, B, 9.5, INK2);
  y -= 34;
  const desc = [project.category ? `${project.category} photography` : "Photography", project.title].join(": ");
  const lines = wrap(desc, R, 11, W - 2 * M - 140);
  lines.forEach((l, i) => text(page, l, M + 12, y - i * 15, R, 11));
  right(money(project.deal_value), W - M - 12, y, R, 11);
  y -= lines.length * 15 + 10;
  page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.75, color: LINE });

  // totals
  y -= 24;
  const rows: [string, string, boolean][] = isInvoice
    ? [["Total", money(project.deal_value), false], ["Received", `− ${money(project.advance_paid)}`, false], ["Balance due", money(project.balance_due), true]]
    : [["Total quoted", money(project.deal_value), true]];
  for (const [k, v, strong] of rows) {
    if (strong) {
      page.drawRectangle({ x: W / 2 + 10, y: y - 10, width: W / 2 - M - 10, height: 30, color: TINT });
      text(page, k, W / 2 + 22, y, B, 12, NAVY);
      right(v, W - M - 12, y, B, 14, NAVY);
    } else {
      text(page, k, W / 2 + 22, y, R, 10.5, INK2);
      right(v, W - M - 12, y, R, 10.5);
    }
    y -= strong ? 38 : 22;
  }

  // payment / terms
  y -= 10;
  text(page, isInvoice ? "How to pay" : "Terms", M, y, B, 11);
  const terms = isInvoice
    ? [studio.upi_id ? `UPI: ${studio.upi_id}` : "Ask us for payment details.", "Please share the payment screenshot on WhatsApp once paid."]
    : ["This quote is valid for 15 days.", "An advance confirms the booking; the balance is due on delivery.", ...(studio.upi_id ? [`UPI for the advance: ${studio.upi_id}`] : [])];
  terms.forEach((t, i) => text(page, t, M, y - 18 - i * 15, R, 10, INK2));

  // footer stamp
  page.drawLine({ start: { x: M, y: 64 }, end: { x: W - M, y: 64 }, thickness: 0.75, color: LINE });
  text(page, `fairlance.in/${studio.slug}`, M, 44, B, 10, NAVY);
  right("Made with Fairlance", W - M, 44, R, 9, INK3);

  return doc.save();
}
