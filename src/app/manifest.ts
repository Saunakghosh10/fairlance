import type { MetadataRoute } from "next";
import { brand } from "@/brand";

// Lets photographers "Add to Home Screen" on Android and iPhone.
// Icons are built by scripts/make-icons.mjs.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Fairlance",
    short_name: "Fairlance",
    description: "Real net profit, gear and deliverables for photographers and studios.",
    id: "/",
    start_url: "/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: brand.gradientFrom,
    theme_color: brand.gradientFrom,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
