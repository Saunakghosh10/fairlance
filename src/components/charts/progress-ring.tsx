// Deliverables progress as a ring. One accent (navy), track in the neutral ramp,
// the number in the middle so the ring is never the only cue.
export function ProgressRing({ pct, size = 44, stroke = 4, label }: { pct: number; size?: number; stroke?: number; label: string }) {
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const big = size >= 72;
  return (
    <div role="img" aria-label={`${label}: ${p}% done`} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-navy-100)" strokeWidth={stroke} />
        {p > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={p === 100 ? "var(--color-gain)" : "var(--color-navy-800)"}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${(p / 100) * c} ${c}`}
          />
        )}
      </svg>
      <span className={`absolute font-semibold tabular-nums text-ink ${big ? "text-xl" : "text-[11px]"}`} aria-hidden>
        {p}
        <span className={big ? "text-sm text-ink-3" : "text-[9px] text-ink-3"}>%</span>
      </span>
    </div>
  );
}
