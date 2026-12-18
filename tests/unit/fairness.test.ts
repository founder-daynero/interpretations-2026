import { describe, expect, it } from "vitest";
import { simulateFairness } from "@/lib/domain/fairness";
import { projectsFor } from "@/lib/domain/exhibitions";
import { CLUSTERS, PROJECTS, SETTINGS } from "@/lib/domain/seed";

// Each show is its own pool: a visitor only ever gets the projects of the show they picked.
const INTERIM = projectsFor(PROJECTS, "interim");

describe("fairness simulation", () => {
  it("keeps every project within 30% of the average over 1,000 visitors", () => {
    const report = simulateFairness(INTERIM, CLUSTERS, { visitors: 1000, lambda: SETTINGS.fairnessLambda });
    expect(report.outliers, `worst deviation ${(report.worstDeviation * 100).toFixed(1)}%`).toEqual([]);
    expect(report.pass).toBe(true);
  });

  it("is badly unbalanced without the footfall term, which is why it exists", () => {
    const report = simulateFairness(INTERIM, CLUSTERS, { visitors: 1000, lambda: 0 });
    expect(report.pass).toBe(false);
  });
});
