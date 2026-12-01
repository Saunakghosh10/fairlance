"use client";

import { Aperture, FolderKanban, Grid2x2, LayoutDashboard, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";

const ITEMS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/projects", label: "Projects", icon: FolderKanban },
  { href: "/gear", label: "Gear", icon: Aperture },
  { href: "/more", label: "More", icon: Grid2x2 },
  { href: "/profile", label: "Profile", icon: UserRound },
];

/** Reads the URL, so it must sit inside <Suspense> (dynamic routes under Cache Components). */
export function Nav() {
  return <NavView path={usePathname()} />;
}

/** Same nav with no active tab; shown for a moment before the URL is known. */
export function NavView({ path }: { path: string }) {
  const active = (href: string) => path === href || path.startsWith(href + "/");
  return (
    <>
      {/* phone: bottom tab bar */}
      <nav aria-label="Main" className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur md:hidden">
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {ITEMS.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={active(href) ? "page" : undefined}
                className={`flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 ${
                  active(href) ? "text-navy-800" : "text-ink-3 hover:text-ink-2"
                }`}
              >
                <Icon className="size-[22px]" strokeWidth={active(href) ? 2 : 1.75} aria-hidden />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {/* desktop: sidebar */}
      <aside className="brand-gradient fixed inset-y-0 left-0 z-30 hidden w-60 flex-col px-3 py-5 md:flex">
        <Logo className="px-3" />
        <ul className="mt-8 flex flex-col gap-1">
          {ITEMS.map(({ href, label, icon: Icon }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={active(href) ? "page" : undefined}
                className={`flex h-10 items-center gap-3 rounded-[var(--radius-control)] px-3 text-[15px] transition-colors duration-150 ${
                  active(href) ? "bg-white/12 font-medium text-white" : "text-white/70 hover:bg-white/6 hover:text-white"
                }`}
              >
                <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </aside>
    </>
  );
}
