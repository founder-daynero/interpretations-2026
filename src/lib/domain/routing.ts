/**
 * Routing: order the visitor's remaining stops as a short walk, then fit attended events in time.
 *
 * 1. Order projects by nearest neighbour from where the visitor is, then improve with 2-opt
 *    (open path, fixed start).
 * 2. Walk that order; before each attended event, fit as many projects as still leave time to
 *    reach the event, then go to the event.
 * 3. If the plan runs past closing, drop the lowest-scoring unvisited project and re-plan, and
 *    say which one was dropped and why.
 */
import { buildingPoint, projectPosition, walkMinutes, type Placed } from "./campus";
import { parseHHMM } from "./time";
import type { CampusEvent, Catalog, Project } from "./types";

export type Stop =
  | { kind: "project"; project: Project; arrive: number; leave: number; walk: number }
  | { kind: "event"; event: CampusEvent; arrive: number; leave: number; walk: number; late: boolean };

export interface Plan {
  stops: Stop[];
  end: number;
  dropped: { project: Project; reason: string }[];
}

export interface PlanInput {
  catalog: Pick<Catalog, "projects" | "buildings" | "settings">;
  /** Projects still to visit, in pick order. */
  remaining: Project[];
  /** Attended events (not yet over). */
  events: CampusEvent[];
  /** Where the visitor is now. */
  from: Placed;
  /** Now, in minutes since midnight in the show's time zone. */
  now: number;
  /** Minutes since midnight at which an event starts. */
  eventStart: (e: CampusEvent) => number;
  /** Interest score per project id, used to decide what to drop. Higher is kept. */
  score?: Record<string, number>;
}

export function orderByWalk(
  from: Placed,
  items: Project[],
  catalog: Pick<Catalog, "projects" | "buildings" | "settings">,
): Project[] {
  const pos = new Map(items.map((p) => [p.id, projectPosition(p, catalog)]));
  const cost = (a: Placed, b: Placed) => walkMinutes(a, b, catalog.buildings, catalog.settings);
  const pool = [...items];
  const order: Project[] = [];
  let here = from;
  while (pool.length) {
    let bi = 0;
    for (let i = 1; i < pool.length; i++)
      if (cost(here, pos.get(pool[i].id)!) < cost(here, pos.get(pool[bi].id)!)) bi = i;
    const [next] = pool.splice(bi, 1);
    order.push(next);
    here = pos.get(next.id)!;
  }
  // 2-opt on an open path with a fixed start point.
  const pts = [from, ...order.map((p) => pos.get(p.id)!)];
  const total = (arr: Placed[]) => arr.slice(1).reduce((s, p, i) => s + cost(arr[i], p), 0);
  let improved = true;
  let route = order;
  let routePts = pts;
  let best = total(routePts);
  let guard = 0;
  while (improved && guard++ < 50) {
    improved = false;
    for (let i = 1; i < routePts.length - 1; i++) {
      for (let k = i + 1; k < routePts.length; k++) {
        const candPts = [...routePts.slice(0, i), ...routePts.slice(i, k + 1).reverse(), ...routePts.slice(k + 1)];
        const t = total(candPts);
        if (t < best - 1e-9) {
          best = t;
          routePts = candPts;
          route = [...route.slice(0, i - 1), ...route.slice(i - 1, k).reverse(), ...route.slice(k)];
          improved = true;
        }
      }
    }
  }
  return route;
}

function lay(input: PlanInput, remaining: Project[]): { stops: Stop[]; end: number } {
  const { catalog, events, eventStart } = input;
  const s = catalog.settings;
  const cost = (a: Placed, b: Placed) => walkMinutes(a, b, catalog.buildings, s);
  const pool = orderByWalk(input.from, remaining, catalog);
  const stops: Stop[] = [];
  let here = input.from;
  let t = input.now;
  const evs = [...events]
    .filter((e) => eventStart(e) + e.durationMin > input.now)
    .sort((a, b) => eventStart(a) - eventStart(b));

  for (const e of evs) {
    const ePos = buildingPoint(e.buildingId, catalog.buildings);
    // Fit projects before the event, nearest first from where we are.
    while (pool.length) {
      let bi = 0;
      for (let i = 1; i < pool.length; i++)
        if (cost(here, projectPosition(pool[i], catalog)) < cost(here, projectPosition(pool[bi], catalog))) bi = i;
      const q = projectPosition(pool[bi], catalog);
      const walk = cost(here, q);
      const leave = t + walk + s.visitMinutes;
      if (leave + cost(q, ePos) > eventStart(e)) break;
      stops.push({ kind: "project", project: pool[bi], arrive: t + walk, leave, walk });
      pool.splice(bi, 1);
      here = q;
      t = leave;
    }
    const walk = cost(here, ePos);
    const arrive = Math.max(t + walk, eventStart(e));
    const leave = Math.max(arrive, eventStart(e) + e.durationMin);
    stops.push({ kind: "event", event: e, arrive, leave, walk, late: t + walk > eventStart(e) });
    here = ePos;
    t = leave;
  }
  for (const p of orderByWalk(here, pool, catalog)) {
    const q = projectPosition(p, catalog);
    const walk = cost(here, q);
    stops.push({ kind: "project", project: p, arrive: t + walk, leave: t + walk + s.visitMinutes, walk });
    here = q;
    t = t + walk + s.visitMinutes;
  }
  return { stops, end: t };
}

export function planRoute(input: PlanInput): Plan {
  const close = parseHHMM(input.catalog.settings.closesAt);
  const remaining = [...input.remaining];
  const dropped: Plan["dropped"] = [];
  let laid = lay(input, remaining);
  while (laid.end > close && remaining.length > 0) {
    const score = input.score ?? {};
    // Drop the lowest-scoring project; ties drop the later pick.
    let worst = remaining.length - 1;
    for (let i = remaining.length - 1; i >= 0; i--)
      if ((score[remaining[i].id] ?? 0) < (score[remaining[worst].id] ?? 0)) worst = i;
    const [p] = remaining.splice(worst, 1);
    dropped.push({ project: p, reason: "There isn't enough time before closing, so we dropped your weakest match." });
    laid = lay(input, remaining);
  }
  return { ...laid, dropped };
}
