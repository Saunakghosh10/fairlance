// Delivery status as quiet text with a small dot; colour adds meaning, the word carries it.
const tone = (s: string) =>
  s === "All Delivered" ? "bg-gain" : s === "Not started" ? "bg-ink-3" : s.endsWith("Delivered") ? "bg-[#2a9a8a]" : "bg-navy-700";

export function StatusPill({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-ink-2">
      <span className={`size-2 rounded-full ${tone(status)}`} aria-hidden />
      {status}
    </span>
  );
}
