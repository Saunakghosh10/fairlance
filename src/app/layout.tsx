import type { Metadata, Viewport } from "next";
import { brand } from "@/brand";
import { Figtree } from "next/font/google";
import { RegisterServiceWorker } from "@/components/register-sw";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Fairlance", template: "%s · Fairlance" },
  description: "Real net profit, gear and deliverables for photographers and studios.",
  applicationName: "Fairlance",
  // iPhone "Add to Home Screen": open full screen, white status text over the navy header.
  appleWebApp: { capable: true, title: "Fairlance", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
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
      <body className="min-h-dvh">
        {children}
        <RegisterServiceWorker />
      </body>
    </html>
  );
}
