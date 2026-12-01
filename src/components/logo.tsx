// Placeholder wordmark until Saunak sends the real Fairlance logo file.
// Swap the contents of this component for the logo SVG; everything else uses it.
export function Logo({ className = "", tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  return (
    <span className={`inline-flex items-center gap-2 ${tone === "light" ? "text-white" : "text-navy-950"} ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden className="size-6">
        {/* aperture mark: six blades */}
        <circle cx="12" cy="12" r="10.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} d="M12 12 L12 2.6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" transform={`rotate(${a + 15} 12 12) translate(0 0)`} opacity={0.9} />
        ))}
        <circle cx="12" cy="12" r="3.6" fill="currentColor" />
      </svg>
      <span className="text-[19px] font-semibold tracking-[-0.01em]">fairlance</span>
    </span>
  );
}
