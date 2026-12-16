/**
 * In-site notifications. Everything a visitor needs to hear about while the guide is open: a reminder
 * about 10 minutes before each event they added, and a note when one of those events is cancelled or
 * moves to another time or room. Worked out in the browser from the live catalog (which already updates
 * itself when organisers change an event), so there is no push service, service worker or scheduler.
 *
 * The pure part lives here so it can be tested; the bell, list and banner are in components/Notifications.
 */
import type { CampusEvent } from "@/lib/domain/types";

/** Remind this many minutes before an event starts. */
export const REMIND_MIN = 10;

export type NoticeKind = "reminder" | "cancelled" | "moved";

export interface Notice {
  /** Stable, so the same notice is never raised twice. */
  id: string;
  kind: NoticeKind;
  eventId: string;
  title: string;
  body: string;
  href: string;
  /** When it was raised, ms since epoch. */
  at: number;
}

/** What we last saw of an event the visitor added, to tell when it moves. */
export interface EventSnapshot {
  startsAt: string;
  buildingId: string;
  room: string;
}

export interface NoticeStore {
  items: Notice[];
  /** Ids the visitor has seen in the list (the bell counts the rest). */
  read: string[];
  /** Events the visitor added, as they were when last checked. */
  seen: Record<string, EventSnapshot>;
}

export const EMPTY_STORE: NoticeStore = { items: [], read: [], seen: {} };

/** Keep the list short: a day of events never comes close. */
const MAX_ITEMS = 30;

const snap = (e: CampusEvent): EventSnapshot => ({ startsAt: e.startsAt, buildingId: e.buildingId, room: e.room });

const sameTime = (a: string, b: string) => new Date(a).getTime() === new Date(b).getTime();

/**
 * Compares the events the visitor added with what was seen before, and returns the store with any new
 * notices added (newest first) plus the list of notices that are new this time, for the banner.
 */
export function collectNotices(
  store: NoticeStore,
  attending: string[],
  eventById: (id: string) => CampusEvent | undefined,
  placeName: (e: CampusEvent) => string,
  hhmm: (e: CampusEvent) => string,
  now = Date.now(),
): { store: NoticeStore; fresh: Notice[] } {
  const have = new Set(store.items.map((n) => n.id));
  const fresh: Notice[] = [];
  const seen: Record<string, EventSnapshot> = {};
  const add = (n: Omit<Notice, "at">) => {
    if (have.has(n.id)) return;
    have.add(n.id);
    fresh.push({ ...n, at: now });
  };

  for (const id of attending) {
    const e = eventById(id);
    if (!e) continue;
    const start = new Date(e.startsAt).getTime();
    const end = start + e.durationMin * 60_000;
    const before = store.seen[id];
    seen[id] = snap(e);
    const href = `/map?b=${encodeURIComponent(e.buildingId)}`;
    const where = placeName(e);

    if (e.cancelled) {
      // Only worth saying while it would still have been ahead.
      if (end > now) {
        add({
          id: `cancelled-${id}`,
          kind: "cancelled",
          eventId: id,
          title: `${e.title} is cancelled`,
          body: `It was at ${hhmm(e)}, ${where}.`,
          href: "/live",
        });
      }
      continue;
    }

    if (before && end > now) {
      const timeMoved = !sameTime(before.startsAt, e.startsAt);
      const placeMoved = before.buildingId !== e.buildingId || before.room !== e.room;
      if (timeMoved || placeMoved) {
        add({
          // Keyed on the new time and place, so a second change raises a second notice.
          id: `moved-${id}-${new Date(e.startsAt).getTime()}-${e.buildingId}-${e.room}`,
          kind: "moved",
          eventId: id,
          title: `${e.title} has ${timeMoved && placeMoved ? "moved" : timeMoved ? "a new time" : "a new room"}`,
          body: `Now at ${hhmm(e)}, ${where}.`,
          href,
        });
      }
    }

    // The reminder: from 10 minutes before until it starts. Opening the guide late still gets one.
    if (now >= start - REMIND_MIN * 60_000 && now < start) {
      const mins = Math.max(1, Math.round((start - now) / 60_000));
      add({
        id: `reminder-${id}-${start}`,
        kind: "reminder",
        eventId: id,
        title: `${e.title} starts in ${mins} min`,
        body: `${where}. Tap for directions.`,
        href,
      });
    }
  }

  const items = [...fresh.reverse(), ...store.items].slice(0, MAX_ITEMS);
  const keep = new Set(items.map((n) => n.id));
  return {
    store: { items, read: store.read.filter((id) => keep.has(id)), seen },
    fresh,
  };
}

/** The next moment a reminder becomes due, so the page can wake exactly then. */
export function nextReminderAt(
  attending: string[],
  eventById: (id: string) => CampusEvent | undefined,
  now = Date.now(),
) {
  let next = Infinity;
  for (const id of attending) {
    const e = eventById(id);
    if (!e || e.cancelled) continue;
    const due = new Date(e.startsAt).getTime() - REMIND_MIN * 60_000;
    if (due > now && due < next) next = due;
  }
  return next;
}

export function unreadCount(store: NoticeStore): number {
  const read = new Set(store.read);
  return store.items.filter((n) => !read.has(n.id)).length;
}
