/**
 * Street View-style walks, built from the 360° walk-through videos.
 *
 * Each video was filmed by someone walking a floor with a 360° camera. `scripts/walk-tracks.py`
 * reads the motion in the footage (optical flow) to recover, every quarter second, which way the
 * camera had turned and where it had walked to. From that we know:
 *
 * - **Stops**: points about 4 m apart along the walk, where the visitor stands and looks around.
 * - **Facing**: for any moment in the video, how far to turn the picture so that "north" in the
 *   picture lines up with north on the campus plan. This keeps your view steady while the video
 *   plays between stops, and lets arrows inside the view point at real places on the map.
 *
 * The recovered walk has the right shape and length but floats free, so each walk is pinned onto
 * the plan by `placement` (centre, turn and scale). Those numbers are first guesses fitted to the
 * building's footprint, and are the thing to adjust when an arrow points the wrong way.
 */
import type { Building, Point } from "@/lib/domain/types";
import { WALK_DATA, type WalkData } from "./walks.data";

export type { WalkData } from "./walks.data";

export interface Placement {
  /** Plan position of the walk's centre. */
  x: number;
  z: number;
  /** Turn in degrees, clockwise seen from above. */
  turn: number;
  /** Plan units per metre walked. */
  scale: number;
}

export interface Walk extends WalkData {
  placement: Placement;
}

export interface Stop extends Point {
  /** "<walk id>:<index>". */
  id: string;
  walk: Walk;
  index: number;
  /** Seconds into the video. */
  t: number;
  floor: number;
}

export interface Link {
  to: Stop;
  /** Plan bearing in radians: atan2(dz, dx). */
  bearing: number;
  kind: "forward" | "back" | "across" | "stairs";
  label: string;
}

/** The building id of walks filmed outdoors. They join the buildings through CONNECTIONS. */
export const OUTDOORS = "COURTYARD";

const rad = (d: number) => (d * Math.PI) / 180;

/** Linear interpolation into a track sampled at `fps`. */
function sample(arr: number[], fps: number, t: number): number {
  const f = Math.max(0, Math.min(arr.length - 1, t * fps));
  const i = Math.floor(f);
  const k = f - i;
  return i + 1 < arr.length ? arr[i] * (1 - k) + arr[i + 1] * k : arr[i];
}

/** Plan position at `t` seconds into the walk's video. */
export function positionAt(w: Walk, t: number): Point {
  const lx = sample(w.x, w.fps, t);
  const lz = sample(w.z, w.fps, t);
  const a = rad(w.placement.turn);
  const s = w.placement.scale;
  return {
    x: w.placement.x + (lx * Math.cos(a) - lz * Math.sin(a)) * s,
    z: w.placement.z + (lx * Math.sin(a) + lz * Math.cos(a)) * s,
  };
}

/**
 * The angle (radians) that maps a direction in the 360° picture to a plan bearing at `t`:
 * plan bearing = picture azimuth + offset. Picture azimuth 0 is the left edge of the frame.
 */
export function headingOffset(w: Walk, t: number): number {
  return rad(sample(w.r, w.fps, t) + w.placement.turn);
}

/** Pin a walk on the plan: on its building's centre (plus any nudge), at the plan's real scale. */
function autoPlace(d: WalkData, buildings: Building[], metresPerUnit: number): Placement {
  const b = buildings.find((x) => x.id === d.buildingId);
  const scale = d.scale ?? 1 / metresPerUnit;
  const turn = d.turn ?? 0;
  // Outdoor walks belong to no building: their nudge is measured from the plan's origin.
  if (!b) return { x: d.dx ?? 0, z: d.dz ?? 0, turn, scale };
  return { x: b.x + (d.dx ?? 0), z: b.z + (d.dz ?? 0), turn, scale };
}

export function buildWalks(buildings: Building[], metresPerUnit: number): Walk[] {
  return WALK_DATA.map((d) => ({ ...d, placement: autoPlace(d, buildings, metresPerUnit) }));
}

export function buildStops(walks: Walk[]): Stop[] {
  return walks.flatMap((w) =>
    w.stops.map((t, index) => {
      const p = positionAt(w, t);
      // A stair walk climbs as it goes: the first half counts as the lower floor.
      const floor = w.floorTo !== undefined && index >= w.stops.length / 2 ? w.floorTo : w.floor;
      return { id: `${w.id}:${index}`, walk: w, index, t, floor, ...p };
    }),
  );
}

/**
 * Walks in different places that join up on the same floor. Each pair is linked at the two
 * stops that come closest to each other, both ways. A name matches that walk, or every walk whose
 * id starts with it and a dash ("court" is every courtyard walk).
 */
export const CONNECTIONS: { a: string; b: string }[] = [
  // RAS and RAQS are joined on the 4th floor.
  { a: "ras-4", b: "raqs-4" },
  // The ground floors open onto the courtyard.
  { a: "ras-g", b: "court" },
  { a: "raqs-g", b: "court" },
];

