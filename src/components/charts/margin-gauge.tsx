// Half-circle gauge for profit margin (net profit / gross revenue).
// Track is neutral; the fill is green for a profit and red for a loss.
export function MarginGauge({ margin }: { margin: number | null }) {
  const r = 80;
  const len = Math.PI * r;
  const pct = margin === null ? 0 : Math.max(0, Math.min(1, Math.abs(margin)));
  const loss = margin !== null && margin < 0;
  const label = margin === null ? "–" : `${Math.round(margin * 100)}%`;
  return (
    <figure className="flex flex-col items-center">
      <svg viewBox="0 0 200 112" className="w-full max-w-[240px]" role="img" aria-label={margin === null ? "No revenue yet this month" : `Profit margin ${label}`}>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" stroke="var(--color-navy-100)" strokeWidth="14" strokeLinecap="round" />
        {pct > 0 && (
          <path
            d="M20 100 A80 80 0 0 1 180 100"
            fill="none"
            stroke={loss ? "var(--color-loss)" : "var(--color-gain)"}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={`${pct * len} ${len}`}
          />
        )}
        <text x="100" y="92" textAnchor="middle" className="fill-ink tabular-nums" style={{ font: "600 30px var(--font-figtree)" }}>
          {label}
        </text>
      </svg>
      <figcaption className="mt-1 text-sm text-ink-3">
        {margin === null ? "No revenue yet this month" : loss ? "Spending more than you earn" : "of revenue kept as profit"}
      </figcaption>
    </figure>
  );
}
