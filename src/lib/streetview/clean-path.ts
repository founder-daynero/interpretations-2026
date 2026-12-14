/**
 * Routes drawn as the direct way to walk, not the wobble of the person who filmed the footage.
 *
 * The walk graph is built from 360° recordings, so a route over it zigzags wherever the camera did.
 * For drawing, each stretch is pulled tight: a straight line wherever the recording stays within a
 * path's width of it, so the line keeps to the corridors and the courtyard paths that were walked (never
 * across rooms or the lawn) and only the camera's wobble is dropped. The result is then curved into wide arcs,
 * the way people actually walk.
 */
import type { Building, Point } from "@/lib/domain/types";

/** A point on the route and the place it is in: a building id or the courtyard, and a floor. */
export interface PathNode extends Point {
  place: string;
  floor: number;
}

/** Where the courtyard footage is filed (the same as `OUTDOORS` in walks.ts, kept here to avoid a cycle). */
const OUTSIDE = "COURTYARD";
/** Half a corridor, in plan units (1 unit = 2 m): how far a recording may stray from a straightened line. */
const CORRIDOR = 1.1;
/** A courtyard walk this many times longer than the straight line it could be, and this much longer (plan units), is a loop. */
const LOOP_RATIO = 2.2;
const LOOP_EXTRA = 12;
/** How far inside its walls a building counts as solid: lines may brush a facade and its doors. */
const WALL = 0.6;

function local(b: Building, p: Point): Point {
  const dx = p.x - b.x;
  const dz = p.z - b.z;
  return {
    x: dx * Math.cos(b.rotation) - dz * Math.sin(b.rotation),
    z: dx * Math.sin(b.rotation) + dz * Math.cos(b.rotation),
  };
}

/**
 * Keep an indoor point inside its building (`inset` plan units from the walls). The filmed walks are
 * pinned onto the plan by eye, so a corridor can stray past a facade; drawn as is, the route would loop
 * out over the lawn or the road.
 */
function inside(p: PathNode, buildings: Building[], inset = 1): PathNode {
  const b = buildings.find((x) => x.id === p.place);
  if (!b) return p;
  const q = local(b, p);
  const hx = Math.max(0, b.w / 2 - inset);
  const hz = Math.max(0, b.d / 2 - inset);
  const lx = Math.max(-hx, Math.min(hx, q.x));
  const lz = Math.max(-hz, Math.min(hz, q.z));
  if (lx === q.x && lz === q.z) return p;
  const c = Math.cos(b.rotation);
  const s = Math.sin(b.rotation);
  return { ...p, x: b.x + lx * c + lz * s, z: b.z - lx * s + lz * c };
}

/** Does the segment a-b pass through building b's footprint (shrunk by `WALL`)? Liang-Barsky in its frame. */
export function crossesBuilding(a: Point, c: Point, b: Building): boolean {
  const p = local(b, a);
  const q = local(b, c);
  const hx = b.w / 2 - WALL;
  const hz = b.d / 2 - WALL;
  if (hx <= 0 || hz <= 0) return false;
  let t0 = 0;
  let t1 = 1;
  const dx = q.x - p.x;
  const dz = q.z - p.z;
  for (const [num, den] of [
    [p.x + hx, -dx],
    [hx - p.x, dx],
    [p.z + hz, -dz],
    [hz - p.z, dz],
  ]) {
    if (den === 0) {
      if (num < 0) return false;
      continue;
    }
    const t = num / den;
    if (den < 0) t0 = Math.max(t0, t);
    else t1 = Math.min(t1, t);
    if (t0 > t1) return false;
  }
  return true;
}

/** Can you walk straight from a to c outdoors without going through a building? */
export function clearOutside(a: Point, c: Point, buildings: Building[]): boolean {
  return !buildings.some((b) => crossesBuilding(a, c, b));
}

function distToSegment(p: Point, a: Point, c: Point): number {
  const dx = c.x - a.x;
  const dz = c.z - a.z;
  const len = dx * dx + dz * dz;
  const t = len ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len)) : 0;
  return Math.hypot(p.x - a.x - t * dx, p.z - a.z - t * dz);
}

/**
 * Drop the out-and-back loops from the joined route. The footage was filmed in long walks and pinned onto the
 * plan by eye, so a route can ride one well out into the lawn, or round to a building's far side, only to turn
 * and come back to a door or a room beside where it was: a hook that leads nowhere. Wherever a straight line
 * joins two points far more directly than the route does, the line wins, if it stays on one floor, passes no
 * other building, and skips no whole place (so every step keeps its stretch of line). Gentle walks round the
 * lawn are not that much longer than their chord, so they stay.
 */
