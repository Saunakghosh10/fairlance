import { formatINR } from "@/lib/format";
import { COST_COLORS } from "./palette";

type Slice = { label: string; value: number };

// Donut with 2px surface gaps between slices, plus a labelled list that
// carries the numbers (colour is never the only way to read it).
export function CostDonut({ slices }: { slices: Slice[] }) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const r = 42;
  const c = 2 * Math.PI * r;
  const gap = slices.filter((s) => s.value > 0).length > 1 ? 2 : 0;
  let offset = 0;
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
      <svg viewBox="0 0 120 120" className="size-36 shrink-0 -rotate-90" role="img" aria-label={`Costs this month: ${formatINR(total)}`}>
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--color-navy-50)" strokeWidth="16" />
        {total > 0 &&
          slices.map((s, i) => {
            if (s.value <= 0) return null;
            const len = (s.value / total) * c;
            const seg = (
              <circle
                key={s.label}
                cx="60"
                cy="60"
                r={r}
                fill="none"
                stroke={COST_COLORS[i]}
                strokeWidth="16"
                strokeDasharray={`${Math.max(len - gap, 0.5)} ${c}`}
                strokeDashoffset={-offset}
              />
            );
            offset += len;
            return seg;
          })}
      </svg>
      <ul className="w-full flex-1 divide-y divide-line">
        {slices.map((s, i) => (
          <li key={s.label} className="flex items-center gap-3 py-2 text-sm">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: COST_COLORS[i] }} aria-hidden />
            <span className="flex-1 text-ink-2">{s.label}</span>
            <span className="font-medium text-ink tabular-nums">{formatINR(s.value)}</span>
            <span className="w-10 text-right text-ink-3 tabular-nums">{total > 0 ? `${Math.round((s.value / total) * 100)}%` : "–"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