const matches = (id: string, name: string) => id === name || id.startsWith(`${name}-`);

/** For a connected pair, the two stops (one on each side) that sit closest together. */
function joinPoint(stops: Stop[], a: string, b: string): [Stop, Stop] | undefined {
  let best: [Stop, Stop] | undefined;
  let bestD = Infinity;
  for (const p of stops) {
    if (!matches(p.walk.id, a)) continue;
    for (const q of stops) {
      if (!matches(q.walk.id, b)) continue;
      const d = Math.hypot(p.x - q.x, p.z - q.z);
      if (d < bestD) {
        bestD = d;
        best = [p, q];
      }
    }
  }
  return best;
}

const floorName = (f: number) => (f === 0 ? "ground floor" : `floor ${f}`);

/** The places you can step to from a stop: along the walk, and onto other walks that pass close by. */
export function linksFrom(stop: Stop, stops: Stop[]): Link[] {
  const links: Link[] = [];
  const add = (to: Stop | undefined, kind: Link["kind"], label: string) => {
    if (!to) return;
    links.push({ to, kind, label, bearing: Math.atan2(to.z - stop.z, to.x - stop.x) });
  };
  const own = stops.filter((s) => s.walk === stop.walk);
  add(own[stop.index + 1], "forward", "Step forward");
  add(own[stop.index - 1], "back", "Step back");
  // Loops: the last stop leads back round to the first.
  if (stop.walk.loop && stop.index === own.length - 1) add(own[0], "forward", "Keep walking");
  // A long video split into parts: the end of one part carries on into the next, and back.
  if (stop.walk.next && stop.index === own.length - 1)
    add(
      stops.find((s) => s.walk.id === stop.walk.next && s.index === 0),
      "forward",
      "Keep walking",
    );
  if (stop.index === 0) {
    const prev = stops.filter((s) => s.walk.next === stop.walk.id);
    add(prev[prev.length - 1], "back", "Step back");
  }

  // Hops onto other walks in the same building and floor that pass within reach.
  const near = new Map<string, Stop>();
  for (const s of stops) {
    if (s.walk === stop.walk || s.walk.buildingId !== stop.walk.buildingId || s.floor !== stop.floor) continue;
    // Parts of one video already join end to end.
    if (s.walk.next === stop.walk.id || stop.walk.next === s.walk.id) continue;
    const d = Math.hypot(s.x - stop.x, s.z - stop.z);
    const best = near.get(s.walk.id);
    if (d < 3 && (!best || d < Math.hypot(best.x - stop.x, best.z - stop.z))) near.set(s.walk.id, s);
  }
  for (const s of near.values()) {
    const kind = s.walk.floorTo !== undefined ? "stairs" : "across";
    add(s, kind, kind === "stairs" ? `Stairs to ${floorName(s.walk.floorTo ?? 0)}` : s.walk.label);
  }

  // Hops into a connected building.
  for (const c of CONNECTIONS) {
    for (const [mine, other] of [
      [c.a, c.b],
      [c.b, c.a],
    ]) {
      if (!matches(stop.walk.id, mine)) continue;
      const j = joinPoint(stops, mine, other);
      if (j && j[0] === stop) {
        const out = j[1].walk.buildingId === OUTDOORS;
        add(j[1], "across", out ? "Out to the courtyard" : `Into ${j[1].walk.buildingId}`);
      }
    }
  }
  return links;
}

/** The stop on `floor` of `buildingId` nearest to a plan point, preferring whole-floor walks. */
export function nearestStop(stops: Stop[], at: Point, buildingId?: string, floor?: number): Stop | undefined {
  let best: Stop | undefined;
  let bestD = Infinity;
  for (const s of stops) {
    if (buildingId && s.walk.buildingId !== buildingId) continue;
    if (floor !== undefined && s.floor !== floor) continue;
    const d = Math.hypot(s.x - at.x, s.z - at.z) + (s.walk.floorTo !== undefined ? 50 : 0);
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

/** Floors that have footage in a building, ascending. */
/** Display name for where a walk is: its building, or the courtyard. */
export function placeName(buildingId: string, buildings: { id: string; name: string }[]): string {
  if (buildingId === OUTDOORS) return "Courtyard";
  return buildings.find((b) => b.id === buildingId)?.name ?? buildingId;
}

export function floorsWithWalks(walks: Walk[], buildingId: string): number[] {
  const set = new Set(walks.filter((w) => w.buildingId === buildingId && w.floorTo === undefined).map((w) => w.floor));
  return [...set].sort((a, b) => a - b);
}

/** Public URL of a walk's video: the catalogue's clip URL when it has one, else the media bucket. */
export function videoUrl(w: Walk, clipUrls: string[]): string {
  const hit = clipUrls.find((u) => u.endsWith(`/${w.file}`));
  if (hit) return hit;
  const base =
    process.env.NEXT_PUBLIC_MEDIA_BASE ??
    `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? ""}/storage/v1/object/public/media`;
  return `${base.replace(/\/$/, "")}/${w.file}`;
}
