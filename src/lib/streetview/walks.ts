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
  /** Through a doorway: the plan bearing to face on arrival (away from the door you came through). */
  face?: number;
}

/** The building id of walks filmed outdoors. They join the buildings through DOORS. */
export const OUTDOORS = "COURTYARD";

/**
 * Where the courtyard's 360° view opens: on the courtyard path in front of the Rooh reception, facing ROOH with
 * "Enter ROOH" ahead (Sidd's still, 2:58 of the courtyard walk, at 0.2).
 */
export const COURTYARD_VIEW: DoorSide = { walk: "court-2", t: 77.65, at: 0.2 };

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
];

/**
 * Doorways matched by eye in the footage: a moment in one walk where you can step into another.
 * Each side gives the walk, the second of the stop, and where the doorway is in that frame of the
 * 360° picture (`at`: 0 is the frame's left edge, 0.5 the middle, 1 the right edge), read off the
 * stills, so the arrow sits on the real doorway. Each works both ways and the view fades across.
 * Without a label it reads "Out to the courtyard" or "Into <building>".
 */
export interface DoorSide {
  walk: string;
  t: number;
  at: number;
  /** Where in the frame to face on arriving through this door; by default, away from the door. */
  arrive?: number;
}
/** `label` names the move from `a`; `labelBack` the move from `b` (both default to the same label). */
export const DOORS: { a: DoorSide; b: DoorSide; label?: string; labelBack?: string }[] = [
  // The RAS-RAQS ground-floor common area. RAQS ground starts at the foot of the mural staircase
  // (courtyard to the left, the hall towards RAS and the rainbow mural to the right); RAS ground
  // passes the rainbow mural at 1:31 (courtyard ahead-right, RAQS's mural staircase to the right);
  // the courtyard walk starts outside it (0:05: RAQS's staircase, then RAS's rainbow mural).
  { a: { walk: "raqs-g", t: 0, at: 0.12 }, b: { walk: "court-1", t: 5.25, at: 0.6 } },
  { a: { walk: "ras-g", t: 91, at: 0.66 }, b: { walk: "court-1", t: 5.25, at: 0.8 } },
  { a: { walk: "ras-g", t: 91, at: 0.9 }, b: { walk: "raqs-g", t: 0, at: 0.88 } },
  // RAS's courtyard entrance by the RAS board (courtyard 0:41), and the opening opposite the
  // vending machines inside (RAS ground 0:46).
  { a: { walk: "ras-g", t: 45.75, at: 0.68 }, b: { walk: "court-1", t: 41, at: 0.86 } },
  // Straight across the courtyard, where the footage goes round its edge: the Rooh reception
  // (2:58 into the courtyard walk, facing away from the reception) to the RAS-RAQS common area
  // (0:05, facing away from the building).
  {
    a: { walk: "court-2", t: 77.65, at: 0.72 },
    b: { walk: "court-1", t: 5.25, at: 0.25 },
    label: "Across the courtyard",
  },
  // ROOH: the SMI reception clip (Sidd: it is ROOH's ground floor) starts in the reception undercroft, the
  // courtyard lawn and RANG's curved bridge to the left (0:00, at 0.15); the courtyard walk faces it at 2:58.
  // Enter ROOH lands where Sidd showed: inside the reception hall, facing back out through the big opening onto
  // the courtyard (1:13, at 0.38), so the visitor sees where they came in.
  { a: { walk: "court-2", t: 77.65, at: 0.2 }, b: { walk: "rooh-g", t: 73.25, at: 0.38, arrive: 0.38 } },
  // The walkway outside SMI, out through the far side of the reception from the courtyard. A guess: the footage
  // doesn't show where the walkway meets the reception.
  {
    a: { walk: "rooh-g", t: 0, at: 0.65 },
    b: { walk: "walkway-2", t: 0, at: 0.5 },
    label: "Out to the walkway",
    labelBack: "Into the SMI reception",
  },
  // RTA: the courtyard walk faces the RTA doorway at 5:29 (Sidd's marked-up still); the ground-floor clip, which
  // Sidd says is RTA's ground floor, starts in the canteen arcade with the courtyard garden and its lamp post on
  // the left (0:00, at 0.08).
  { a: { walk: "court-4", t: 33.7, at: 0.65 }, b: { walk: "rta-g", t: 0, at: 0.08 } },
  // RIZQ, from Sidd's marked-up still and the Rizq entrance clip: at 1:18 the courtyard walk passes the
  // path along RIZQ's terracotta wall; the clip walks that path (0:15) into the ground-floor passage.
  { a: { walk: "court-1", t: 78.5, at: 0.855 }, b: { walk: "rizq-g", t: 15.25, at: 0.65 } },
  // From Sidd's marked-up still: by the Rooh-RANG corner (courtyard 3:15, part 2 ends and part 3 starts
  // here) the dirt path between the lamp post and the notice board leads straight to the RTA doorway
  // (5:29). Arriving, you face the doorway; from there the way back points away from it.
  {
    a: { walk: "court-3", t: 0, at: 0.64 },
    b: { walk: "court-4", t: 33.7, at: 0.15 },
    label: "To RTA",
    labelBack: "To Rooh and RANG",
  },
  {
    a: { walk: "court-2", t: 97.9, at: 0.64 },
    b: { walk: "court-4", t: 33.7, at: 0.15 },
    label: "To RTA",
    labelBack: "To Rooh and RANG",
  },
  // ROOH's main staircase: the reception walk passes its foot at 0:30 (the stairs ahead-left, by the
  // sculptures), where the stairs clip starts; the clip ends on the 1st floor at room 103, which the
  // 1st-floor walk passes at 0:58.
  {
    a: { walk: "rooh-g", t: 30.25, at: 0.44 },
    b: { walk: "rooh-stairs-1", t: 0, at: 0.91 },
    label: "Up the stairs to the 1st floor",
    labelBack: "Back to the reception",
  },
  {
    a: { walk: "rooh-stairs-1", t: 34.5, at: 0.53 },
    b: { walk: "rooh-1", t: 58, at: 0.46 },
    label: "Into the 1st floor",
    labelBack: "Down the main stairs",
  },
];

