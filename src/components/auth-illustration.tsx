// Flat vector scene for the auth header: a camera in front of a paid bill.
// Says "photography + money" in one picture, in the brand navy.
export function AuthIllustration({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 240 150" className={className} style={style} role="img" aria-label="A camera in front of a paid bill">
      {/* bill */}
      <g transform="rotate(-6 166 70)">
        <rect x="128" y="14" width="86" height="108" rx="8" fill="#ffffff" />
        <rect x="140" y="28" width="38" height="6" rx="3" fill="#1e258f" />
        <rect x="140" y="42" width="62" height="4" rx="2" fill="#d6d9ee" />
        <rect x="140" y="52" width="50" height="4" rx="2" fill="#d6d9ee" />
        <rect x="140" y="62" width="56" height="4" rx="2" fill="#d6d9ee" />
        <rect x="140" y="80" width="62" height="1.5" fill="#e6e8f7" />
        <rect x="140" y="90" width="26" height="5" rx="2.5" fill="#7b8098" />
        <rect x="176" y="88" width="26" height="8" rx="3" fill="#1e258f" />
        <g transform="translate(176 101)">
          <rect width="30" height="13" rx="6.5" fill="#e7f4ed" />
          <path d="M8 6.8l2.6 2.4 5-5" fill="none" stroke="#17734a" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="18" y="5" width="7" height="3" rx="1.5" fill="#17734a" />
        </g>
      </g>
      {/* camera */}
      <g transform="translate(22 46)">
        <rect x="18" y="6" width="34" height="14" rx="5" fill="#c9cdf0" />
        <rect x="0" y="16" width="132" height="82" rx="14" fill="#f1f2fb" />
        <rect x="0" y="16" width="132" height="20" rx="10" fill="#e1e4f6" />
        <rect x="0" y="30" width="132" height="6" fill="#e1e4f6" />
        <rect x="104" y="22" width="16" height="8" rx="3" fill="#ffffff" />
        <circle cx="70" cy="60" r="31" fill="#0a0f6e" />
        <circle cx="70" cy="60" r="24" fill="#1e258f" />
        <circle cx="70" cy="60" r="16" fill="#0a0f6e" />
        <circle cx="70" cy="60" r="8" fill="#2d35a8" />
        <circle cx="63" cy="53" r="4" fill="#ffffff" opacity="0.85" />
        <circle cx="16" cy="48" r="4" fill="#c9cdf0" />
      </g>
    </svg>
  );
}
