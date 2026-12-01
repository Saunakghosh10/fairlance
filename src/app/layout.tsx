import type { Metadata, Viewport } from "next";
import { brand } from "@/brand";
import { Figtree } from "next/font/google";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Fairlance", template: "%s · Fairlance" },
  description: "Real net profit, gear and deliverables for photographers and studios.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: brand.gradientFrom,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en-IN"
      className={figtree.variable}
      style={{ "--brand-from": brand.gradientFrom, "--brand-to": brand.gradientTo } as React.CSSProperties}
    >
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