/**
 * Doorways seen down a long stretch of a walk: from every stop between `from` and `to` seconds where the
 * doorway is in view, a button aimed at it (the walk goes through it at `through.t`) that takes you to
 * `dest`, turned to face `dest.at`: back at the doorway you came out of.
 */
export const DOORWAYS_IN_VIEW: {
  through: { walk: string; t: number };
  from: number;
  to: number;
  label: string;
  dest: DoorSide;
}[] = [
  // ROOH reception, from Sidd's marked-up still: the big opening at the back of the hall onto the courtyard.
  // The reception clip has it in view from 0:45 and walks out through it at 1:16; the courtyard walk faces it at
  // 2:58 (at 0.2).
  {
    through: { walk: "rooh-g", t: 76.5 },
    from: 45,
    to: 72,
    label: "Out to the courtyard",
    dest: { walk: "court-2", t: 77.65, at: 0.2 },
  },
];

/**
 * Lift doors seen in the footage, joined floor to floor: a move you can make without a route.
 * RIZQ: the lift by the floor directory in the ground-floor passage (entrance clip 0:53), and the
 * lift the 3rd-floor walk starts at.
 */
export const LIFT_DOORS: { a: DoorSide; b: DoorSide }[] = [
  { a: { walk: "rizq-g", t: 53, at: 0.96 }, b: { walk: "rizq-3", t: 0, at: 0.35 } },
];

/**
 * Entrances seen in the courtyard footage of buildings with no footage inside yet: a sign, not a
 * move. Timestamps are Sidd's (courtyard walk 2:35 RAAH, 4:16 RANG). RIZQ, ROOH and RTA have ground-floor footage, so
 * they're doors.
 */
export const ENTRANCES: (DoorSide & { label: string })[] = [
  // The RIZQ passage opens onto the road at the Rizq gate, just past the lift (entrance clip 0:53).
  { walk: "rizq-g", t: 53, at: 0.12, label: "Rizq gate" },
  { walk: "court-2", t: 55.4, at: 0.25, label: "RAAH entrance" },
  // 4:16: the RANG doorway under the bridge.
  { walk: "court-3", t: 60.05, at: 0.52, label: "RANG entrance" },
];

/** The plan bearing of a point `at` across the 360° frame shown at `stop`. */
export const bearingInFrame = (stop: Stop, at: number) => at * 2 * Math.PI + headingOffset(stop.walk, stop.t);

/**
 * How far (plan units) an entrance stands from the spot it was read off the footage. Only used to aim
 * its sign from the spots nearby; at the spot itself the sign follows the footage exactly.
 */
