import { describe, expect, it } from "vitest";
import { sharpTurns, stepPointers } from "@/lib/streetview/pointers";
import type { RouteStep } from "@/lib/streetview/walks";

const names = { building: (id: string) => id, floor: (n: number) => (n ? `floor ${n}` : "the ground floor") };
const line = (...p: [number, number][]) => p.map(([x, z]) => ({ x, z }));

describe("map pointers", () => {
  it("reads a bend as left or right for the person walking it", () => {
    // Walking east, then turning to the south (down the plan) is a right turn.
    expect(sharpTurns(line([0, 0], [6, 0], [6, 6]))[0].dir).toBe("right");
    expect(sharpTurns(line([0, 0], [6, 0], [6, -6]))[0].dir).toBe("left");
  });
  it("leaves gentle bends alone", () => {
    expect(sharpTurns(line([0, 0], [6, 0], [12, 2]))).toHaveLength(0);
  });
  it("points out the lift and the door before any turn, and never more than three", () => {
    const at = { x: 0, z: 0 };
    const legs: RouteStep[] = [
      { kind: "walk", buildingId: "RAQS", floor: 0, start: at, end: at, units: 10 },
      { kind: "lift", buildingId: "RAQS", floor: 0, toFloor: 1, start: at, end: at, units: 0 },
      { kind: "walk", buildingId: "COURTYARD", floor: 0, start: at, end: at, units: 10 },
    ];
    const zigzag = line([0, 0], [6, 0], [6, 6], [12, 6], [12, 12], [18, 12], [18, 18]);
    const first = stepPointers(legs, 0, zigzag, names);
    expect(first[0]).toMatchObject({ kind: "floor", dir: "up", text: "Up to floor 1 here" });
    expect(first.length).toBeLessThanOrEqual(3);
    const lift = stepPointers(legs, 1, line([18, 18]), names);
    expect(lift).toEqual([expect.objectContaining({ kind: "floor", text: "Up to floor 1 here" })]);
  });
  it("names the door at the end of a step that leads out", () => {
    const at = { x: 0, z: 0 };
    const legs: RouteStep[] = [
      { kind: "walk", buildingId: "RAQS", floor: 0, start: at, end: at, units: 10 },
      { kind: "walk", buildingId: "COURTYARD", floor: 0, start: at, end: at, units: 10 },
      { kind: "walk", buildingId: "RIZQ", floor: 0, start: at, end: at, units: 10 },
    ];
    expect(stepPointers(legs, 0, line([0, 0], [8, 0]), names)[0]).toMatchObject({ text: "Out to the courtyard", x: 8 });
    expect(stepPointers(legs, 1, line([8, 0], [16, 0]), names)[0]).toMatchObject({ text: "Into RIZQ", dir: "in" });
  });
});
