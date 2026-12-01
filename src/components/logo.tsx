import { brand } from "@/brand";

// Uses the real logo file from src/brand.ts when set; until then a placeholder wordmark.
export function Logo({ className = "", tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const src = tone === "light" ? brand.logoOnDark : brand.logoOnLight;
  if (src)
    // eslint-disable-next-line @next/next/no-img-element -- static brand file, any aspect ratio
    return <img src={src} alt="Fairlance" style={{ height: brand.logoHeight, width: "auto" }} className={`block ${className}`} />;
  return (
    <span className={`inline-flex items-center gap-2 ${tone === "light" ? "text-white" : "text-navy-950"} ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden className="size-6">
        {/* aperture mark: six blades */}
        <circle cx="12" cy="12" r="10.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d="M12 12 L12 2.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" transform={`rotate(${a + 15} 12 12)`} opacity={0.9} />
        ))}
        <circle cx="12" cy="12" r="3.6" fill="currentColor" />
      </svg>
      <span className="text-[19px] font-semibold tracking-[-0.01em]">fairlance</span>
    </span>
  );
}
