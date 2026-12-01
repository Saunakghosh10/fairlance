import { Suspense } from "react";
import { Nav, NavView } from "./nav";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:pl-60">
      <Suspense fallback={<NavView path="" />}>
        <Nav />
      </Suspense>
      <div className="mx-auto max-w-5xl px-4 pt-[max(16px,env(safe-area-inset-top))] pb-28 md:px-8 md:pt-8 md:pb-12">{children}</div>
    </div>
  );
}
