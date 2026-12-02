import { describe, expect, it } from "vitest";
import { BUILDINGS } from "@/lib/domain/seed";
import {
  buildStops,
  buildWalks,
  entrancesAt,
  floorsWithWalks,
  headingOffset,
  linksFrom,
  nearestStop,
  OUTDOORS,
  goalStop,
  legsFrom,
  routeGraph,
  routeTo,
  NOT_YET_LINKED,
} from "@/lib/streetview/walks";

const walks = buildWalks(BUILDINGS, 2);
const stops = buildStops(walks);

describe("street view walks", () => {
  it("has a stop every few metres on every walk", () => {
    expect(walks.length).toBe(38);
    for (const w of walks) {
      // RANG's 1st-floor lift clip is a few steps out of the lift.
      expect(w.stops.length).toBeGreaterThan(w.id === "rang-1-lift" ? 1 : 3);
      expect(w.x.length).toBe(w.r.length);
    }
  });

  it("keeps each whole-floor walk on its building", () => {
    for (const s of stops.filter(
      // RIZQ's ground floor walk starts out in the courtyard and steps out of the Rizq gate.
      (x) =>
        x.walk.floorTo === undefined &&
        !x.walk.id.endsWith("-ras") &&
        x.walk.id !== "rizq-g" &&
        // These walk across two buildings: RANG and RTA, or the Rooh-Raah reception.
        !["rang-g", "rang-rta-1", "rang-5", "rooh-g", "rooh-1"].includes(x.walk.id) &&
        x.walk.buildingId !== OUTDOORS,
    )) {
      const b = BUILDINGS.find((x) => x.id === s.walk.buildingId)!;
      // Within the footprint's bounding circle, with a little slack for drift.
      expect(Math.hypot(s.x - b.x, s.z - b.z)).toBeLessThan(Math.hypot(b.w, b.d) / 2 + 2);
    }
  });

  it("links each stop forward and back along its walk", () => {
    const s = stops.find((x) => x.walk.id === "ras-g" && x.index === 3)!;
    const kinds = linksFrom(s, stops).map((l) => l.kind);
    expect(kinds).toContain("forward");
    expect(kinds).toContain("back");
  });

  it("joins RAS and RAQS on the 4th floor, both ways", () => {
    for (const [from, to] of [
      ["ras-4", "RAQS"],
      ["raqs-4", "RAS"],
    ]) {
      const hops = stops
        .filter((s) => s.walk.id === from)
        .flatMap((s) => linksFrom(s, stops))
        .filter((l) => l.to.walk.buildingId === to);
      expect(hops).toHaveLength(1);
      expect(hops[0].to.floor).toBe(4);
    }
  });

  it("carries the split courtyard walk on from part to part, and back", () => {
    for (const [a, b] of [
      ["court-1", "court-2"],
      ["court-2", "court-3"],
      ["court-3", "court-4"],
    ]) {
      const end = stops.filter((s) => s.walk.id === a).at(-1)!;
      const start = stops.find((s) => s.walk.id === b && s.index === 0)!;
      expect(linksFrom(end, stops).find((l) => l.kind === "forward")?.to).toBe(start);
      expect(linksFrom(start, stops).find((l) => l.kind === "back")?.to).toBe(end);
    }
  });

  it("joins the courtyard to the Rizq entrance walk and to ground floors", () => {
    const court = stops.filter((s) => s.walk.id.startsWith("court-"));
    const hops = court.flatMap((s) => linksFrom(s, stops)).filter((l) => l.kind === "across");
    const to = new Set(hops.map((l) => l.to.walk.id));
    expect(to).toContain("rizq-g");
    for (const g of ["ras-g", "raqs-g"]) {
      const out = stops
        .filter((s) => s.walk.id === g)
        .flatMap((s) => linksFrom(s, stops))
        .filter((l) => l.to.walk.buildingId === OUTDOORS);
      expect(out.length).toBeGreaterThan(0);
      expect(hops.some((l) => l.to.walk.id === g)).toBe(true);
    }
  });

  it("joins the RAS and RAQS ground floors in their common area, and walks out into the courtyard", () => {
    const from = (id: string) => stops.filter((s) => s.walk.id === id).flatMap((s) => linksFrom(s, stops));
    expect(from("ras-g").map((l) => l.label)).toContain("Enter RAQS");
    expect(from("raqs-g").map((l) => l.label)).toContain("Enter RAS");
    expect(from("raqs-g").map((l) => l.label)).toContain("Out to the courtyard");
    expect(from("court-1").map((l) => l.label)).toEqual(expect.arrayContaining(["Enter RAS", "Enter RAQS"]));
  });

  it("finds the nearest footage on a floor, and lists floors with footage", () => {
    const s = nearestStop(stops, { x: 12, z: -9 }, "RAS", 2);
    expect(s?.walk.id).toBe("ras-2");
    expect(floorsWithWalks(walks, "RAS")).toEqual([0, 1, 2, 4, 5]);
    expect(floorsWithWalks(walks, "RAQS")).toEqual([0, 2, 3, 4, 5]);
    expect(floorsWithWalks(walks, "RIZQ")).toEqual([0, 3]);
    expect(nearestStop(stops, { x: 30, z: 9 }, "RIZQ", 0)?.walk.id).toBe("rizq-g");
  });

  it("turns the picture so that walking ahead points at the next stop", () => {
    // At a stop, the next stop's bearing minus the heading offset gives a direction in the picture;
    // it should be stable along a straight stretch (no wild jumps from one stop to the next).
    const w = walks.find((x) => x.id === "ras-1")!;
    const own = stops.filter((x) => x.walk === w);
    let jumps = 0;
    for (let i = 1; i < own.length - 1; i++) {
      const a = Math.atan2(own[i + 1].z - own[i].z, own[i + 1].x - own[i].x) - headingOffset(w, own[i].t);
      const b = Math.atan2(own[i].z - own[i - 1].z, own[i].x - own[i - 1].x) - headingOffset(w, own[i - 1].t);
      if (Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) > 1.6) jumps++;
    }
    expect(jumps).toBeLessThan(own.length / 4);
  });

  it("cuts straight across the courtyard from the Rooh reception to the RAS-RAQS common area", () => {
    const from = (id: string) => linksFrom(stops.find((s) => s.id === id)!, stops);
    expect(from("court-2:17").find((l) => l.label === "Across the courtyard")?.to.id).toBe("court-1:1");
    expect(from("court-1:1").find((l) => l.label === "Across the courtyard")?.to.id).toBe("court-2:17");
  });

  it("walks into RIZQ from the courtyard and rides its lift between the ground and 3rd floors", () => {
    const from = (id: string) => stops.filter((s) => s.walk.id === id).flatMap((s) => linksFrom(s, stops));
    expect(from("court-1").find((l) => l.label === "Enter RIZQ")?.to.walk.id).toBe("rizq-g");
    expect(from("rizq-g").find((l) => l.label === "Out to the courtyard")?.to.walk.id).toBe("court-1");
    expect(from("rizq-g").find((l) => l.label === "Lift to floor 3")?.to.id).toBe("rizq-3:0");
    expect(from("rizq-3").find((l) => l.label === "Lift to ground floor")?.to.walk.id).toBe("rizq-g");
  });

  it("shows each entrance from the spots around it, not just the one it was read at", () => {
    const seen = (label: string) => stops.filter((s) => entrancesAt(s, stops).some((e) => e.label === label));
    for (const label of ["RTA entrance", "RAAH entrance"]) expect(seen(label).length, label).toBeGreaterThan(2);
    // Doors you can walk through are arrows, from a step either side too.
    const enter = (label: string) =>
      stops.filter((s) => s.walk.buildingId === OUTDOORS && linksFrom(s, stops).some((l) => l.label === label));
    for (const label of ["Enter RIZQ", "Enter RAS", "Enter RAQS", "Enter ROOH", "Enter RANG"])
      expect(enter(label).length, label).toBeGreaterThan(2);
  });

  it("lets you out of the ROOH reception wherever its courtyard opening is in view", () => {
    const hall = stops.filter((s) => s.walk.id === "rooh-g" && s.t >= 45 && s.t <= 75);
    expect(hall.length).toBeGreaterThan(5);
    for (const s of hall) {
      const out = linksFrom(s, stops).find((l) => l.label === "Out to the courtyard");
      expect(out?.to.walk.id, s.id).toBe("court-2");
    }
    // Not from the far end of the hall, where the opening is out of sight.
    const start = stops.find((s) => s.walk.id === "rooh-g" && s.t > 20 && s.t < 40)!;
    expect(linksFrom(start, stops).some((l) => l.label === "Out to the courtyard")).toBe(false);
  });

  it("offers a way across the courtyard lawn from most of the loop round its edge", () => {
    const court = stops.filter((s) => s.walk.id.startsWith("court-"));
    const withAcross = court.filter((s) => linksFrom(s, stops).some((l) => l.label === "Across the courtyard"));
    expect(withAcross.length).toBeGreaterThan(court.length / 2);
    // Every courtyard spot can step both ways round the loop (or on into the next part).
    for (const s of court)
      expect(
        linksFrom(s, stops).filter((l) => l.kind === "forward" || l.kind === "back").length,
        s.id,
      ).toBeGreaterThanOrEqual(s.walk.id === "court-1" && s.index === 0 ? 1 : 2);
  });

  it("walks straight to the RTA doorway from the Rooh-RANG corner, and back", () => {
    const from = (id: string) => linksFrom(stops.find((s) => s.id === id)!, stops);
    expect(from("court-3:0").find((l) => l.label === "To RTA")?.to.id).toBe("court-4:7");
    expect(from("court-4:7").find((l) => l.label === "To Rooh and RANG")?.to.walk.id).toMatch(/court-[23]/);
  });

  describe("routes to a project", () => {
    const graph = routeGraph(stops);
    const summary = (from: string, buildingId: string, floor: number) => {
      const start = stops.find((x) => x.id === from)!;
      const goal = goalStop(stops, start, buildingId, floor)!;
      return legsFrom(routeTo(graph, stops, goal), start).map((l) =>
        l.kind === "lift" ? `lift ${l.floor}>${l.toFloor}` : `${l.buildingId} ${l.floor}`,
      );
    };

    it("goes down to the ground floor and across the courtyard to change buildings", () => {
      const legs = summary("ras-4:2", "RIZQ", 3);
      expect(legs[0]).toBe("lift 4>0");
      expect(legs).toContain("COURTYARD 0");
      expect(legs.at(-1)).toMatch(/RIZQ 3|lift 0>3/);
      expect(legs.indexOf("COURTYARD 0")).toBeLessThan(legs.indexOf("lift 0>3"));
      // In through the RIZQ entrance passage, then up its lift.
      expect(legs.indexOf("RIZQ 0")).toBeGreaterThan(legs.indexOf("COURTYARD 0"));
      expect(legs.indexOf("RIZQ 0")).toBeLessThan(legs.indexOf("lift 0>3"));
    });

    it("uses the lift within a building, without going outside", () => {
      const legs = summary("raqs-2:1", "RAQS", 5);
      expect(legs).toContain("lift 2>5");
      expect(legs).not.toContain("COURTYARD 0");
    });

    it("reaches every stop from every other", () => {
      const goal = stops.find((x) => x.id === "rizq-3:0")!;
      const route = routeTo(graph, stops, goal);
      for (const s of stops.filter((x) => !NOT_YET_LINKED.includes(x.walk.id)))
        expect(route.dist.has(s.id), s.id).toBe(true);
    });

    it("leads into RANG, ROOH and RTA from the courtyard", () => {
      expect(summary("court-1:0", "RANG", 4)).toContain("lift 0>4");
      expect(summary("court-1:0", "RTA", 3)).toContain("RTA 3");
      expect(summary("court-1:0", "ROOH", 0)).toContain("ROOH 0");
    });
  });
});
