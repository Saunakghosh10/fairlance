import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // The dev badge sits on top of the bottom nav on phones; keep it out of screenshots.
  devIndicators: false,
  // The PDF fonts are read from disk at runtime; ship them with the function.
  outputFileTracingIncludes: { "/api/projects/[id]/document": ["./src/lib/pdf/fonts/*.ttf"] },
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  partialPrefetching: true,
  // The service worker must never be cached, or phones keep an old copy.
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
