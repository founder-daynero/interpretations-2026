/**
 * Decorative scenery for the 3D campus, traced from the courtyard photo and last year's ground
 * floor plan (same plan units as the routing model). None of this affects routing.
 */
import { COURTYARD, GATES, LANDMARKS } from "@/lib/domain/seed";
import type { Building, Point } from "@/lib/domain/types";

/** Height of the terracotta ground floor, and of each upper storey, in plan units. */
export const GROUND_HEIGHT = 3.4;
export const STOREY_HEIGHT = 3.4;
/** The real blocks are about five storeys: the ground floor plus four upper floors. */
export const UPPER_STOREYS = 4;

/** Plan pixels from the traced floor plan to plan units. */
const px = (x: number, y: number): Point => ({ x: (x - 320) / 7, z: (y - 228) / 7 });

export interface Lawn {
  x: number;
  z: number;
  rx: number;
  rz: number;
  /** Tilt in radians. */
  tilt: number;
}

/** Green lawns in and around the courtyard: plan px x, px y, radius x, radius y, tilt in degrees. */
export const LAWNS: Lawn[] = (
  [
    [262, 236, 52, 13, -4],
    [378, 240, 48, 12, 6],
    [200, 212, 16, 26, -20],
    [172, 140, 9, 42, 2],
    [176, 92, 7, 20, 0],
    [455, 255, 9, 24, -10],
    [448, 292, 8, 26, 0],
    [320, 258, 22, 6, 0],
  ] as const
).map(([x, y, rx, ry, deg]) => ({ ...px(x, y), rx: rx / 7, rz: ry / 7, tilt: (-deg * Math.PI) / 180 }));

/** Black lamp posts ringing the courtyard paving. */
export const LAMPS: Point[] = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2;
  return { x: COURTYARD.x + Math.cos(a) * (COURTYARD.rx + 1.4), z: COURTYARD.z + Math.sin(a) * (COURTYARD.rz + 1.2) };
});

export interface Tree extends Point {
  scale: number;
}

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

type Box = { x: number; z: number; w: number; d: number; rotation: number };

function insideBox(b: Box, x: number, z: number, pad: number) {
  const dx = x - b.x;
  const dz = z - b.z;
  const c = Math.cos(b.rotation);
  const s = Math.sin(b.rotation);
  // Rotate the point into the box's frame (three.js rotates around y counter-clockwise seen from above).
  const lx = dx * c - dz * s;
  const lz = dx * s + dz * c;
  return Math.abs(lx) <= b.w / 2 + pad && Math.abs(lz) <= b.d / 2 + pad;
}

function segmentDistance(x: number, z: number, a: Point, b: Point) {
  const vx = b.x - a.x;
  const vz = b.z - a.z;
  const len = vx * vx + vz * vz || 1;
  const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / len));
  return Math.hypot(x - (a.x + t * vx), z - (a.z + t * vz));
}

/** Young round-canopy trees on the lawns and scattered around the blocks, placed deterministically. */
export function plantTrees(buildings: Building[]): Tree[] {
  const r = rng(5);
  const boxes: Box[] = [...buildings, ...LANDMARKS];
  const trees: Tree[] = [];
  for (let i = 0; i < 1500 && trees.length < 70; i++) {
    const x = (r() - 0.5) * 94;
    const z = (r() - 0.5) * 66 - 1;
    if (boxes.some((b) => insideBox(b, x, z, 2.5))) continue;
    if (Math.hypot((x - COURTYARD.x) / (COURTYARD.rx + 3), (z - COURTYARD.z) / (COURTYARD.rz + 3)) < 1) continue;
    if (GATES.some((g) => g.path.some((q, j) => j > 0 && segmentDistance(x, z, g.path[j - 1], q) < 2.4))) continue;
    trees.push({ x, z, scale: 0.7 + r() * 0.7 });
  }
  for (const l of LAWNS) {
    const n = l.rx > 4 ? 3 : 1;
    for (let q = 0; q < n; q++) {
      trees.push({ x: l.x + (n > 1 ? (q - 1) * l.rx * 0.5 : 0), z: l.z, scale: 0.6 + r() * 0.4 });
    }
  }
  return trees;
}
