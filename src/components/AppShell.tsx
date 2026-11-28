"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useHydrated, useProgress } from "@/lib/visitor/hooks";
import { VisitorSync } from "./VisitorSync";
import { EventReminders } from "./EventReminders";

const TABS = [
  {
    href: "/",
    label: "Journey",
    icon: (
      <path d="M7.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7.5M5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM19 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
    ),
  },
  { href: "/map", label: "Map", icon: <path d="M12 3 21 8l-9 5-9-5 9-5ZM3 13l9 5 9-5" /> },
  {
    href: "/scrapbook",
    label: "Scrapbook",
    icon: <path d="M12 15a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM8.5 14 7 21l5-3 5 3-1.5-7" />,
  },
  { href: "/live", label: "Live", icon: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2" /> },
];

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const hydrated = useHydrated();
  const { points } = useProgress();
  return (
    <>
      <header className="sticky top-0 z-20 flex items-center gap-4 border-b border-line bg-bg px-[max(3vw,16px)] py-2.5">
        <Link href="/" className="mr-auto flex items-baseline gap-2.5 text-ink no-underline">
          <b className="font-display text-[22px] font-extrabold tracking-tight">Interpretations</b>
          <span className="hidden text-[13px] text-muted sm:inline">SMI Interim, 18 and 19 December</span>
        </Link>
        <nav
          aria-label="Sections"
          className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-line bg-bg px-1 pt-1 pb-[calc(4px+env(safe-area-inset-bottom,0px))] md:static md:justify-end md:gap-1 md:border-0 md:p-0"
        >
          {TABS.map((t) => {
            const on = t.href === "/" ? path === "/" : path.startsWith(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-control px-2 text-xs font-medium no-underline md:min-h-11 md:flex-row md:gap-2 md:rounded-full md:px-3.5 md:text-base ${on ? "bg-blue text-on-blue" : "text-ink"}`}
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
          className="rounded-full bg-panel px-3 py-1.5 text-sm font-bold whitespace-nowrap text-ink no-underline"
          aria-label={`${hydrated ? points : 0} points. Save your badges`}
        >
          {hydrated ? points : 0} pts
        </Link>
      </header>
      <VisitorSync />
      <EventReminders />
      <main className="mx-auto max-w-[1440px] px-[max(3vw,16px)] pt-5 pb-28 md:pb-10">{children}</main>
    </>
  );
}
