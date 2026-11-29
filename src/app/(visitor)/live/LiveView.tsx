"use client";
import { Button, Chip } from "@/components/ui";
import { eventIcs } from "@/lib/ics";
import { formatHHMM } from "@/lib/domain/time";
import { useCatalog } from "@/lib/visitor/catalog-context";
import { eventStartMinutes, useShowClock } from "@/lib/visitor/clock";
import { useActions, useDayEvents, useVisitor } from "@/lib/visitor/hooks";

export function LiveView() {
  const c = useCatalog();
  const s = useVisitor();
  const events = useDayEvents();
  const { now, live } = useShowClock(c.settings, c.events);
  const { toggleAttend } = useActions();
  const day = events[0]
    ? new Date(events[0].startsAt).toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: c.settings.timeZone,
      })
    : null;

  return (
    <div className="max-w-[900px]">
      <h1 className="text-[clamp(32px,4.4vw,48px)] font-extrabold">Live</h1>
      <p className="mt-2 max-w-[62ch] text-sm text-muted">
        Tap attend and the event joins your journey and the map. Your route re-plans around it.
        {day ? ` Showing ${day}.` : ""} {live ? `Show clock ${formatHHMM(now)}.` : ""}
      </p>
      {events.length === 0 && <p className="mt-6">No live events yet. Check back on the day.</p>}
      <ul className="mt-4" data-testid="events">
        {events.map((e) => {
          const start = eventStartMinutes(e, c.settings);
          const past = live && start + e.durationMin <= now;
          const on = s.attending.includes(e.id);
          return (
            <li
              key={e.id}
              className={`grid grid-cols-[4.2em_minmax(0,1fr)] gap-4 border-t border-line py-[18px] sm:grid-cols-[5.5em_minmax(0,1fr)_auto] ${past || e.cancelled ? "opacity-50" : ""}`}
            >
              <span className="font-display text-[22px] leading-none font-extrabold whitespace-nowrap sm:text-3xl">
                {formatHHMM(start)}
              </span>
              <div>
                <h3 className="text-lg font-semibold">
                  {e.cancelled ? <s>{e.title}</s> : e.title}
                  {e.cancelled ? " (cancelled)" : ""}
                </h3>
                <p className="text-sm text-muted">
                  {c.buildingName(e.buildingId)}, {e.room}, {e.durationMin} min
                </p>
                <p className="mt-1">{e.description}</p>
                {e.clusters.map((k) => (
                  <Chip key={k}>{c.clusters.find((x) => x.id === k)?.name ?? k}</Chip>
                ))}
              </div>
              <div className="col-start-2 flex flex-wrap gap-2 sm:col-start-auto sm:flex-col">
                <Button
                  variant={on ? "solid" : "ghost"}
                  disabled={past || e.cancelled}
                  aria-pressed={on}
                  onClick={() => {
                    if (!on) {
                      try {
                        if ("Notification" in window && Notification.permission === "default")
                          void Notification.requestPermission();
                      } catch {
                        /* not supported */
                      }
                    }
                    toggleAttend(e.id);
                  }}
                >
                  {e.cancelled ? "Cancelled" : past ? "Finished" : on ? "Attending" : "Attend"}
                </Button>
                {on && !past && !e.cancelled && (
                  <a
                    className="inline-flex min-h-11 items-center justify-center text-sm font-semibold"
                    download={`interpretations-${e.id}.ics`}
                    href={`data:text/calendar;charset=utf-8,${encodeURIComponent(eventIcs(e, `${c.buildingName(e.buildingId)}, ${e.room}`, location.origin + "/live"))}`}
                  >
                    Add to calendar
                  </a>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