function withoutLoops(pts: PathNode[], buildings: Building[]): PathNode[] {
  if (pts.length < 3) return pts;
  const cum = [0];
  for (let k = 1; k < pts.length; k++)
    cum.push(cum[k - 1] + Math.hypot(pts[k].x - pts[k - 1].x, pts[k].z - pts[k - 1].z));
  const ok = (i: number, j: number) => {
    const a = pts[i];
    const c = pts[j];
    const chord = Math.hypot(c.x - a.x, c.z - a.z);
    const walked = cum[j] - cum[i];
    if (walked <= chord * LOOP_RATIO || walked - chord <= LOOP_EXTRA) return false;
    for (let k = i + 1; k < j; k++) {
      if (pts[k].floor !== a.floor || (pts[k].place !== a.place && pts[k].place !== c.place)) return false;
    }
    if (c.floor !== a.floor) return false;
    return !buildings.some((b) => b.id !== a.place && b.id !== c.place && crossesBuilding(a, c, b));
  };
  const out: PathNode[] = [];
  let i = 0;
  while (i < pts.length - 1) {
    out.push(pts[i]);
    let jump = i + 1;
    for (let j = pts.length - 1; j > i + 1; j--)
      if (ok(i, j)) {
        jump = j;
        break;
      }
    i = jump;
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** Pull one stretch (one place, one floor) tight: keep only the points a straight line can't skip. */
function pull(run: PathNode[], buildings: Building[]): PathNode[] {
  if (run.length < 3) return run;
  // Outdoors too the line keeps to the filmed path (the paths round the lawn, not across it), and never
  // through a building.
  const outside = run[0].place === OUTSIDE;
  const ok = (i: number, j: number) => {
    if (outside && !clearOutside(run[i], run[j], buildings)) return false;
    for (let k = i + 1; k < j; k++) if (distToSegment(run[k], run[i], run[j]) > CORRIDOR) return false;
    return true;
  };
  const out = [run[0]];
  let i = 0;
  while (i < run.length - 1) {
    let j = run.length - 1;
    while (j > i + 1 && !ok(i, j)) j--;
    out.push(run[j]);
    i = j;
  }
  return out;
}

/**
 * Curve a pulled-tight line into the way people walk: each long stretch bows a little towards the inside
 * of the turn that follows (people start cutting a corner well before it), then the whole line is
 * smoothed (Chaikin corner cutting) so it bends in wide arcs, with no sharp corners.
 */
function natural(pts: PathNode[], buildings: Building[]): Point[] {
  if (pts.length < 2) return pts;
  const bowed: PathNode[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const c = pts[i + 1];
    const len = Math.hypot(c.x - a.x, c.z - a.z);
    const same = a.place === c.place && a.floor === c.floor;
    if (same && len > 5) {
      // Which way the route turns next (or turned last, on the final stretch): bow to that side.
      const n = pts[i + 2] ?? pts[i - 1];
      const turn = n ? Math.sign((c.x - a.x) * (n.z - c.z) - (c.z - a.z) * (n.x - c.x)) || 1 : 1;
      const side = n === pts[i + 2] ? turn : -turn;
      const k = Math.min(len * 0.06, CORRIDOR * 0.6) * side;
      const m = { ...a, x: (a.x + c.x) / 2 - ((c.z - a.z) / len) * k, z: (a.z + c.z) / 2 + ((c.x - a.x) / len) * k };
      if (a.place !== OUTSIDE || (clearOutside(a, m, buildings) && clearOutside(m, c, buildings))) bowed.push(m);
    }
    bowed.push(c);
  }
  let line: Point[] = bowed;
  for (let it = 0; it < 4; it++) {
    const next: Point[] = [line[0]];
    for (let i = 0; i < line.length - 1; i++) {
      const p = line[i];
      const q = line[i + 1];
      next.push({ x: 0.75 * p.x + 0.25 * q.x, z: 0.75 * p.z + 0.25 * q.z });
      next.push({ x: 0.25 * p.x + 0.75 * q.x, z: 0.25 * p.z + 0.75 * q.z });
    }
    next.push(line[line.length - 1]);
    line = next;
  }
  return line;
}

/**
 * The route through `nodes` as the direct way to walk: each stretch of one place and floor pulled
 * tight, the stretches joined where you change place or floor, then (unless `curve` is false, for
 * measuring) curved the way people walk.
 */
export function cleanPath(nodes: PathNode[], buildings: Building[], curve = true): Point[] {
  const runs: PathNode[][] = [];
  // Where you stand and where you're going stay put; the filmed points between are kept indoors.
  const kept = nodes.map((n, i) => (i === 0 || i === nodes.length - 1 ? n : inside(n, buildings)));
  for (const n of kept) {
    const last = runs[runs.length - 1];
    if (last && last[0].place === n.place && last[0].floor === n.floor) last.push(n);
    else runs.push([n]);
  }
  const pts: PathNode[] = [];
  for (const run of runs)
    for (const p of pull(run, buildings)) {
      const prev = pts[pts.length - 1];
      if (!prev || Math.hypot(prev.x - p.x, prev.z - p.z) > 0.05) pts.push(p);
    }
  const direct = withoutLoops(pts, buildings);
  return curve ? natural(direct, buildings) : direct.map(({ x, z }) => ({ x, z }));
}