const ENTRANCE_RANGE = 2.5;
/** Entrance signs also show from spots this close (plan units) to the one they were read at. */
const ENTRANCE_SEEN_WITHIN = 4.5;

/**
 * Entrance signs to show at a stop (buildings with no footage inside). Each is read off the footage at one
 * spot; from the spots around it the sign points at the same place. Doors you can walk through are arrows.
 */
export function entrancesAt(stop: Stop, stops: Stop[]): { label: string; bearing: number }[] {
  const marks = ENTRANCES.map((e) => ({ side: e, label: e.label }));
  const out = new Map<string, { label: string; bearing: number; d: number }>();
  for (const m of marks) {
    const at = stopAt(stops, m.side.walk, m.side.t);
    if (!at || at.walk.buildingId !== stop.walk.buildingId || at.floor !== stop.floor) continue;
    const bearing = bearingInFrame(at, m.side.at);
    let mark: { label: string; bearing: number; d: number } | undefined;
    if (at === stop) mark = { label: m.label, bearing, d: 0 };
    else {
      const d = Math.hypot(at.x - stop.x, at.z - stop.z);
      if (d > ENTRANCE_SEEN_WITHIN) continue;
      const px = at.x + Math.cos(bearing) * ENTRANCE_RANGE;
      const pz = at.z + Math.sin(bearing) * ENTRANCE_RANGE;
      mark = { label: m.label, bearing: Math.atan2(pz - stop.z, px - stop.x), d };
    }
    const prev = mark && out.get(mark.label);
    if (mark && (!prev || mark.d < prev.d)) out.set(mark.label, mark);
  }
  return [...out.values()].map(({ label, bearing }) => ({ label, bearing }));
}

export const stopAt = (stops: Stop[], walk: string, t: number) => {
  let best: Stop | undefined;
  for (const s of stops) if (s.walk.id === walk && (!best || Math.abs(s.t - t) < Math.abs(best.t - t))) best = s;
  return best;
};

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
  // The courtyard walk ends back where it started: carry on round from the end of its last part.
  if (stop.walk.buildingId === OUTDOORS && !stop.walk.next && stop.index === own.length - 1) {
    const { along } = courtyardLoop(stops);
    if (along.get(stop) !== undefined) {
      let first: Stop | undefined;
      for (const [s, at] of along)
        if (
          at < 10 &&
          (!first || Math.hypot(s.x - stop.x, s.z - stop.z) < Math.hypot(first.x - stop.x, first.z - stop.z))
        )
          first = s;
      add(first, "forward", "Keep walking");
    }
  }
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
    // Outdoors the paths are wide and the tracks looser, so hop a little further.
    if (
      d < (stop.walk.buildingId === OUTDOORS ? 4.5 : 3) &&
      (!best || d < Math.hypot(best.x - stop.x, best.z - stop.z))
    )
      near.set(s.walk.id, s);
  }
  for (const s of near.values()) {
    const kind = s.walk.floorTo !== undefined ? "stairs" : "across";
    // Where the courtyard walk crosses its own path the hop needs no label: it's the same path.
    const label =
      kind === "stairs"
        ? `Stairs to ${floorName(s.walk.floorTo ?? 0)}`
        : s.walk.buildingId === OUTDOORS
          ? ""
          : s.walk.label;
    add(s, kind, label);
  }

  for (const door of DOORS)
    for (const [mine, other] of [
      [door.a, door.b],
      [door.b, door.a],
    ]) {
      const anchor = stopAt(stops, mine.walk, mine.t);
      const to = stopAt(stops, other.walk, other.t);
      if (!anchor || !to) continue;
      let bearing: number;
      if (anchor === stop) bearing = bearingInFrame(stop, mine.at);
      else {
        // A building's door from the courtyard: also from the spots around it, aimed at the same doorway,
        // so you can walk in from a step either side.
        if (door.label || anchor.walk.buildingId !== OUTDOORS || stop.walk.buildingId !== OUTDOORS) continue;
        if (to.walk.buildingId === OUTDOORS) continue;
        if (Math.hypot(anchor.x - stop.x, anchor.z - stop.z) > ENTRANCE_SEEN_WITHIN) continue;
        const b = bearingInFrame(anchor, mine.at);
        const px = anchor.x + Math.cos(b) * ENTRANCE_RANGE;
        const pz = anchor.z + Math.sin(b) * ENTRANCE_RANGE;
        bearing = Math.atan2(pz - stop.z, px - stop.x);
      }
      const named = mine === door.b ? (door.labelBack ?? door.label) : door.label;
      const label = named ?? (to.walk.buildingId === OUTDOORS ? "Out to the courtyard" : `Enter ${to.walk.buildingId}`);
      if (links.some((l) => l.label === label)) continue;
      links.push({
        to,
        kind: "across",
        label,
        bearing,
        face: other.arrive !== undefined ? bearingInFrame(to, other.arrive) : bearingInFrame(to, other.at) + Math.PI,
      });
    }

  for (const lift of LIFT_DOORS)
    for (const [mine, other] of [
      [lift.a, lift.b],
      [lift.b, lift.a],
    ]) {
      if (stop.walk.id !== mine.walk || stopAt(stops, mine.walk, mine.t) !== stop) continue;
      const to = stopAt(stops, other.walk, other.t);
      if (!to) continue;
      links.push({
        to,
        kind: "stairs",
        label: `Lift to ${floorName(to.floor)}`,
        bearing: bearingInFrame(stop, mine.at),
        face: bearingInFrame(to, other.at) + Math.PI,
      });
    }

  for (const d of DOORWAYS_IN_VIEW) {
    if (stop.walk.id !== d.through.walk || stop.t < d.from || stop.t > d.to) continue;
    const to = stopAt(stops, d.dest.walk, d.dest.t);
    if (!to || links.some((l) => l.label === d.label)) continue;
    const p = positionAt(stop.walk, d.through.t);
    links.push({
      to,
      kind: "across",
      label: d.label,
      bearing: Math.atan2(p.z - stop.z, p.x - stop.x),
      face: bearingInFrame(to, d.dest.at),
    });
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
  // The courtyard walk goes round the edge; you can also cut straight across the lawn to the far side.
  const across = acrossCourtyard(stop, stops);
  const acrossBearing = across && Math.atan2(across.z - stop.z, across.x - stop.x);
  // Not where another arrow already points that way: two arrows on top of each other read as one.
  const clash = (b: number) => Math.abs(Math.atan2(Math.sin(b - acrossBearing!), Math.cos(b - acrossBearing!))) < 0.5;
  if (across && !links.some((l) => l.to === across || l.label === "Across the courtyard" || clash(l.bearing)))
    add(across, "across", "Across the courtyard");
  return links;
}

