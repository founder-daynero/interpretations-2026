"use client";
import Link from "next/link";
import { useState } from "react";
import type { CampusEvent } from "@/lib/domain/types";
import { eventIcs } from "@/lib/ics";
import { formatHHMM } from "@/lib/domain/time";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { eventStartMinutes, useShowClock } from "@/lib/visitor/clock";
import { useActions, useDayEvents, useVisitor } from "@/lib/visitor/hooks";

const pin = (
  <svg viewBox="0 0 24 24" className="size-4 flex-none" fill="none" stroke="currentColor" strokeWidth={2.2} aria-hidden>
    <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
  </svg>
);
const arrow = (
  <svg viewBox="0 0 24 24" className="size-5 flex-none" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden>
    <path d="M4 12h16M14 6l6 6-6 6" />
  </svg>
);
const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-control border-2 px-4 font-condensed text-[16px] font-semibold tracking-[0.05em] uppercase no-underline disabled:opacity-45";

export function LiveView() {
  const c = useCatalog();
  const s = useVisitor();
  const events = useDayEvents();
  const { now, live } = useShowClock(c.settings, c.events);
  const { toggleAttend } = useActions();
  const [heroClosed, setHeroClosed] = useState<string | null>(null);
  const day = events[0]
    ? new Date(events[0].startsAt).toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: c.settings.timeZone,
      })
    : null;

  const start = (e: CampusEvent) => eventStartMinutes(e, c.settings);
  const isPast = (e: CampusEvent) => live && start(e) + e.durationMin <= now;
  const isNow = (e: CampusEvent) => live && start(e) <= now && !isPast(e);
  const hero = events.find((e) => !e.cancelled && !isPast(e));
  const kind = (e: CampusEvent) => c.clusters.find((x) => x.id === e.clusters[0])?.name ?? "Live event";

  const attend = (e: CampusEvent) => {
    if (!s.attending.includes(e.id)) {
      try {
        if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
      } catch {
        /* not supported */
      }
    }
    toggleAttend(e.id);
  };

  return (
    <div className="mx-auto max-w-[760px]">
      {day && <p className="eyebrow text-muted">{day.replace(/,?\s/, " · ")}</p>}
      <h1 className="mt-1 text-[clamp(48px,12vw,84px)] leading-[0.92]">
        Happening
        <br />
        <span className="mt-1 inline-block bg-yellow px-2 pt-1 text-fixed-ink">around you.</span>
      </h1>
      <p className="mt-3 text-muted">Talks, walks, games and moments that won&apos;t happen twice.</p>

      {events.length === 0 && <p className="mt-6">No live events yet. Check back on the day.</p>}

      {hero && heroClosed !== hero.id && (
        <section
          aria-label="Up next"
          className="relative isolate mt-5 overflow-hidden rounded-card border-2 border-fixed-ink bg-yellow p-5 text-fixed-ink"
        >
          <div
            aria-hidden
            className="brand-lines absolute -top-1/3 -right-1/3 -z-10 h-[170%] w-[110%] rotate-12 text-fixed-ink opacity-20"
          />
          <button
            aria-label="Hide"
            className="absolute top-3 right-3 grid size-10 place-items-center border-2 border-fixed-ink text-xl"
            onClick={() => setHeroClosed(hero.id)}
          >
            ×
          </button>
          <p className="eyebrow flex items-center gap-2">
            <i className={`inline-block size-2.5 bg-fixed-ink ${isNow(hero) ? "animate-pulse" : ""}`} />
            {isNow(hero)
              ? "Happening now"
              : live
                ? `Live in ${Math.max(1, Math.round(start(hero) - now))} min`
                : `First up at ${formatHHMM(start(hero))}`}
          </p>
          <h2 className="mt-2 mr-10 text-[clamp(36px,9vw,56px)] leading-[0.92]">{hero.title}</h2>
          <p className="mt-2 text-[15px]">
            {kind(hero)} · {c.buildingName(hero.buildingId)}, {hero.room}
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              className={`${btn} ${s.attending.includes(hero.id) ? "border-fixed-ink bg-fixed-ink text-yellow" : "border-fixed-ink"}`}
              aria-pressed={s.attending.includes(hero.id)}
              onClick={() => attend(hero)}
            >
              {s.attending.includes(hero.id) ? "Attending" : "Attend"}
            </button>
            <Link className={`${btn} border-fixed-ink bg-fixed-ink text-yellow`} href={`/map?b=${hero.buildingId}`}>
              Take me there {arrow}
            </Link>
          </div>
        </section>
      )}

      {events.length > 0 && <p className="eyebrow mt-7 border-b border-line pb-2 text-muted">Today&apos;s programme</p>}
      <ul data-testid="events">
        {events.map((e) => {
          const past = isPast(e);
          const on = s.attending.includes(e.id);
          return (
            <li
              key={e.id}
              className={`grid grid-cols-[4.2em_minmax(0,1fr)] gap-3 border-b border-line py-5 ${past || e.cancelled ? "opacity-50" : ""}`}
            >
              <span className="font-display text-[26px] leading-none">{formatHHMM(start(e))}</span>
              <div>
                {isNow(e) && !e.cancelled && (
                  <span className="eyebrow mb-1.5 inline-block bg-yellow px-1.5 py-0.5 text-[11px] text-fixed-ink">
                    Happening now
                  </span>
                )}
                <p className="eyebrow text-[11px] text-muted">
                  {kind(e)} · {e.durationMin} min
                </p>
                <h3 className="mt-1 font-display text-[28px] leading-[0.95]">
                  {e.cancelled ? <s>{e.title}</s> : e.title}
                  {e.cancelled ? " (cancelled)" : ""}
                </h3>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted">
                  {pin}
                  {c.buildingName(e.buildingId)}, {e.room}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <button
                    className={`${btn} min-h-10 ${on ? "border-blue bg-blue text-on-blue" : "border-blue text-blue"}`}
                    disabled={past || e.cancelled}
                    aria-pressed={on}
                    onClick={() => attend(e)}
                  >
                    {e.cancelled ? "Cancelled" : past ? "Finished" : on ? "Attending" : "Attend"}
                  </button>
                  {!past && !e.cancelled && (
                    <Link className={`${btn} min-h-10 border-line text-ink`} href={`/map?b=${e.buildingId}`}>
                      Navigate {arrow}
                    </Link>
                  )}
                  {on && !past && !e.cancelled && (
                    <a
                      className="inline-flex min-h-10 items-center text-sm font-semibold"
                      download={`interpretations-${e.id}.ics`}
                      href={`data:text/calendar;charset=utf-8,${encodeURIComponent(eventIcs(e, `${c.buildingName(e.buildingId)}, ${e.room}`, location.origin + "/live"))}`}
                    >
                      Add to calendar
                    </a>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
