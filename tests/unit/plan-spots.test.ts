import { describe, expect, it } from "vitest";
import { projectPosition } from "@/lib/domain/campus";
import { SEED_CATALOG as cat } from "@/lib/domain/seed";
import { PLAN_SPOTS } from "@/lib/domain/spots";
import { inFootprint } from "@/lib/streetview/segments";

describe("spots from the floor plans", () => {
  it("place every project with a spot inside its own building, near the spot", () => {
    for (const [n, s] of Object.entries(PLAN_SPOTS)) {
      const p = cat.projects.find((q) => q.n === Number(n))!;
      expect(p.buildingId, `project ${n}`).toBe(s.building);
      expect(p.floor, `project ${n}`).toBe(s.floor);
      const at = projectPosition({ ...p, roomPin: null }, cat);
      const b = cat.buildings.find((x) => x.id === p.buildingId)!;
      expect(inFootprint(b, at, 0), `project ${n}`).toBe(true);
      expect(Math.hypot(at.x - s.x, at.z - s.z), `project ${n}`).toBeLessThan(7);
    }
  });

  it("drop the spot once a team moves its project to another building", () => {
    const p = cat.projects.find((q) => q.n === 21)!;
    const moved = { ...p, buildingId: "RANG", roomPin: null };
    const at = projectPosition(moved, cat);
    expect(at.buildingId).toBe("RANG");
    expect(Math.hypot(at.x - PLAN_SPOTS[21].x, at.z - PLAN_SPOTS[21].z)).toBeGreaterThan(10);
  });
});
