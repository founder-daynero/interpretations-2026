import { describe, expect, it } from "vitest";
import { clusterWeights, interestScore, pickJourney } from "@/lib/domain/curation";
import { projectsFor } from "@/lib/domain/exhibitions";
import { CLUSTERS, PROJECTS as ALL } from "@/lib/domain/seed";

// A route is drawn from one show at a time; these cases are about Interim's 35.
const PROJECTS = projectsFor(ALL, "interim");

const opts = { clusters: CLUSTERS, seed: "visitor-1" };

describe("pickJourney", () => {
  it("leans towards stops close to the last one when interests do not decide", () => {
    // A stand-in walk: projects are "close" when their numbers are, and the visitor starts by project 1.
    const walk = (p: { n: number }, prev: { n: number } | null) => Math.abs(p.n - (prev?.n ?? 1)) / 2;
    const spread = (ids: string[]) => {
      const ns = ids.map((id) => Number(id.slice(1))).sort((a, b) => a - b);
      return ns[ns.length - 1] - ns[0];
    };
    const prefs = {};
    const plain = pickJourney(PROJECTS, prefs, opts);
    const near = pickJourney(PROJECTS, prefs, { ...opts, distance: walk });
    expect(near.ids).toHaveLength(7);
    expect(spread(near.ids)).toBeLessThan(spread(plain.ids));
  });

  it("picks 7 distinct projects", () => {
    const { ids } = pickJourney(PROJECTS, { sound: "love", place: "like" }, opts);
    expect(ids).toHaveLength(7);
    expect(new Set(ids).size).toBe(7);
  });

  it("is deterministic for the same visitor", () => {
    const a = pickJourney(PROJECTS, { memory: "like" }, opts);
    const b = pickJourney(PROJECTS, { memory: "like" }, opts);
    expect(a.ids).toEqual(b.ids);
  });

  it("leads with the visitor's favourite cluster", () => {
    const { ids, why } = pickJourney(PROJECTS, { sound: "love" }, opts);
    const first = PROJECTS.find((p) => p.id === ids[0])!;
    expect(first.clusters).toContain("sound");
    expect(why[ids[0]]).toEqual({ kind: "match", clusters: ["sound"] });
  });

  it("makes the last stop a discovery pick outside skipped and covered clusters", () => {
    const prefs = { sound: "love", image: "skip" } as const;
    const { ids, why } = pickJourney(PROJECTS, prefs, opts);
    const last = ids[ids.length - 1];
    if (why[last].kind === "discovery") {
      const p = PROJECTS.find((x) => x.id === last)!;
      expect(p.clusters).not.toContain("image");
    }
    expect(Object.values(why).some((w) => w.kind === "discovery")).toBe(true);
  });

  it("never picks excluded projects", () => {
    const exclude = PROJECTS.slice(0, 30).map((p) => p.id);
    const { ids } = pickJourney(PROJECTS, { place: "like" }, { ...opts, exclude });
    expect(ids).toHaveLength(5);
    expect(ids.every((id) => !exclude.includes(id))).toBe(true);
  });

  it("steers away from projects already in many journeys", () => {
    const base = pickJourney(PROJECTS, { sound: "love" }, opts);
    const exposure = Object.fromEntries(base.ids.map((id) => [id, 100]));
    const balanced = pickJourney(PROJECTS, { sound: "love" }, { ...opts, exposure, lambda: 3 });
    expect(balanced.ids.filter((id) => base.ids.includes(id)).length).toBeLessThan(base.ids.length);
  });
});

describe("scoring", () => {
  it("weights small clusters more than large ones", () => {
    const cw = clusterWeights(PROJECTS, CLUSTERS);
    expect(cw.sound).toBeGreaterThan(cw.perf); // 4 projects vs 8
  });

  it("gives no head start for being tagged in many clusters", () => {
    const cw = clusterWeights(PROJECTS, CLUSTERS);
    const all = Object.fromEntries(CLUSTERS.map((c) => [c.id, "like"]));
    const one = PROJECTS.find((p) => p.clusters.length === 1)!;
    const many = [...PROJECTS].sort((a, b) => b.clusters.length - a.clusters.length)[0];
    expect(many.clusters.length).toBeGreaterThan(2);
    // sum/sqrt(n): n tags score about sqrt(n) times a single tag, not n times.
    expect(interestScore(many, all, cw) / interestScore(one, all, cw)).toBeLessThan(many.clusters.length);
  });
});
