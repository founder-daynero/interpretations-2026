/**
 * Block geometry for the 3D campus, modelled on the photos on the institute's campus page
 * (smi-new-bldg-008 and -002, campus1, Campus_marquee) and the Rta walk footage: square-cornered
 * blocks in white render on an orange brick ground floor. Outer faces have wide windows in black
 * frames, some boxed in by a projecting white frame, and now and then a recessed balcony behind a
 * black railing. The face towards the courtyard is open corridors with dark railings. Flat roofs are
 * terraces behind a parapet and a black railing, with a stair core on top.
 *
 * Each block is built as a handful of merged geometries, one per material, so the whole campus stays
 * at a few dozen draw calls on a phone.
 */
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { GROUND_HEIGHT, STOREY_HEIGHT } from "./scenery";

/** Parts of a block that take their own material. */
export type Part = "render" | "core" | "glass" | "frame" | "rail" | "roof" | "brick";

/** A face of the block, by its outward normal in the block's own frame. */
export type Side = "+x" | "-x" | "+z" | "-z";

/** How deep the courtyard corridors are, from the slab edge to the wall behind. */
const CORRIDOR = 1.4;
const SLAB = 0.3;
/** Spacing of the window bays along an outer face. */
const BAY = 3.1;
const RAIL_H = 1.05;
const PARAPET = 0.9;

type Boxes = Partial<Record<Part, THREE.BufferGeometry[]>>;

function push(out: Boxes, part: Part, g: THREE.BufferGeometry) {
  (out[part] ??= []).push(g);
}

/** A box `w` wide (x), `h` tall and `d` deep (z), standing on `y`, centred on x and z. */
function box(out: Boxes, part: Part, w: number, h: number, d: number, x: number, y: number, z: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y + h / 2, z);
  push(out, part, g);
}

/**
 * A box on one face of a w by d footprint: `along` wide along the face at `t` from the face centre,
 * `h` tall from `y`, sticking out `depth` in front of a plane `inset` behind the face (a negative
 * inset starts in front of it).
 */
function onFace(
  out: Boxes,
  part: Part,
  side: Side,
  w: number,
  d: number,
  t: number,
  along: number,
  y: number,
  h: number,
  depth: number,
  inset = 0,
) {
  const sign = side[0] === "+" ? 1 : -1;
  const half = side[1] === "x" ? w / 2 : d / 2;
  const n = sign * (half - inset + depth / 2);
  if (side[1] === "x") box(out, part, depth, h, along, n, y, t);
  else box(out, part, along, h, depth, t, y, n);
}

const SIDES: Side[] = ["+x", "-x", "+z", "-z"];
const faceLength = (side: Side, w: number, d: number) => (side[1] === "x" ? d : w);

/** Evenly spaced bay centres along a face, keeping clear of the corners. */
function bays(len: number) {
  const n = Math.max(1, Math.floor((len - 1.2) / BAY));
  const step = (len - 1.2) / n;
  return Array.from({ length: n }, (_, i) => -len / 2 + 0.6 + step * (i + 0.5));
}

