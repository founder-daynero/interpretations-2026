import { describe, expect, it } from "vitest";
import { PROJECTS } from "../../src/lib/domain/seed";
import { exact, lev, MAKERS, PEOPLE, suggest, yearLabel } from "../../src/lib/visitor/students";

describe("find my child", () => {
  it("finds a student by full name, whatever the case and spacing", () => {
    expect(exact("  aadhithan   KARTHIK ").map((p) => p.name)).toEqual(["Aadhithan Karthik"]);
  });

  it("does not match a first name alone against a full name", () => {
    expect(exact("Aadhithan")).toEqual([]);
  });

  it("suggests close spellings", () => {
    expect(suggest("Aadhitan Karthik")[0]?.name).toBe("Aadhithan Karthik");
    expect(lev("kitten", "sitting")).toBe(3);
  });

  it("only points at projects that exist", () => {
    const ids = new Set(PROJECTS.map((p) => p.id));
    for (const p of PEOPLE) for (const id of p.projects) expect(ids.has(id), `${p.name}: ${id}`).toBe(true);
    for (const id of Object.keys(MAKERS)) expect(ids.has(id)).toBe(true);
  });

  it("labels years", () => {
    expect(yearLabel("2")).toBe("Year 2");
    expect(yearLabel("Bvoc")).toBe("BVoc");
  });
});
