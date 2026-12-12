/**
 * Map pointers for the step being read: where the floor changes, where you go through a door, and the
 * sharp bends worth a "left" or "right". At most a few, so the map stays a map and not a set of signs.
 */
import type { RouteStep } from "./walks";
import { OUTDOORS } from "./walks";

export interface Pointer {
  x: number;
  z: number;
  kind: "floor" | "door" | "turn";
  /** Which way: the arrow to draw beside the words. */
  dir: "up" | "down" | "left" | "right" | "in" | "out";
  text: string;
}

type P = { x: number; z: number };

/** Bends gentler than this (degrees, between the way in and the way out) get no pointer. */
export const SHARP = 60;
/** How far back and ahead (plan units) to look when measuring a bend, so the curve's smoothing doesn't hide it. */
const REACH = 2.5;
/** Pointers closer than this (plan units) to one another are one pointer too many. */
const APART = 4;

const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z);

/** The point `reach` along the line from index k, going forward (+1) or back (-1). */
function along(pts: P[], k: number, step: 1 | -1, reach: number): P | null {
  let left = reach;
  for (let i = k; i + step >= 0 && i + step < pts.length; i += step) {
    const d = dist(pts[i], pts[i + step]);
    if (d >= left) {
      const t = left / d;
      return { x: pts[i].x + (pts[i + step].x - pts[i].x) * t, z: pts[i].z + (pts[i + step].z - pts[i].z) * t };
    }
    left -= d;
  }
  return null;
}

/**
 * The sharp bends of a drawn stretch, each as the point of the bend and which way it goes for someone
 * walking it. Plan x runs east and z south, as on screen, so a positive cross product is a right turn.
 */
export function sharpTurns(pts: P[], sharp = SHARP): { at: P; dir: "left" | "right"; angle: number }[] {
  const found: { at: P; dir: "left" | "right"; angle: number; k: number }[] = [];
  for (let k = 1; k < pts.length - 1; k++) {
    const back = along(pts, k, -1, REACH);
    const ahead = along(pts, k, 1, REACH);
    if (!back || !ahead) continue;
    const a = { x: pts[k].x - back.x, z: pts[k].z - back.z };
    const b = { x: ahead.x - pts[k].x, z: ahead.z - pts[k].z };
    const cross = a.x * b.z - a.z * b.x;
    const angle = (Math.abs(Math.atan2(cross, a.x * b.x + a.z * b.z)) * 180) / Math.PI;
    if (angle < sharp) continue;
    const dir = cross > 0 ? "right" : "left";
    const last = found[found.length - 1];
    // One bend shows up over several points of the smoothed line: keep the sharpest of the run.
    if (last && last.dir === dir && dist(last.at, pts[k]) < REACH * 1.5) {
      if (angle > last.angle) found[found.length - 1] = { at: pts[k], dir, angle, k };
      continue;
    }
    found.push({ at: pts[k], dir, angle, k });
  }
  return found.map(({ at, dir, angle }) => ({ at, dir, angle }));
}

/**
 * The pointers for step `i` of a route, drawn along `seg` (that step's stretch of the line). Floors and
 * doors come first: they are where people get lost. Turns fill what room is left, up to `max`.
 */
export function stepPointers(
  legs: RouteStep[],
  i: number,
  seg: P[],
  names: { building: (id: string) => string; floor: (n: number) => string },
  max = 3,
): Pointer[] {
  if (seg.length < 1) return [];
  const out: Pointer[] = [];
  const leg = legs[i];
  const nextLeg = legs[i + 1];
  const start = seg[0];
  const end = seg[seg.length - 1];
  const lift = (l: RouteStep, at: P, here: boolean) => {
    const up = (l.toFloor ?? 0) > l.floor;
    out.push({
      ...at,
      kind: "floor",
      dir: up ? "up" : "down",
      text: `${up ? "Up" : "Down"} to ${names.floor(l.toFloor ?? 0)}${here ? " here" : ""}`,
    });
  };
  const door = (into: string, at: P) =>
    out.push({
      ...at,
      kind: "door",
      dir: into === OUTDOORS ? "out" : "in",
      text: into === OUTDOORS ? "Out to the courtyard" : `Into ${names.building(into)}`,
    });

  if (leg?.kind === "lift") lift(leg, start, true);
  else if (leg && nextLeg?.kind === "lift") lift(nextLeg, end, true);
  else if (leg && nextLeg?.kind === "walk" && nextLeg.buildingId !== leg.buildingId) door(nextLeg.buildingId, end);
  if (leg?.kind !== "lift")
    for (const t of sharpTurns(seg)) {
      if (out.length >= max) break;
      // No turn right at the start or end of the step: the card and the door already say what to do there.
      if (dist(t.at, start) < 1.5 || dist(t.at, end) < 1.5) continue;
      if (out.some((p) => dist(p, t.at) < APART)) continue;
      out.push({ ...t.at, kind: "turn", dir: t.dir, text: t.dir === "left" ? "Left here" : "Right here" });
    }
  return out.slice(0, max);
}

/** The arrow drawn before a pointer's words. */
export const pointerIcon = (p: Pointer): string =>
  ({ up: "↑", down: "↓", left: "↰", right: "↱", in: "→", out: "←" })[p.dir];
