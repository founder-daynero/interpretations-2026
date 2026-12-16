/**
 * Campus geometry: where projects sit inside their building, building doors, and walking times.
 *
 * Walking model: inside one building you walk straight; between buildings you walk to your
 * building's courtyard door, across to the other door, then in. Floors add a fixed time each.
 * Distances are converted with `metresPerUnit` so a single real measurement fixes every time.
 */
import { currentPin, type Building, type Catalog, type Gate, type Point, type Project, type Settings } from "./types";
import { PLAN_SPOTS } from "./spots";

export interface Placed extends Point {
  buildingId: string | null;
  floor: number;
}

const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);

/** Unit vectors of a building's local x and z axes in plan coordinates. */
function axes(b: Building) {
  const ux = { x: Math.cos(b.rotation), z: -Math.sin(b.rotation) };
  const uz = { x: Math.sin(b.rotation), z: Math.cos(b.rotation) };
  return { ux, uz };
}

/** The door on the face of the building that looks towards the courtyard centre (0, 0). */
export function door(b: Building): Point {
  const { ux, uz } = axes(b);
  const len = Math.hypot(b.x, b.z) || 1;
  const toCentre = { x: -b.x / len, z: -b.z / len };
  const faces = [
    { n: ux, half: b.w / 2 },
    { n: { x: -ux.x, z: -ux.z }, half: b.w / 2 },
    { n: uz, half: b.d / 2 },
    { n: { x: -uz.x, z: -uz.z }, half: b.d / 2 },
  ];
  const best = faces.reduce((m, f) =>
    f.n.x * toCentre.x + f.n.z * toCentre.z > m.n.x * toCentre.x + m.n.z * toCentre.z ? f : m,
  );
  return { x: b.x + best.n.x * best.half, z: b.z + best.n.z * best.half };
}

/** Keep a point inside a building's outline, a margin in from its walls. */
function inside(b: Building, q: Point, margin = 1): Point {
  const { ux, uz } = axes(b);
  const dx = q.x - b.x;
  const dz = q.z - b.z;
  const clamp = (v: number, half: number) => Math.max(-half + margin, Math.min(half - margin, v));
  const lx = clamp(dx * ux.x + dz * ux.z, b.w / 2);
  const lz = clamp(dx * uz.x + dz * uz.z, b.d / 2);
  return { x: b.x + ux.x * lx + uz.x * lz, z: b.z + ux.z * lx + uz.z * lz };
}

/**
 * Position of a project inside its building: its pinned door when a team has pinned it in street
 * view, then its spot from the organisers' floor plans, otherwise laid out on a grid with the
 * building's other projects so map pins don't overlap.
 */
export function projectPosition(p: Project, catalog: Pick<Catalog, "projects" | "buildings">): Placed {
  const pin = currentPin(p);
  if (pin) return { x: pin.x, z: pin.z, buildingId: p.buildingId, floor: p.floor };
  const b = catalog.buildings.find((x) => x.id === p.buildingId);
  if (!b) return { x: 0, z: 0, buildingId: null, floor: p.floor };
  const spot = !p.exhibition || p.exhibition === "interim" ? PLAN_SPOTS[p.n] : undefined;
  if (spot && spot.building === p.buildingId && spot.floor === p.floor) {
    const q = inside(b, spot);
    return { x: q.x, z: q.z, buildingId: b.id, floor: p.floor };
  }
  const same = catalog.projects.filter((q) => q.buildingId === p.buildingId).sort((a, c) => a.n - c.n);
  const i = Math.max(
    0,
    same.findIndex((q) => q.id === p.id),
  );
  const k = same.length;
  const cols = Math.max(1, Math.round(Math.sqrt((k * b.w) / b.d)));
  const rows = Math.ceil(k / cols);
  const c = i % cols;
  const r = Math.floor(i / cols);
  const lx = (cols < 2 ? 0 : c / (cols - 1) - 0.5) * b.w * 0.66;
  const lz = (rows < 2 ? 0 : r / (rows - 1) - 0.5) * b.d * 0.62;
  const { ux, uz } = axes(b);
  return { x: b.x + ux.x * lx + uz.x * lz, z: b.z + ux.z * lx + uz.z * lz, buildingId: b.id, floor: p.floor };
}

export function buildingPoint(buildingId: string, buildings: Building[], floor = 0): Placed {
  const b = buildings.find((x) => x.id === buildingId);
  return b ? { x: b.x, z: b.z, buildingId, floor } : { x: 0, z: 0, buildingId: null, floor };
}

/**
 * Where a visitor stands on coming in at a gate: the inner end of its path, where the reception opens onto the
 * courtyard (the Rooh reception, as Sidd marked it on the map), not the road outside.
 */
export function gatePoint(g: Gate): Placed {
  return { ...(g.path.at(-1) ?? g.path[0]), buildingId: null, floor: 0 };
}

/** Walking distance in plan units, via building doors when changing buildings. */
export function walkUnits(a: Placed, b: Placed, buildings: Building[]): number {
  if (a.buildingId && a.buildingId === b.buildingId) return dist(a, b);
  const da = a.buildingId ? buildings.find((x) => x.id === a.buildingId) : undefined;
  const db = b.buildingId ? buildings.find((x) => x.id === b.buildingId) : undefined;
  const pa = da ? door(da) : a;
  const pb = db ? door(db) : b;
  return dist(a, pa) + dist(pa, pb) + dist(pb, b);
}

/** Whole minutes to walk from a to b, never less than 1. */
export function walkMinutes(a: Placed, b: Placed, buildings: Building[], s: Settings): number {
  const metres = walkUnits(a, b, buildings) * s.metresPerUnit;
  const floors = a.buildingId === b.buildingId ? Math.abs(a.floor - b.floor) : a.floor + b.floor;
  return Math.max(1, Math.ceil(metres / s.walkMetresPerMinute + floors * s.minutesPerFloor));
}

/**
 * The floor a room is on, from its number: SMI rooms are numbered by floor, so 501 is the first
 * room on the 5th floor and 101 the first on the 1st. Ground-floor rooms (0xx or G01) are floor 0.
 * Returns null when the room isn't a plain room number (for example "Main stage").
 */
export function floorFromRoom(room: string): number | null {
  const r = room.trim();
  if (/^(?:[a-z]+\s+)?g-?\d{1,2}$/i.test(r)) return 0;
  const m = /^(?:[a-z]+\s+)?(\d)\d{2}$/i.exec(r);
  return m ? Number(m[1]) : null;
}

/** "ground floor", "floor 1" up to "floor 5", as the building signs count them. */
/**
 * A project's room as a phrase after the building name: "room 504" for a numbered room, and the
 * organisers' description as it is for a spot ("space between RAS and RAQS", "clay studio").
 */
export function roomPhrase(room: string): string {
  return /^\d{3}\b/.test(room) ? `room ${room}` : room.charAt(0).toLowerCase() + room.slice(1);
}

/**
 * The room as a short label for a card: "Room 402" for a numbered room, otherwise the spot up to its
 * first comma ("Terrace", "Courtyard", "Wall outside the clay studio").
 */
export function roomLabel(room: string): string {
  const m = /^(\d{3})\b/.exec(room.trim());
  if (m) return `Room ${m[1]}`;
  return room.split(",")[0].trim();
}

export function floorName(floor: number): string {
  return floor === 0 ? "ground floor" : `floor ${floor}`;
}
