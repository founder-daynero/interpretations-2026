import { describe, expect, it } from "vitest";
import { projectPosition } from "@/lib/domain/campus";
import { SEED_CATALOG } from "@/lib/domain/seed";
import { currentPin, type Project, type RoomPin } from "@/lib/domain/types";
import {
  buildStops,
  buildWalks,
  floorsShowing,
  floorsWithWalks,
  goalStop,
  pinnedStop,
  routeGraph,
  routePath,
  routeTo,
} from "@/lib/streetview/walks";

const c = SEED_CATALOG;
const walks = buildWalks(c.buildings, 2);
const stops = buildStops(walks);
const door = stops.find((s) => s.id === "ras-2:5")!;
const pin: RoomPin = { walk: "ras-2", t: door.t, x: door.x, z: door.z, heading: 1.2, building: "RAS", floor: 2 };
const project = (over: Partial<Project>): Project => ({ ...c.projects[0], buildingId: "RAS", floor: 2, ...over });

describe("room pins", () => {
  it("puts a pinned project's map position at its door", () => {
    const p = project({ roomPin: pin });
    expect(projectPosition(p, c)).toMatchObject({ x: door.x, z: door.z, buildingId: "RAS", floor: 2 });
  });

  it("ignores a pin once the project moves to another floor or building", () => {
    expect(currentPin(project({ roomPin: pin, floor: 3 }))).toBeNull();
    expect(currentPin(project({ roomPin: pin, buildingId: "RAQS" }))).toBeNull();
    const moved = project({ roomPin: pin, floor: 3 });
    expect(projectPosition(moved, c)).not.toMatchObject({ x: door.x, z: door.z });
  });

  it("ends a street view route at the pinned stop", () => {
    expect(pinnedStop(stops, { walk: "ras-2", t: door.t + 0.4 })?.id).toBe(door.id);
    const elsewhere = stops.find((s) => s.id === "court-1:0")!;
    expect(goalStop(stops, elsewhere, "RAS", 2, pin)?.id).toBe(door.id);
    // Without a pin it falls back to the stop on that floor nearest the given point.
    expect(goalStop(stops, elsewhere, "RAS", 2)?.walk.id).toBe("ras-2");
  });

  it("lets RTA and RAAH rooms be pinned from the walks that run into them", () => {
    // The canteen clip is RTA's own ground floor now.
    expect(floorsWithWalks(walks, "RTA")).toContain(0);
    expect(floorsShowing(walks, "RTA")).toEqual(expect.arrayContaining([0, 1, 5]));
    expect(floorsShowing(walks, "RAAH")).toEqual([0, 1]);
  });
});

describe("route path", () => {
  it("runs stop by stop from where you are to the room's stop", () => {
    const start = stops.find((s) => s.id === "court-1:0")!;
    const route = routeTo(routeGraph(stops), stops, door);
    const path = routePath(route, start);
    expect(path[0]).toEqual({ x: start.x, z: start.z });
    expect(path.at(-1)).toEqual({ x: door.x, z: door.z });
    expect(path.length).toBeGreaterThan(3);
  });
});
