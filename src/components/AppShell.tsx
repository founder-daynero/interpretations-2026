"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useBadgesOn, useHydrated, useProgress, useVisitor } from "@/lib/visitor/hooks";
import { useAccount } from "@/lib/visitor/account";
import { VisitorSync } from "./VisitorSync";
import { NotificationBell, NotificationWatcher } from "./Notifications";
import { Logo, SmiLogo } from "./Brand";
import { BackButton } from "./OnboardingParts";
import { useBack, useRecordTrail } from "@/lib/visitor/history";

const TABS = [
  {
    href: "/map",
    label: "Map",
    // A folded paper map.
    icon: <path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4l-6 2.5L9 4ZM9 4v13.5M15 6.5V20" />,
  },
  {
    href: "/",
    label: "My plan",
    // A winding path between two points.
    icon: (
      <path d="M7.5 18H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7.5M5 20.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM19 8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
    ),
  },
  {
    href: "/projects",
    label: "Projects",
    // A grid of four squares.
    icon: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
  },
  {
    href: "/scrapbook",
    label: "Scrapbook",
    // An open book.
    icon: <path d="M12 6.5C10 5 7 4.5 3 5v14c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5ZM12 6.5v14" />,
  },
  {
    href: "/live",
    label: "Events",
    // A dot broadcasting.
    icon: (
      <path d="M12 13.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3ZM8.5 8.5a5 5 0 0 0 0 7M15.5 8.5a5 5 0 0 1 0 7M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8" />
    ),
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  useRecordTrail();
  // Back on every screen, tabs included: the last screen in this tab, or one level up when the guide
  // was opened fresh from a QR code or link (the plan's level up is the welcome).
  const { back } = useBack();
  const hydrated = useHydrated();
  const { points } = useProgress();
  // Points only show once a mascot is collected: picks and events alone earn some, which read as a bug.
  const collected = useVisitor().collected.length;
  // Badges are opt-in (students by default): for everyone else the tab and the save pill stay out of the way.
  const badges = useBadgesOn();
  const account = useAccount();
  const tabs = badges ? TABS : TABS.filter((t) => t.href !== "/scrapbook");
  // The journey and map tabs are full-screen maps, so they drop the page padding and footer.
  const fullBleed = path === "/" || path === "/map";
  const isOn = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const active = tabs.findIndex((t) => isOn(t.href));
  return (
    <>
      <header className="sticky top-0 z-20 flex h-[var(--header-h)] items-center gap-3 border-b border-line bg-bg px-[max(4.5vw,16px)] md:gap-4">
        <BackButton onClick={back} className="size-10 md:size-11" />
        <Link
          href="/"
          className="mr-auto flex items-center gap-3 text-ink no-underline"
          aria-label="Interpretations 2026, home"
        >
          <Logo className="w-[112px]" priority />
          <span className="eyebrow hidden whitespace-nowrap text-muted sm:inline lg:hidden xl:inline">
            SMI Projects Exhibition · 18–19 Dec
          </span>
        </Link>
        <nav
          aria-label="Sections"
          style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}
          className="fixed bottom-[calc(12px+env(safe-area-inset-bottom,0px))] left-1/2 isolate z-30 grid w-[560px] max-w-[calc(100%-16px)] -translate-x-1/2 rounded-full border border-[#333] bg-[#171717] p-[5px] text-[#aaa] shadow-[0_8px_30px_#0002] lg:static lg:flex lg:w-auto lg:max-w-none lg:translate-x-0 lg:gap-1 lg:border-line lg:bg-transparent lg:p-0 lg:text-ink lg:shadow-none"
        >
          {/* TRIZ 29 (fluidity): one yellow pill flows between tabs instead of jumping, so the eye follows
              where you went. Phones only: on wider screens the tabs differ in width and sit in the header. */}
          {active >= 0 && (
            <span
              aria-hidden
              data-testid="tab-pill"
              className="pointer-events-none absolute top-[5px] bottom-[5px] left-[5px] rounded-full bg-yellow transition-transform duration-300 ease-[cubic-bezier(.3,1.4,.5,1)] lg:hidden"
              style={{ width: `calc((100% - 10px) / ${tabs.length})`, transform: `translateX(${active * 100}%)` }}
            />
          )}
          {tabs.map((t) => {
            const on = isOn(t.href);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-current={on ? "page" : undefined}
                className={`relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 text-[11px] sm:min-h-12 sm:text-[12px] font-semibold whitespace-nowrap no-underline transition-colors duration-300 lg:min-h-11 lg:flex-row lg:gap-2 lg:px-4 lg:text-[14px] ${on ? "text-fixed-ink lg:bg-yellow" : ""}`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className="size-[18px] flex-none sm:size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.7}
                  aria-hidden
                >
                  {t.icon}
                </svg>
                {t.label}
              </Link>
            );
          })}
        </nav>
        {/* Back to the welcome to answer again. Nothing is lost: the plan only changes once a new one is made. */}
        <Link
          href="/start"
          data-testid="start-over"
          className="flex min-h-10 flex-none items-center gap-1.5 rounded-full border border-line px-3 text-[13px] font-semibold whitespace-nowrap text-ink no-underline hover:bg-yellow hover:text-fixed-ink md:min-h-11 md:px-3.5 md:text-[14px]"
        >
          <svg
            viewBox="0 0 24 24"
            className="size-4 flex-none"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
          >
            <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />
          </svg>
          Start over
        </Link>
        <NotificationBell />
        {/* Sign-in is always one tap away: Google or an email link, for the plan, the scrapbook and the postcard.
            A person icon on phones; on wider screens it says what it is, with the scrapbook count for students. */}
        <Link
          href="/account"
          data-testid="sign-in"
          className="flex min-h-10 flex-none items-center gap-1.5 rounded-full border border-line px-2.5 text-[13px] font-semibold whitespace-nowrap text-ink no-underline hover:bg-yellow hover:text-fixed-ink md:min-h-11 md:px-3.5 md:text-[14px]"
          aria-label={
            account.signedIn
              ? `Signed in as ${account.name}${badges && hydrated && collected > 0 ? `, ${points} points` : ""}`
              : badges && hydrated && collected > 0
                ? `${points} points. Sign in to save them`
                : "Sign in"
          }
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5 flex-none"
            fill="none"
            stroke="currentColor"
            strokeWidth={1.8}
            strokeLinecap="round"
            aria-hidden
          >
            <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4.5 20.5a7.5 7.5 0 0 1 15 0" />
          </svg>
          {account.signedIn ? (
            <span aria-hidden className="flex items-center gap-1.5">
              <span className="hidden max-w-[9ch] truncate md:inline">{account.name}</span>
              {badges && hydrated && collected > 0 && <span>★ {points}</span>}
              <span className="grid size-4 place-items-center rounded-full bg-[#278d73] text-[10px] text-white">✓</span>
            </span>
          ) : badges && hydrated && collected > 0 ? (
            <span aria-hidden>★ {points}</span>
          ) : (
            <span className="hidden md:inline" aria-hidden>
              Sign in
            </span>
          )}
        </Link>
      </header>
      <VisitorSync />
      <NotificationWatcher />
      {fullBleed ? (
        <main>{children}</main>
      ) : (
        <main className="mx-auto max-w-[1440px] px-[max(3vw,16px)] pt-5 pb-6 lg:pb-10">{children}</main>
      )}
      {!fullBleed && (
        <footer className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-5 gap-y-2 px-[max(3vw,16px)] pb-28 lg:pb-10">
          <SmiLogo className="w-[220px]" />
        </footer>
      )}
    </>
  );
}
