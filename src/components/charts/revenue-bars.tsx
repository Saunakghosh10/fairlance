import { formatINR } from "@/lib/format";

// Two horizontal bars on one scale, each labelled directly (no legend needed).
export function RevenueBars({ revenue, expenses }: { revenue: number; expenses: number }) {
  const max = Math.max(revenue, expenses, 1);
  const rows = [
    { label: "Revenue", value: revenue, color: "var(--color-navy-800)" },
    { label: "Expenses", value: expenses, color: "#c98318" },
  ];
  return (
    <dl className="flex flex-col gap-4">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
            <dt className="text-ink-2">{r.label}</dt>
            <dd className="font-medium text-ink tabular-nums">{formatINR(r.value)}</dd>
          </div>
          <div className="h-3 overflow-hidden rounded-full bg-navy-50" aria-hidden>
            <div className="h-full rounded-full" style={{ width: `${(r.value / max) * 100}%`, background: r.color, minWidth: r.value > 0 ? 6 : 0 }} />
          </div>
        </div>
      ))}
    </dl>
  );
}