/** Distance walked round the courtyard loop to each courtyard stop, from the start of the first part. */
const loopCache = new WeakMap<Stop[], { along: Map<Stop, number>; total: number }>();
function courtyardLoop(stops: Stop[]) {
  let hit = loopCache.get(stops);
  if (hit) return hit;
  const along = new Map<Stop, number>();
  let total = 0;
  let prev: Stop | undefined;
  // The parts follow on from one another through `next`, starting at the part nothing leads into.
  // Only the courtyard loop itself: other outdoor walks (the walkway outside SMI) aren't part of it.
  const parts = stops.filter((s) => s.walk.id.startsWith("court-") && s.index === 0).map((s) => s.walk);
  let w = parts.find((p) => !parts.some((q) => q.next === p.id));
  const seen = new Set<string>();
  while (w && !seen.has(w.id)) {
    seen.add(w.id);
    for (const s of stops.filter((x) => x.walk === w)) {
      if (prev) total += Math.hypot(s.x - prev.x, s.z - prev.z);
      along.set(s, total);
      prev = s;
    }
    const next = w.next;
    w = next ? parts.find((p) => p.id === next) : undefined;
  }
  // It's a loop: the end comes back round to the start.
  const first = stops.find((s) => along.get(s) === 0);
  if (prev && first) total += Math.hypot(first.x - prev.x, first.z - prev.z);
  hit = { along, total };
  loopCache.set(stops, hit);
  return hit;
}

/**
 * The courtyard stop straight across the lawn from `stop`: within 11 plan units in a straight line, but at
 * least three times as far round the loop, so it's a real shortcut and not the next stop along.
 */
