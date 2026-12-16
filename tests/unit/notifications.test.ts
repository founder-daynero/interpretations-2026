import { describe, expect, it } from "vitest";
import type { CampusEvent } from "../../src/lib/domain/types";
import { collectNotices, EMPTY_STORE, nextReminderAt, unreadCount } from "../../src/lib/visitor/notifications";

const T0 = Date.parse("2026-12-18T11:00:00+05:30");
const ev = (over: Partial<CampusEvent> = {}): CampusEvent => ({
  id: "talk",
  title: "Opening talk",
  description: "",
  startsAt: "2026-12-18T11:00:00+05:30",
  durationMin: 30,
  buildingId: "rta",
  room: "Hall",
  clusters: [],
  projectN: null,
  cancelled: false,
  ...over,
});
const run = (store: typeof EMPTY_STORE, e: CampusEvent, now: number) =>
  collectNotices(
    store,
    [e.id],
    (id) => (id === e.id ? e : undefined),
    (x) => `${x.buildingId}, ${x.room}`,
    () => "11:00",
    now,
  );

describe("in-site notifications", () => {
  it("says nothing more than 10 minutes ahead", () => {
    expect(run(EMPTY_STORE, ev(), T0 - 11 * 60_000).fresh).toEqual([]);
  });

  it("reminds once, 10 minutes before", () => {
    const first = run(EMPTY_STORE, ev(), T0 - 10 * 60_000);
    expect(first.fresh.map((n) => n.title)).toEqual(["Opening talk starts in 10 min"]);
    expect(first.fresh[0].href).toBe("/map?b=rta");
    expect(unreadCount(first.store)).toBe(1);
    expect(run(first.store, ev(), T0 - 5 * 60_000).fresh).toEqual([]);
  });

  it("still reminds someone who opens the guide late, but not after it starts", () => {
    expect(run(EMPTY_STORE, ev(), T0 - 3 * 60_000).fresh[0].title).toBe("Opening talk starts in 3 min");
    expect(run(EMPTY_STORE, ev(), T0 + 60_000).fresh).toEqual([]);
  });

  it("tells when an added event is cancelled, once", () => {
    const { store } = run(EMPTY_STORE, ev(), T0 - 60 * 60_000);
    const cancelled = run(store, ev({ cancelled: true }), T0 - 50 * 60_000);
    expect(cancelled.fresh.map((n) => n.kind)).toEqual(["cancelled"]);
    expect(run(cancelled.store, ev({ cancelled: true }), T0 - 40 * 60_000).fresh).toEqual([]);
  });

  it("tells when an added event moves room or time", () => {
    const { store } = run(EMPTY_STORE, ev(), T0 - 60 * 60_000);
    const room = run(store, ev({ room: "Studio 2" }), T0 - 50 * 60_000);
    expect(room.fresh.map((n) => n.title)).toEqual(["Opening talk has a new room"]);
    const later = run(room.store, ev({ room: "Studio 2", startsAt: "2026-12-18T12:00:00+05:30" }), T0 - 40 * 60_000);
    expect(later.fresh.map((n) => n.title)).toEqual(["Opening talk has a new time"]);
  });

  it("does not call an event moved the first time it is seen", () => {
    expect(run(EMPTY_STORE, ev({ room: "Studio 2" }), T0 - 60 * 60_000).fresh).toEqual([]);
  });

  it("knows when to wake for the next reminder", () => {
    expect(nextReminderAt(["talk"], () => ev(), T0 - 60 * 60_000)).toBe(T0 - 10 * 60_000);
    expect(nextReminderAt(["talk"], () => ev({ cancelled: true }), T0 - 60 * 60_000)).toBe(Infinity);
  });
});
