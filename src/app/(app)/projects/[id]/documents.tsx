"use client";

import { ExternalLink, FileText, Loader2, Send } from "lucide-react";
import { useState } from "react";
import type { DocType } from "@/lib/types";

type Props = { siteUrl: string; projectId: string; clientName: string; clientPhone: string | null; studioName: string; balanceDue: number; dealValue: number; invoiceUrl: string | null; quotationUrl: string | null };

const waNumber = (p: string | null) => {
  const d = (p ?? "").replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d.length === 12 && d.startsWith("91") ? d : "";
};
const inr = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

export function Documents(p: Props) {
  const [urls, setUrls] = useState<Record<DocType, string | null>>({ invoice: p.invoiceUrl, quotation: p.quotationUrl });
  const [busy, setBusy] = useState<DocType | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function make(type: DocType) {
    setBusy(type);
    setErr(null);
    try {
      const res = await fetch(`/api/projects/${p.projectId}/document?type=${type}`, { method: "POST" });
      const body = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !body.url) throw new Error(body.error ?? "Couldn't make the PDF.");
      setUrls((u) => ({ ...u, [type]: body.url! }));
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't make the PDF.");
    } finally {
      setBusy(null);
    }
  }

  const absolute = (u: string) => (u.startsWith("http") ? u : `${p.siteUrl}${u}`);
  const message = (type: DocType, u: string) =>
    type === "invoice"
      ? `Hi ${p.clientName}, here is your invoice from ${p.studioName}. Balance due: ${inr(p.balanceDue)}.\n${absolute(u)}`
      : `Hi ${p.clientName}, here is the quotation from ${p.studioName} for ${inr(p.dealValue)}.\n${absolute(u)}`;

  return (
    <div className="flex flex-col gap-3">
      {(["quotation", "invoice"] as const).map((type) => {
        const u = urls[type];
        const label = type === "invoice" ? "Invoice" : "Quotation";
        const wa = waNumber(p.clientPhone);
        return (
          <div key={type} className="rounded-[var(--radius-control)] border border-line p-3">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-navy-50 text-navy-800"><FileText className="size-[18px]" strokeWidth={1.75} aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="font-medium text-ink">{label}</p>
                <p className="text-sm text-ink-3">{u ? "Ready to send" : "Not made yet"}</p>
              </div>
              <button type="button" onClick={() => make(type)} disabled={busy !== null} className="flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-navy-800 hover:bg-navy-50 disabled:opacity-50">
                {busy === type && <Loader2 className="size-4 animate-spin" aria-hidden />}
                {busy === type ? "Making…" : u ? "Remake" : "Make PDF"}
              </button>
            </div>
            {u && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                <a href={u} target="_blank" rel="noopener" className="flex h-11 items-center justify-center gap-1.5 rounded-[var(--radius-control)] border border-line-strong text-sm font-medium text-ink">
                  <ExternalLink className="size-4" aria-hidden /> Open
                </a>
                <a
                  href={`https://wa.me/${wa}?text=${encodeURIComponent(message(type, u))}`}
                  target="_blank"
                  rel="noopener"
                  className="flex h-11 items-center justify-center gap-1.5 rounded-[var(--radius-control)] bg-[#1f7a4d] text-sm font-medium text-white"
                >
                  <Send className="size-4" aria-hidden /> WhatsApp
                </a>
              </div>
            )}
          </div>
        );
      })}
      {err && <p role="alert" className="text-sm text-loss">{err}</p>}
      {!waNumber(p.clientPhone) && <p className="text-sm text-ink-3">Add the client&apos;s phone to open their WhatsApp chat directly.</p>}
    </div>
  );
}