export function acrossCourtyard(stop: Stop, stops: Stop[]): Stop | undefined {
  const { along, total } = courtyardLoop(stops);
  const here = along.get(stop);
  if (here === undefined) return undefined;
  let best: Stop | undefined;
  let bestD = Infinity;
  for (const [s, at] of along) {
    const d = Math.hypot(s.x - stop.x, s.z - stop.z);
    const round = Math.min(Math.abs(at - here), total - Math.abs(at - here));
    if (d > 3 && d <= 11 && round >= 3 * d && d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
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

/**
 * Walks filed under one building that also pass rooms of another: RANG's 5th floor runs
 * into RTA, the RTA bridge into RANG, and the Rooh reception walks into RAAH. Used when pinning rooms.
 */
export const ALSO_SHOWS: Record<string, string[]> = {
  "rang-5": ["RTA"],
  "rang-rta-1": ["RANG"],
  "rooh-g": ["RAAH"],
  "rooh-1": ["RAAH"],
};

/** True when a walk passes rooms of `buildingId`: its own building, or one it runs into. */
export function showsBuilding(w: Pick<Walk, "id" | "buildingId">, buildingId: string): boolean {
  return w.buildingId === buildingId || (ALSO_SHOWS[w.id]?.includes(buildingId) ?? false);
}

/** Floors of a building whose rooms can be seen in some walk, counting walks from next door. */
export function floorsShowing(walks: Walk[], buildingId: string): number[] {
  const set = new Set(walks.filter((w) => showsBuilding(w, buildingId) && w.floorTo === undefined).map((w) => w.floor));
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

/** Walks that start at the lift doors (checked in the footage): their first stop is the lift on that floor. */
export const LIFT_LOBBIES = [
  "raqs-2",
  "raqs-3",
  "raqs-4",
  "raqs-5",
  "ras-1",
  "ras-2",
  "ras-4",
  "ras-5",
  "rizq-3",
  // RANG: the 1st, 2nd and 4th floor walks start facing the lift doors and the RANG floor sign; RTA's 3rd floor too.
  "rang-1-lift",
  "rang-2",
  "rang-4",
  "rta-3",
];

/**
 * Lift lobbies a walk passes later on, not at its start: RANG's 3rd-floor walk ends at the lift (1:05).
 * The others were matched by eye from the stills: each floor's lift sits beside the same fire-exit stairs
 * (and, in RTA, the electrical room) as the lobbies the 3rd and 4th-floor walks start at, and on the plan
 * the stop is within 5 m (RANG 5) to 11 m (RTA 4) of those lobbies. `at` is the fire exit's double door.
 */
export const LIFT_LOBBIES_AT: DoorSide[] = [
  { walk: "rang-3", t: 65.5, at: 0.28 },
  { walk: "rang-5", t: 10.25, at: 0.57 },
  { walk: "rta-2", t: 30, at: 0.68 },
  { walk: "rta-4", t: 28, at: 0.75 },
];

/**
 * Walks where no lift, stairs or door to the rest of the campus shows in the footage yet. You reach them
 * from the building's floor buttons; the route can't lead there until a link is found.
 */
export const NOT_YET_LINKED = ["rang-rta-1", "rooh-3", "rooh-4", "rooh-5"];

export type Hop = { kind: "walk"; to: Stop } | { kind: "lift"; to: Stop; fromFloor: number; toFloor: number };

/**
 * Every move you can make from each stop: the links, plus the lift between floors of a building. Given
 * the buildings, short cuts indoors join spots a few metres apart on one floor, so a route skips a loop
 * the camera walked. The courtyard keeps to the filmed paths (no cutting across the lawn). The 360° view
 * leaves the short cuts out: it can only step between spots the footage joins.
 */
export function routeGraph(stops: Stop[], buildings?: Building[]): Map<string, { hop: Hop; cost: number }[]> {
  const g = new Map<string, { hop: Hop; cost: number }[]>();
  const add = (from: Stop, hop: Hop, cost: number) => {
    const list = g.get(from.id) ?? [];
    list.push({ hop, cost });
    g.set(from.id, list);
  };
  for (const s of stops) {
    for (const l of linksFrom(s, stops)) {
      // Lift doors are ridden as lift hops below.
      if (l.to.floor !== s.floor && l.label.startsWith("Lift to")) continue;
      const d = Math.hypot(l.to.x - s.x, l.to.z - s.z);
      // Changing buildings indoors (the 4th-floor bridge) is a last resort: go via the ground floor and courtyard.
      const indoorsAcross =
        s.walk.buildingId !== l.to.walk.buildingId &&
        s.walk.buildingId !== OUTDOORS &&
        l.to.walk.buildingId !== OUTDOORS;
      add(s, { kind: "walk", to: l.to }, d + (indoorsAcross ? 200 : 0));
    }
  }
  if (buildings) {
    // Indoors, only short cuts (up to about 12 m) on one floor of one building: enough to skip a loop the
    // camera walked, not so long that a line could run through a row of rooms.
    const inside = stops.filter((s) => s.walk.buildingId !== OUTDOORS && s.walk.floorTo === undefined);
    for (const a of inside)
      for (const b of inside) {
        if (a === b || a.floor !== b.floor || a.walk.buildingId !== b.walk.buildingId) continue;
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        if (d > 2.5 && d < 6) add(a, { kind: "walk", to: b }, d * 1.15);
      }
  }
  // Lifts: the first stop of each lift-lobby walk, and the ground-floor stop nearest that spot.
  const byBuilding = new Map<string, Stop[]>();
  const lobbyStops = [
    ...LIFT_LOBBIES.map((id) => stops.find((x) => x.walk.id === id && x.index === 0)),
    ...LIFT_LOBBIES_AT.map((l) => stopAt(stops, l.walk, l.t)),
  ];
  for (const s of lobbyStops) {
    if (!s) continue;
    byBuilding.set(s.walk.buildingId, [...(byBuilding.get(s.walk.buildingId) ?? []), s]);
  }
  for (const [bid, lobbies] of byBuilding) {
    const at = lobbies[0];
    const door = LIFT_DOORS.find((l) => l.b.walk === at.walk.id && l.b.t === at.t)?.a;
    const ground =
      (door && stopAt(stops, door.walk, door.t)) ??
      nearestStop(
        stops.filter((s) => s.walk.floorTo === undefined),
        at,
        bid,
        0,
      ) ??
      nearestStop(stops, at, OUTDOORS, 0);
    const nodes = ground ? [ground, ...lobbies] : lobbies;
    for (const a of nodes)
      for (const b of nodes) {
        if (a === b || a.floor === b.floor) continue;
        add(a, { kind: "lift", to: b, fromFloor: a.floor, toFloor: b.floor }, 10 + 2 * Math.abs(a.floor - b.floor));
      }
  }
  return g;
}

/** The stop a room was pinned at: the same walk, the stop nearest the pinned time. */
export function pinnedStop(stops: Stop[], pin: { walk: string; t: number }): Stop | undefined {
  let best: Stop | undefined;
  for (const s of stops)
    if (s.walk.id === pin.walk && (!best || Math.abs(s.t - pin.t) < Math.abs(best.t - pin.t))) best = s;
  return best;
}

/**
 * Where to stand to see a project: the stop its room was pinned at, else on its floor if there is
 * footage there, else outside its building.
 */
export function goalStop(
  stops: Stop[],
  at: Point,
  buildingId: string,
  floor: number,
  pin?: { walk: string; t: number } | null,
): Stop | undefined {
  return (
    (pin ? pinnedStop(stops, pin) : undefined) ??
    nearestStop(stops, at, buildingId, floor) ??
    nearestStop(stops, at, buildingId, 0) ??
    nearestStop(stops, at, OUTDOORS, 0)
  );
}

/**
 * The best next move from every stop towards `goal`: shortest path over the walks and lifts. Moves are
 * reversible, so one search outward from the goal covers every starting point.
 */
export function routeTo(graph: Map<string, { hop: Hop; cost: number }[]>, stops: Stop[], goal: Stop) {
  const byId = new Map(stops.map((s) => [s.id, s]));
  // Reverse edges: for each a -> b, b can be reached from a.
  const rev = new Map<string, { from: Stop; hop: Hop; cost: number }[]>();
  for (const [id, list] of graph)
    for (const e of list) {
      const r = rev.get(e.hop.to.id) ?? [];
      r.push({ from: byId.get(id)!, hop: e.hop, cost: e.cost });
      rev.set(e.hop.to.id, r);
    }
  const dist = new Map<string, number>([[goal.id, 0]]);
  const next = new Map<string, Hop>();
  const done = new Set<string>();
  for (;;) {
    let cur: string | undefined;
    let best = Infinity;
    for (const [id, d] of dist)
      if (!done.has(id) && d < best) {
        best = d;
        cur = id;
      }
    if (!cur) break;
    done.add(cur);
    for (const e of rev.get(cur) ?? []) {
      const d = best + e.cost;
      if (d < (dist.get(e.from.id) ?? Infinity)) {
        dist.set(e.from.id, d);
        next.set(e.from.id, e.hop);
      }
    }
  }
  return { dist, next };
}

export interface Leg {
  /** "walk" along a floor or the courtyard, or a "lift" ride. */
  kind: "walk" | "lift";
  buildingId: string;
  floor: number;
  toFloor?: number;
}

/** The route from `from` as a short list of legs, e.g. lift down, courtyard, into RIZQ, lift up, walk. */
export function legsFrom(route: ReturnType<typeof routeTo>, from: Stop, limit = 400): Leg[] {
  const legs: Leg[] = [];
  let s = from;
  for (let i = 0; i < limit; i++) {
    const hop = route.next.get(s.id);
    if (!hop) break;
    if (hop.kind === "lift")
      legs.push({ kind: "lift", buildingId: hop.to.walk.buildingId, floor: hop.fromFloor, toFloor: hop.toFloor });
    else {
      const last = legs[legs.length - 1];
      const place = hop.to.walk.buildingId;
      if (!last || last.kind !== "walk" || last.buildingId !== place || last.floor !== hop.to.floor)
        legs.push({ kind: "walk", buildingId: place, floor: hop.to.floor });
    }
    s = hop.to;
  }
  // A walk leg that only re-enters where you already are adds nothing.
  if (
    legs[0]?.kind === "walk" &&
    legs[0].buildingId === from.walk.buildingId &&
    legs[0].floor === from.floor &&
    legs.length > 1 &&
    legs[1].kind === "lift"
  )
    legs.shift();
  return legs;
}

/** The route from `from` as points on the plan, stop by stop, for drawing it on the map. */
export function routePath(route: ReturnType<typeof routeTo>, from: Stop, limit = 400): Point[] {
  const pts: Point[] = [{ x: from.x, z: from.z }];
  let s = from;
  for (let i = 0; i < limit; i++) {
    const hop = route.next.get(s.id);
    if (!hop) break;
    pts.push({ x: hop.to.x, z: hop.to.z });
    s = hop.to;
  }
  return pts;
}

/** A leg with where it starts and ends on the plan, and how far it walks (plan units; lifts are 0). */
export interface RouteStep extends Leg {
  start: Point;
  end: Point;
  units: number;
}

/**
 * The route from `from` as legs with their positions, for the map's step list. Same grouping as
 * `legsFrom`: one step per stretch of floor or courtyard, one per lift ride.
 */
export function routeSteps(route: ReturnType<typeof routeTo>, from: Stop, limit = 400): RouteStep[] {
  const steps: RouteStep[] = [];
  let s = from;
  for (let i = 0; i < limit; i++) {
    const hop = route.next.get(s.id);
    if (!hop) break;
    const here = { x: s.x, z: s.z };
    const there = { x: hop.to.x, z: hop.to.z };
    if (hop.kind === "lift")
      steps.push({
        kind: "lift",
        buildingId: hop.to.walk.buildingId,
        floor: hop.fromFloor,
        toFloor: hop.toFloor,
        start: here,
        end: there,
        units: 0,
      });
    else {
      const last = steps[steps.length - 1];
      const place = hop.to.walk.buildingId;
      const d = Math.hypot(there.x - here.x, there.z - here.z);
      if (!last || last.kind !== "walk" || last.buildingId !== place || last.floor !== hop.to.floor)
        steps.push({ kind: "walk", buildingId: place, floor: hop.to.floor, start: here, end: there, units: d });
      else {
        last.end = there;
        last.units += d;
      }
    }
    s = hop.to;
  }
  if (
    steps[0]?.kind === "walk" &&
    steps[0].buildingId === from.walk.buildingId &&
    steps[0].floor === from.floor &&
    steps.length > 1 &&
    steps[1].kind === "lift"
  )
    steps.shift();
  return steps;
}

/** The stop a few steps ahead on the route (up to the next lift), to point the guide arrow at. */
export function aheadOnRoute(route: ReturnType<typeof routeTo>, from: Stop, reach = 10): Stop {
  let s = from;
  let d = 0;
  for (let i = 0; i < 50; i++) {
    const hop = route.next.get(s.id);
    if (!hop || hop.kind === "lift") break;
    d += Math.hypot(hop.to.x - s.x, hop.to.z - s.z);
    s = hop.to;
    if (d >= reach) break;
  }
  return s;
}
