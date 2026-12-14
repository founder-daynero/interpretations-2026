/**
 * The drawn route cut into one stretch per step.
 *
 * A step that changes place (out of a building, into one) has to end at that door. The filmed courtyard
 * stops sit out on the lawn, often well short of the door, so cutting at the stop a leg ends on leaves the
 * step finishing in the open with its "Into ROOH" sign pointing at nothing, and the next step doing the
 * walk to the door. Cut at the facade instead: where the drawn line crosses the building's wall.
 */
import type { Building, Point } from "@/lib/domain/types";
import type { RouteStep } from "./walks";
import { OUTDOORS } from "./walks";

/** Is `p` within the footprint of `b`, `grow` plan units out from the walls? */
export function inFootprint(b: Building, p: Point, grow = 0): boolean {
  const dx = p.x - b.x;
  const dz = p.z - b.z;
  const lx = dx * Math.cos(b.rotation) - dz * Math.sin(b.rotation);
  const lz = dx * Math.sin(b.rotation) + dz * Math.cos(b.rotation);
  return Math.abs(lx) <= b.w / 2 + grow && Math.abs(lz) <= b.d / 2 + grow;
}

export function cutSegments(path: Point[], legs: RouteStep[], buildings: Building[]): Point[][] {
  const byId = new Map(buildings.map((b) => [b.id, b]));
  const out: Point[][] = [];
  let at = 0;
  for (let li = 0; li < legs.length; li++) {
    const l = legs[li];
    const n = legs[li + 1];
    let j = -1;
    if (n && l.kind === "walk" && n.kind === "walk" && l.buildingId !== n.buildingId) {
      if (l.buildingId === OUTDOORS) {
        // Into a building: the first point of the line at its wall.
        const b = byId.get(n.buildingId);
        if (b) for (let k = at; k < path.length && j < 0; k++) if (inFootprint(b, path[k], 0.4)) j = k;
      } else {
        // Out of one: the last point still at its wall, before the line leaves it.
        const b = byId.get(l.buildingId);
        if (b) {
          for (let k = at; k < path.length; k++) {
            if (inFootprint(b, path[k], 0.4)) j = k;
            else if (j >= 0) break;
          }
        }
      }
    }
    // A doorway straight into the next building (RAQS to RAS through the common area) has no wall to cut at.
    if (j <= at) j = -1;
    if (j < 0) {
      // Everything else ends where its last point on the line is.
      let best = Infinity;
      j = at;
      for (let k = at; k < path.length; k++) {
        const d = Math.hypot(path[k].x - l.end.x, path[k].z - l.end.z);
        if (d < best) {
          best = d;
          j = k;
        }
        if (d < 0.6) break;
      }
    }
    out.push(path.slice(at, j + 1));
    at = j;
  }
  out.push(path.slice(at));
  return out;
}
