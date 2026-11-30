"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useHydrated, useProgress } from "@/lib/visitor/hooks";
import { VisitorSync } from "./VisitorSync";
import { EventReminders } from "./EventReminders";
import { Logo, SmiLogo } from "./Brand";

const TABS = [
  {
    href: "/",
    label: "Journey",
    // A winding path between two points.
    icon: (
      <path d="M7.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7.5M5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM19 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
    ),
  },
  {
    href: "/map",
    label: "Map",
    // A folded paper map.
    icon: <path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5L9 4ZM9 4v13.5M15 6.5V20" />,
  },
  {
    href: "/scrapbook",
    label: "Scrapbook",
    // An open book.
    icon: <path d="M12 6.5C10 5 7 4.5 3 5v14c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5ZM12 6.5v14" />,
  },
  {
    href: "/live",
    label: "Live events",
    // A dot broadcasting.
    icon: (
      <path d="M12 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8" />
    ),
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const hydrated = useHydrated();
  const { points } = useProgress();
  // The journey and map tabs are full-screen maps, so they drop the page padding and footer.
  const fullBleed = path === "/" || path === "/map";
  return (
    <>
      <header className="sticky top-0 z-20 flex h-[var(--header-h)] items-center gap-4 border-b-2 border-ink bg-bg px-[max(3vw,16px)]">
        <Link
          href="/"
          className="mr-auto flex items-center gap-3 text-ink no-underline"
          aria-label="Interpretations 2026, home"
        >
          <Logo className="w-[112px]" priority />
          <span className="eyebrow hidden text-muted sm:inline">SMI Interim · 18–19 Dec</span>
        </Link>
        <nav
          aria-label="Sections"
          className="fixed inset-x-0 bottom-0 z-30 flex h-[var(--tabbar-h)] justify-around border-t-2 border-ink bg-bg px-1 pt-1 pb-[calc(4px+env(safe-area-inset-bottom,0px))] md:h-auto md:static md:justify-end md:gap-1 md:border-0 md:p-0"
        >
          {TABS.map((t) => {
            const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-[52px] min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-control px-1 font-condensed text-[12px] whitespace-nowrap md:flex-none font-semibold uppercase tracking-[0.06em] no-underline md:min-h-11 md:flex-row md:gap-2 md:px-3.5 md:text-[17px] ${on ? "bg-blue text-on-blue" : "text-ink"}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-5 flex-none"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden
                >
                  {t.icon}
                </svg>
                {t.label}
              </Link>
            );
          })}
        </nav>
        <Link
          href="/account"
          className="rounded-control border-2 border-fixed-ink bg-coral px-2.5 py-1 font-condensed text-[15px] font-bold whitespace-nowrap text-fixed-ink uppercase no-underline"
          aria-label={`${hydrated ? points : 0} points. Save your badges`}
        >
          {hydrated ? points : 0} pts
        </Link>
      </header>
      <VisitorSync />
      <EventReminders />
      {fullBleed ? (
        <main>{children}</main>
      ) : (
        <main className="mx-auto max-w-[1440px] px-[max(3vw,16px)] pt-5 pb-6 md:pb-10">{children}</main>
      )}
      {!fullBleed && (
        <footer className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-5 gap-y-2 px-[max(3vw,16px)] pb-28 md:pb-10">
          <SmiLogo className="w-[220px]" />
          <p className="eyebrow text-muted">SMI Projects Exhibition · 18–19 December · 10 AM – 4 PM</p>
        </footer>
      )}
    </>
  );
}
