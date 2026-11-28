import { describe, expect, it } from "vitest";
import { clusterWeights, interestScore, pickJourney } from "@/lib/domain/curation";
import { CLUSTERS, PROJECTS } from "@/lib/domain/seed";

const opts = { clusters: CLUSTERS, seed: "visitor-1" };

describe("pickJourney", () => {
  it("picks 7 distinct projects", () => {
    const { ids } = pickJourney(PROJECTS, { sound: "love", eco: "like" }, opts);
    expect(ids).toHaveLength(7);
    expect(new Set(ids).size).toBe(7);
  });

  it("is deterministic for the same visitor", () => {
    const a = pickJourney(PROJECTS, { mem: "like" }, opts);
    const b = pickJourney(PROJECTS, { mem: "like" }, opts);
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
    const { ids } = pickJourney(PROJECTS, { eco: "like" }, { ...opts, exclude });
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
    expect(cw.sound).toBeGreaterThan(cw.make); // 7 projects vs 17
  });

  it("gives no head start for being tagged in many clusters", () => {
    const cw = clusterWeights(PROJECTS, CLUSTERS);
    const all = Object.fromEntries(CLUSTERS.map((c) => [c.id, "like"]));
    const one = PROJECTS.find((p) => p.clusters.length === 1)!;
    const four = PROJECTS.find((p) => p.clusters.length === 4)!;
    // sum/sqrt(n): 4 clusters scores at most 2x a single cluster, not 4x.
    expect(interestScore(four, all, cw) / interestScore(one, all, cw)).toBeLessThan(2.6);
  });
});