/** Small deterministic hash, so balconies land in the same places on every load. */
const hash = (a: number, b: number, c: number) => ((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) >>> 0;

/** A railing along the edge of a corridor slab: a see-through panel and a dark top rail. */
function railing(out: Boxes, side: Side, w: number, d: number, y: number) {
  const len = faceLength(side, w, d);
  onFace(out, "rail", side, w, d, 0, len, y, RAIL_H, 0.06, 0.06);
  onFace(out, "frame", side, w, d, 0, len + 0.02, y + RAIL_H, 0.07, 0.08, 0.08);
}

/**
 * One bay of an outer face: a wide window in a black frame, now and then a recessed balcony behind a
 * black railing, or a window boxed in by a projecting white frame.
 */
function bay(out: Boxes, side: Side, w: number, d: number, t: number, y0: number, h: number, r: number) {
  const ww = BAY * 0.72;
  const wy = y0 + 0.85;
  const wh = 1.75;
  if (r === 0) {
    // Recessed balcony: shaded recess, slab lip and a black railing across the front.
    const rw = BAY * 0.86;
    onFace(out, "core", side, w, d, t, BAY * 0.8, y0 + 0.1, h - 0.4, 0.05, 0.02);
    onFace(out, "render", side, w, d, t, BAY * 0.9, y0, 0.22, 0.35);
    onFace(out, "frame", side, w, d, t, rw, y0 + 1.05, 0.06, 0.06, -0.28);
    for (let q = 0; q <= 6; q++)
      onFace(out, "frame", side, w, d, t - rw / 2 + (q * rw) / 6, 0.04, y0 + 0.22, 0.85, 0.04, -0.3);
    return;
  }
  onFace(out, "glass", side, w, d, t, ww, wy, wh, 0.04, 0.02);
  // Black frame: head, sill and a mullion.
  onFace(out, "frame", side, w, d, t, ww + 0.08, wy + wh, 0.08, 0.08);
  onFace(out, "frame", side, w, d, t, ww + 0.08, wy - 0.08, 0.08, 0.08);
  onFace(out, "frame", side, w, d, t, 0.07, wy, wh, 0.07);
  if (r === 1 || r === 2) {
    // A projecting white box frame round the window.
    onFace(out, "render", side, w, d, t, ww + 0.6, wy + wh + 0.08, 0.18, 0.6);
    onFace(out, "render", side, w, d, t, ww + 0.6, wy - 0.3, 0.18, 0.6);
    onFace(out, "render", side, w, d, t - (ww + 0.45) / 2, 0.15, wy - 0.12, wh + 0.2, 0.6);
    onFace(out, "render", side, w, d, t + (ww + 0.45) / 2, 0.15, wy - 0.12, wh + 0.2, 0.6);
  }
}

function storey(out: Boxes, w: number, d: number, k: number, seed: number, court: Side[]) {
  const h = k === 0 ? GROUND_HEIGHT : STOREY_HEIGHT;
  const y0 = k === 0 ? 0 : GROUND_HEIGHT + (k - 1) * STOREY_HEIGHT;
  if (k === 0) {
    // Brick ground floor, with a band of dark glazing towards the courtyard.
    box(out, "brick", w - 0.3, h, d - 0.3, 0, y0, 0);
    for (const side of court) {
      const len = faceLength(side, w, d);
      onFace(out, "glass", side, w, d, 0, len - 2.4, y0 + 0.2, h - 0.8, 0.04, 0.17);
    }
    return;
  }
  // The wall behind: set back on the courtyard faces to leave room for the corridor.
  const back = (s: Side) => (court.includes(s) ? CORRIDOR : 0);
  const cx0 = -w / 2 + back("-x");
  const cx1 = w / 2 - back("+x");
  const cz0 = -d / 2 + back("-z");
  const cz1 = d / 2 - back("+z");
  box(out, "render", cx1 - cx0, h, cz1 - cz0, (cx0 + cx1) / 2, y0, (cz0 + cz1) / 2);
  for (const side of court) {
    // Corridor floor slab, the railing, and doors and windows along the wall behind.
    const len = faceLength(side, w, d);
    onFace(out, "render", side, w, d, 0, len, y0, SLAB, CORRIDOR);
    railing(out, side, w, d, y0 + SLAB);
    for (const t of bays(len)) {
      onFace(out, "glass", side, w, d, t, BAY * 0.55, y0 + SLAB + 0.3, 2.1, 0.04, CORRIDOR + 0.02);
    }
  }
  for (const [si, side] of SIDES.entries()) {
    if (court.includes(side)) continue;
    for (const [bi, t] of bays(faceLength(side, w, d)).entries()) {
      bay(out, side, w, d, t, y0, h, hash(seed, k * 4 + si, bi) % 6);
    }
  }
}

function roof(out: Boxes, w: number, d: number, y: number, seed: number, court: Side[]) {
  box(out, "roof", w - 0.4, 0.02, d - 0.4, 0, y, 0);
  const t = 0.25;
  box(out, "render", w, PARAPET, t, 0, y, d / 2 - t / 2);
  box(out, "render", w, PARAPET, t, 0, y, -d / 2 + t / 2);
  box(out, "render", t, PARAPET, d - 2 * t, w / 2 - t / 2, y, 0);
  box(out, "render", t, PARAPET, d - 2 * t, -w / 2 + t / 2, y, 0);
  // A black railing on the parapet round the roof terrace.
  const top = y + PARAPET;
  const e = 0.12;
  box(out, "frame", w, 0.05, 0.05, 0, top + 0.9, d / 2 - e);
  box(out, "frame", w, 0.05, 0.05, 0, top + 0.9, -d / 2 + e);
  box(out, "frame", 0.05, 0.05, d, w / 2 - e, top + 0.9, 0);
  box(out, "frame", 0.05, 0.05, d, -w / 2 + e, top + 0.9, 0);
  for (let x = -w / 2 + e; x <= w / 2; x += 1.2) {
    box(out, "frame", 0.04, 0.9, 0.04, x, top, d / 2 - e);
    box(out, "frame", 0.04, 0.9, 0.04, x, top, -d / 2 + e);
  }
  for (let z = -d / 2 + e; z <= d / 2; z += 1.2) {
    box(out, "frame", 0.04, 0.9, 0.04, w / 2 - e, top, z);
    box(out, "frame", 0.04, 0.9, 0.04, -w / 2 + e, top, z);
  }
  // A stair and lift core above the roof, in a corner away from the courtyard.
  const away = (axis: "x" | "z") =>
    court.includes(`+${axis}`) ? -1 : court.includes(`-${axis}`) ? 1 : seed % 2 ? 1 : -1;
  const sx = away("x") * (w / 2 - 2.2);
  const sz = away("z") * (d / 2 - 2.0);
  box(out, "render", 3.6, 3.0, 3.2, sx, y, sz);
  box(out, "render", 4.0, 0.25, 3.6, sx, y + 3.0, sz);
}

/**
 * UVs in plan units, picked by each face's direction, so the brick texture tiles at the same size on
 * every wall of the merged geometry instead of stretching to each box.
 */
function worldUVs(g: THREE.BufferGeometry) {
  const p = g.getAttribute("position");
  const n = g.getAttribute("normal");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    uv[i * 2] = ay > 0.5 ? p.getX(i) : ax > 0.5 ? p.getZ(i) : p.getX(i);
    uv[i * 2 + 1] = ay > 0.5 ? p.getZ(i) : p.getY(i);
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
}

/**
 * Which face of a block looks onto the courtyard (at the plan origin): the one whose outward normal
 * points most nearly at it, measured in the block's own frame.
 */
export function courtSides(b: { x: number; z: number; w: number; d: number; rotation: number }): Side[] {
  const dx = -b.x;
  const dz = -b.z;
  const c = Math.cos(b.rotation);
  const s = Math.sin(b.rotation);
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  if (Math.abs(lx) / b.w > Math.abs(lz) / b.d) return [lx > 0 ? "+x" : "-x"];
  return [lz > 0 ? "+z" : "-z"];
}

const cache = new Map<string, Partial<Record<Part, THREE.BufferGeometry>>>();

/**
 * The merged geometry of one block, `storeys` storeys tall (0 is the ground floor), standing on
 * y = 0 and centred on the origin. `whole` adds the roof; a block cut away at a floor has none.
 */
export function blockGeometry(
  w: number,
  d: number,
  storeys: number,
  whole: boolean,
  court: Side[],
  seed: number,
): Partial<Record<Part, THREE.BufferGeometry>> {
  const key = [w.toFixed(2), d.toFixed(2), storeys, whole, court.join("/"), seed].join(",");
  const hit = cache.get(key);
  if (hit) return hit;
  const out: Boxes = {};
  for (let k = 0; k < storeys; k++) storey(out, w, d, k, seed, court);
  if (whole) roof(out, w, d, GROUND_HEIGHT + (storeys - 1) * STOREY_HEIGHT, seed, court);
  const merged: Partial<Record<Part, THREE.BufferGeometry>> = {};
  for (const [part, list] of Object.entries(out) as [Part, THREE.BufferGeometry[]][]) {
    merged[part] = mergeGeometries(list, false)!;
    for (const g of list) g.dispose();
  }
  if (merged.brick) worldUVs(merged.brick);
  cache.set(key, merged);
  return merged;
}

/** How far a whole block's roof parapet rises above the top of its last storey. */
export const ROOF_LIFT = PARAPET;
