/**
 * Fairness check: simulate N visitors with random interests, feeding each journey back into
 * the footfall counts like the live system does, and report how evenly projects are spread.
 * Target from the PRD: every project within 30% of the average number of journeys.
 */
import { DEFAULT_LAMBDA, pickJourney, type Exposure } from "./curation";
import { rng } from "./random";
import type { Cluster, Preferences, Project } from "./types";

export interface FairnessReport {
  visitors: number;
  counts: Record<string, number>;
  average: number;
  min: number;
  max: number;
  /** Largest deviation from the average, as a fraction (0.3 = 30%). */
  worstDeviation: number;
  /** Project ids outside the tolerance. */
  outliers: string[];
  tolerance: number;
  pass: boolean;
}

export function randomPreferences(r: () => number, clusters: Pick<Cluster, "id">[]): Preferences {
  const prefs: Preferences = {};
  for (const c of clusters) {
    const x = r();
    if (x < 0.12) prefs[c.id] = "love";
    else if (x < 0.42) prefs[c.id] = "like";
    else if (x < 0.6) prefs[c.id] = "skip";
  }
  return prefs;
}

export function simulateFairness(
  projects: Project[],
  clusters: Pick<Cluster, "id">[],
  { visitors = 1000, lambda = DEFAULT_LAMBDA, tolerance = 0.3, seed = 99 } = {},
): FairnessReport {
  const r = rng(seed);
  const exposure: Exposure = {};
  for (const p of projects) exposure[p.id] = 0;
  for (let i = 0; i < visitors; i++) {
    const prefs = randomPreferences(r, clusters);
    const { ids } = pickJourney(projects, prefs, { exposure: lambda ? exposure : {}, lambda, seed: `v${i}`, clusters });
    for (const id of ids) exposure[id] = (exposure[id] ?? 0) + 1;
  }
  return summarise(exposure, visitors, tolerance);
}

export function summarise(counts: Record<string, number>, visitors: number, tolerance = 0.3): FairnessReport {
  const values = Object.values(counts);
  const average = values.reduce((s, v) => s + v, 0) / Math.max(1, values.length);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const dev = (v: number) => (average ? Math.abs(v - average) / average : 0);
  const outliers = Object.entries(counts)
    .filter(([, v]) => dev(v) > tolerance)
    .map(([id]) => id);
  const worstDeviation = Math.max(0, ...values.map(dev));
  return { visitors, counts, average, min, max, worstDeviation, outliers, tolerance, pass: outliers.length === 0 };
}
