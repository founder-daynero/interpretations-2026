import { describe, expect, it } from "vitest";
import { hasJourneys, openRoute, projectsFor } from "@/lib/domain/exhibitions";
import { PROJECTS } from "@/lib/domain/seed";

describe("projectsFor", () => {
  it("keeps each show to its own projects", () => {
    expect(projectsFor(PROJECTS, "interim")).toHaveLength(35);
    expect(projectsFor(PROJECTS, "interlude").map((p) => p.n)).toEqual([36, 37, 38]);
  });

  it("never shows another show's projects, even for a show with none of its own", () => {
    expect(projectsFor(PROJECTS, "intersections")).toEqual([]);
    expect(projectsFor(PROJECTS, "interlude").every((p) => p.exhibition === "interlude")).toBe(true);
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
