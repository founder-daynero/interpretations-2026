import type { Point, Project, RoomPin } from "@/lib/domain/types";
import { roomDoor, type RoomDoor } from "./rooms.data";
import { headingOffset, nearestStop, OUTDOORS, positionAt, routeTo, type Hop, type Stop, type Walk } from "./walks";

/**
 * Walks with a still at every stop, and how many stops each has. A walk's stills are stacked top to
 * bottom in one picture, public/stops/<walk>.jpg, each row a 360° strip 1152 x 224, so a page loads one
 * file per walk instead of one per stop.
 */
export const STILL_ROWS: Record<string, number> = {
  "rang-1": 16,
  "rang-1-lift": 2,
  "rang-2": 15,
  "rang-3": 16,
  "rang-4": 15,
  "rang-5": 30,
  "rang-g": 13,
  "rang-rta-1": 18,
  "rooh-1": 19,
  "rooh-3": 18,
  "rooh-4": 13,
  "rooh-5": 8,
  "rooh-g": 20,
  "rooh-stairs-1": 7,
  "rta-2": 20,
  "rta-3": 10,
  "rta-4": 8,
  "walkway-1": 4,
  "walkway-2": 7,
};

/** Kept for callers that only ask whether a walk has stills. */
export const STILLS = new Set(Object.keys(STILL_ROWS));

/** The door of a project's confirmed room, if it was read off the footage. */
export function projectDoor(p: Pick<Project, "buildingId" | "room" | "floor" | "roomConfirmed">): RoomDoor | undefined {
  if (!p.roomConfirmed) return undefined;
  const d = roomDoor(p.buildingId, p.room);
  return d && d.floor === p.floor ? d : undefined;
}

/** The pin for a door read off the footage: the exact frame it was seen in, facing it. */
export function pinOfDoor(d: RoomDoor, walks: Walk[]): RoomPin | null {
  const w = walks.find((x) => x.id === d.walk);
  if (!w) return null;
  const at = positionAt(w, d.t);
  return {
    walk: d.walk,
    t: d.t,
    x: at.x,
    z: at.z,
    heading: d.at * 2 * Math.PI + headingOffset(w, d.t),
    building: d.buildingId,
    floor: d.floor,
  };
}

/**
 * A room pin made from the door table, so a confirmed room routes to its door with nobody pinning it.
 * A pin set by hand in the team dashboard still wins.
 */
export function doorPin(p: Project, walks: Walk[]): RoomPin | null {
  const d = projectDoor(p);
  return d ? pinOfDoor(d, walks) : null;
}

/** Plan bearing from a to b, radians, the same convention as RoomPin.heading. */
export const bearing = (a: Point, b: Point) => Math.atan2(b.z - a.z, b.x - a.x);

/** Where a plan bearing falls across a stop's 360° picture: 0 is the left edge, 1 the right. */
export function frameAt(s: Stop, planBearing: number): number {
  const f = (planBearing - headingOffset(s.walk, s.t)) / (2 * Math.PI);
  return ((f % 1) + 1) % 1;
}

/** "on your left", "on your right", "straight ahead" or "behind you", for a door seen while walking `travel`. */
export function sideOf(doorBearing: number, travel: number): string {
  const rel = (Math.atan2(Math.sin(doorBearing - travel), Math.cos(doorBearing - travel)) * 180) / Math.PI;
  if (Math.abs(rel) < 25) return "straight ahead";
  if (Math.abs(rel) > 155) return "behind you";
  // Bearings grow clockwise on the plan, the same way the 360° picture turns, so positive is right.
  return rel > 0 ? "on your right" : "on your left";
}

export interface WalkStep {
  kind: "walk" | "lift";
  buildingId: string;
  floor: number;
  toFloor?: number;
  /** Every stop on this stretch, in order; the first is where the step starts. */
  stops: Stop[];
}

/** Follow a route stop by stop from `from`, grouped into steps the way routeSteps groups them. */
export function walkSteps(
  route: ReturnType<typeof routeTo>,
  from: Stop,
  limit = 500,
): { steps: WalkStep[]; end: Stop } {
  const steps: WalkStep[] = [];
  let s = from;
  let cur: WalkStep | null = null;
  for (let i = 0; i < limit; i++) {
    const hop: Hop | undefined = route.next.get(s.id);
    if (!hop) break;
    if (hop.kind === "lift") {
      steps.push({
        kind: "lift",
        buildingId: hop.to.walk.buildingId,
        floor: hop.fromFloor,
        toFloor: hop.toFloor,
        stops: [s, hop.to],
      });
      cur = null;
    } else {
      const place = hop.to.walk.buildingId;
      if (!cur || cur.buildingId !== place || cur.floor !== hop.to.floor) {
        cur = { kind: "walk", buildingId: place, floor: hop.to.floor, stops: [s, hop.to] };
        steps.push(cur);
      } else cur.stops.push(hop.to);
    }
    s = hop.to;
  }
  // A first stretch that only steps back into where you are before a lift adds nothing.
  if (
    steps.length > 1 &&
    steps[0].kind === "walk" &&
    steps[0].buildingId === from.walk.buildingId &&
    steps[0].floor === from.floor &&
    steps[1].kind === "lift"
  )
    steps.shift();
  return { steps, end: s };
}

/**
 * Some floors' walks aren't joined to stairs or lifts in the footage yet. For a door on one of them,
 * the nearest the route can lead is the foot of that building's lift or stairs.
 */
export function stairFoot(stops: Stop[], graph: Map<string, { hop: Hop }[]>, buildingId: string): Stop | undefined {
  for (const [id, list] of graph)
    for (const e of list)
      if (e.hop.kind === "lift" && e.hop.fromFloor === 0 && e.hop.to.walk.buildingId === buildingId)
        return stops.find((x) => x.id === id);
  // ROOH has no lift lobby in the footage, but its stairs by the reception are filmed from the bottom.
  const foot = stops.find((x) => x.walk.id === "rooh-stairs-1" && x.index === 0);
  if (buildingId === "ROOH" && foot)
    return nearestStop(
      stops.filter((x) => x.walk.id === "rooh-g"),
      foot,
    );
  return (
    nearestStop(
      stops.filter((x) => x.walk.buildingId === buildingId && x.floor === 0),
      stops[0],
    ) ?? nearestStop(stops, stops[0], OUTDOORS, 0)
  );
}
