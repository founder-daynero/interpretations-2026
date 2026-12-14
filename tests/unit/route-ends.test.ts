import { describe, expect, it } from "vitest";
import { gatePoint, projectPosition } from "@/lib/domain/campus";
import { SEED_CATALOG as cat } from "@/lib/domain/seed";
import { currentPin, type Project } from "@/lib/domain/types";
import { cleanPath } from "@/lib/streetview/clean-path";
import { doorPin } from "@/lib/streetview/doors";
import { cutSegments, inFootprint } from "@/lib/streetview/segments";
import {
  buildStops,
  buildWalks,
  goalStop,
  nearestStop,
  OUTDOORS,
  routeGraph,
  routeSteps,
  routeTo,
  type Stop,
} from "@/lib/streetview/walks";

const walks = buildWalks(cat.buildings, cat.settings.metresPerUnit);
const stops = buildStops(walks);
const graph = routeGraph(stops, cat.buildings);
const projects: Project[] = cat.projects.map((p) => (p.roomPin ? p : { ...p, roomPin: doorPin(p, walks) }));
const gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** The route the map draws from `from` to project `p`, built the way MapView builds it. */
function route(from: { x: number; z: number; buildingId: string | null; floor: number; gate?: boolean }, p: Project) {
  const start =
    nearestStop(stops, from, from.buildingId ?? (from.gate ? undefined : OUTDOORS), from.floor) ??
    nearestStop(stops, from);
  const tp = projectPosition(p, cat);
  const goal = goalStop(stops, tp, p.buildingId, p.floor, currentPin(p));
  if (!start || !goal) return null;
  const next = routeTo(graph, stops, goal);
  const legs = routeSteps(next, start);
  const on: Stop[] = [start];
  for (let s: Stop = start, i = 0; i < 400; i++) {
    const hop = next.next.get(s.id);
    if (!hop) break;
    on.push(hop.to);
    s = hop.to;
  }
  const path = cleanPath(
    [
      { x: from.x, z: from.z, place: start.walk.buildingId, floor: start.floor },
      ...on.map((s) => ({ x: s.x, z: s.z, place: s.walk.buildingId, floor: s.floor })),
      { x: tp.x, z: tp.z, place: goal.walk.buildingId, floor: goal.floor },
    ],
    cat.buildings,
  );
  return { legs, path, tp };
}

const origins = [
  ...cat.gates.map((g) => ({ name: g.id, from: { ...gatePoint(g), gate: true } })),
  ...projects.map((a) => ({ name: `project ${a.n}`, from: projectPosition(a, cat) })),
];

describe("routes on the map", () => {
  it("end every step that goes in or out of a building at that building's wall", () => {
    const away: string[] = [];
    for (const o of origins)
      for (const p of projects) {
        const r = route(o.from, p);
        if (!r) continue;
        const segs = cutSegments(r.path, r.legs, cat.buildings);
        r.legs.forEach((l, i) => {
          const n = r.legs[i + 1];
          if (!n || l.kind !== "walk" || n.kind !== "walk" || l.buildingId === n.buildingId) return;
          const b = cat.buildings.find((x) => x.id === (l.buildingId === OUTDOORS ? n.buildingId : l.buildingId));
          const end = segs[i][segs[i].length - 1];
          if (b && !inFootprint(b, end, 2.5)) away.push(`${o.name} to ${p.n}, step ${i + 1}`);
        });
      }
    expect(away).toEqual([]);
  }, 30_000);

  it("end at the project and don't hook round a building to reach it", () => {
    // The RIZQ footage starts at the road gate on its far side: the line used to go round and come back.
    const rooh = cat.gates.find((g) => g.id === "rooh")!;
    const p16 = projects.find((p) => p.n === 16)!;
    const r = route({ ...gatePoint(rooh), gate: true }, p16)!;
    expect(gap(r.path[r.path.length - 1], r.tp)).toBeLessThan(0.5);
    const len = r.path.reduce((s, q, i) => (i ? s + gap(q, r.path[i - 1]) : 0), 0);
    expect(len).toBeLessThan(gap(gatePoint(rooh), r.tp) * 2.2);
  });
});
