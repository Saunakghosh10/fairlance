"use client";

import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

// Poster first. On desktop, the muted loop starts after the page's load event,
// unless the visitor asked for reduced motion or less data. Phones get a play button.
export function DemoVideo({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const start = () => {
    const v = ref.current;
    if (!v) return;
    v.preload = "auto";
    v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 768px)").matches;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!desktop || calm || saveData) return;
    const go = () => start();
    if (document.readyState === "complete") go();
    else window.addEventListener("load", go, { once: true });
    return () => window.removeEventListener("load", go);
  }, []);

  return (
    <div className={`relative overflow-hidden rounded-[var(--radius-card)] border border-line bg-canvas ${className}`}>
      <video
        ref={ref}
        className="block aspect-video w-full"
        width={1280}
        height={720}
        poster="/demo/poster.webp"
        muted
        loop
        playsInline
        preload="none"
        controls={playing}
        aria-label="Demo: the Fairlance dashboard shows true net profit for the month, then one shoot's profit, then an invoice made in one tap and shared on WhatsApp"
        onPlay={() => setPlaying(true)}
      >
        <source src="/demo/demo.webm" type="video/webm" />
        <source src="/demo/demo.mp4" type="video/mp4" />
      </video>
      {!playing && (
        <button
          type="button"
          onClick={start}
          className="absolute inset-0 grid place-items-center focus-visible:outline-offset-[-4px]"
          aria-label="Play the 22 second demo"
        >
          <span className="inline-flex h-12 items-center gap-2 rounded-full bg-ink/85 px-5 text-[15px] font-medium text-white shadow-[var(--shadow-pop)] transition-transform duration-150 active:scale-[0.96]">
            <Play className="size-4" fill="currentColor" aria-hidden />
            Play demo
          </span>
        </button>
      )}
    </div>
  );
}
