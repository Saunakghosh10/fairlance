"use client";

import { useEffect } from "react";

// Registers public/sw.js, which only keeps the offline page. Skipped in dev so hot reload is unaffected.
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
  }, []);
  return null;
}
