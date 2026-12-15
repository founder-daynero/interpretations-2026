import { describe, expect, it } from "vitest";
import { projectsFor } from "@/lib/domain/exhibitions";
import { PROJECTS } from "@/lib/domain/seed";

describe("projectsFor", () => {
  it("keeps each show to its own projects", () => {
    expect(projectsFor(PROJECTS, "interim")).toHaveLength(35);
    expect(projectsFor(PROJECTS, "interlude").map((p) => p.n)).toEqual([36, 37, 38]);
  });

  it("falls back to Interim for a show with no projects yet, never mixing in another show", () => {
    const shown = projectsFor(PROJECTS, "intersections");
    expect(shown).toHaveLength(35);
    expect(shown.every((p) => (p.exhibition ?? "interim") === "interim")).toBe(true);
  });

  it("Interlude projects carry their briefs but no student details", () => {
    const interlude = projectsFor(PROJECTS, "interlude");
    for (const p of interlude) {
      expect(p.brief?.facilitators.length).toBeGreaterThan(0);
      expect(JSON.stringify(p)).not.toMatch(/@|sharepoint/i);
    }
  });
});
