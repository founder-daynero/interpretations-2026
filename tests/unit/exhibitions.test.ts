import { describe, expect, it } from "vitest";
import { hasJourneys, openRoute, projectsFor } from "@/lib/domain/exhibitions";
import { PROJECTS } from "@/lib/domain/seed";

describe("projectsFor", () => {
  it("keeps each show to its own projects", () => {
    expect(projectsFor(PROJECTS, "interim")).toHaveLength(35);
    expect(projectsFor(PROJECTS, "interlude").map((p) => p.n)).toEqual([36, 37, 38]);
  });

  it("sends Intersections to the ground floors of RTA and RANG, and never mixes in another show", () => {
    const shown = projectsFor(PROJECTS, "intersections");
    expect(shown.map((p) => [p.buildingId, p.floor])).toEqual([
      ["RTA", 0],
      ["RANG", 0],
    ]);
    expect(shown.every((p) => p.exhibition === "intersections")).toBe(true);
  });

  it("no project belongs to two shows", () => {
    const ids = (["interim", "intersections", "interlude"] as const).flatMap((e) =>
      projectsFor(PROJECTS, e).map((p) => p.n),
    );
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(PROJECTS.length);
  });

  it("only Interim has journeys; Intersections has an open route instead", () => {
    expect(hasJourneys("interim")).toBe(true);
    expect(hasJourneys(null)).toBe(true);
    expect(hasJourneys("interlude")).toBe(false);
    expect(hasJourneys("intersections")).toBe(false);
    expect(openRoute("intersections")?.body).toMatch(/ground floor of Rta and Rang/);
    expect(openRoute("interlude")).toBeUndefined();
  });

  it("Interlude projects carry their briefs but no student details", () => {
    const interlude = projectsFor(PROJECTS, "interlude");
    for (const p of interlude) {
      expect(p.brief?.facilitators.length).toBeGreaterThan(0);
      expect(JSON.stringify(p)).not.toMatch(/@|sharepoint/i);
    }
  });
});
