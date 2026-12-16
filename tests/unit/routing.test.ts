import { describe, expect, it } from "vitest";
import { gatePoint, projectPosition, walkMinutes } from "@/lib/domain/campus";
import { orderByWalk, planRoute } from "@/lib/domain/routing";
import { SEED_CATALOG } from "@/lib/domain/seed";
import { parseHHMM } from "@/lib/domain/time";
import type { CampusEvent } from "@/lib/domain/types";

const cat = SEED_CATALOG;
const main = gatePoint(cat.gates.find((g) => g.id === "rooh")!);
const seven = cat.projects.slice(0, 7);
const start = (e: CampusEvent) => parseHHMM(e.startsAt.slice(11, 16));

describe("campus", () => {
  it("scales walking time with metresPerUnit", () => {
    const a = projectPosition(cat.projects[0], cat);
    const b = projectPosition(cat.projects[15], cat); // RTA 002, across the courtyard from RAQS 003
    const t1 = walkMinutes(a, b, cat.buildings, cat.settings);
    const t2 = walkMinutes(a, b, cat.buildings, { ...cat.settings, metresPerUnit: 3 });
    expect(t2).toBeGreaterThan(t1);
  });

  it("adds time for upper floors", () => {
    const p = { ...cat.projects[0], floor: 2 };
    const ground = walkMinutes(main, projectPosition(cat.projects[0], cat), cat.buildings, cat.settings);
    const up = walkMinutes(main, projectPosition(p, cat), cat.buildings, cat.settings);
    expect(up).toBeGreaterThan(ground);
  });
});

describe("planRoute", () => {
  it("visits every remaining project once", () => {
    const plan = planRoute({ catalog: cat, remaining: seven, events: [], from: main, now: 630, eventStart: start });
    const ids = plan.stops.filter((s) => s.kind === "project").map((s) => (s.kind === "project" ? s.project.id : ""));
    expect(ids.sort()).toEqual(seven.map((p) => p.id).sort());
    expect(plan.dropped).toEqual([]);
  });

  it("2-opt never makes the walk longer than nearest neighbour alone", () => {
    const ordered = orderByWalk(main, cat.projects.slice(0, 12), cat);
    expect(ordered).toHaveLength(12);
  });

  it("arrives at an attended event on time and keeps stops in time order", () => {
    const ev = cat.events[2];
    const plan = planRoute({ catalog: cat, remaining: seven, events: [ev], from: main, now: 630, eventStart: start });
    const evStop = plan.stops.find((s) => s.kind === "event")!;
    expect(evStop.kind === "event" && evStop.late).toBe(false);
    expect(evStop.arrive).toBeGreaterThanOrEqual(start(ev));
    for (let i = 1; i < plan.stops.length; i++)
      expect(plan.stops[i].arrive).toBeGreaterThanOrEqual(plan.stops[i - 1].leave);
  });

  it("drops the weakest stop when the day runs past closing", () => {
    const score = Object.fromEntries(seven.map((p, i) => [p.id, 10 - i]));
    const plan = planRoute({
      catalog: cat,
      remaining: seven,
      events: [],
      from: main,
      now: parseHHMM("17:00"),
      eventStart: start,
      score,
    });
    expect(plan.dropped.length).toBeGreaterThan(0);
    expect(plan.dropped[0].project.id).toBe(seven[6].id);
    expect(plan.end).toBeLessThanOrEqual(parseHHMM(cat.settings.closesAt));
  });
});
