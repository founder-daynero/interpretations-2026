import "server-only";
import { unstable_cache } from "next/cache";
import { createHash } from "node:crypto";
import { CLUSTER_IDS, type Catalog, type ClusterId, type Project, type Settings } from "@/lib/domain/types";
import { asClips } from "@/lib/domain/clips";
import { isExhibition } from "@/lib/domain/exhibitions";
import { SEED_CATALOG } from "@/lib/domain/seed";
import { supabasePublic } from "@/lib/supabase/server";
import { clusterColour } from "@/lib/theme";
import type {
  BuildingRow,
  ClusterRow,
  EventRow,
  GateRow,
  MediaZoneRow,
  ProjectRow,
} from "@/lib/supabase/database.types";

export const CATALOG_TAG = "catalog";

const asClusters = (ids: string[]): ClusterId[] =>
  ids.filter((c): c is ClusterId => (CLUSTER_IDS as readonly string[]).includes(c));

export interface LoadedCatalog extends Catalog {
  /** "db" when read from Supabase, "seed" in demo mode or if the database is unreachable. */
  source: "db" | "seed";
}

async function loadFromDb(): Promise<LoadedCatalog> {
  const db = supabasePublic();
  if (!db) return { ...SEED_CATALOG, source: "seed" };
  const [clusters, buildings, gates, projects, events, zones, settings] = await Promise.all([
    db.from("clusters").select("*").order("sort"),
    db.from("buildings").select("*").order("id"),
    db.from("gates").select("*").order("id"),
    db.from("projects").select("*, project_clusters(cluster_id)").order("n"),
    db.from("events").select("*").order("starts_at"),
    db.from("media_zones").select("*").order("id"),
    db.from("settings").select("data").maybeSingle(),
  ]);
  const err = [clusters, buildings, gates, projects, events, zones, settings].find((r) => r.error)?.error;
  if (err) throw new Error(`catalog load failed: ${err.message}`);

  // A database that hasn't run the latest cluster migration still holds older clusters (the first draft's 8
  // or the 14 disciplines), and few of their ids exist in the app, so most projects would lose their
  // clusters. Until the migration runs, take the clusters from the seed (projects by number, events by title).
  const rowIds = new Set((clusters.data as ClusterRow[]).map((c) => c.id));
  const oldDisciplines = !CLUSTER_IDS.every((id) => rowIds.has(id));
  const seedProjectClusters = new Map(SEED_CATALOG.projects.map((p) => [p.n, p.clusters]));
  const seedEventClusters = new Map(SEED_CATALOG.events.map((e) => [e.title, e.clusters]));
  const projectRows = projects.data as ProjectRow[];
  const noShowColumn = projectRows.length > 0 && !projectRows.some((p) => "exhibition" in p);
  const dbProjectNs = new Set(projectRows.map((p) => p.n));

  return {
    source: "db",
    clusters: oldDisciplines
      ? SEED_CATALOG.clusters
      : (clusters.data as ClusterRow[]).map((c) => ({
          id: c.id as ClusterId,
          name: c.name,
          official: c.official,
          blurb: c.blurb,
          // The brand colour from the code, not the row: the database may still hold the first draft's.
          color: clusterColour(c.id),
        })),
    buildings: (buildings.data as BuildingRow[]).map((b) => ({
      id: b.id,
      name: b.name,
      x: b.x,
      z: b.z,
      w: b.w,
      d: b.d,
      rotation: b.rotation,
      height: b.height,
      upperFloors: b.upper_floors,
      hasLift: b.has_lift,
    })),
    gates: (gates.data as GateRow[]).map((g) => ({
      id: g.id,
      name: g.name,
      path: g.path,
      confirmed: g.confirmed,
      active: g.active,
    })),
    projects: (projects.data as ProjectRow[])
      .map(
        (p): Project => ({
          n: p.n,
          id: p.id,
          title: p.title,
          fullTitle: p.full_title,
          oneLiner: p.one_liner,
          clusters:
            oldDisciplines && seedProjectClusters.has(p.n)
              ? seedProjectClusters.get(p.n)!
              : asClusters((p.project_clusters ?? []).map((x) => x.cluster_id)),
          buildingId: p.building_id,
          room: p.room,
          floor: p.floor,
          roomConfirmed: p.room_confirmed,
          stepFree: p.step_free,
          mascotUrl: p.mascot_url,
          posterUrl: p.poster_url,
          roomPin: p.room_pin ?? null,
          exhibition: isExhibition(p.exhibition) ? p.exhibition : "interim",
          brief: p.brief ?? null,
        }),
      )
      .concat(
        // A database without the exhibitions migration has only Interim's projects. Until it runs, the other
        // shows' classes come from the seed, so an Interlude visitor never gets Interim's projects instead.
        noShowColumn
          ? SEED_CATALOG.projects.filter((p) => p.exhibition && p.exhibition !== "interim" && !dbProjectNs.has(p.n))
          : [],
      ),
    events: (events.data as EventRow[]).map((e) => ({
      id: e.id,
      title: e.title,
      description: e.description,
      startsAt: e.starts_at,
      durationMin: e.duration_min,
      buildingId: e.building_id,
      room: e.room,
      clusters:
        oldDisciplines && seedEventClusters.has(e.title) ? seedEventClusters.get(e.title)! : asClusters(e.clusters),
      projectN: e.project_n,
      cancelled: e.cancelled,
    })),
    zones: (zones.data as MediaZoneRow[]).map((z) => ({
      id: z.id,
      name: z.name,
      buildingId: z.building_id,
      why: z.why,
      panoUrl: z.pano_url,
      panoKind: z.pano_kind,
      splatUrl: z.splat_url,
      clips: asClips(z.clips),
    })),
    settings: { ...SEED_CATALOG.settings, ...((settings.data?.data as Partial<Settings>) ?? {}) },
  };
}

const cached = unstable_cache(loadFromDb, ["catalog-v1"], { revalidate: 30, tags: [CATALOG_TAG] });

/**
 * The show's catalogue: clusters, buildings, gates, projects, events, media zones and settings.
 * Cached for 30 seconds (admin edits refresh it immediately). Falls back to the seed data if
 * Supabase isn't configured or can't be reached, so the visitor app never shows an empty page.
 */
export async function getCatalog(): Promise<LoadedCatalog> {
  try {
    return await cached();
  } catch (e) {
    console.error(e);
    return { ...SEED_CATALOG, source: "seed" };
  }
}

/** JSON with object keys and array items in a fixed order, so the database's row order can't change it. */
function canonical(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonical).sort().join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonical((v as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  return JSON.stringify(v) ?? "null";
}

/**
 * A short fingerprint of the catalogue: it changes whenever anything visitors see changes, and only
 * then (rows that come back in a different order give the same fingerprint).
 */
export function catalogVersion(c: LoadedCatalog): string {
  return createHash("sha1").update(canonical(c)).digest("hex").slice(0, 16);
}
