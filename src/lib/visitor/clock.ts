"use client";
import { useEffect, useState } from "react";
import { dateInZone, minutesInZone, parseHHMM } from "@/lib/domain/time";
import type { CampusEvent, Settings } from "@/lib/domain/types";

/**
 * The show clock in minutes since midnight. Before opening (or on a non-show day) plans start at
 * opening time, so visitors browsing ahead of time still see a sensible route. `?clock=HH:MM`
 * overrides it for demos and tests. Pass the events so that a day without any (for example the
 * days before the show) isn't treated as live: otherwise the next show day's morning events would
 * show as finished whenever someone looks during opening hours.
 */
export function useShowClock(settings: Settings, events?: CampusEvent[]): { now: number; live: boolean } {
  const [tick, setTick] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const override = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("clock") : null;
  const open = parseHHMM(settings.opensAt);
  const close = parseHHMM(settings.closesAt);
  if (override && /^\d{1,2}:\d{2}$/.test(override)) return { now: parseHHMM(override), live: true };
  const at = new Date(tick);
  if (events && planDay(events, settings, at) !== dateInZone(at, settings.timeZone)) return { now: open, live: false };
  const m = minutesInZone(at, settings.timeZone);
  if (m < open || m >= close) return { now: open, live: false };
  return { now: m, live: true };
}

/** The show day the plan is for: today if any events fall on it, else the next day with events. */
export function planDay(events: CampusEvent[], settings: Settings, at = new Date()): string {
  const today = dateInZone(at, settings.timeZone);
  const days = [
    ...new Set(events.filter((e) => !e.cancelled).map((e) => dateInZone(new Date(e.startsAt), settings.timeZone))),
  ].sort();
  if (days.includes(today)) return today;
  return days.find((d) => d > today) ?? today;
}

export function eventsOnDay(events: CampusEvent[], day: string, settings: Settings): CampusEvent[] {
  return events
    .filter((e) => dateInZone(new Date(e.startsAt), settings.timeZone) === day)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export const eventStartMinutes = (e: CampusEvent, settings: Settings) =>
  minutesInZone(new Date(e.startsAt), settings.timeZone);
