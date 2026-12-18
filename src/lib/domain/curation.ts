/**
 * Curation: choose 7 projects for a visitor without favouring any class.
 *
 * Score for each project (see PRD, "Curation algorithm"):
 *   interest  = sum over its clusters of preferenceWeight * clusterBalance, / sqrt(#clusters)
 *   footfall  = - lambda * (journeys already holding this project / busiest project's count)
 *   variety   = - 0.35 * share of its clusters already covered by earlier picks
 *   distance  = - 0.5 * walk minutes from the previous stop (or where the visitor is) / 10, at most 1
 *   jitter    = tiny deterministic tie-break per visitor
 * The 7th stop is a Discovery pick from a cluster the visitor didn't skip and hasn't been given yet.
 */
import { hash } from "./random";
import type { Cluster, ClusterId, Preference, Preferences, Project } from "./types";

export const JOURNEY_LENGTH = 7;
export const PREFERENCE_WEIGHT: Record<Preference, number> = { love: 2, like: 1, skip: -0.3 };
/** Default strength of the footfall balance term. Tuned with the fairness simulation. */
export const DEFAULT_LAMBDA = 1.5;
const VARIETY_PENALTY = 0.35;
const JITTER = 0.05;
/** How hard a long walk from the last stop counts against a project. Interests still lead: a 10-minute walk costs half a "like". */
export const PROXIMITY_WEIGHT = 0.5;
const PROXIMITY_CAP_MIN = 10;

/** Why a stop was picked: the matching clusters, or a discovery pick. */
export type PickReason = { kind: "match"; clusters: ClusterId[] } | { kind: "discovery" } | { kind: "balance" };

export interface Picks {
  ids: string[];
  why: Record<string, PickReason>;
}

/** Per-project counts of how many journeys already include it (today). */
export type Exposure = Record<string, number>;

/**
 * Cluster-size balance: sqrt(average cluster size / this cluster's size), so liking a
 * 17-project cluster does not crowd out a 7-project one.
 */
export function clusterWeights(projects: Project[], clusters: Pick<Cluster, "id">[]): Record<ClusterId, number> {
  const size = Object.fromEntries(clusters.map((c) => [c.id, 0])) as Record<ClusterId, number>;
  for (const p of projects) for (const c of p.clusters) size[c] = (size[c] ?? 0) + 1;
  const sizes = Object.values(size).filter((v) => v > 0);
  const avg = sizes.reduce((s, v) => s + v, 0) / Math.max(1, sizes.length);
  return Object.fromEntries(clusters.map((c) => [c.id, size[c.id] ? Math.sqrt(avg / size[c.id]) : 0])) as Record<
    ClusterId,
    number
  >;
}

export function interestScore(p: Project, prefs: Preferences, cw: Record<ClusterId, number>): number {
  if (p.clusters.length === 0) return 0;
  const sum = p.clusters.reduce((s, c) => {
    const pref = prefs[c];
    return s + (pref ? PREFERENCE_WEIGHT[pref] : 0) * (cw[c] ?? 1);
  }, 0);
  return sum / Math.sqrt(p.clusters.length);
}

export interface PickOptions {
  exposure?: Exposure;
  lambda?: number;
  /** Visitor id or any string; makes tie-breaks stable per visitor. */
  seed?: string;
  /** Project ids that must not be picked (for example already visited, or unavailable). */
  exclude?: string[];
  count?: number;
  clusters: Pick<Cluster, "id">[];
  /**
   * Walking minutes from the previous stop to `p`. `prev` is the last project picked, or `start` (the
   * project the journey is built around) for the first pick; null when the visitor is just at a gate. Without it
   * the picks ignore distance, and the route is only ordered by walk afterwards.
   */
  distance?: (p: Project, prev: Project | null) => number;
  start?: Project | null;
}

export function pickJourney(projects: Project[], prefs: Preferences, opts: PickOptions): Picks {
  const exposure = opts.exposure ?? {};
  const lambda = opts.lambda ?? DEFAULT_LAMBDA;
  const seed = opts.seed ?? "";
  const count = Math.min(opts.count ?? JOURNEY_LENGTH, projects.length);
  const exclude = new Set(opts.exclude ?? []);
  const cw = clusterWeights(projects, opts.clusters);
  const maxE = Math.max(1, ...Object.values(exposure));
  const chosen: string[] = [];
  const covered = new Set<ClusterId>();
  const why: Record<string, PickReason> = {};
  const liked = Object.values(prefs).some((v) => v === "like" || v === "love");

  const near = (p: Project, prev: Project | null) =>
    opts.distance ? PROXIMITY_WEIGHT * Math.min(1, opts.distance(p, prev) / PROXIMITY_CAP_MIN) : 0;

  for (let k = 0; k < count; k++) {
    const prev = chosen.length
      ? (projects.find((x) => x.id === chosen[chosen.length - 1]) ?? null)
      : (opts.start ?? null);
    let best: Project | null = null;
    let bestScore = -Infinity;
    let usedDiscovery = false;
    const tryDiscovery = liked && k === count - 1;

    for (const discovery of tryDiscovery ? [true, false] : [false]) {
      for (const p of projects) {
        if (chosen.includes(p.id) || exclude.has(p.id)) continue;
        const jitter = ((hash(seed + p.id) % 1000) / 1000) * JITTER;
        const e = (exposure[p.id] ?? 0) / maxE;
        let s: number;
        if (discovery) {
          // A cluster the visitor didn't skip and hasn't been given yet, and nothing they skipped.
          if (p.clusters.some((c) => prefs[c] === "skip")) continue;
          if (!p.clusters.some((c) => !covered.has(c))) continue;
          s = 1 - e + jitter - near(p, prev);
        } else {
          const overlap = p.clusters.length ? p.clusters.filter((c) => covered.has(c)).length / p.clusters.length : 0;
          s = interestScore(p, prefs, cw) - lambda * e - VARIETY_PENALTY * overlap + jitter - near(p, prev);
        }
        if (s > bestScore) {
          bestScore = s;
          best = p;
        }
      }
      if (best) {
        usedDiscovery = discovery;
        break;
      }
    }
    if (!best) break;
    chosen.push(best.id);
    best.clusters.forEach((c) => covered.add(c));
    const matched = best.clusters.filter((c) => prefs[c] === "like" || prefs[c] === "love");
    why[best.id] = usedDiscovery
      ? { kind: "discovery" }
      : matched.length
        ? { kind: "match", clusters: matched }
        : { kind: "balance" };
  }
  return { ids: chosen, why };
}
